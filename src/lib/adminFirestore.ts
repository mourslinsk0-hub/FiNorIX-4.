import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, OperationType, handleFirestoreError } from './firebase';
import {
  ADMIN_EMAIL,
  DEFAULT_APP_SETTINGS,
  DEFAULT_VIDEOS_CONFIG,
  formatCurrentTimeLabel,
  formatDateTimeShort,
  generateLicenseKeyCode,
} from '../data/platforms';
import {
  AccountStatus,
  AppSettingsDoc,
  AuditLogDoc,
  ChatMessage,
  LicenseKeyDoc,
  PaymentRequestDoc,
  PlanTier,
  SupportThreadDoc,
  UserProfileData,
  VideoSlot,
  VideosConfigDoc,
} from '../types/hub';

export function isAdminEmail(email?: string | null): boolean {
  return Boolean(email && email.toLowerCase() === ADMIN_EMAIL.toLowerCase());
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function registerAdminSession(adminUser: User): Promise<void> {
  try {
    await setDoc(
      doc(db, 'admins', adminUser.uid),
      {
        uid: adminUser.uid,
        email: adminUser.email || ADMIN_EMAIL,
        addedAt: serverTimestamp(),
      },
      { merge: true }
    );
    await writeAuditLog(
      adminUser,
      'ADMIN_LOGIN',
      adminUser.email || adminUser.uid,
      'Admin signed into standalone FiNorIX 4.0 Admin Panel'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admins/${adminUser.uid}`);
  }
}

export async function writeAuditLog(
  actor: User,
  action: string,
  target: string,
  details: string
): Promise<void> {
  const id = makeDocId('log');
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      id,
      actorUid: actor.uid,
      actorEmail: (actor.email || '').slice(0, 160),
      action: action.slice(0, 120),
      target: target.slice(0, 160),
      details: details.slice(0, 500),
      createdAtLabel: formatDateTimeShort(),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking audit write
  }
}

// --- Settings & 2 Video Slots ---

export function subscribeAdminSettings(onData: (settings: AppSettingsDoc) => void): () => void {
  return onSnapshot(
    doc(db, 'appConfig', 'settings'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_APP_SETTINGS);
        return;
      }
      const data = snap.data() as Partial<AppSettingsDoc>;
      onData({
        packages:
          Array.isArray(data.packages) && data.packages.length > 0
            ? data.packages
            : DEFAULT_APP_SETTINGS.packages,
        paymentNumbers: { ...DEFAULT_APP_SETTINGS.paymentNumbers, ...(data.paymentNumbers ?? {}) },
        notice: { ...DEFAULT_APP_SETTINGS.notice, ...(data.notice ?? {}) },
        updatedAt: data.updatedAt,
        updatedBy: data.updatedBy,
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, 'appConfig/settings');
    }
  );
}

export async function saveAppSettings(settings: AppSettingsDoc, actor: User): Promise<void> {
  try {
    await setDoc(doc(db, 'appConfig', 'settings'), {
      packages: settings.packages,
      paymentNumbers: settings.paymentNumbers,
      notice: settings.notice,
      updatedBy: actor.email || actor.uid,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(
      actor,
      'SETTINGS_UPDATED',
      'appConfig/settings',
      'Updated packages, payment numbers, notice, or auto-reply settings'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'appConfig/settings');
  }
}

export function subscribeAdminVideos(onData: (videos: VideosConfigDoc) => void): () => void {
  return onSnapshot(
    doc(db, 'appConfig', 'videos'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_VIDEOS_CONFIG);
        return;
      }
      const data = snap.data() as Partial<VideosConfigDoc>;
      onData({
        slot1: { ...DEFAULT_VIDEOS_CONFIG.slot1, ...(data.slot1 ?? {}) },
        slot2: { ...DEFAULT_VIDEOS_CONFIG.slot2, ...(data.slot2 ?? {}) },
        updatedAt: data.updatedAt,
        updatedBy: data.updatedBy,
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, 'appConfig/videos');
    }
  );
}

export async function saveVideoSlot(
  slot: 1 | 2,
  payload: Omit<VideoSlot, 'slot' | 'updatedAtLabel'>,
  currentVideos: VideosConfigDoc,
  actor: User
): Promise<void> {
  try {
    const nextSlot: VideoSlot = {
      slot,
      title: payload.title.trim().slice(0, 140),
      description: payload.description.trim().slice(0, 400),
      url: payload.url.trim().slice(0, 500),
      kind: payload.kind,
      updatedAtLabel: formatDateTimeShort(),
    };
    await setDoc(doc(db, 'appConfig', 'videos'), {
      slot1: slot === 1 ? nextSlot : currentVideos.slot1,
      slot2: slot === 2 ? nextSlot : currentVideos.slot2,
      updatedBy: actor.email || actor.uid,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(
      actor,
      'VIDEO_SLOT_UPDATED',
      `Video Slot ${slot}`,
      `${nextSlot.kind.toUpperCase()} · ${nextSlot.title}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'appConfig/videos');
  }
}

// --- Users ---

export function subscribeAllUsers(onData: (users: UserProfileData[]) => void): () => void {
  const q = query(collection(db, 'finorixUsers'), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const x = d.data();
          return {
            uid: x.uid,
            fullName: x.fullName || 'Member',
            email: x.email || '',
            mobile: x.mobile || '',
            pin: x.pin || '0000',
            country: x.country || 'Bangladesh',
            status: (x.status as AccountStatus) || 'PENDING',
            role: x.role === 'admin' ? 'admin' : 'user',
            deviceModel: x.deviceModel || 'Web',
            plan: (x.plan as PlanTier) || 'free',
            planLabel: x.planLabel || 'Free Plan',
            planExpiresAt: x.planExpiresAt ?? null,
            activeKey: x.activeKey || '',
            avatarUrl: x.avatarUrl || '',
            isGoogleLinked: true,
            createdAt: x.createdAt,
            updatedAt: x.updatedAt,
          };
        })
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'finorixUsers');
    }
  );
}

