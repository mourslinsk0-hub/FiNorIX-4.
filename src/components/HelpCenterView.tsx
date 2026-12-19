import React, { useMemo, useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Search } from 'lucide-react';
import type { Language } from '../types/marketplace';
import { getCopy } from '../i18n/translations';

interface HelpCenterViewProps {
  lang: Language;
  onNavigateStore: () => void;
  onNavigateSeller: () => void;
}

interface GuideItem {
  id: string;
  titleBn: string;
  titleEn: string;
  summaryBn: string;
  summaryEn: string;
  stepsBn: string[];
  stepsEn: string[];
}

const GUIDES: GuideItem[] = [
  {
    id: 'shopping',
    titleBn: '০১. নিরাপদ কেনাকাটা ও পেমেন্ট গেটওয়ে (bKash, Nagad, Card, COD)',
    titleEn: '01. Safe Shopping & Payment Gateways (bKash, Nagad, Card, COD)',
    summaryBn: 'দ্রুত ফিল্টার ব্যবহার করে পণ্য খুঁজুন এবং রিওয়ার্ড পয়েন্ট সহ চেকআউট করুন।',
    summaryEn: 'Filter across 10 categories and checkout safely using mobile wallets, cards, or COD.',
    stepsBn: [
      'স্টোরফ্রন্ট থেকে ক্যাটাগরি, মূল্য সীমা এবং রেটিং ফিল্টার ব্যবহার করে পছন্দের পণ্য নির্বাচন করুন।',
      'পণ্যটি ব্যাগে যোগ করুন অথবা সরাসরি "এখনই কিনুন" ক্লিক করুন।',
      'চেকআউটে প্রোমো কোড (যেমন BAZAR10) ও রিওয়ার্ড পয়েন্ট প্রয়োগ করে বিকাশ, নগদ, রকেট, কার্ড বা ক্যাশ অন ডেলিভারিতে পেমেন্ট করুন।',
    ],
    stepsEn: [
      'Use the storefront category tabs, price slider, and rating filter to locate verified items.',
      'Add items to your shopping bag or select Buy Now from the product detail view.',
      'Apply promo codes (e.g. BAZAR10) or reward points, then verify payment via bKash, Nagad, Rocket, Card, or COD.',
    ],
  },
  {
    id: 'tracking',
    titleBn: '০২. রিয়েল-টাইম অর্ডার ট্র্যাকিং ও পুশ নোটিফিকেশন',
    titleEn: '02. Real-Time Order Tracking & Push Notifications',
    summaryBn: 'অর্ডার প্লেস করার পর থেকে ডেলিভারি পর্যন্ত প্রতিটি ধাপ লাইভ দেখুন।',
    summaryEn: 'Follow every fulfillment stage live from order placement to doorstep delivery.',
    stepsBn: [
      'অ্যাকাউন্ট নিরাপত্তা প্যানেল থেকে "পুশ নোটিফিকেশন চালু করুন" নির্বাচন করে ব্রাউজার অ্যালার্ট সক্রিয় করুন।',
      'উপরের মেনু থেকে "অর্ডার ট্র্যাকিং" ট্যাবে গিয়ে রিয়েল-টাইম ৬-ধাপের টাইমলাইন দেখুন।',
      'বিক্রেতা বা অ্যাডমিন স্ট্যাটাস আপডেট করলেই তাৎক্ষণিক ওয়েবসকেট ও ফায়ারস্টোর সিঙ্কে নোটিফিকেশন পাবেন।',
    ],
    stepsEn: [
      'Enable browser Push Notifications from Account & Security or the Notification bell.',
      'Open the Track Orders tab to monitor the live 6-stage fulfillment timeline.',
      'Whenever a seller or admin updates shipment status, WebSocket and Firestore sync deliver instant alerts.',
    ],
  },
  {
    id: 'seller',
    titleBn: '০৩. বিক্রেতা স্টুডিও: পণ্য তালিকাভুক্তি ও ইনভেন্টরি',
    titleEn: '03. Seller Studio: Listing Products & Managing Orders',
    summaryBn: 'সহজেই বাংলা ও ইংরেজিতে নতুন পণ্য যুক্ত করুন এবং অর্ডার পরিচালনা করুন।',
    summaryEn: 'Publish bilingual product listings, manage stock levels, and fulfill orders.',
    stepsBn: [
      'গুগল অ্যাকাউন্ট দিয়ে সাইন ইন করে "বিক্রেতা স্টুডিও" ট্যাবে প্রবেশ করুন।',
      'পণ্যের বাংলা ও ইংরেজি নাম, ক্যাটাগরি, মূল্য, স্টক, SKU এবং স্টুডিও ছবি দিয়ে "পণ্য সংরক্ষণ করুন" চাপুন।',
      'নতুন অর্ডার এলে বিক্রেতা প্যানেল থেকেই স্ট্যাটাস কনফার্ম ও শিপড হিসেবে আপডেট করুন।',
    ],
    stepsEn: [
      'Sign in with Google and navigate to the Seller Studio view.',
      'Fill in English and Bengali product titles, category, price, stock, SKU, and studio image, then save.',
      'Advance incoming customer orders from Placed to Confirmed, Packed, Shipped, and Delivered.',
    ],
  },
  {
    id: 'mfa',
    titleBn: '০৪. মাল্টি-ফ্যাক্টর অথেনটিকেশন (MFA), প্রাইভেসি ও ব্যাকআপ সিঙ্ক',
    titleEn: '04. Multi-Factor Authentication (MFA), Privacy & Cloud Backup',
    summaryBn: 'TOTP ৬-সংখ্যার কোড, ডাটা প্রাইভেসি কন্ট্রোল ও JSON ব্যাকআপ ব্যবহার করুন।',
    summaryEn: 'Protect checkout with 6-digit TOTP codes, privacy switches, and JSON account backups.',
    stepsBn: [
      'অ্যাকাউন্ট ও নিরাপত্তা মোডাল খুলে "MFA চালু করুন" বাটনে ক্লিক করে ৬-সংখ্যার TOTP কোড যাচাই করুন।',
      'পার্সোনালাইজড অফার কনসেন্ট ও পুশ নোটিফিকেশন পছন্দ অনুযায়ী নিয়ন্ত্রণ করুন।',
      'যেকোনো সময় আপনার পছন্দের তালিকা, কার্ট এবং প্রোফাইল ব্যাকআপ (.JSON) ডাউনলোড বা রিস্টোর করুন।',
    ],
    stepsEn: [
      'Open Account & Security and click Enable MFA to verify a 6-digit RFC 6238 TOTP code.',
      'Customize personalized offer consent and push alert preferences under Data Privacy.',
      'Download or restore your wishlist, bag, and preferences anytime via JSON Backup & Cloud Sync.',
    ],
  },
  {
    id: 'offline',
    titleBn: '০৫. অফলাইন মোড, PWA ইনস্টল ও অটো-আপডেট',
    titleEn: '05. Offline Mode, PWA Installation & Auto-Updates',
    summaryBn: 'ইন্টারনেট সংযোগ ছাড়াও ক্যাটালগ ব্রাউজ করুন এবং সংযোগ ফিরলেই অটো-সিঙ্ক পান।',
    summaryEn: 'Browse cached products offline and sync queued updates automatically when reconnected.',
    stepsBn: [
      'টুলবারে থাকা "অ্যাপ ইনস্টল" বাটনে ক্লিক করে ডিভাইসে অ্যাপ হিসেবে ইনস্টল করুন।',
      'অফলাইন অবস্থায় ফায়ারস্টোর লোকাল ক্যাশ ও সার্ভিস ওয়ার্কারের মাধ্যমে ক্যাটালগ ও অর্ডার দেখতে পারবেন।',
      'নতুন ভার্সন এলে স্বয়ংক্রিয়ভাবে অটো-আপডেট নোটিফিকেশন দেখতে পাবেন।',
    ],
    stepsEn: [
      'Click Install App in the toolbar to add BazarHaat as a standalone Progressive Web App.',
      'When offline, cached product catalogs and Firestore local persistence keep browsing responsive.',
      'Service worker auto-update seamlessly prepares new app releases in the background.',
    ],
  },
];

