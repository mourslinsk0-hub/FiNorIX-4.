import {
  AppSettingsDoc,
  TradingPlatform,
  VideosConfigDoc,
} from '../types/hub';

export const ADMIN_EMAIL = 'skmourslin23@gmail.com';

export const SUPPORT_CONTACT = {
  phoneDisplay: '01602717996',
  phoneIntl: '8801602717996',
  whatsappUrl:
    'https://wa.me/8801602717996?text=Hello%20FiNorIX%204.0%20Admin%2C%20I%20need%20help%20with%20my%20license%20key%20or%20VIP%20payment.',
  telegramUrl: 'https://t.me/finorix_official',
  announcementTextBn:
    'WhatsApp বা Telegram এ যোগাযোগ করুন কোনো সমস্যা হলে অথবা লাইসেন্স কি নিতে।',
};

export const DEFAULT_APP_SETTINGS: AppSettingsDoc = {
  packages: [
    {
      id: 'vip3',
      name: '3 Days VIP',
      nameBn: '৩ দিনের প্যাকেজ',
      days: 3,
      usdPrice: 50,
      bdtPrice: 6600,
      features: [
        'সকল ৮টি ট্রেডিং প্ল্যাটফর্মে অ্যাক্সেস কি',
        'লাইভ ক্যান্ডেলস্টিক চার্ট আনলক',
        'বাংলা টেকনিক্যাল অ্যানালাইসিস ওভারলে',
        'টেলিগ্রাম ও হোয়াটসঅ্যাপ সাপোর্ট',
      ],
    },
    {
      id: 'vip5',
      name: '5 Days VIP',
      nameBn: '৫ দিনের প্যাকেজ',
      days: 5,
      usdPrice: 70,
      bdtPrice: 8680,
      badgeText: 'Popular',
      highlight: true,
      features: [
        '৩ দিনের সকল সুবিধা অন্তর্ভুক্ত',
        'প্রায়োরিটি লাইভ সাপোর্ট ইনবক্স',
        'মাল্টি-পেয়ার ইন্ডিকেটর ও S/R ভিউ',
        'নিয়মিত আপডেট ও গাইড ভিডিও',
      ],
    },
    {
      id: 'vip7',
      name: '7 Days VIP',
      nameBn: '৭ দিনের প্যাকেজ',
      days: 7,
      usdPrice: 100,
      bdtPrice: 13080,
      badgeText: 'Best Value',
      features: [
        'সকল প্রিমিয়াম ট্রেডিং টুল আনলক',
        'ডেডিকেটেড অ্যাডমিন সাপোর্ট',
        'সেশন আপডেট ও কমিউনিটি ব্যাজ',
        '৭ দিন নিরবচ্ছিন্ন লাইসেন্স অ্যাক্সেস',
      ],
    },
  ],
  paymentNumbers: {
    bkashPersonal: '01352-890612',
    nagadPersonal: '01352-890612',
    binancePayId: '894388028',
  },
  notice: {
    title: 'Official Announcement',
    phoneDisplay: '01602717996',
    phoneIntl: '8801602717996',
    announcementTextBn:
      'লাইসেন্স কি নিতে বা পেমেন্ট ভেরিফিকেশনের জন্য WhatsApp / Telegram এ মেসেজ দিন।',
    noticeBodyBn:
      'আমাদের টুলটি RSI, EMA, MACD ও ক্যান্ডেল স্ট্রাকচার বিশ্লেষণ করে তথ্যমূলক মার্কেট ভিউ প্রদান করে। মার্কেট ট্রেডিংয়ে আর্থিক ঝুঁকি রয়েছে; দায়িত্বশীলভাবে ট্রেড করুন এবং রিয়েল ট্রেডের আগে ডেমোতে যাচাই করুন।',
    noticeBodyEn:
      'FiNorIX 4.0 provides indicator-based technical chart insights across supported brokers. Market trading involves financial risk; please trade responsibly and test strategies on Demo first.',
    riskWarningBn: 'মার্কেট ট্রেডিংয়ে আর্থিক ঝুঁকি রয়েছে; দায়িত্বশীলভাবে ট্রেড করুন',
    riskWarningEn: 'Market trading carries financial risk; trade responsibly.',
    telegramUrl: 'https://t.me/finorix_official',
    whatsappUrl: 'https://wa.me/8801602717996?text=Hello%20FiNorIX%204.0%20Admin',
    autoReplyEnabled: true,
    autoReplyMessageBn:
      'ধন্যবাদ! আপনার মেসেজটি পেয়েছি। লাইসেন্স কি নিতে হলে VIP প্যাকেজ থেকে পেমেন্ট সাবমিট করুন অথবা সরাসরি আমাদের WhatsApp (01602717996) / Telegram এ মেসেজ দিন। অ্যাডমিন শীঘ্রই উত্তর দেবেন।',
  },
};

export const DEFAULT_VIDEOS_CONFIG: VideosConfigDoc = {
  slot1: {
    slot: 1,
    title: 'ভিডিও ১: FiNorIX 4.0 ব্যবহারের নিয়ম',
    description:
      'অ্যাকাউন্ট ভেরিফিকেশন, প্যাকেজ নির্বাচন ও পেমেন্ট সাবমিট করার পূর্ণাঙ্গ গাইড।',
    url: '',
    kind: 'empty',
    updatedAtLabel: 'Not uploaded yet',
  },
  slot2: {
    slot: 2,
    title: 'ভিডিও ২: লাইসেন্স কি ও চার্ট আনলক',
    description:
      'অ্যাডমিনের দেওয়া সিক্রেট অ্যাক্সেস কি বসিয়ে ট্রেডিং প্ল্যাটফর্ম আনলক করার নিয়ম।',
    url: '',
    kind: 'empty',
    updatedAtLabel: 'Not uploaded yet',
  },
};

