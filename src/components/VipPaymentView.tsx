import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Diamond,
  KeyRound,
  LogIn,
  Send,
  ShieldAlert,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  AppSettingsDoc,
  PaymentMethod,
  PaymentRequestDoc,
  UserProfileData,
} from '../types/hub';

interface VipPaymentViewProps {
  settings: AppSettingsDoc;
  profile: UserProfileData;
  myPayments: PaymentRequestDoc[];
  isSignedIn: boolean;
  onBack: () => void;
  onGoogleSignIn: () => void;
  onSubmitPayment: (payload: {
    packageId: 'vip3' | 'vip5' | 'vip7';
    method: PaymentMethod;
    amountPaid: string;
    transactionId: string;
  }) => Promise<void>;
  onUseApprovedKey: (keyCode: string) => void;
}

const PKG_ICONS = {
  vip3: { icon: Zap, bg: 'bg-[#E6FAEE]', color: 'text-[#059669]' },
  vip5: { icon: Crown, bg: 'bg-[#FFF1E6]', color: 'text-[#FF6B1A]' },
  vip7: { icon: Diamond, bg: 'bg-[#F3E8FF]', color: 'text-[#7C3AED]' },
};

export const VipPaymentView: React.FC<VipPaymentViewProps> = ({
  settings,
  profile,
  myPayments,
  isSignedIn,
  onBack,
  onGoogleSignIn,
  onSubmitPayment,
  onUseApprovedKey,
}) => {
  const [selectedPkgId, setSelectedPkgId] = useState<'vip3' | 'vip5' | 'vip7'>('vip5');
  const [method, setMethod] = useState<PaymentMethod>('bkash');
  const [amountPaid, setAmountPaid] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const selectedPkg =
    settings.packages.find((p) => p.id === selectedPkgId) ?? settings.packages[0];

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!isSignedIn) {
      setErrorMsg('পেমেন্ট সাবমিট করতে প্রথমে Google অ্যাকাউন্ট দিয়ে সাইন ইন করুন।');
      return;
    }
    if (!amountPaid.trim()) {
      setErrorMsg('পরিশোধিত টাকার পরিমাণ লিখুন (যেমন: 6600 BDT বা 50 USD)।');
      return;
    }
    if (transactionId.trim().length < 4) {
      setErrorMsg('সঠিক ট্রানজেকশন আইডি / হ্যাশ লিখুন।');
      return;
    }

    try {
      setSubmitting(true);
      await onSubmitPayment({
        packageId: selectedPkg.id,
        method,
        amountPaid: amountPaid.trim(),
        transactionId: transactionId.trim(),
      });
      setAmountPaid('');
      setTransactionId('');
      setSuccessMsg(
        'আপনার পেমেন্ট রিকোয়েস্ট জমা হয়েছে! অ্যাডমিন যাচাই করে Approve করলে সাথে সাথেই আপনার অ্যাকাউন্ট ও সিক্রেট কি সক্রিয় হবে।'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'পেমেন্ট সাবমিট করা যায়নি। আবার চেষ্টা করুন।'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const paymentMethods: Array<{
    id: PaymentMethod;
    title: string;
    subtitle: string;
    value: string;
    logoBg: string;
    logoText: string;
    accentColor: string;
  }> = [
    {
      id: 'bkash',
      title: 'bKash',
      subtitle: 'PERSONAL',
      value: settings.paymentNumbers.bkashPersonal,
      logoBg: 'bg-[#E2136E]',
      logoText: 'bK',
      accentColor: 'text-[#C2105E]',
    },
    {
      id: 'nagad',
      title: 'Nagad',
      subtitle: 'PERSONAL',
      value: settings.paymentNumbers.nagadPersonal,
      logoBg: 'bg-[#F7941D]',
      logoText: 'NG',
      accentColor: 'text-[#C26A08]',
    },
    {
      id: 'binance',
      title: 'Binance',
      subtitle: 'PAY ID',
      value: settings.paymentNumbers.binancePayId,
      logoBg: 'bg-[#1E2329]',
      logoText: 'BN',
      accentColor: 'text-[#B45309]',
    },
  ];

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#FFE8D6_0%,#FFF7F0_55%,#FFFFFF_100%)] pb-28 md:pb-12 px-4 pt-4 sm:pt-6">
      <div className="max-w-[540px] mx-auto">
        {/* Top Bar */}
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={onBack}
            className="h-10 px-4 rounded-full bg-white hover:bg-[#FFF6EE] border border-[#F0DDD0] text-[#FF6B1A] text-sm font-bold shadow-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>

          <span className="font-display text-sm font-bold text-[#0F172A]">
            VIP Subscription
          </span>

          <div className="text-xs font-semibold text-[#64748B]">
            {profile.plan === 'free' ? 'Free Plan' : profile.planLabel || 'VIP Active'}
          </div>
        </div>

        {/* Main White Subscription Card (Matches Screenshot_2026-12-18-23-48-50 & 57) */}
        <div className="rounded-[30px] bg-white border border-[#F2E0D2] shadow-[0_20px_52px_rgba(15,23,42,0.08)] overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#FF7B31] via-[#FF6B1A] to-[#FF9B5A]" />

          <div className="p-5 sm:p-7">
            <div className="text-center">
              <div className="text-xs font-bold tracking-widest text-[#FF6B1A] uppercase">
                VIP Subscription
              </div>
              <h1 className="font-display text-[30px] font-bold text-[#0F172A] mt-1 tracking-tight">
                FiNorIX <span className="text-[#FF6B1A]">4.0</span>
              </h1>
              <p className="text-sm text-[#64748B] mt-1">
                প্যাকেজ নির্বাচন করে বিকাশ, নগদ অথবা বাইনান্সে পেমেন্ট সাবমিট করুন।
              </p>
            </div>

            {!isSignedIn && (
              <div className="mt-5 rounded-2xl bg-[#FFF6EE] border border-[#F5D3B8] p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs font-medium text-[#7C2D12] text-center sm:text-left">
                  পেমেন্ট জমা দিতে ও লাইভ স্ট্যাটাস সিঙ্ক করতে Google দিয়ে লগইন করুন।
                </p>
                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  className="h-10 px-4 rounded-xl bg-[#FF6B1A] hover:bg-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Google Login</span>
                </button>
              </div>
            )}

            {/* 3, 5, 7 Day Package Cards */}
            <div className="mt-6 space-y-3">
              {settings.packages.map((pkg) => {
                const isSelected = selectedPkgId === pkg.id;
                const visual = PKG_ICONS[pkg.id] ?? PKG_ICONS.vip5;
                const Icon = visual.icon;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setSelectedPkgId(pkg.id)}
                    className={`w-full text-left rounded-[22px] p-4 border-2 transition-all flex items-center justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? 'border-[#FF6B1A] bg-[#FFF8F2] shadow-[0_8px_22px_rgba(255,107,26,0.12)]'
                        : 'border-[#F1E4DA] bg-white hover:border-[#E7CBB4]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`h-12 w-12 rounded-2xl ${visual.bg} ${visual.color} flex items-center justify-center shrink-0`}
                      >
                        <Icon className="h-6 w-6" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-display text-base font-bold text-[#0F172A]">
                            {pkg.days} DAYS PACKAGE
                          </span>
                          {pkg.badgeText && (
                            <span className="text-[11px] font-semibold text-[#C2410C]">
                              · {pkg.badgeText}
                            </span>
                          )}
                        </div>
                        <div className="text-sm font-medium text-[#475569] mt-0.5 tabular-nums">
                          {pkg.usdPrice} USD (আনুমানিক {pkg.bdtPrice.toLocaleString()} BDT)
                        </div>
                        <div className="text-xs text-[#64748B] mt-0.5">{pkg.nameBn}</div>
                      </div>
                    </div>

                    <div
                      className={`h-7 w-7 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-[#FF6B1A] border-[#FF6B1A] text-white'
                          : 'border-[#CBD5E1] text-transparent'
                      }`}
                    >
                      <Check className="h-4 w-4 stroke-[3]" />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Honest Risk Warning Banner (Replaces unverified guarantee copy) */}
            <div className="mt-5 rounded-2xl bg-[#FFF6EB] border border-dashed border-[#F2B880] p-4 flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-[#C2410C] shrink-0 mt-0.5" />
              <div className="text-[13px] leading-relaxed text-[#7C2D12]">
                <p className="font-bold">{settings.notice.riskWarningBn}</p>
                <p className="text-xs text-[#9A3412] mt-1">
                  পেমেন্ট যাচাই ছাড়া কোনো লাইসেন্স কি স্বয়ংক্রিয়ভাবে সক্রিয় হয় না। অ্যাডমিন আপনার TxID যাচাই করে Approve করলে কি সাথে সাথে চালু হবে।
                </p>
              </div>
            </div>

            {/* Payment Method Cards: bKash, Nagad, Binance Pay */}
            <div className="mt-7">
              <h2 className="font-display text-sm font-extrabold tracking-wide text-[#0F172A] uppercase mb-3.5">
                Select Payment Method
              </h2>

              <div className="space-y-3.5">
                {paymentMethods.map((pm) => {
                  const isActive = method === pm.id;
                  const copied = copiedId === pm.id;
                  return (
                    <div
                      key={pm.id}
                      onClick={() => setMethod(pm.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') setMethod(pm.id);
                      }}
                      className={`rounded-[22px] p-4 border-2 transition-all cursor-pointer ${
                        isActive
                          ? 'border-[#FF6B1A] bg-[#FFF8F2]'
                          : 'border-[#F1E4DA] bg-[#FFFCFA] hover:border-[#E7CBB4]'
                      }`}
                    >
                      <div className="flex flex-col items-center text-center">
                        <div className="flex items-center gap-2.5 mb-2">
                          <div
                            className={`h-10 w-10 rounded-xl ${pm.logoBg} text-white font-display font-bold text-sm flex items-center justify-center shadow-sm`}
                          >
                            {pm.logoText}
                          </div>
                          <div className="text-left">
                            <div className="font-display text-base font-bold text-[#0F172A] uppercase leading-none">
                              {pm.title}
                            </div>
                            <div className="text-[11px] font-semibold text-[#64748B] mt-0.5">
                              {pm.subtitle}
                            </div>
                          </div>
                        </div>

                        <div className="w-full rounded-2xl bg-white border border-[#F0DEC9] p-3 mt-1">
                          <div
                            className={`font-mono-tabular text-base sm:text-lg font-bold ${pm.accentColor}`}
                          >
                            {pm.value} ({pm.subtitle})
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleCopy(pm.id, pm.value);
                            }}
                            className="mt-2.5 w-full h-10 rounded-xl bg-[#00A86B] hover:bg-[#008F5B] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                          >
                            {copied ? (
                              <>
                                <Check className="h-4 w-4" />
                                <span>Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-4 w-4" />
                                <span>Copy No</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Payment Submission Form */}
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="amount-paid"
                  className="block text-xs font-extrabold tracking-wide text-[#0F172A] uppercase mb-1.5"
                >
                  Amount Paid ({selectedPkg.usdPrice} USD / {selectedPkg.bdtPrice.toLocaleString()} BDT)
                </label>
                <input
                  id="amount-paid"
                  type="text"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  placeholder={`e.g. ${selectedPkg.bdtPrice} BDT or ${selectedPkg.usdPrice} USD`}
                  className="w-full h-12 px-4 rounded-2xl border-2 border-[#EED9C6] focus:border-[#FF6B1A] bg-[#FFFCFA] text-[15px] font-semibold text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="tx-id"
                  className="block text-xs font-extrabold tracking-wide text-[#0F172A] uppercase mb-1.5"
                >
                  Transaction ID / Hash
                </label>
                <input
                  id="tx-id"
                  type="text"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  placeholder="Enter bKash / Nagad TxID or Binance Hash"
                  className="w-full h-12 px-4 rounded-2xl border-2 border-[#EED9C6] focus:border-[#FF6B1A] bg-[#FFFCFA] font-mono-tabular text-[15px] font-semibold text-[#0F172A] placeholder:font-sans placeholder:font-normal placeholder:text-[#94A3B8] focus:outline-none transition-colors"
                />
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-xs font-semibold text-[#B91C1C]">
                  {errorMsg}
                </div>
              )}

              {successMsg && (
                <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-4 py-3 text-xs font-semibold text-[#065F46]">
                  {successMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#FF7B31] to-[#FF5B14] hover:brightness-105 disabled:opacity-60 text-white font-display text-[15px] font-bold tracking-wide shadow-[0_12px_26px_rgba(255,107,26,0.32)] inline-flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span>{submitting ? 'Submitting...' : 'SUBMIT PAYMENT'}</span>
              </button>
            </form>
          </div>
        </div>

        {/* User's Payment History & Issued Keys (Real-time synced) */}
        {myPayments.length > 0 && (
          <section className="mt-6 rounded-[26px] bg-white border border-[#F2E0D2] p-5">
            <h2 className="font-display text-base font-bold text-[#0F172A] mb-3.5">
              আমার পেমেন্ট হিস্ট্রি ও স্ট্যাটাস
            </h2>
            <div className="space-y-3">
              {myPayments.map((pay) => (
                <div
                  key={pay.id}
                  className="rounded-2xl bg-[#FFFBF7] border border-[#F1E2D6] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#0F172A]">
                        {pay.packageName} · {pay.method.toUpperCase()}
                      </div>
                      <div className="text-xs text-[#64748B] font-mono-tabular mt-0.5 truncate">
                        {pay.amountPaid} · TxID: {pay.transactionId}
                      </div>
                      {pay.createdAtLabel && (
                        <div className="text-[11px] text-[#94A3B8] mt-0.5">
                          {pay.createdAtLabel}
                        </div>
                      )}
                    </div>

                    <div className="shrink-0 flex items-center gap-1 text-xs font-bold">
                      {pay.status === 'approved' && (
                        <span className="inline-flex items-center gap-1 text-[#059669]">
                          <CheckCircle2 className="h-4 w-4" />
                          Approved
                        </span>
                      )}
                      {pay.status === 'pending' && (
                        <span className="inline-flex items-center gap-1 text-[#D97706]">
                          <Clock className="h-4 w-4" />
                          Pending
                        </span>
                      )}
                      {pay.status === 'rejected' && (
                        <span className="inline-flex items-center gap-1 text-[#DC2626]">
                          <XCircle className="h-4 w-4" />
                          Rejected
                        </span>
                      )}
                    </div>
                  </div>

                  {pay.status === 'approved' && pay.issuedKey && (
                    <div className="mt-3 pt-3 border-t border-[#EFE1D4] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#065F46]">
                        <KeyRound className="h-4 w-4" />
                        <span>Active Key:</span>
                        <span className="font-mono-tabular font-bold text-[#0F172A]">
                          {pay.issuedKey}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopy(pay.id, pay.issuedKey || '')}
                          className="h-8 px-3 rounded-lg bg-white border border-[#CBD5E1] text-[11px] font-bold text-[#334155] cursor-pointer"
                        >
                          {copiedId === pay.id ? 'Copied' : 'Copy'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onUseApprovedKey(pay.issuedKey || '')}
                          className="h-8 px-3 rounded-lg bg-[#00A86B] text-white text-[11px] font-bold cursor-pointer"
                        >
                          Use Key
                        </button>
                      </div>
                    </div>
                  )}

                  {pay.status === 'rejected' && pay.adminNote && (
                    <p className="mt-2 text-xs text-[#B91C1C]">নোট: {pay.adminNote}</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
