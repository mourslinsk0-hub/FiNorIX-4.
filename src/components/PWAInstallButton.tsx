import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  label?: string;
  variant?: 'menu' | 'primary' | 'compact';
  appTitle?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  label = 'Install App',
  variant = 'primary',
  appTitle = 'FiNorIX 4.0',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const buttonClass =
    variant === 'menu'
      ? 'w-full min-h-[48px] px-4 rounded-2xl bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#047857] text-[14.5px] font-semibold flex items-center gap-3.5 text-left transition-colors cursor-pointer'
      : variant === 'compact'
        ? 'h-9 px-3 rounded-full bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#047857] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer'
        : 'w-full h-11 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer';

  return (
    <>
      <button type="button" onClick={() => void handleClick()} className={buttonClass}>
        <Download className={variant === 'menu' ? 'h-[18px] w-[18px] shrink-0' : 'h-3.5 w-3.5 shrink-0'} />
        <span>{label}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0F172A]/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${appTitle} Install Guide`}
        >
          <div className="w-full max-w-[360px] rounded-[24px] bg-white border border-[#F1E2D6] p-6 shadow-2xl text-left">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-10 w-10 rounded-xl bg-[#FFF3E8] text-[#FF6B1A] flex items-center justify-center shrink-0">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-[#0F172A] leading-tight">
                    {appTitle} ইনস্টল করুন
                  </h3>
                  <p className="text-[11px] text-[#64748B]">Android ও iPhone হোম স্ক্রিন অ্যাপ</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close"
                className="h-8 w-8 rounded-full border border-[#E2E8F0] text-[#64748B] flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="mt-4 rounded-2xl bg-[#FFF7F0] p-3.5 text-xs text-[#334155] leading-relaxed space-y-1.5">
                <p>১. Safari-এর নিচে <strong>Share</strong> আইকনে ট্যাপ করুন।</p>
                <p>২. নিচে স্ক্রল করে <strong>Add to Home Screen</strong> নির্বাচন করুন।</p>
                <p>৩. উপরে <strong>Add</strong> চাপলেই অ্যাপটি হোম স্ক্রিনে চলে আসবে।</p>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl bg-[#FFF7F0] p-3.5 text-xs text-[#334155] leading-relaxed space-y-1.5">
                <p>১. Chrome ব্রাউজারে এই পেজটি খুলুন।</p>
                <p>২. উপরের ডানে <strong>⋮ (Menu)</strong> বাটনে ট্যাপ করুন।</p>
                <p>৩. <strong>Install app</strong> বা <strong>Add to Home screen</strong> চাপুন।</p>
                <p className="pt-1 text-[11px] text-[#64748B]">
                  সাইনড <code>.apk</code> ফাইল বানাতে Publish করার পর লাইভ লিংকটি <strong>pwabuilder.com</strong>-এ পেস্ট করলেই Android APK ডাউনলোড করতে পারবেন।
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full h-10 rounded-xl bg-[#FF6B1A] hover:brightness-105 text-white text-xs font-bold cursor-pointer"
            >
              ঠিক আছে
            </button>
          </div>
        </div>
      )}
    </>
  );
};