export const TRADING_PLATFORMS: TradingPlatform[] = [
  {
    id: 'olymp-trade',
    name: 'Olymp Trade',
    shortName: 'OLYMP',
    tagline: 'Fixed time & forex tools',
    brandColor: '#00A86B',
    cardGradient: 'from-[#00B877] to-[#00995E]',
    shadowColor: 'rgba(0, 168, 107, 0.26)',
    defaultPairId: 'EUR/USD',
    accentText: '#008754',
    payoutLabel: 'Live Feed',
  },
  {
    id: 'expert-option',
    name: 'Expert Option',
    shortName: 'EXPERT',
    tagline: '1m candle technical view',
    brandColor: '#FF6B1A',
    cardGradient: 'from-[#FF7D33] to-[#F25C0C]',
    shadowColor: 'rgba(255, 107, 26, 0.26)',
    defaultPairId: 'GBP/USD',
    accentText: '#D9530A',
    payoutLabel: 'Live Feed',
  },
  {
    id: 'iq-option',
    name: 'IQ Option',
    shortName: 'IQ OPT',
    tagline: 'OTC & binary chart view',
    brandColor: '#F5A623',
    cardGradient: 'from-[#FFB52E] to-[#EE9B12]',
    shadowColor: 'rgba(245, 166, 35, 0.26)',
    defaultPairId: 'EUR/GBP (OTC)',
    accentText: '#C97E08',
    payoutLabel: 'OTC Sync',
  },
  {
    id: 'binomo',
    name: 'Binomo',
    shortName: 'BINOMO',
    tagline: 'Trend & momentum alerts',
    brandColor: '#7B2FF7',
    cardGradient: 'from-[#8A44FF] to-[#6B21E8]',
    shadowColor: 'rgba(123, 47, 247, 0.26)',
    defaultPairId: 'USD/CAD (OTC)',
    accentText: '#6219DC',
    payoutLabel: 'OTC Sync',
  },
  {
    id: 'pocket-option',
    name: 'Pocket Option',
    shortName: 'POCKET',
    tagline: 'Quick mode chart view',
    brandColor: '#0095D9',
    cardGradient: 'from-[#0BA6EB] to-[#0086C9]',
    shadowColor: 'rgba(0, 149, 217, 0.26)',
    defaultPairId: 'USD/BDT (OTC)',
    accentText: '#0074AD',
    payoutLabel: 'OTC Sync',
  },
  {
    id: 'all-trading',
    name: 'All Trading Site',
    shortName: 'ALL HUB',
    tagline: 'Multi-broker scanner',
    brandColor: '#F04438',
    cardGradient: 'from-[#F75447] to-[#E5392E]',
    shadowColor: 'rgba(240, 68, 56, 0.26)',
    defaultPairId: 'BTC/USDT',
    accentText: '#C92C22',
    payoutLabel: '13+ Pairs',
  },
  {
    id: 'quotex',
    name: 'Quotex',
    shortName: 'QUOTEX',
    tagline: 'Candlestick analysis view',
    brandColor: '#5336E2',
    cardGradient: 'from-[#6247EE] to-[#4629CE]',
    shadowColor: 'rgba(83, 54, 226, 0.26)',
    defaultPairId: 'USD/CAD (OTC)',
    accentText: '#4325C9',
    payoutLabel: 'Live Feed',
  },
  {
    id: 'forex-trading',
    name: 'Forex Trading',
    shortName: 'FOREX',
    tagline: 'Major FX pairs & S/R map',
    brandColor: '#E91E63',
    cardGradient: 'from-[#F52D70] to-[#D61456]',
    shadowColor: 'rgba(233, 30, 99, 0.26)',
    defaultPairId: 'USD/JPY',
    accentText: '#BF0F4B',
    payoutLabel: 'FX Live',
  },
];

export function detectDeviceModel(): string {
  if (typeof navigator === 'undefined') return 'Web Browser';
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) {
    const match = ua.match(/Android\s[\d.]+;\s*([^;)]+)/i);
    if (match && match[1]) return match[1].trim().replace(/\sBuild.*/i, '');
    return 'Android Device';
  }
  if (/iPhone/i.test(ua)) return 'Apple iPhone';
  if (/iPad/i.test(ua)) return 'Apple iPad';
  if (/Macintosh/i.test(ua)) return 'Mac Desktop';
  if (/Windows/i.test(ua)) return 'Windows PC';
  if (/Linux/i.test(ua)) return 'Linux Workstation';
  return 'Web Terminal';
}

export function formatCurrentTimeLabel(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatDateTimeShort(date: Date = new Date()): string {
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function generateLicenseKeyCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const chunk = (len: number) =>
    Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `FNX-${chunk(4)}-${chunk(4)}`;
}

export function toYoutubeEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').trim();
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (u.pathname.startsWith('/embed/')) return url;
      if (u.pathname.startsWith('/shorts/')) {
        const id = u.pathname.replace('/shorts/', '').split('/')[0];
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function buildWhatsappLink(baseUrl: string, extraText?: string): string {
  const phone = baseUrl.match(/wa\.me\/(\d+)/)?.[1] ?? SUPPORT_CONTACT.phoneIntl;
  const msg = extraText
    ? extraText
    : 'Hello FiNorIX 4.0 Admin, I need help with my license key.';
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}