export async function adminUpdateUserAccount(params: {
  uid: string;
  userEmail: string;
  updates: Partial<{
    status: AccountStatus;
    plan: PlanTier;
    planLabel: string;
    planExpiresAt: string | null;
    activeKey: string;
  }>;
  admin: User;
  logAction: string;
  logDetails: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'finorixUsers', params.uid), {
      ...params.updates,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(params.admin, params.logAction, params.userEmail || params.uid, params.logDetails);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `finorixUsers/${params.uid}`);
  }
}

// --- Payments Queue ---

export function subscribeAllPayments(onData: (items: PaymentRequestDoc[]) => void): () => void {
  const q = query(collection(db, 'payments'), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => d.data() as PaymentRequestDoc)
        .sort((a, b) => {
          const ta = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          const tb = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          return tb - ta;
        });
      onData(rows);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'payments');
    }
  );
}

export async function adminApprovePayment(params: {
  payment: PaymentRequestDoc;
  admin: User;
  adminNote?: string;
}): Promise<string> {
  const keyCode = generateLicenseKeyCode();
  const expiresAtIso = new Date(Date.now() + params.payment.planDays * 86400_000).toISOString();
  const batch = writeBatch(db);
  try {
    batch.update(doc(db, 'payments', params.payment.id), {
      status: 'approved',
      issuedKey: keyCode,
      adminNote: (params.adminNote || 'Payment verified and key activated').slice(0, 300),
      reviewedBy: params.admin.email || params.admin.uid,
      reviewedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'licenseKeys', keyCode), {
      code: keyCode,
      platformId: 'ALL',
      ownerUid: params.payment.uid,
      ownerEmail: params.payment.userEmail,
      planDays: params.payment.planDays,
      active: true,
      paymentVerified: true,
      expiresAtIso,
      note: `Auto-issued for payment ${params.payment.transactionId}`,
      createdBy: params.admin.email || params.admin.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'finorixUsers', params.payment.uid), {
      status: 'APPROVED',
      plan: params.payment.packageId,
      planLabel: params.payment.packageName,
      planExpiresAt: expiresAtIso,
      activeKey: keyCode,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await writeAuditLog(
      params.admin,
      'PAYMENT_APPROVED',
      params.payment.userEmail || params.payment.uid,
      `${params.payment.method.toUpperCase()} TxID ${params.payment.transactionId} approved -> key ${keyCode}`
    );
    return keyCode;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `payments/${params.payment.id}`);
  }
}

export async function adminRejectPayment(params: {
  payment: PaymentRequestDoc;
  admin: User;
  adminNote: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'payments', params.payment.id), {
      status: 'rejected',
      adminNote: params.adminNote.slice(0, 300) || 'Transaction could not be verified.',
      reviewedBy: params.admin.email || params.admin.uid,
      reviewedAt: serverTimestamp(),
    });
    await writeAuditLog(
      params.admin,
      'PAYMENT_REJECTED',
      params.payment.userEmail || params.payment.uid,
      `Rejected ${params.payment.method.toUpperCase()} TxID ${params.payment.transactionId}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `payments/${params.payment.id}`);
  }
}

// --- License Keys ---

export function subscribeAllLicenseKeys(onData: (items: LicenseKeyDoc[]) => void): () => void {
  const q = query(collection(db, 'licenseKeys'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => d.data() as LicenseKeyDoc)
        .sort((a, b) => {
          const ta = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          const tb = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          return tb - ta;
        });
      onData(rows);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'licenseKeys');
    }
  );
}

export async function adminCreateLicenseKey(params: {
  code?: string;
  platformId: string;
  ownerUid: string;
  ownerEmail?: string;
  planDays: number;
  note?: string;
  paymentVerified: boolean;
  admin: User;
}): Promise<string> {
  const cleanCode = (params.code?.trim().toUpperCase() || generateLicenseKeyCode()).replace(
    /[^A-Z0-9_\-]/g,
    ''
  );
  const expiresAtIso = new Date(Date.now() + params.planDays * 86400_000).toISOString();
  try {
    await setDoc(doc(db, 'licenseKeys', cleanCode), {
      code: cleanCode,
      platformId: params.platformId,
      ownerUid: params.ownerUid.trim() || 'ANY',
      ownerEmail: (params.ownerEmail || '').slice(0, 160),
      planDays: params.planDays,
      active: params.paymentVerified,
      paymentVerified: params.paymentVerified,
      expiresAtIso,
      note: (params.note || '').slice(0, 240),
      createdBy: params.admin.email || params.admin.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(
      params.admin,
      'KEY_CREATED',
      cleanCode,
      `Platform: ${params.platformId} · ${params.planDays}d · Owner: ${params.ownerUid || 'ANY'}`
    );
    return cleanCode;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `licenseKeys/${cleanCode}`);
  }
}

export async function adminToggleLicenseKey(
  keyCode: string,
  active: boolean,
  admin: User
): Promise<void> {
  try {
    await updateDoc(doc(db, 'licenseKeys', keyCode), {
      active,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(
      admin,
      active ? 'KEY_ENABLED' : 'KEY_DISABLED',
      keyCode,
      `Key set to ${active ? 'ACTIVE' : 'DISABLED'}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `licenseKeys/${keyCode}`);
  }
}