export const HelpCenterView: React.FC<HelpCenterViewProps> = ({
  lang,
  onNavigateStore,
  onNavigateSeller,
}) => {
  const t = getCopy(lang);
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string>('shopping');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GUIDES;
    return GUIDES.filter((g) => {
      const hay = `${g.titleBn} ${g.titleEn} ${g.summaryBn} ${g.summaryEn} ${g.stepsBn.join(' ')} ${g.stepsEn.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [query]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-accent" />
            <span>{t.helpTitle}</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {lang === 'bn'
              ? 'কেনাকাটা, বিক্রেতা স্টুডিও, নিরাপত্তা এবং অফলাইন মোড ব্যবহারের পূর্ণাঙ্গ নির্দেশিকা'
              : 'Interactive tutorials for shopping, Seller Studio, MFA security, and offline PWA mode'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onNavigateStore}
            className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            {t.navStore}
          </button>
          <button
            type="button"
            onClick={onNavigateSeller}
            className="btn-accent px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer"
          >
            {t.navSeller}
          </button>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={lang === 'bn' ? 'টিউটোরিয়াল বা প্রশ্ন খুঁজুন...' : 'Search guides and FAQs...'}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
        />
      </div>

      <div className="space-y-4">
        {filtered.map((guide) => {
          const isOpen = openId === guide.id;
          const title = lang === 'bn' ? guide.titleBn : guide.titleEn;
          const summary = lang === 'bn' ? guide.summaryBn : guide.summaryEn;
          const steps = lang === 'bn' ? guide.stepsBn : guide.stepsEn;

          return (
            <div
              key={guide.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? '' : guide.id)}
                className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-1">
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    {title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{summary}</p>
                </div>
                {isOpen ? (
                  <ChevronUp className="w-5 h-5 text-slate-400 shrink-0" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                )}
              </button>

              {isOpen && (
                <div className="px-6 pb-6 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  {steps.map((step, i) => (
                    <div key={i} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
                      <span className="font-mono-tabular text-xs font-semibold text-accent mt-0.5">
                        0{i + 1}.
                      </span>
                      <p>{step}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
