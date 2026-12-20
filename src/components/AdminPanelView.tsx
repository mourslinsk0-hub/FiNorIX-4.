import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Bell,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Film,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Plus,
  Power,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import {
  AppSettingsDoc,
  LicenseKeyDoc,
  PaymentRequestDoc,
  SupportThreadDoc,
  UserProfileData,
  VideosConfigDoc,
} from '../types/hub';
import { TRADING_PLATFORMS, generateLicenseKeyCode } from '../data/platforms';
import {
  adminApprovePayment,
  adminCreateLicenseKey,
  adminDeleteLicenseKey,
  adminRejectPayment,
  adminToggleLicenseKey,
  adminUpdateUserAccount,
  subscribeAllLicenseKeys,
  subscribeAllPayments,
  subscribeAllSupportThreads,
  subscribeAllUsers,
} from '../lib/adminFirestore';
import {
  AuditLogTab,
  NoticeSettingsTab,
  PackagesPaymentSettingsTab,
  SupportInboxTab,
  VideosManagerTab,
} from './AdminSettingsTabs';

export type AdminTabId =
  | 'overview'
  | 'users'
  | 'payments'
  | 'keys'
  | 'packages'
  | 'notice'
  | 'videos'
  | 'support'
  | 'audit';

interface AdminPanelViewProps {
  adminUser: User;
  settings: AppSettingsDoc;
  videos: VideosConfigDoc;
  initialTab?: AdminTabId;
  onLogout: () => void;
  onToast: (msg: string) => void;
}

