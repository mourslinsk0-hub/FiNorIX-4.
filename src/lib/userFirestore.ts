import {
  collection,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, OperationType, handleFirestoreError } from './firebase';
import {
  DEFAULT_APP_SETTINGS,
  DEFAULT_VIDEOS_CONFIG,
  detectDeviceModel,
  formatCurrentTimeLabel,
  formatDateTimeShort,
} from '../data/platforms';
import {
  AccountStatus,
  AppSettingsDoc,
  ChatMessage,
  LicenseKeyDoc,
  PaymentMethod,
  PaymentRequestDoc,
  PlanTier,
  UserProfileData,
  VideosConfigDoc,
} from '../types/hub';

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

// --- Public App Config Readers (Settings & 2 Video Slots) ---

export function subscribeAppSettings(
  onData: (settings: AppSettingsDoc) => void
): () => void {
  const ref = doc(db, 'appConfig', 'settings');
  return onSnapshot(
    ref,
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
        paymentNumbers: {
          ...DEFAULT_APP_SETTINGS.paymentNumbers,
          ...(data.paymentNumbers ?? {}),
        },
        notice: {
          ...DEFAULT_APP_SETTINGS.notice,
          ...(data.notice ?? {}),
        },
        updatedAt: data.updatedAt,
        updatedBy: data.updatedBy,
      });
    },
    (error) => {
      console.warn('Settings listener fallback:', error.message);
      onData(DEFAULT_APP_SETTINGS);
    }
  );
}

export function subscribeVideosConfig(
  onData: (videos: VideosConfigDoc) => void
): () => void {
  const ref = doc(db, 'appConfig', 'videos');
  return onSnapshot(
    ref,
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
      console.warn('Videos listener fallback:', error.message);
      onData(DEFAULT_VIDEOS_CONFIG);
    }
  );
}

// --- User Profile Sync ---

