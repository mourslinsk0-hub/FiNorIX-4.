import React from 'react';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Crown,
  Headphones,
  LockOpen,
  LogIn,
  Menu,
  MessageCircle,
  Send,
  ShieldAlert,
  User,
} from 'lucide-react';
import {
  AppSettingsDoc,
  HubRoute,
  TradingPlatform,
  UserProfileData,
  VideosConfigDoc,
} from '../types/hub';
import { TRADING_PLATFORMS } from '../data/platforms';
import { PlatformBrandLogo } from './PlatformBrandLogo';
import { VideoShowcase } from './VideoShowcase';

interface HubDashboardProps {
  profile: UserProfileData;
  settings: AppSettingsDoc;
  videos: VideosConfigDoc;
  unlockedIds: string[];
  onlineCount: number;
  onOpenMenu: () => void;
  onNavigate: (route: HubRoute) => void;
  onSelectPlatform: (platform: TradingPlatform) => void;
  onOpenAnnouncement: () => void;
  onOpenNotice: () => void;
  onOpenPlans: () => void;
  onGoogleSignIn: () => void;
  onLogout: () => void;
}

function getPlanDisplay(profile: UserProfileData): string {
  if (profile.plan === 'free') return 'Free Member';
  if (profile.plan === 'vip3') return 'VIP · 3 Days';
  if (profile.plan === 'vip5') return 'VIP · 5 Days';
  if (profile.plan === 'vip7') return 'VIP · 7 Days';
  return profile.planLabel || 'VIP Member';
}