const NAV_ITEMS: Array<{ id: AdminTabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'keys', label: 'Secret Keys', icon: KeyRound },
  { id: 'packages', label: 'Packages', icon: Settings },
  { id: 'notice', label: 'Notice & Auto-Reply', icon: Bell },
  { id: 'videos', label: '2 Videos Upload', icon: Film },
  { id: 'support', label: 'Support Inbox', icon: MessageSquare },
  { id: 'audit', label: 'Audit Log', icon: History },
];

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  adminUser,
  settings,
  videos,
  initialTab = 'overview',
  onLogout,
  onToast,
}) => {
  const [tab, setTab] = useState<AdminTabId>(initialTab);
  const [users, setUsers] = useState<UserProfileData[]>([]);
  const [payments, setPayments] = useState<PaymentRequestDoc[]>([]);
  const [keys, setKeys] = useState<LicenseKeyDoc[]>([]);
  const [threads, setThreads] = useState<SupportThreadDoc[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'SUSPENDED'>('ALL');
  const [payFilter, setPayFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [copied, setCopied] = useState<string | null>(null);

  // Create key form state
  const [newKeyCode, setNewKeyCode] = useState('');
  const [newKeyPlatform, setNewKeyPlatform] = useState('ALL');
  const [newKeyOwner, setNewKeyOwner] = useState('ANY');
  const [newKeyDays, setNewKeyDays] = useState(5);
  const [newKeyNote, setNewKeyNote] = useState('');
  const [newKeyVerified, setNewKeyVerified] = useState(true);

  useEffect(() => {
    const u1 = subscribeAllUsers(setUsers);
    const u2 = subscribeAllPayments(setPayments);
    const u3 = subscribeAllLicenseKeys(setKeys);
    const u4 = subscribeAllSupportThreads(setThreads);
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, []);

  const kpis = useMemo(() => {
    const activeVip = users.filter((u) => u.plan !== 'free' && u.status === 'APPROVED').length;
    const pendingPayments = payments.filter((p) => p.status === 'pending').length;
    const activeKeys = keys.filter((k) => k.active).length;
    const openTickets = threads.filter((t) => t.status === 'open').length;
    return {
      totalUsers: users.length,
      activeVip,
      pendingPayments,
      totalKeys: keys.length,
      activeKeys,
      openTickets,
    };
  }, [users, payments, keys, threads]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      const matchesStatus = statusFilter === 'ALL' || u.status === statusFilter;
      const matchesText =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.mobile || '').toLowerCase().includes(q) ||
        (u.uid || '').toLowerCase().includes(q);
      return matchesStatus && matchesText;
    });
  }, [users, userSearch, statusFilter]);

  const filteredPayments = useMemo(
    () => payments.filter((p) => payFilter === 'all' || p.status === payFilter),
    [payments, payFilter]
  );

  const copyText = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(id);
      window.setTimeout(() => setCopied((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // ignore
    }
  };

  const handleApprovePay = async (payment: PaymentRequestDoc) => {
    try {
      const code = await adminApprovePayment({ payment, admin: adminUser });
      onToast(`Approved! Key ${code} activated & synced live.`);
    } catch {
      onToast('Payment approval failed');
    }
  };

  const handleRejectPay = async (payment: PaymentRequestDoc) => {
    try {
      await adminRejectPayment({
        payment,
        admin: adminUser,
        adminNote: 'Transaction ID could not be verified. Please contact support.',
      });
      onToast('Payment marked rejected');
    } catch {
      onToast('Could not reject payment');
    }
  };

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const code = await adminCreateLicenseKey({
        code: newKeyCode || undefined,
        platformId: newKeyPlatform,
        ownerUid: newKeyOwner || 'ANY',
        planDays: Math.max(1, Number(newKeyDays) || 5),
        note: newKeyNote,
        paymentVerified: newKeyVerified,
        admin: adminUser,
      });
      setNewKeyCode('');
      setNewKeyNote('');
      onToast(`Secret key created: ${code}`);
    } catch {
      onToast('Failed to create key (check key format)');
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF7F0] text-[#0F172A] pb-12">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#F1E2D6] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-[#0F172A] text-[#FF8A47] flex items-center justify-center shrink-0">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-base sm:text-lg font-bold text-[#0F172A] leading-tight truncate">
              FiNorIX 4.0 Admin Panel
            </h1>
            <div className="text-[11px] font-medium text-[#64748B] truncate">
              Standalone Control Center
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <PWAInstallButton
            variant="compact"
            label="Install App"
            appTitle="FiNorIX 4.0 Admin"
          />
          <span className="hidden md:inline text-xs font-medium text-[#64748B] truncate">
            {adminUser.email}
          </span>
          <button
            type="button"
            onClick={onLogout}
            className="h-9 px-3.5 rounded-full bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5">
        {/* Scrollable horizontal tabs on mobile, clean bar on desktop */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`h-10 px-4 rounded-xl text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FF6B1A] text-white shadow-sm'
                    : 'bg-white border border-[#EFE1D4] text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
                {item.id === 'payments' && kpis.pendingPayments > 0 && (
                  <span
                    className={`ml-0.5 text-[11px] font-mono-tabular ${
                      active ? 'text-white' : 'text-[#DC2626]'
                    }`}
                  >
                    ({kpis.pendingPayments})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* 1. OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4">
              {[
                { label: 'Total Users', value: kpis.totalUsers, color: 'text-[#0F172A]' },
                { label: 'Active VIP', value: kpis.activeVip, color: 'text-[#059669]' },
                { label: 'Pending Payments', value: kpis.pendingPayments, color: 'text-[#D97706]' },
                { label: 'Created Keys', value: `${kpis.activeKeys}/${kpis.totalKeys}`, color: 'text-[#7C3AED]' },
                { label: 'Open Tickets', value: kpis.openTickets, color: 'text-[#FF6B1A]' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-[22px] bg-white border border-[#F1E2D6] p-4 sm:p-5"
                >
                  <div className="text-xs font-semibold text-[#64748B]">{stat.label}</div>
                  <div className={`font-display text-2xl sm:text-3xl font-bold mt-1.5 tabular-nums ${stat.color}`}>
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="rounded-[24px] bg-white border border-[#F1E2D6] p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-display text-base font-bold text-[#0F172A]">
                    Pending Verification Queue
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('payments')}
                    className="text-xs font-bold text-[#FF6B1A] cursor-pointer"
                  >
                    View all
                  </button>
                </div>
                {payments.filter((p) => p.status === 'pending').slice(0, 4).length === 0 ? (
                  <p className="text-sm text-[#64748B] py-4">No pending payments right now.</p>
                ) : (
                  <div className="space-y-3">
                    {payments
                      .filter((p) => p.status === 'pending')
                      .slice(0, 4)
                      .map((p) => (
                        <div
                          key={p.id}
                          className="rounded-2xl bg-[#FFFBF7] border border-[#EFE1D4] p-3.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#0F172A] truncate">
                              {p.userName} · {p.packageName}
                            </div>
                            <div className="text-xs text-[#64748B] font-mono-tabular truncate">
                              {p.method.toUpperCase()} · {p.amountPaid} · TxID: {p.transactionId}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleApprovePay(p)}
                            className="h-8 px-3 rounded-lg bg-[#00A86B] text-white text-xs font-bold shrink-0 cursor-pointer"
                          >
                            Approve
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div className="rounded-[24px] bg-white border border-[#F1E2D6] p-5">
                <h2 className="font-display text-base font-bold text-[#0F172A] mb-3">
                  Quick Admin Actions
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTab('keys')}
                    className="h-12 rounded-2xl bg-[#FFF2E6] hover:bg-[#FFE3CC] text-[#C2410C] text-xs font-bold cursor-pointer"
                  >
                    + Create Secret Key
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('videos')}
                    className="h-12 rounded-2xl bg-[#F3E8FF] hover:bg-[#E9D5FF] text-[#6D28D9] text-xs font-bold cursor-pointer"
                  >
                    Upload 2 Guide Videos
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('packages')}
                    className="h-12 rounded-2xl bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#065F46] text-xs font-bold cursor-pointer"
                  >
                    bKash / Nagad / Binance
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('support')}
                    className="h-12 rounded-2xl bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1E40AF] text-xs font-bold cursor-pointer"
                  >
                    Open Support Inbox
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. USER MANAGEMENT */}
        {tab === 'users' && (
          <div className="rounded-[24px] bg-white border border-[#F1E2D6] overflow-hidden">
            <div className="p-4 border-b border-[#EFE1D4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name, email, mobile..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#E5D5C7] bg-[#FFFCFA] text-sm focus:outline-none focus:border-[#FF6B1A]"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto">
                {(['ALL', 'PENDING', 'APPROVED', 'SUSPENDED'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStatusFilter(s)}
                    className={`h-8 px-3 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                      statusFilter === s
                        ? 'bg-[#0F172A] text-white'
                        : 'bg-[#FFF6EE] text-[#475569]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FFF8F2] text-[#64748B] font-bold">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Device / Country</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Plan / Active Key</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5EAE0]">
                  {filteredUsers.map((u) => (
                    <tr key={u.uid} className="hover:bg-[#FFFCFA]">
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#0F172A]">{u.fullName}</div>
                        <div className="text-[#64748B]">{u.email}</div>
                        {u.mobile && <div className="font-mono-tabular text-[#64748B]">{u.mobile}</div>}
                      </td>
                      <td className="px-4 py-3 text-[#475569]">
                        <div>{u.deviceModel}</div>
                        <div className="text-[#94A3B8]">{u.country}</div>
                      </td>
                      <td className="px-4 py-3 font-bold">
                        <span
                          className={
                            u.status === 'APPROVED'
                              ? 'text-[#059669]'
                              : u.status === 'SUSPENDED'
                                ? 'text-[#DC2626]'
                                : 'text-[#D97706]'
                          }
                        >
                          {u.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#0F172A] uppercase">{u.plan}</div>
                        {u.activeKey && (
                          <div className="font-mono-tabular text-[11px] text-[#64748B]">
                            {u.activeKey}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              u.uid &&
                              void adminUpdateUserAccount({
                                uid: u.uid,
                                userEmail: u.email,
                                updates: { status: 'APPROVED' },
                                admin: adminUser,
                                logAction: 'USER_APPROVED',
                                logDetails: 'Account approved manually',
                              }).then(() => onToast('User approved'))
                            }
                            className="h-7 px-2.5 rounded-lg bg-[#E6FAEE] text-[#065F46] font-bold cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              u.uid &&
                              void adminUpdateUserAccount({
                                uid: u.uid,
                                userEmail: u.email,
                                updates: { status: 'SUSPENDED' },
                                admin: adminUser,
                                logAction: 'USER_SUSPENDED',
                                logDetails: 'Account suspended manually',
                              }).then(() => onToast('User suspended'))
                            }
                            className="h-7 px-2.5 rounded-lg bg-[#FEF2F2] text-[#B91C1C] font-bold cursor-pointer"
                          >
                            Suspend
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!u.uid) return;
                              const exp = new Date(Date.now() + 7 * 86400_000).toISOString();
                              void adminUpdateUserAccount({
                                uid: u.uid,
                                userEmail: u.email,
                                updates: {
                                  status: 'APPROVED',
                                  plan: 'vip7',
                                  planLabel: '7 Days VIP (Manual)',
                                  planExpiresAt: exp,
                                },
                                admin: adminUser,
                                logAction: 'VIP_GRANTED',
                                logDetails: 'Manually granted 7 Days VIP',
                              }).then(() => onToast('7 Days VIP granted!'));
                            }}
                            className="h-7 px-2.5 rounded-lg bg-[#FFF2E6] text-[#C2410C] font-bold cursor-pointer"
                          >
                            +7d VIP
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-[#64748B]">
                        No users found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. PAYMENT VERIFICATION QUEUE */}
        {tab === 'payments' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              {(['pending', 'approved', 'rejected', 'all'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setPayFilter(f)}
                  className={`h-9 px-4 rounded-xl text-xs font-bold capitalize cursor-pointer ${
                    payFilter === f
                      ? 'bg-[#0F172A] text-white'
                      : 'bg-white border border-[#EFE1D4] text-[#475569]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {filteredPayments.length === 0 ? (
              <div className="rounded-[24px] bg-white border border-[#F1E2D6] p-8 text-center text-sm text-[#64748B]">
                No payments in this queue.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredPayments.map((pay) => (
                  <div
                    key={pay.id}
                    className="rounded-[24px] bg-white border border-[#F1E2D6] p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display text-base font-bold text-[#0F172A]">
                          {pay.userName}
                        </div>
                        <div className="text-xs text-[#64748B]">{pay.userEmail}</div>
                      </div>
                      <span
                        className={`text-xs font-extrabold uppercase ${
                          pay.status === 'approved'
                            ? 'text-[#059669]'
                            : pay.status === 'rejected'
                              ? 'text-[#DC2626]'
                              : 'text-[#D97706]'
                        }`}
                      >
                        {pay.status}
                      </span>
                    </div>

                    <div className="rounded-2xl bg-[#FFFBF7] border border-[#EFE1D4] p-3 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-[#64748B]">Package</span>
                        <span className="font-bold text-[#0F172A]">
                          {pay.packageName} ({pay.expectedUsd} USD / {pay.expectedBdt} BDT)
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#64748B]">Method</span>
                        <span className="font-bold uppercase text-[#C2410C]">{pay.method}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#64748B]">Amount Paid</span>
                        <span className="font-mono-tabular font-bold text-[#0F172A]">{pay.amountPaid}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#64748B]">TxID / Hash</span>
                        <span className="font-mono-tabular font-bold text-[#0F172A] truncate">
                          {pay.transactionId}
                        </span>
                      </div>
                      {pay.issuedKey && (
                        <div className="flex justify-between pt-1 border-t border-[#EFE1D4]">
                          <span className="text-[#065F46] font-bold">Issued Key</span>
                          <span className="font-mono-tabular font-bold text-[#065F46]">
                            {pay.issuedKey}
                          </span>
                        </div>
                      )}
                    </div>

                    {pay.status === 'pending' && (
                      <div className="grid grid-cols-2 gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => void handleApprovePay(pay)}
                          className="h-10 rounded-xl bg-[#00A86B] hover:bg-[#008F5B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Approve & Issue Key</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRejectPay(pay)}
                          className="h-10 rounded-xl bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#B91C1C] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <XCircle className="h-4 w-4" />
                          <span>Reject</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 4. SECRET KEY & PLATFORM MANAGER */}
        {tab === 'keys' && (
          <div className="space-y-5">
            <form
              onSubmit={(e) => void handleCreateKey(e)}
              className="rounded-[24px] bg-white border border-[#F1E2D6] p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-[#0F172A]">
                  Create New Secret Access Key
                </h3>
                <button
                  type="button"
                  onClick={() => setNewKeyCode(generateLicenseKeyCode())}
                  className="text-xs font-bold text-[#FF6B1A] hover:underline cursor-pointer"
                >
                  Auto-generate
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  value={newKeyCode}
                  onChange={(e) => setNewKeyCode(e.target.value.toUpperCase())}
                  placeholder="FNX-XXXX-XXXX (or blank)"
                  className="h-11 px-3.5 rounded-xl border border-[#E5D5C7] bg-[#FFFCFA] font-mono-tabular text-sm"
                />
                <select
                  value={newKeyPlatform}
                  onChange={(e) => setNewKeyPlatform(e.target.value)}
                  className="h-11 px-3 rounded-xl border border-[#E5D5C7] bg-[#FFFCFA] text-sm font-medium"
                >
                  <option value="ALL">All Platforms</option>
                  {TRADING_PLATFORMS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={newKeyDays}
                  onChange={(e) => setNewKeyDays(Number(e.target.value))}
                  placeholder="Expiry Days"
                  className="h-11 px-3.5 rounded-xl border border-[#E5D5C7] bg-[#FFFCFA] font-mono-tabular text-sm"
                />
                <input
                  type="text"
                  value={newKeyOwner}
                  onChange={(e) => setNewKeyOwner(e.target.value)}
                  placeholder="Owner UID or ANY"
                  className="h-11 px-3.5 rounded-xl border border-[#E5D5C7] bg-[#FFFCFA] text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newKeyVerified}
                    onChange={(e) => setNewKeyVerified(e.target.checked)}
                    className="h-4 w-4 accent-[#00A86B]"
                  />
                  <span>Payment Verified (Activate immediately)</span>
                </label>

                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-[#FF6B1A] hover:bg-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Key</span>
                </button>
              </div>
            </form>

            <div className="rounded-[24px] bg-white border border-[#F1E2D6] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FFF8F2] text-[#64748B] font-bold">
                  <tr>
                    <th className="px-4 py-3">Key Code</th>
                    <th className="px-4 py-3">Platform</th>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3">Expiry</th>
                    <th className="px-4 py-3">State</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5EAE0]">
                  {keys.map((k) => (
                    <tr key={k.code} className="hover:bg-[#FFFCFA]">
                      <td className="px-4 py-3 font-mono-tabular font-bold text-[#0F172A] whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          {k.code}
                          <button
                            type="button"
                            onClick={() => void copyText(k.code, k.code)}
                            className="text-[#94A3B8] hover:text-[#FF6B1A] cursor-pointer"
                            aria-label="Copy key"
                          >
                            {copied === k.code ? (
                              <Check className="h-3.5 w-3.5 text-[#059669]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[#334155] whitespace-nowrap">{k.platformId}</td>
                      <td className="px-4 py-3 text-[#64748B] truncate max-w-[160px]">
                        {k.ownerEmail || k.ownerUid}
                      </td>
                      <td className="px-4 py-3 font-mono-tabular text-[#475569] whitespace-nowrap">
                        {new Date(k.expiresAtIso).toLocaleDateString('en-GB')}
                      </td>
                      <td className="px-4 py-3 font-bold whitespace-nowrap">
                        <span className={k.active ? 'text-[#059669]' : 'text-[#DC2626]'}>
                          {k.active ? 'ACTIVE' : 'DISABLED'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              void adminToggleLicenseKey(k.code, !k.active, adminUser).then(() =>
                                onToast(`${k.code} ${!k.active ? 'enabled' : 'disabled'}`)
                              )
                            }
                            className="h-7 px-2.5 rounded-lg bg-[#FFF2E6] text-[#C2410C] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Power className="h-3 w-3" />
                            <span>{k.active ? 'Disable' : 'Enable'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void adminDeleteLicenseKey(k.code, adminUser).then(() =>
                                onToast(`${k.code} deleted`)
                              )
                            }
                            className="h-7 w-7 rounded-lg bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center cursor-pointer"
                            aria-label="Delete key"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {keys.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-[#64748B]">
                        No keys created yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 5. PACKAGES & PAYMENT SETTINGS */}
        {tab === 'packages' && (
          <PackagesPaymentSettingsTab
            settings={settings}
            adminUser={adminUser}
            onToast={onToast}
          />
        )}

        {/* 6. NOTICE & AUTO-REPLY */}
        {tab === 'notice' && (
          <NoticeSettingsTab settings={settings} adminUser={adminUser} onToast={onToast} />
        )}

        {/* 7. 2 VIDEO UPLOAD SLOTS */}
        {tab === 'videos' && (
          <VideosManagerTab videos={videos} adminUser={adminUser} onToast={onToast} />
        )}

        {/* 8. LIVE SUPPORT INBOX */}
        {tab === 'support' && (
          <SupportInboxTab threads={threads} adminUser={adminUser} onToast={onToast} />
        )}

        {/* 9. AUDIT LOG */}
        {tab === 'audit' && <AuditLogTab />}
      </div>
    </div>
  );
};