export async function adminDeleteLicenseKey(keyCode: string, admin: User): Promise<void> {
  try {
    await deleteDoc(doc(db, 'licenseKeys', keyCode));
    await writeAuditLog(admin, 'KEY_DELETED', keyCode, 'Key removed permanently');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `licenseKeys/${keyCode}`);
  }
}

// --- Support Inbox ---

export function subscribeAllSupportThreads(onData: (items: SupportThreadDoc[]) => void): () => void {
  const q = query(collection(db, 'supportThreads'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => d.data() as SupportThreadDoc)
        .sort((a, b) => {
          const ta = (a.updatedAt as { seconds?: number } | undefined)?.seconds ?? 0;
          const tb = (b.updatedAt as { seconds?: number } | undefined)?.seconds ?? 0;
          return tb - ta;
        });
      onData(rows);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'supportThreads');
    }
  );
}

export function subscribeThreadMessages(
  threadUid: string,
  adminUid: string,
  onData: (msgs: ChatMessage[]) => void
): () => void {
  const q = query(
    collection(db, 'supportThreads', threadUid, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            id: data.id,
            senderId: data.senderId,
            senderName: data.senderName,
            senderRole: data.senderRole,
            text: data.text,
            attachmentUrl: data.attachmentUrl,
            timestamp: data.timestamp,
            isAutoReply: Boolean(data.isAutoReply),
            isSelf: data.senderId === adminUid,
          };
        })
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, `supportThreads/${threadUid}/messages`);
    }
  );
}

export async function sendAdminReply(params: {
  threadUid: string;
  userEmail: string;
  admin: User;
  text: string;
}): Promise<void> {
  const msgId = makeDocId('adm');
  const nowLabel = formatCurrentTimeLabel();
  const batch = writeBatch(db);
  try {
    batch.set(doc(db, 'supportThreads', params.threadUid, 'messages', msgId), {
      id: msgId,
      senderId: params.admin.uid,
      senderName: 'FiNorIX Admin',
      senderRole: 'admin',
      text: params.text.trim().slice(0, 2000),
      timestamp: nowLabel,
      isAutoReply: false,
      createdAt: serverTimestamp(),
    });
    batch.set(
      doc(db, 'supportThreads', params.threadUid),
      {
        uid: params.threadUid,
        userEmail: params.userEmail.slice(0, 160),
        lastMessage: params.text.trim().slice(0, 380),
        lastSender: 'admin',
        status: 'open',
        unreadForAdmin: false,
        updatedAtLabel: nowLabel,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `supportThreads/${params.threadUid}`);
  }
}

export async function adminUpdateThreadStatus(
  threadUid: string,
  status: 'open' | 'resolved',
  admin: User
): Promise<void> {
  try {
    await updateDoc(doc(db, 'supportThreads', threadUid), {
      status,
      unreadForAdmin: false,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(admin, 'SUPPORT_STATUS', threadUid, `Ticket marked ${status.toUpperCase()}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `supportThreads/${threadUid}`);
  }
}

// --- Audit Logs ---

export async function fetchAuditLogs(): Promise<AuditLogDoc[]> {
  try {
    const q = query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AuditLogDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'auditLogs');
  }
}