export async function ensureMemberProfile(firebaseUser: User): Promise<void> {
  const ref = doc(db, 'finorixUsers', firebaseUser.uid);
  const path = `finorixUsers/${firebaseUser.uid}`;
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: firebaseUser.uid,
        fullName: (firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'FiNorIX Member').slice(0, 100),
        email: (firebaseUser.email || '').slice(0, 160),
        mobile: '',
        pin: '0000',
        country: 'Bangladesh',
        status: 'PENDING',
        role: 'user',
        deviceModel: detectDeviceModel().slice(0, 120),
        plan: 'free',
        planLabel: 'Free Plan',
        planExpiresAt: null,
        activeKey: '',
        avatarUrl: (firebaseUser.photoURL || '').slice(0, 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeMyProfile(
  uid: string,
  onData: (profile: UserProfileData) => void
): () => void {
  const ref = doc(db, 'finorixUsers', uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const d = snap.data();
      onData({
        uid: d.uid,
        fullName: d.fullName || 'FiNorIX Member',
        email: d.email || '',
        mobile: d.mobile || '',
        pin: d.pin || '0000',
        country: d.country || 'Bangladesh',
        status: (d.status as AccountStatus) || 'PENDING',
        role: 'user',
        deviceModel: d.deviceModel || detectDeviceModel(),
        plan: (d.plan as PlanTier) || 'free',
        planLabel: d.planLabel || 'Free Plan',
        planExpiresAt: d.planExpiresAt ?? null,
        activeKey: d.activeKey || '',
        avatarUrl: d.avatarUrl || '',
        isGoogleLinked: true,
        createdAt: d.createdAt,
        updatedAt: d.updatedAt,
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, `finorixUsers/${uid}`);
    }
  );
}

export async function updateMyProfileFields(
  uid: string,
  fields: Partial<Pick<UserProfileData, 'fullName' | 'mobile' | 'pin' | 'country' | 'avatarUrl'>>
): Promise<void> {
  const path = `finorixUsers/${uid}`;
  try {
    const clean: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
      deviceModel: detectDeviceModel().slice(0, 120),
    };
    if (fields.fullName !== undefined) clean.fullName = fields.fullName.trim().slice(0, 100);
    if (fields.mobile !== undefined) clean.mobile = fields.mobile.trim().slice(0, 40);
    if (fields.pin !== undefined) clean.pin = fields.pin.replace(/\D/g, '').slice(0, 4).padEnd(4, '0');
    if (fields.country !== undefined) clean.country = fields.country.trim().slice(0, 80);
    if (fields.avatarUrl !== undefined && fields.avatarUrl.length <= 1000) {
      clean.avatarUrl = fields.avatarUrl;
    }
    await updateDoc(doc(db, 'finorixUsers', uid), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- User Payment Submissions ---

export async function submitPaymentRequest(params: {
  user: User;
  profile: UserProfileData;
  packageId: 'vip3' | 'vip5' | 'vip7';
  packageName: string;
  planDays: number;
  expectedUsd: number;
  expectedBdt: number;
  method: PaymentMethod;
  amountPaid: string;
  transactionId: string;
}): Promise<string> {
  const id = makeDocId('pay');
  const path = `payments/${id}`;
  try {
    await setDoc(doc(db, 'payments', id), {
      id,
      uid: params.user.uid,
      userName: (params.profile.fullName || params.user.displayName || 'Member').slice(0, 100),
      userEmail: (params.user.email || params.profile.email || '').slice(0, 160),
      userMobile: (params.profile.mobile || '').slice(0, 40),
      packageId: params.packageId,
      packageName: params.packageName.slice(0, 80),
      planDays: params.planDays,
      expectedUsd: params.expectedUsd,
      expectedBdt: params.expectedBdt,
      method: params.method,
      amountPaid: params.amountPaid.trim().slice(0, 80),
      transactionId: params.transactionId.trim().slice(0, 120),
      status: 'pending',
      createdAtLabel: formatDateTimeShort(),
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeMyPayments(
  uid: string,
  onData: (items: PaymentRequestDoc[]) => void
): () => void {
  const q = query(collection(db, 'payments'), where('uid', '==', uid), limit(20));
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

// --- License Key Verification ---

export async function verifyLicenseKeyForUser(params: {
  code: string;
  platformId: string;
  uid?: string | null;
}): Promise<{ ok: boolean; reasonBn: string; key?: LicenseKeyDoc }> {
  const normalized = params.code.trim().toUpperCase().replace(/[^A-Z0-9_\-]/g, '');
  if (!normalized || normalized.length < 4) {
    return {
      ok: false,
      reasonBn: 'সঠিক লাইসেন্স কি লিখুন। লাইসেন্স কি নিতে হলে এডমিনকে মেছেজ দিতে হবে।',
    };
  }
  if (!params.uid) {
    return {
      ok: false,
      reasonBn: 'কি যাচাই করতে আগে Google অ্যাকাউন্ট দিয়ে লগইন করুন।',
    };
  }
  try {
    const snap = await getDoc(doc(db, 'licenseKeys', normalized));
    if (!snap.exists()) {
      return {
        ok: false,
        reasonBn: 'লাইসেন্স কি পাওয়া যায়নি। লাইসেন্স কি নিতে হলে এডমিনকে মেছেজ দিতে হবে।',
      };
    }
    const key = snap.data() as LicenseKeyDoc;
    if (!key.active) {
      return {
        ok: false,
        reasonBn: 'এই লাইসেন্স কি বর্তমানে বন্ধ (Disabled) আছে। এডমিনের সাথে যোগাযোগ করুন।',
      };
    }
    if (!key.paymentVerified) {
      return {
        ok: false,
        reasonBn: 'পেমেন্ট ভেরিফিকেশন ছাড়া এই কি সক্রিয় নয়।',
      };
    }
    if (key.ownerUid !== 'ANY' && key.ownerUid !== params.uid) {
      return {
        ok: false,
        reasonBn: 'এই লাইসেন্স কি অন্য অ্যাকাউন্টের জন্য ইস্যু করা হয়েছে।',
      };
    }
    if (key.platformId !== 'ALL' && key.platformId !== params.platformId) {
      return {
        ok: false,
        reasonBn: `এই কি শুধুমাত্র ${key.platformId} প্ল্যাটফর্মের জন্য বৈধ।`,
      };
    }
    const expMs = Date.parse(key.expiresAtIso);
    if (!Number.isNaN(expMs) && expMs < Date.now()) {
      return {
        ok: false,
        reasonBn: 'এই লাইসেন্স কি এর মেয়াদ শেষ হয়ে গেছে। নতুন প্যাকেজ কিনুন।',
      };
    }
    return { ok: true, reasonBn: 'লাইসেন্স কি সফলভাবে যাচাই হয়েছে!', key };
  } catch (error) {
    console.warn('License verify error:', error);
    return {
      ok: false,
      reasonBn: 'লাইসেন্স কি যাচাই করা যায়নি। লাইসেন্স কি নিতে হলে এডমিনকে মেছেজ দিতে হবে।',
    };
  }
}

// --- User Live Support Chat (with Auto-Reply) ---

export function subscribeUserSupportMessages(
  uid: string,
  onData: (msgs: ChatMessage[]) => void
): () => void {
  const q = query(
    collection(db, 'supportThreads', uid, 'messages'),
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
            isSelf: data.senderId === uid && !data.isAutoReply,
          };
        })
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, `supportThreads/${uid}/messages`);
    }
  );
}

export async function sendUserSupportMessage(params: {
  user: User;
  senderName: string;
  text: string;
  attachmentUrl?: string;
  autoReplyEnabled?: boolean;
  autoReplyText?: string;
}): Promise<void> {
  const msgId = makeDocId('msg');
  const nowLabel = formatCurrentTimeLabel();
  const threadRef = doc(db, 'supportThreads', params.user.uid);
  const msgRef = doc(db, 'supportThreads', params.user.uid, 'messages', msgId);
  try {
    const batch = writeBatch(db);
    batch.set(msgRef, {
      id: msgId,
      senderId: params.user.uid,
      senderName: params.senderName.slice(0, 100),
      senderRole: 'member',
      text: params.text.trim().slice(0, 2000),
      ...(params.attachmentUrl ? { attachmentUrl: params.attachmentUrl.slice(0, 480000) } : {}),
      timestamp: nowLabel,
      isAutoReply: false,
      createdAt: serverTimestamp(),
    });
    batch.set(
      threadRef,
      {
        uid: params.user.uid,
        userName: params.senderName.slice(0, 100),
        userEmail: (params.user.email || '').slice(0, 160),
        lastMessage: params.text.trim().slice(0, 380),
        lastSender: 'user',
        status: 'open',
        unreadForAdmin: true,
        updatedAtLabel: nowLabel,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    await batch.commit();

    if (params.autoReplyEnabled && params.autoReplyText?.trim()) {
      const botId = makeDocId('bot');
      await setDoc(doc(db, 'supportThreads', params.user.uid, 'messages', botId), {
        id: botId,
        senderId: 'finorix_auto_reply',
        senderName: 'FiNorIX Auto Reply',
        senderRole: 'support',
        text: params.autoReplyText.trim().slice(0, 1500),
        timestamp: formatCurrentTimeLabel(),
        isAutoReply: true,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `supportThreads/${params.user.uid}`);
  }
}

// --- Community Group Chat ---

export function subscribeGroupMessages(
  currentUid: string | null,
  onData: (msgs: ChatMessage[]) => void
): () => void {
  const q = query(collection(db, 'groupMessages'), orderBy('createdAt', 'asc'), limit(80));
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
            timestamp: data.timestamp,
            likes: data.likes ?? 0,
            isSelf: Boolean(currentUid && data.senderId === currentUid),
          };
        })
      );
    },
    (error) => {
      console.warn('Group chat listener warning:', error.message);
    }
  );
}

export async function postGroupMessage(params: {
  user: User;
  senderName: string;
  senderRole: 'member' | 'vip';
  text: string;
}): Promise<void> {
  const id = makeDocId('grp');
  try {
    await setDoc(doc(db, 'groupMessages', id), {
      id,
      senderId: params.user.uid,
      senderName: params.senderName.slice(0, 100),
      senderRole: params.senderRole,
      text: params.text.trim().slice(0, 1000),
      timestamp: formatCurrentTimeLabel(),
      likes: 0,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `groupMessages/${id}`);
  }
}

export async function toggleGroupMessageLike(id: string, delta: 1 | -1): Promise<void> {
  try {
    await updateDoc(doc(db, 'groupMessages', id), {
      likes: increment(delta),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `groupMessages/${id}`);
  }
}
