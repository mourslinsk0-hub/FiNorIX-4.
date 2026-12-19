import React, { useState } from 'react';
import {
  Bell,
  Check,
  Copy,
  Headphones,
  MessageCircle,
  Send,
  ShieldAlert,
  ShoppingCart,
  X,
} from 'lucide-react';
import { AppSettingsDoc } from '../types/hub';

interface AnnouncementModalProps {
  open: boolean;
  settings: AppSettingsDoc;
  onClose: () => void;
  onOpenSupport: () => void;
}

export const AnnouncementModal: React.FC<AnnouncementModalProps> = ({
  open,
  settings,
  onClose,
  onOpenSupport,
}) => {
  const [copied, setCopied] = useState(false);
  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(settings.notice.phoneDisplay);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="announcement-title"
    >
      <div className="relative w-full max-w-[400px] rounded-[28px] bg-white p-6 pt-8 shadow-[0_24px_60px_rgba(15,23,42,0.22)]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close announcement"
          className="absolute top-4 right-4 h-9 w-9 rounded-full border border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC] flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="h-16 w-16 rounded-full bg-[#FFF2E6] flex items-center justify-center mb-4">
            <Bell className="h-8 w-8 text-[#F59E0B] fill-[#FBBF24]/30" />
          </div>

          <h2 id="announcement-title" className="font-display text-[22px] font-bold text-[#0F172A] tracking-tight">
            {settings.notice.title}
          </h2>

          <button
            type="button"
            onClick={handleCopy}
            className="mt-2 inline-flex items-center gap-2 text-[17px] font-mono-tabular font-semibold text-[#334155] hover:text-[#FF6B1A] transition-colors cursor-pointer"
          >
            <span>{settings.notice.phoneDisplay}</span>
            {copied ? (
              <Check className="h-4 w-4 text-[#16A34A]" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#94A3B8]" />
            )}
          </button>
          {copied && <span className="text-[11px] font-medium text-[#16A34A] mt-0.5">Number copied</span>}

          <p className="mt-3 text-[15px] text-[#475569] leading-relaxed">
            {settings.notice.announcementTextBn}
          </p>

          <div className="mt-4 w-full rounded-2xl bg-[#FFF6EB] border border-[#F3D7BC] p-3 text-xs font-semibold text-[#9A3412] flex items-start gap-2 text-left">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-[#C2410C]" />
            <span>{settings.notice.riskWarningBn}</span>
          </div>

          <div className="mt-5 w-full grid grid-cols-2 gap-3">
            <a
              href={settings.notice.telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-11 rounded-2xl bg-[#0095D9] hover:bg-[#0082BF] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <Send className="h-4 w-4" />
              <span>Telegram</span>
            </a>

            <a
              href={settings.notice.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-11 rounded-2xl bg-[#00A86B] hover:bg-[#008F5B] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              <span>WhatsApp</span>
            </a>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSupport();
            }}
            className="mt-3 w-full h-11 rounded-2xl bg-gradient-to-r from-[#FF7A2F] to-[#FF5E14] hover:brightness-105 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-[0_6px_16px_rgba(255,107,26,0.28)] transition-all cursor-pointer"
          >
            <Headphones className="h-4 w-4" />
            <span>লাইভ সাপোর্ট চ্যাট</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface NoticeModalProps {
  open: boolean;
  settings: AppSettingsDoc;
  onClose: () => void;
  onBuyPlan: () => void;
}

export const NoticeModal: React.FC<NoticeModalProps> = ({
  open,
  settings,
  onClose,
  onBuyPlan,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notice-modal-title"
    >
      <div className="w-full max-w-[420px] rounded-[28px] bg-white border-[3px] border-[#FFD3B5] p-6 shadow-[0_24px_60px_rgba(15,23,42,0.28)]">
        <div className="flex flex-col items-center">
          <div className="h-16 w-16 rounded-full bg-[#FFF2E6] flex items-center justify-center mb-3">
            <ShieldAlert className="h-8 w-8 text-[#FF6B1A]" />
          </div>
          <h2 id="notice-modal-title" className="font-display text-[22px] font-bold text-[#0F172A] mb-4">
            গুরুত্বপূর্ণ নোটিশ ও সতর্কবার্তা
          </h2>
        </div>

        <div className="max-h-[300px] overflow-y-auto rounded-2xl bg-[#FFFCF9] border border-[#F3E2D4] p-4 space-y-3.5 text-[14px] leading-relaxed text-[#334155]">
          <p className="text-center font-bold text-[#C2410C]">
            {settings.notice.riskWarningBn}
          </p>

          <div>
            <span className="font-bold text-[#0F172A]">বাংলা:</span>{' '}
            {settings.notice.noticeBodyBn}
          </div>

          <div>
            <span className="font-bold text-[#0F172A]">English:</span>{' '}
            {settings.notice.noticeBodyEn}
          </div>

          <div className="pt-2 border-t border-[#EFE1D4] text-xs font-semibold text-[#475569]">
            সাপোর্ট নম্বর: <span className="font-mono-tabular text-[#0F172A]">{settings.notice.phoneDisplay}</span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onBuyPlan();
            }}
            className="h-12 rounded-2xl bg-gradient-to-r from-[#FF7A2F] to-[#FF5A14] hover:brightness-105 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(255,107,26,0.3)] transition-all cursor-pointer"
          >
            <ShoppingCart className="h-4 w-4" />
            <span>VIP PLANS</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="h-12 rounded-2xl bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#334155] text-sm font-bold transition-colors cursor-pointer"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};