export const HubDashboard: React.FC<HubDashboardProps> = ({
  profile,
  settings,
  videos,
  unlockedIds,
  onlineCount,
  onOpenMenu,
  onNavigate,
  onSelectPlatform,
  onOpenAnnouncement,
  onOpenNotice,
  onOpenPlans,
  onGoogleSignIn,
  onLogout,
}) => {
  const planBadgeText = getPlanDisplay(profile);

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top_left,#FFE8D6_0%,#FFF6EE_42%,#FFFFFF_78%)] text-[#0F172A] pb-28 md:pb-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6">
        {/* Top Header Bar */}
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Open FiNorIX menu"
              className="h-12 w-12 rounded-full bg-gradient-to-br from-[#FF843B] to-[#FF5B16] text-white shadow-[0_8px_20px_rgba(255,107,26,0.34)] flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer"
            >
              <Menu className="h-5 w-5 stroke-[2.4]" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="flex items-center gap-2.5 bg-white/95 hover:bg-white rounded-full pl-1.5 pr-4 py-1.5 shadow-[0_8px_24px_rgba(15,23,42,0.06)] border border-[#F3E5D9] min-w-0 max-w-[230px] sm:max-w-[280px] transition-colors cursor-pointer"
            >
              <div className="h-10 w-10 rounded-full border-2 border-[#FF6B1A] bg-[#DBEAFE] overflow-hidden flex items-center justify-center shrink-0">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.fullName}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="font-display text-sm font-bold text-[#1E3A8A]">
                    {profile.fullName
                      .split(' ')
                      .map((p) => p[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </span>
                )}
              </div>
              <div className="text-left min-w-0">
                <div className="flex items-center gap-1">
                  <span className="text-[13px] font-bold text-[#0F172A] truncate uppercase tracking-tight">
                    {profile.fullName}
                  </span>
                  {profile.status === 'APPROVED' && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A] shrink-0" />
                  )}
                </div>
                <div className="text-[11px] font-semibold text-[#64748B] truncate">
                  {planBadgeText}
                </div>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <nav className="hidden lg:flex items-center gap-5 mr-2 text-sm font-semibold text-[#475569]">
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="hover:text-[#FF6B1A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Profile
              </button>
              <button
                type="button"
                onClick={() => onNavigate('group')}
                className="hover:text-[#FF6B1A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Group Chat
              </button>
              <button
                type="button"
                onClick={() => onNavigate('support')}
                className="hover:text-[#FF6B1A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Support
              </button>
              <button
                type="button"
                onClick={onOpenPlans}
                className="hover:text-[#FF6B1A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                VIP Plans
              </button>
            </nav>

            <button
              type="button"
              onClick={onOpenAnnouncement}
              aria-label="Official Announcement"
              className="h-10 w-10 rounded-full bg-white hover:bg-[#FFF4EB] border border-[#F1E2D6] text-[#F59E0B] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
            >
              <Bell className="h-4 w-4" />
            </button>

            {profile.isGoogleLinked ? (
              <button
                type="button"
                onClick={onLogout}
                className="h-10 px-4 rounded-full bg-white hover:bg-[#FFF1F2] border border-[#F2E0E0] text-[#DC2626] text-xs font-extrabold tracking-wider shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                LOGOUT
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoogleSignIn}
                className="h-10 px-3.5 sm:px-4 rounded-full bg-white hover:bg-[#FFF4EB] border border-[#F2E0D4] text-[#DC2626] text-xs font-extrabold tracking-wide shadow-sm flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>SIGN IN</span>
              </button>
            )}
          </div>
        </header>

        {/* Hero Heading Row */}
        <section className="mt-6 sm:mt-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-bold tracking-widest text-[#FF6B1A] uppercase mb-1">
              FiNorIX 4.0
            </div>
            <h1 className="font-display text-[36px] sm:text-[44px] font-bold tracking-tight leading-[1.05] text-[#0F172A]">
              Trading Hub
            </h1>
            <p className="mt-2 text-[15px] text-[#526174] max-w-md leading-relaxed">
              প্ল্যাটফর্ম নির্বাচন করে সিক্রেট অ্যাক্সেস কি যাচাই ও ট্রেডিং টুল দেখুন।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#E7ECEF] shadow-[0_6px_18px_rgba(15,23,42,0.05)]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#00A86B]" aria-hidden="true" />
              <span className="text-sm font-bold text-[#0F172A] tabular-nums">
                {onlineCount} Online
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenPlans}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FF6B1A] hover:bg-[#EA580C] text-white text-xs font-bold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Crown className="h-3.5 w-3.5" />
              <span>VIP Plans</span>
            </button>

            <button
              type="button"
              onClick={onOpenNotice}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FFF2E6] hover:bg-[#FFE6D0] text-[#C2410C] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Notice</span>
            </button>
          </div>
        </section>

        {/* Suspended Alert */}
        {profile.status === 'SUSPENDED' && (
          <div className="mt-5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-4 text-sm font-semibold text-[#B91C1C]">
            আপনার অ্যাকাউন্টটি সাময়িকভাবে স্থগিত (Suspended) করা হয়েছে। অনুগ্রহ করে অ্যাডমিনের সাথে যোগাযোগ করুন।
          </div>
        )}

        {/* 8-Platform Colorful Grid */}
        <section className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-5">
          {TRADING_PLATFORMS.map((platform) => {
            const isUnlocked = unlockedIds.includes(platform.id);
            return (
              <button
                key={platform.id}
                type="button"
                onClick={() => onSelectPlatform(platform)}
                style={{ boxShadow: `0 12px 26px ${platform.shadowColor}` }}
                className={`group rounded-[26px] bg-gradient-to-br ${platform.cardGradient} p-3.5 sm:p-4 text-left flex flex-col justify-between gap-3 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-display text-[17px] sm:text-[18px] font-bold text-white leading-tight">
                    {platform.name}
                  </span>
                  {isUnlocked && (
                    <span
                      title="Unlocked"
                      className="h-6 w-6 rounded-full bg-white/25 text-white flex items-center justify-center shrink-0"
                    >
                      <LockOpen className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>

                <PlatformBrandLogo platformId={platform.id} />

                <div className="hidden sm:flex items-center justify-between text-[11px] font-semibold text-white/90 pt-0.5">
                  <span className="truncate">{platform.tagline}</span>
                  <span className="shrink-0 ml-2 font-mono-tabular">{platform.payoutLabel}</span>
                </div>
              </button>
            );
          })}
        </section>

        {/* 2 Guide Videos Section */}
        <VideoShowcase videos={videos} />

        {/* Join Community Group Chat Full-Width Orange Banner */}
        <div className="mt-6">
          <button
            type="button"
            onClick={() => onNavigate('group')}
            className="w-full h-[58px] px-6 rounded-[20px] bg-gradient-to-r from-[#FF7B31] to-[#FF5B14] hover:brightness-105 text-white font-display text-[16px] sm:text-[17px] font-bold shadow-[0_12px_28px_rgba(255,107,26,0.3)] flex items-center justify-between transition-all active:scale-[0.99] cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <MessageCircle className="h-5 w-5" />
              <span>Join Community Group Chat</span>
            </span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>

        {/* FiNorIX Portal Card */}
        <section className="mt-6 rounded-[28px] bg-[#FFF4EB] border border-[#F2E0D2] p-5 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#EDD8C7]">
            <div>
              <h2 className="font-display text-[22px] sm:text-[24px] font-bold tracking-tight text-[#0F172A]">
                FiNorIX <span className="text-[#FF6B1A]">4.0 Portal</span>
              </h2>
              <p className="text-sm text-[#64748B] mt-0.5">
                স্মার্ট ড্যাশবোর্ড, সাপোর্ট ও ভিআইপি মেম্বারশিপ
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenPlans}
              className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-[#FFF9F4] border border-[#F0D6C1] text-[#FF6B1A] text-sm font-bold shadow-sm transition-colors cursor-pointer"
            >
              <Crown className="h-4 w-4" />
              <span>{planBadgeText}</span>
            </button>
          </div>

          <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="h-12 px-4 rounded-2xl bg-white hover:bg-[#FFFBF8] border border-[#F1E4DA] text-[#0F172A] text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <User className="h-4 w-4 text-[#2563EB]" />
              <span>Profile</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('support')}
              className="h-12 px-4 rounded-2xl bg-white hover:bg-[#FFFBF8] border border-[#F1E4DA] text-[#0F172A] text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Headphones className="h-4 w-4 text-[#0F172A]" />
              <span>Live Support</span>
            </button>

            <a
              href={settings.notice.telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-12 px-4 rounded-2xl bg-white hover:bg-[#FFFBF8] border border-[#F1E4DA] text-[#0F172A] text-sm font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <Send className="h-4 w-4 text-[#0095D9]" />
              <span>Telegram</span>
            </a>

            <a
              href={settings.notice.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-12 px-4 rounded-2xl bg-white hover:bg-[#FFFBF8] border border-[#F1E4DA] text-[#0F172A] text-sm font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="h-4 w-4 text-[#00A86B]" />
              <span>WhatsApp</span>
            </a>
          </div>

          <div className="mt-5 rounded-2xl bg-white border border-[#F0DDD0] p-4 text-[13px] leading-relaxed text-[#475569]">
            <strong className="text-[#0F172A]">ঝুঁকি সতর্কবার্তা:</strong>{' '}
            {settings.notice.riskWarningBn}
          </div>

          <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#64748B]">
            <span>© 2026 FiNorIX 4.0. All rights reserved.</span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={onOpenAnnouncement}
                className="hover:text-[#FF6B1A] font-medium transition-colors cursor-pointer"
              >
                Support: {settings.notice.phoneDisplay}
              </button>
              <span className="font-semibold text-[#334155]">Live Sync Active</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
