export type HubRoute =
  | 'home'
  | 'profile'
  | 'group'
  | 'support'
  | 'access'
  | 'terminal'
  | 'plans';

export type PlanTier = 'free' | 'vip3' | 'vip5' | 'vip7' | 'pro' | 'vip';

export type AccountStatus = 'PENDING' | 'APPROVED' | 'SUSPENDED';

export type PaymentMethod = 'bkash' | 'nagad' | 'binance';

export type PaymentStatus = 'pending' | 'approved' | 'rejected';

export interface TradingPlatform {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  brandColor: string;
  cardGradient: string;
  shadowColor: string;
  defaultPairId: string;
  accentText: string;
  payoutLabel: string;
}

export interface VipPackageConfig {
  id: 'vip3' | 'vip5' | 'vip7';
  name: string;
  nameBn: string;
  days: number;
  usdPrice: number;
  bdtPrice: number;
  badgeText?: string;
  highlight?: boolean;
  features: string[];
}

export interface PaymentNumbersConfig {
  bkashPersonal: string;
  nagadPersonal: string;
  binancePayId: string;
}

export interface NoticeSettingsConfig {
  title: string;
  phoneDisplay: string;
  phoneIntl: string;
  announcementTextBn: string;
  noticeBodyBn: string;
  noticeBodyEn: string;
  riskWarningBn: string;
  riskWarningEn: string;
  telegramUrl: string;
  whatsappUrl: string;
  autoReplyEnabled: boolean;
  autoReplyMessageBn: string;
}

export interface AppSettingsDoc {
  packages: VipPackageConfig[];
  paymentNumbers: PaymentNumbersConfig;
  notice: NoticeSettingsConfig;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface VideoSlot {
  slot: 1 | 2;
  title: string;
  description: string;
  url: string;
  kind: 'upload' | 'url' | 'youtube' | 'empty';
  updatedAtLabel?: string;
}

export interface VideosConfigDoc {
  slot1: VideoSlot;
  slot2: VideoSlot;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface UserProfileData {
  uid?: string;
  fullName: string;
  email: string;
  mobile: string;
  pin: string;
  country: string;
  status: AccountStatus;
  deviceModel: string;
  plan: PlanTier;
  planLabel?: string;
  planExpiresAt?: string | null;
  activeKey?: string;
  avatarUrl: string;
  isGoogleLinked: boolean;
  role?: 'user' | 'admin';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PaymentRequestDoc {
  id: string;
  uid: string;
  userName: string;
  userEmail: string;
  userMobile: string;
  packageId: 'vip3' | 'vip5' | 'vip7';
  packageName: string;
  planDays: number;
  expectedUsd: number;
  expectedBdt: number;
  method: PaymentMethod;
  amountPaid: string;
  transactionId: string;
  status: PaymentStatus;
  issuedKey?: string;
  adminNote?: string;
  createdAt?: unknown;
  createdAtLabel?: string;
  reviewedAt?: unknown;
  reviewedBy?: string;
}

export interface LicenseKeyDoc {
  code: string;
  platformId: string; // 'ALL' or platform.id
  ownerUid: string; // 'ANY' or specific uid
  ownerEmail?: string;
  planDays: number;
  active: boolean;
  paymentVerified: boolean;
  expiresAtIso: string;
  note?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  createdBy?: string;
}

export interface ChatMessage {
  id: string;
  senderId?: string;
  senderName: string;
  senderRole?: 'member' | 'support' | 'admin' | 'vip';
  text: string;
  attachmentUrl?: string;
  timestamp: string;
  isSelf: boolean;
  isAutoReply?: boolean;
  likes?: number;
  likedByMe?: boolean;
}

export interface SupportThreadDoc {
  uid: string;
  userName: string;
  userEmail: string;
  lastMessage: string;
  lastSender: 'user' | 'admin' | 'bot';
  status: 'open' | 'resolved';
  unreadForAdmin: boolean;
  updatedAt?: unknown;
  updatedAtLabel?: string;
}

export interface AuditLogDoc {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  target: string;
  details: string;
  createdAt?: unknown;
  createdAtLabel?: string;
}
