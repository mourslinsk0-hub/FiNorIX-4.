import React from 'react';

interface PlatformBrandLogoProps {
  platformId: string;
  compact?: boolean;
}

export const PlatformBrandLogo: React.FC<PlatformBrandLogoProps> = ({ platformId, compact = false }) => {
  switch (platformId) {
    case 'olymp-trade':
      return (
        <div
          className={`w-full ${
            compact ? 'h-12' : 'h-[76px]'
          } rounded-2xl bg-gradient-to-br from-[#0E1E25] via-[#132934] to-[#0A151B] flex items-center justify-center px-3 overflow-hidden border border-white/10`}
        >
          <div className="flex items-center gap-2">
            <svg viewBox="0 0 28 28" className={compact ? 'h-5 w-5' : 'h-6 w-6'} fill="none" aria-hidden="true">
              <circle cx="14" cy="14" r="11" stroke="#00D97E" strokeWidth="2.4" />
              <path d="M9.5 16.5L13 12L16 14.5L19.5 10" stroke="#00D97E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className={`font-display font-bold tracking-wider text-white ${compact ? 'text-[11px]' : 'text-[13px]'}`}>
              OLYMP <span className="text-[#00D97E]">TRADE</span>
            </span>
          </div>
        </div>
      );

    case 'expert-option':
      return (
        <div
          className={`w-full ${
            compact ? 'h-12' : 'h-[76px]'
          } rounded-2xl bg-gradient-to-br from-[#102542] via-[#143359] to-[#0C1B31] flex items-center justify-center px-3 overflow-hidden border border-white/10`}
        >
          <div className="flex items-center gap-2">
            <div className={`${compact ? 'h-6 w-6' : 'h-7 w-7'} rounded-lg bg-[#2563EB] flex items-center justify-center shrink-0`}>
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-white" fill="currentColor" aria-hidden="true">
                <rect x="4" y="12" width="3.5" height="7" rx="1" />
                <rect x="10.25" y="8" width="3.5" height="11" rx="1" />
                <rect x="16.5" y="5" width="3.5" height="14" rx="1" />
              </svg>
            </div>
            <span className={`font-display font-semibold text-white whitespace-nowrap ${compact ? 'text-[12px]' : 'text-[14px]'}`}>
              Expert<span className="font-normal text-[#93C5FD]">Option</span>
            </span>
          </div>
        </div>
      );

    case 'iq-option':
      return (
        <div
          className={`w-full ${
            compact ? 'h-12' : 'h-[76px]'
          } rounded-2xl bg-white flex items-center justify-center px-3 overflow-hidden shadow-inner`}
        >
          <div className="flex items-center gap-2">
            <div className={`${compact ? 'h-7 w-7' : 'h-8 w-8'} rounded-full bg-[#FF6B00] flex items-center justify-center shrink-0`}>
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-white" fill="currentColor" aria-hidden="true">
                <rect x="4.5" y="13" width="3" height="6" rx="1" />
                <rect x="9" y="10" width="3" height="9" rx="1" />
                <rect x="13.5" y="7" width="3" height="12" rx="1" />
                <rect x="18" y="4.5" width="2.5" height="14.5" rx="1" />
              </svg>
            </div>
            <span className={`font-display font-bold tracking-tight text-[#111827] whitespace-nowrap ${compact ? 'text-[14px]' : 'text-[17px]'}`}>
              iq option
            </span>
          </div>
        </div>
      );

    case 'binomo':
      return (
        <div
          className={`w-full ${
            compact ? 'h-12' : 'h-[76px]'
          } rounded-2xl bg-white flex items-center justify-center px-3 overflow-hidden shadow-inner`}
        >
          <div className="flex items-center gap-2">
            <svg viewBox="0 0 28 28" className={compact ? 'h-6 w-6' : 'h-7 w-7'} fill="none" aria-hidden="true">
              <path d="M10.5 6L6 16.5L10.5 14L14 7L10.5 6Z" fill="#FFD200" />
              <path d="M17.5 11.5L13 22L17.5 19.5L22 10.5L17.5 11.5Z" fill="#FFB800" />
            </svg>
            <span className={`font-display font-bold tracking-tight text-[#1A1A2E] whitespace-nowrap ${compact ? 'text-[15px]' : 'text-[19px]'}`}>
              binomo
            </span>
          </div>
        </div>
      );

    case 'pocket-option':
      return (
        <div
          className={`w-full ${
            compact ? 'h-12' : 'h-[76px]'
          } rounded-2xl bg-white flex items-center justify-center px-3 overflow-hidden shadow-inner`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <svg viewBox="0 0 36 28" className={compact ? 'h-6 w-8 shrink-0' : 'h-7 w-9 shrink-0'} fill="none" aria-hidden="true">
              <circle cx="13" cy="14" r="9.5" fill="#1E40AF" />
              <circle cx="22" cy="14" r="9.5" fill="#0EA5E9" fillOpacity="0.88" />
            </svg>
            <div className="leading-none">
              <div className={`font-display font-bold text-[#0F172A] ${compact ? 'text-[12px]' : 'text-[15px]'}`}>Pocket</div>
              <div className={`font-medium text-[#334155] ${compact ? 'text-[9.5px]' : 'text-[11px]'}`}>option</div>
            </div>
          </div>
        </div>
      );

    case 'all-trading':
      return (
        <div
          className={`w-full ${
            compact ? 'h-12' : 'h-[76px]'
          } rounded-2xl bg-white flex items-center justify-center px-3 overflow-hidden shadow-inner`}
        >
          <div className="flex items-center gap-2">
            <svg viewBox="0 0 44 36" className={compact ? 'h-8 w-10' : 'h-10 w-12'} fill="none" aria-hidden="true">
              <rect x="4" y="18" width="7" height="13" rx="1.5" fill="#EF5A3C" />
              <rect x="14" y="12" width="7" height="19" rx="1.5" fill="#F59E0B" />
              <rect x="24" y="6" width="7" height="25" rx="1.5" fill="#FBBF24" />
              <path d="M3 29L13 21L21 25L36 10" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M30 10H37V17" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="text-left leading-tight">
              <div className={`font-display font-bold text-[#0F172A] ${compact ? 'text-[10.5px]' : 'text-[12px]'}`}>All Trading</div>
              <div className="text-[9.5px] font-medium text-[#64748B]">Multi-Site</div>
            </div>
          </div>
        </div>
      );

    case 'quotex':
      return (
        <div
          className={`w-full ${
            compact ? 'h-12' : 'h-[76px]'
          } rounded-2xl bg-white flex items-center justify-center px-3 overflow-hidden shadow-inner`}
        >
          <div className="flex items-center gap-2">
            <svg viewBox="0 0 32 32" className={compact ? 'h-6 w-6' : 'h-7 w-7'} fill="none" aria-hidden="true">
              <path d="M16 4L27 10.5V21.5L16 28L5 21.5V10.5L16 4Z" stroke="#6D1357" strokeWidth="2.5" strokeLinejoin="round" />
              <path d="M12 19V14M16 21V11M20 19V15" stroke="#6D1357" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
            <span className={`font-display font-extrabold tracking-tight text-[#5B114B] whitespace-nowrap ${compact ? 'text-[14px]' : 'text-[17px]'}`}>
              QUOTEX
            </span>
          </div>
        </div>
      );

    case 'forex-trading':
    default:
      return (
        <div
          className={`w-full ${
            compact ? 'h-12' : 'h-[76px]'
          } rounded-2xl bg-white flex items-center justify-center px-3 overflow-hidden shadow-inner`}
        >
          <div className="flex items-center gap-2">
            <div className="text-left leading-none">
              <div className={`font-display font-extrabold tracking-tight text-[#0F172A] ${compact ? 'text-[11.5px]' : 'text-[14px]'}`}>
                FOREX
              </div>
              <div className={`font-bold text-[#475569] tracking-wide ${compact ? 'text-[8.5px]' : 'text-[9.5px]'}`}>
                TRADING
              </div>
            </div>
            <div className="h-7 w-[1.5px] bg-[#E11D48]/60 rounded-full" aria-hidden="true" />
            <svg viewBox="0 0 32 28" className={compact ? 'h-6 w-7' : 'h-7 w-8'} fill="none" aria-hidden="true">
              <path
                d="M4 19L9 13L15 11L21 7L24 3L25 8L28 11L24 14L22 20L19 24H15L16 18L11 19L7 24H4V19Z"
                fill="#16A34A"
                stroke="#14532D"
                strokeWidth="1"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      );
  }
};
