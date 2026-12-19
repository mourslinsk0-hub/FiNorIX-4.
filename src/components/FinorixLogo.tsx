import React from 'react';

export const FinorixLogo: React.FC<{ className?: string }> = ({ className = 'h-9 w-9' }) => (
  <div
    className={`${className} rounded-xl bg-white flex items-center justify-center shadow-[0_0_16px_rgba(124,58,237,0.35)] shrink-0`}
    aria-hidden="true"
  >
    <svg viewBox="0 0 40 40" className="h-7 w-7" fill="none">
      {/* Stylized bold violet bull silhouette */}
      <path
        d="M9 12C12 10 15 11 16.5 14C19 12.5 23.5 12.5 26 14.5C28 11.5 31 10.5 33 12C31.5 14.5 30.2 16.5 29.5 18C31 20.5 31.2 24 29.5 27C28 29.5 24.5 31 20.5 31.5L17 28L13 24.5C11.5 23 11 20 12 17.5C11 16 9.8 14 9 12Z"
        fill="#6D28D9"
      />
      <path
        d="M21 17.5L26.5 16L25 20.5L21 20V17.5Z"
        fill="#A78BFA"
      />
      <circle cx="23.5" cy="19.5" r="1.2" fill="#FFFFFF" />
      <path
        d="M14.5 23L18.5 27.5L23 26"
        stroke="#DDD6FE"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </div>
);

export const PairEmblem: React.FC<{ pairId: string; className?: string }> = ({ pairId, className = 'h-10 w-10' }) => {
  const short = pairId.slice(0, 3).toUpperCase();
  const isCrypto = pairId.includes('USDT');
  return (
    <div
      className={`${className} rounded-xl bg-gradient-to-br from-[#F8FAFC] to-[#E2E8F0] p-[2px] shadow-[0_0_18px_rgba(59,130,246,0.35)] shrink-0`}
    >
      <div className="h-full w-full rounded-[10px] bg-white flex items-center justify-center">
        <div
          className={`h-7 w-7 rounded-md border-2 flex items-center justify-center font-mono text-[9px] font-bold tracking-tight ${
            isCrypto
              ? 'border-[#3B82F6] text-[#1D4ED8] bg-[#EFF6FF]'
              : 'border-[#E11D48] text-[#BE123C] bg-[#FFF1F2]'
          }`}
        >
          {short}
        </div>
      </div>
    </div>
  );
};
