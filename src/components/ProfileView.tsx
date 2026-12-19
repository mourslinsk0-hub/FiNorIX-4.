import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Crown,
  Edit3,
  Eye,
  EyeOff,
  Globe,
  ImagePlus,
  KeyRound,
  LogIn,
  Mail,
  Phone,
  ShieldCheck,
  Smartphone,
  User,
  X,
} from 'lucide-react';
import { PlanTier, UserProfileData } from '../types/hub';

interface ProfileViewProps {
  profile: UserProfileData;
  onBack: () => void;
  onUpdateProfile: (next: Partial<UserProfileData>) => void;
  onOpenPlans: () => void;
  onGoogleSignIn: () => void;
}

const PLAN_BADGE: Record<PlanTier, string> = {
  free: 'No Active Plan (Free)',
  vip3: '3 Days VIP Active',
  vip5: '5 Days VIP Active',
  vip7: '7 Days VIP Active',
  pro: 'Pro Signals Active',
  vip: 'VIP Desk Active',
};

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  onBack,
  onUpdateProfile,
  onOpenPlans,
  onGoogleSignIn,
}) => {
  const [editing, setEditing] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [draft, setDraft] = useState({
    fullName: profile.fullName,
    email: profile.email,
    mobile: profile.mobile,
    pin: profile.pin,
    country: profile.country,
  });
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const startEdit = () => {
    setDraft({
      fullName: profile.fullName,
      email: profile.email,
      mobile: profile.mobile,
      pin: profile.pin,
      country: profile.country,
    });
    setEditing(true);
  };

  const saveEdit = () => {
    onUpdateProfile({
      fullName: draft.fullName.trim() || profile.fullName,
      email: draft.email.trim() || profile.email,
      mobile: draft.mobile.trim() || profile.mobile,
      pin: draft.pin.replace(/\D/g, '').slice(0, 4).padEnd(4, '0'),
      country: draft.country.trim() || profile.country,
    });
    setEditing(false);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateProfile({ avatarUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#FFE8D6_0%,#FFF7F0_55%,#FFFFFF_100%)] pb-28 md:pb-12 px-4 pt-4 sm:pt-6">
      <div className="max-w-[540px] mx-auto">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={onBack}
            className="h-10 px-4 rounded-full bg-white hover:bg-[#FFF6EE] border border-[#F0DDD0] text-[#0F172A] text-sm font-bold shadow-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 text-[#FF6A1A]" />
            <span>Hub</span>
          </button>

          <span className="font-display text-base font-bold text-[#0F172A]">My Profile</span>

          {editing ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="h-10 w-10 rounded-full bg-white border border-[#E2E8F0] text-[#64748B] flex items-center justify-center cursor-pointer"
                aria-label="Cancel edit"
              >
                <X className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={saveEdit}
                className="h-10 px-4 rounded-full bg-[#00A86B] hover:bg-[#008F5B] text-white text-sm font-bold shadow-sm inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="h-4 w-4" />
                <span>Save</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={startEdit}
              className="h-10 px-4 rounded-full bg-gradient-to-r from-[#FF7B31] to-[#FF5B14] hover:brightness-105 text-white text-sm font-bold shadow-[0_6px_16px_rgba(255,106,26,0.3)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="h-4 w-4" />
              <span>Edit</span>
            </button>
          )}
        </div>

        {/* Profile White Card (Screenshot 2) */}
        <div className="rounded-[30px] bg-white border border-[#F2E3D7] shadow-[0_18px_46px_rgba(15,23,42,0.08)] p-5 sm:p-7">
          {/* Avatar */}
          <div className="flex flex-col items-center pb-6">
            <div className="relative">
              <div className="h-[112px] w-[112px] rounded-full border-4 border-[#FF6A1A] bg-[#DBEAFE] overflow-hidden flex items-center justify-center shadow-md">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.fullName}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-14 w-14 text-[#1E3A8A]/70" />
                )}
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Change profile photo"
                className="absolute bottom-0 right-0 h-10 w-10 rounded-full bg-[#00A86B] hover:bg-[#008F5B] text-white border-[3px] border-white shadow-md flex items-center justify-center transition-colors cursor-pointer"
              >
                <ImagePlus className="h-4 w-4" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>

            {!profile.isGoogleLinked && (
              <button
                type="button"
                onClick={onGoogleSignIn}
                className="mt-4 h-9 px-4 rounded-full bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#3730A3] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sync with Google Account</span>
              </button>
            )}
          </div>

          {/* Field Rows */}
          <div className="space-y-3">
            <ProfileRow
              icon={<User className="h-5 w-5 text-[#FF6A1A]" />}
              iconBg="bg-[#FFF1E6]"
              label="FULL NAME"
            >
              {editing ? (
                <input
                  type="text"
                  value={draft.fullName}
                  onChange={(e) => setDraft((d) => ({ ...d, fullName: e.target.value }))}
                  className="w-full text-[15px] font-bold text-[#0F172A] bg-[#FFF8F2] border border-[#F0D5BF] rounded-lg px-2.5 py-1 focus:outline-none focus:border-[#FF6A1A]"
                />
              ) : (
                <span className="text-[16px] font-bold text-[#0F172A]">{profile.fullName}</span>
              )}
            </ProfileRow>

            <ProfileRow
              icon={<Mail className="h-5 w-5 text-[#7C3AED]" />}
              iconBg="bg-[#F3E8FF]"
              label="GMAIL / EMAIL"
            >
              {editing && !profile.isGoogleLinked ? (
                <input
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))}
                  className="w-full text-[15px] font-bold text-[#0F172A] bg-[#FFF8F2] border border-[#F0D5BF] rounded-lg px-2.5 py-1 focus:outline-none focus:border-[#FF6A1A]"
                />
              ) : (
                <span className="text-[15px] font-bold text-[#0F172A] break-all">
                  {profile.email}
                </span>
              )}
            </ProfileRow>

            <ProfileRow
              icon={<Phone className="h-5 w-5 text-[#059669]" />}
              iconBg="bg-[#ECFDF5]"
              label="MOBILE NUMBER"
            >
              {editing ? (
                <input
                  type="text"
                  value={draft.mobile}
                  onChange={(e) => setDraft((d) => ({ ...d, mobile: e.target.value }))}
                  className="w-full text-[15px] font-mono-tabular font-bold text-[#0F172A] bg-[#FFF8F2] border border-[#F0D5BF] rounded-lg px-2.5 py-1 focus:outline-none focus:border-[#FF6A1A]"
                />
              ) : (
                <span className="text-[15px] font-mono-tabular font-bold text-[#0F172A]">
                  {profile.mobile}
                </span>
              )}
            </ProfileRow>

            <ProfileRow
              icon={<KeyRound className="h-5 w-5 text-[#D97706]" />}
              iconBg="bg-[#FEF3C7]"
              label="PIN SECURITY"
              rightAction={
                !editing && (
                  <button
                    type="button"
                    onClick={() => setShowPin((s) => !s)}
                    aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                    className="h-8 w-8 rounded-lg text-[#64748B] hover:text-[#0F172A] flex items-center justify-center cursor-pointer"
                  >
                    {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                )
              }
            >
              {editing ? (
                <input
                  type="text"
                  maxLength={4}
                  value={draft.pin}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, pin: e.target.value.replace(/\D/g, '').slice(0, 4) }))
                  }
                  className="w-28 text-[16px] font-mono-tabular font-bold text-[#D97706] bg-[#FFF8F2] border border-[#F0D5BF] rounded-lg px-2.5 py-1 tracking-widest focus:outline-none focus:border-[#FF6A1A]"
                />
              ) : (
                <span className="text-[16px] font-mono-tabular font-bold text-[#D97706] tracking-widest">
                  {showPin ? profile.pin : '••••'}
                </span>
              )}
            </ProfileRow>

            <ProfileRow
              icon={<Globe className="h-5 w-5 text-[#EA580C]" />}
              iconBg="bg-[#FFF1E6]"
              label="COUNTRY"
            >
              {editing ? (
                <input
                  type="text"
                  value={draft.country}
                  onChange={(e) => setDraft((d) => ({ ...d, country: e.target.value }))}
                  className="w-full text-[15px] font-bold text-[#0F172A] bg-[#FFF8F2] border border-[#F0D5BF] rounded-lg px-2.5 py-1 focus:outline-none focus:border-[#FF6A1A]"
                />
              ) : (
                <span className="text-[15px] font-bold text-[#0F172A]">{profile.country}</span>
              )}
            </ProfileRow>

            <ProfileRow
              icon={<ShieldCheck className="h-5 w-5 text-[#059669]" />}
              iconBg="bg-[#ECFDF5]"
              label="ACCOUNT STATUS"
            >
              <span
                className={`inline-flex items-center px-3 py-0.5 rounded-full border text-xs font-extrabold tracking-wider ${
                  profile.status === 'APPROVED'
                    ? 'bg-[#E6FAEE] border-[#86EFAC] text-[#065F46]'
                    : profile.status === 'SUSPENDED'
                      ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]'
                      : 'bg-[#FEF3C7] border-[#FCD34D] text-[#92400E]'
                }`}
              >
                {profile.status}
              </span>
            </ProfileRow>

            <ProfileRow
              icon={<Smartphone className="h-5 w-5 text-[#6D28D9]" />}
              iconBg="bg-[#F3E8FF]"
              label="DEVICE MODEL"
            >
              <span className="text-[15px] font-bold text-[#4338CA]">{profile.deviceModel}</span>
            </ProfileRow>

            <ProfileRow
              icon={<Crown className="h-5 w-5 text-[#D97706]" />}
              iconBg="bg-[#FEF3C7]"
              label="ACTIVE PLAN"
              rightAction={
                <button
                  type="button"
                  onClick={onOpenPlans}
                  className="px-3 py-1.5 rounded-xl bg-[#FFF2E6] hover:bg-[#FFE3CC] text-[#FF6B1A] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {profile.plan === 'free' ? 'Upgrade' : 'Renew'}
                </button>
              }
            >
              <div className="min-w-0">
                <span
                  className={`text-[15px] font-bold ${
                    profile.plan === 'free' ? 'text-[#059669]' : 'text-[#6D28D9]'
                  }`}
                >
                  {PLAN_BADGE[profile.plan] ?? profile.planLabel ?? profile.plan}
                </span>
                {profile.activeKey && (
                  <div className="text-xs font-mono-tabular font-semibold text-[#334155] mt-0.5 truncate">
                    Key: {profile.activeKey}
                  </div>
                )}
                {profile.planExpiresAt && (
                  <div className="text-[11px] text-[#64748B] mt-0.5">
                    Expires: {new Date(profile.planExpiresAt).toLocaleDateString('en-GB')}
                  </div>
                )}
              </div>
            </ProfileRow>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ProfileRowProps {
  icon: React.ReactNode;
  iconBg: string;
  label: string;
  rightAction?: React.ReactNode;
  children: React.ReactNode;
}

const ProfileRow: React.FC<ProfileRowProps> = ({ icon, iconBg, label, rightAction, children }) => (
  <div className="rounded-2xl bg-[#FFFCF9] border border-[#F3E4D7] px-4 py-3.5 flex items-center justify-between gap-3">
    <div className="flex items-center gap-3.5 min-w-0 flex-1">
      <div className={`h-11 w-11 rounded-2xl ${iconBg} flex items-center justify-center shrink-0`}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
          {label}
        </div>
        <div className="mt-0.5 truncate">{children}</div>
      </div>
    </div>
    {rightAction && <div className="shrink-0">{rightAction}</div>}
  </div>
);
