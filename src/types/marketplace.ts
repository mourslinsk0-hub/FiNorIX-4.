export type Language = 'bn' | 'en';
export type ThemeMode = 'light' | 'dark';
export type AccentTheme = 'terracotta' | 'emerald' | 'indigo' | 'crimson';
export type UserRole = 'customer' | 'seller' | 'admin';

export type CategoryId =
  | 'electronics'
  | 'fashion'
  | 'home'
  | 'beauty'
  | 'computing'
  | 'groceries'
  | 'sports'
  | 'books'
  | 'automotive'
  | 'kids';

export type PaymentMethod = 'bkash' | 'nagad' | 'rocket' | 'card' | 'cod';
export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  rewardPoints: number;
  mfaEnabled: boolean;
  preferredLang: Language;
  theme: ThemeMode;
  accentColor: AccentTheme;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivateInfo {
  uid: string;
  email?: string;
  phone?: string;
  shippingAddress?: string;
  city?: string;
  postalCode?: string;
  personalizedOffersConsent: boolean;
  pushNotificationsEnabled: boolean;
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  sellerId: string;
  sellerName: string;
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  category: CategoryId;
  price: number;
  originalPrice?: number;
  stock: number;
  soldCount: number;
  sku: string;
  imageUrl: string;
  rating: number;
  reviewCount: number;
  verifiedSeller: boolean;
  status: 'active' | 'paused' | 'out_of_stock';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProductReview {
  id: string;
  productId: string;
  userId: string;
  reviewerName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt?: unknown;
}

export interface OrderItem {
  productId: string;
  titleEn: string;
  titleBn: string;
  price: number;
  quantity: number;
  imageUrl: string;
}

export interface Order {
  id: string;
  userId: string;
  sellerId: string;
  customerName: string;
  shippingPhone: string;
  shippingAddress: string;
  paymentMethod: PaymentMethod;
  paymentStatus: 'paid' | 'pending_cod';
  transactionId: string;
  subtotal: number;
  discount: number;
  pointsRedeemed: number;
  pointsEarned: number;
  total: number;
  status: OrderStatus;
  trackingNote?: string;
  items: OrderItem[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  type: 'order' | 'offer' | 'security' | 'system';
  read: boolean;
  createdAt?: unknown;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface PersonalizedOffer {
  title: string;
  description: string;
  code: string;
  discountPercent: number;
  category: string;
}

export type UserTab = 'orders' | 'wishlist' | 'profile' | 'security';

export type AppView = 'storefront' | 'user' | 'seller' | 'admin' | 'help';
