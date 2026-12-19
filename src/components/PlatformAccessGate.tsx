import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Crown,
  Eye,
  EyeOff,
  Headphones,
  Lock,
  MessageCircle,
  Play,
  Send,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { AppSettingsDoc, TradingPlatform, VideosConfigDoc } from '../types/hub';
import { buildWhatsappLink } from '../data/platforms';
import { TRADING_PAIRS } from '../data/pairs';
import { useMarketStream } from '../hooks/useMarketStream';
import { PlatformBrandLogo } from './PlatformBrandLogo';
import { MiniLiveCandles } from './MiniLiveCandles';
import { VideoShowcase } from './VideoShowcase';

interface PlatformAccessGateProps {
  platform: TradingPlatform;
  settings: AppSettingsDoc;
  videos: VideosConfigDoc;
  alreadyUnlocked: boolean;
  userActiveKey?: string;
  onBack: () => void;
  onVerifyKey: (platformId: string, keyCode: string) => Promise<{ ok: boolean; reasonBn: string }>;
  onOpenPlans: () => void;
  onOpenSupport: () => void;
}

export const PlatformAccessGate: React.FC<PlatformAccessGateProps> = ({
  platform,
  settings,
  videos,
  alreadyUnlocked,
  userActiveKey,
  onBack,
  onVerifyKey,
  onOpenPlans,
  onOpenSupport,
}) => {
  const [secretKey, setSecretKey] = useState(userActiveKey || '');
  const [showKey, setShowKey] = useState(false);
  const [checking, setChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const previewPair = useMemo(
    () => TRADING_PAIRS.find((p) => p.id === platform.defaultPairId) ?? TRADING_PAIRS[0],
    [platform.defaultPairId]
  );

  // Only stream live candles when unlocked; otherwise keep chart paused/locked
  const { candles, source } = useMarketStream({
    pair: previewPair,
    timeframe: '1m',
    intervalSec: 60,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = secretKey.trim().toUpperCase();
    if (!cleaned) {
      setErrorMsg('লাইসেন্স কি নিতে হলে এডমিনকে মেছেজ দিতে হবে।');
      return;
    }
    setChecking(true);
    setErrorMsg(null);
    const result = await onVerifyKey(platform.id, cleaned);
    setChecking(false);
    if (!result.ok) {
      setErrorMsg(result.reasonBn);
    }
  };

  const waLink = buildWhatsappLink(
    settings.notice.whatsappUrl,
    `Hello FiNorIX 4.0 Admin, I need a license key for ${platform.name}.`
  );

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#FFE8D6_0%,#FFF7F0_48%,#0F1722_48.1%)] flex flex-col">
      {/* Top Bar */}
      <div className="w-full max-w-4xl mx-auto px-4 pt-5 pb-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="h-10 px-4 rounded-full bg-white hover:bg-[#FFF6EE] border border-[#F0DDD0] text-[#FF6B1A] text-sm font-bold shadow-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Dashboard</span>
        </button>

        <div className="px-4 py-1.5 rounded-full bg-white border border-[#D8F3E5] text-[#059669] text-xs font-bold shadow-sm inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Key Verification</span>
        </div>
      </div>

      {/* Main White Verification Card */}
      <div className="w-full max-w-[460px] mx-auto px-4 flex-1 flex flex-col">
        <div className="rounded-[28px] bg-white shadow-[0_20px_50px_rgba(15,23,42,0.12)] overflow-hidden border border-[#F1E2D6]">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#FF7A2F] via-[#FF5A14] to-[#7B2FF7]" />

          <div className="p-6 sm:p-7">
            <div className="flex flex-col items-center text-center">
              <span className="text-[11px] font-extrabold tracking-widest text-[#FF6B1A] uppercase">
                Platform Access
              </span>
              <h1 className="mt-2 font-display text-[28px] font-bold text-[#0F172A] tracking-tight uppercase">
                {platform.name}
              </h1>

              <div className="mt-4 w-full max-w-[240px]">
                <PlatformBrandLogo platformId={platform.id} compact />
              </div>
            </div>

            {/* Telegram & WhatsApp Buttons */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <a
                href={settings.notice.telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-11 rounded-full bg-[#0095D9] hover:bg-[#0082BF] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <Send className="h-4 w-4" />
                <span>Telegram</span>
              </a>

              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="h-11 rounded-full bg-[#00A86B] hover:bg-[#008F5B] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp</span>
              </a>
            </div>

            <p className="mt-5 text-center text-[13.5px] font-medium text-[#475569]">
              সিক্রেট অ্যাক্সেস কি বসিয়ে প্ল্যাটফর্ম ও চার্ট আনলক করুন।
            </p>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="secret-access-key"
                    className="text-[11px] font-extrabold tracking-wider text-[#334155] uppercase"
                  >
                    Secret Access Key
                  </label>
                  {userActiveKey && (
                    <button
                      type="button"
                      onClick={() => {
                        setSecretKey(userActiveKey);
                        setErrorMsg(null);
                      }}
                      className="text-[11px] font-bold text-[#059669] hover:underline cursor-pointer"
                    >
                      আমার কি বসান
                    </button>
                  )}
                </div>

                <div className="relative">
                  <input
                    id="secret-access-key"
                    type={showKey ? 'text' : 'password'}
                    value={secretKey}
                    onChange={(e) => {
                      setSecretKey(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="FNX-XXXX-XXXX"
                    autoComplete="off"
                    className="w-full h-12 px-4 pr-11 rounded-2xl border-2 border-[#E9C9B0] focus:border-[#FF6B1A] bg-[#FFFCFA] text-center font-mono-tabular text-base font-bold text-[#0F172A] tracking-widest placeholder:text-[#94A3B8] placeholder:tracking-normal placeholder:font-normal focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((s) => !s)}
                    aria-label={showKey ? 'Hide key' : 'Show key'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 h-8 w-8 rounded-lg text-[#64748B] hover:text-[#0F172A] flex items-center justify-center cursor-pointer"
                  >
                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {errorMsg && (
                  <p className="mt-2 rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-xs font-semibold text-[#B91C1C] text-center">
                    {errorMsg}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={checking}
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#FF7B31] to-[#FF5B14] hover:brightness-105 disabled:opacity-60 text-white font-display text-[15px] font-bold tracking-wide shadow-[0_10px_24px_rgba(255,107,26,0.34)] transition-all active:scale-[0.99] cursor-pointer"
              >
                {checking ? 'যাচাই করা হচ্ছে...' : 'VERIFY & ENTER'}
              </button>

              <button
                type="button"
                onClick={onOpenPlans}
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-[#6D28D9] hover:brightness-105 text-white font-display text-[15px] font-bold tracking-wide shadow-[0_10px_24px_rgba(123,47,247,0.28)] flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
              >
                <Crown className="h-4 w-4" />
                <span>VIEW VIP PLANS</span>
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* DEMO SECTION — Strictly Locked Until Valid License Key! */}
      <section className="mt-6 w-full bg-[#0F1722] border-t border-[#1E293B]">
        <div className="w-full bg-[#FFF2E6] border-y border-[#F2DAC4] py-2.5 px-4">
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-sm font-extrabold tracking-wide text-[#0F172A] uppercase">
              <Zap className="h-4 w-4 text-[#F59E0B] fill-[#F59E0B]" />
              <span>Demo Chart Section</span>
            </div>
            <span className="text-[11px] font-mono-tabular font-semibold text-[#64748B]">
              {previewPair.label} · {alreadyUnlocked ? (source === 'binance-ws' || source === 'binance' || source === 'yahoo' ? 'Live' : 'OTC Sync') : 'Locked'}
            </span>
          </div>
        </div>

        <div className="max-w-4xl mx-auto relative overflow-hidden">
          {/* Render static dimmed preview behind lock overlay when not unlocked */}
          <div className={alreadyUnlocked ? '' : 'blur-[5px] opacity-40 pointer-events-none select-none'}>
            <MiniLiveCandles candles={candles} decimals={previewPair.decimals} />
          </div>

          {!alreadyUnlocked && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5 bg-[#090E17]/75">
              <div className="h-14 w-14 rounded-2xl bg-[#FF6B1A]/20 border border-[#FF6B1A]/40 text-[#FF8A47] flex items-center justify-center mb-3">
                <Lock className="h-7 w-7" />
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
                লাইসেন্স কি না হলে চার্ট চলবে না
              </h2>
              <p className="mt-1.5 text-sm sm:text-base font-semibold text-[#FDBA74] max-w-md">
                লাইসেন্স কি নিতে হলে এডমিনকে মেছেজ দিতে হবে
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={onOpenSupport}
                  className="h-10 px-4 rounded-xl bg-[#FF6B1A] hover:bg-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Headphones className="h-4 w-4" />
                  <span>এডমিনকে মেসেজ দিন</span>
                </button>
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-4 rounded-xl bg-[#00A86B] hover:bg-[#008F5B] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp</span>
                </a>
                <a
                  href={settings.notice.telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-4 rounded-xl bg-[#0095D9] hover:bg-[#0082BF] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Send className="h-4 w-4" />
                  <span>Telegram</span>
                </a>
              </div>
            </div>
          )}

          {alreadyUnlocked && (
            <div className="px-4 py-3 bg-[#0B121B] border-t border-[#1E293B] flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#94A3B8]">
                লাইসেন্স কি ভেরিফাইড · লাইভ ক্যান্ডেলস্টিক চার্ট আনলক হয়েছে।
              </p>
              <button
                type="button"
                onClick={() => void onVerifyKey(platform.id, userActiveKey || secretKey)}
                className="h-9 px-4 rounded-xl bg-[#00A86B] hover:bg-[#008F5B] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-white" />
                <span>Open Live Terminal</span>
              </button>
            </div>
          )}
        </div>

        {/* 2 Guide Videos underneath the verification screen */}
        <div className="bg-[#FFF7F0] px-4 py-8 border-t border-[#F1E2D6]">
          <div className="max-w-4xl mx-auto">
            <VideoShowcase videos={videos} compact />
          </div>
        </div>
      </section>
    </div>
  );
};
