import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bell,
  Cloud,
  Download,
  Heart,
  KeyRound,
  Lock,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Upload,
  User as UserIcon,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type {
  Language,
  Order,
  OrderStatus,
  Product,
  UserPrivateInfo,
  UserProfile,
  UserTab,
} from '../types/marketplace';
import { getCopy } from '../i18n/translations';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { OrderTrackingView } from './OrderTrackingView';
import { ProductImage } from './ProductImage';

interface UserDashboardViewProps {
  user: User | null;
  profile: UserProfile | null;
  privateInfo: UserPrivateInfo | null;
  isAdmin: boolean;
  lang: Language;
  activeTab: UserTab;
  onChangeTab: (tab: UserTab) => void;
  orders: Order[];
  products: Product[];
  wishlistIds: Set<string>;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenAdmin: () => void;
  onOpenStore: () => void;
  onOrderUpdated: (orderId: string, status: OrderStatus) => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
  onProfileUpdated: (patch: Partial<UserProfile>) => void;
  onPrivateUpdated: (patch: Partial<UserPrivateInfo>) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => Promise<void>;
}

export const UserDashboardView: React.FC<UserDashboardViewProps> = ({
  user,
  profile,
  privateInfo,
  isAdmin,
  lang,
  activeTab,
  onChangeTab,
  orders,
  products,
  wishlistIds,
  onSignIn,
  onSignOut,
  onOpenAdmin,
  onOpenStore,
  onOrderUpdated,
  onToggleWishlist,
  onAddToCart,
  onSelectProduct,
  onProfileUpdated,
  onPrivateUpdated,
  onExportBackup,
  onImportBackup,
}) => {
  const t = getCopy(lang);

  // Profile & shipping state
  const [displayName, setDisplayName] = useState(profile?.displayName || user?.displayName || '');
  const [phone, setPhone] = useState(privateInfo?.phone || '');
  const [shippingAddress, setShippingAddress] = useState(privateInfo?.shippingAddress || '');
  const [city, setCity] = useState(privateInfo?.city || 'Dhaka');
  const [postalCode, setPostalCode] = useState(privateInfo?.postalCode || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileStatus, setProfileStatus] = useState<string | null>(null);

  // MFA & security state
  const [mfaSetupData, setMfaSetupData] = useState<{
    secret: string;
    recoveryCodes: string[];
    currentOtpPreview: string;
  } | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [securityMsg, setSecurityMsg] = useState<string | null>(null);

  useEffect(() => {
    setDisplayName(profile?.displayName || user?.displayName || '');
  }, [profile?.displayName, user?.displayName]);

  useEffect(() => {
    setPhone(privateInfo?.phone || '');
    setShippingAddress(privateInfo?.shippingAddress || '');
    setCity(privateInfo?.city || 'Dhaka');
    setPostalCode(privateInfo?.postalCode || '');
  }, [privateInfo]);

  const buyerOrders = useMemo(() => {
    if (!user) return [];
    return orders.filter((o) => o.userId === user.uid);
  }, [orders, user]);

  const wishlistProducts = useMemo(() => {
    return products.filter((p) => wishlistIds.has(p.id));
  }, [products, wishlistIds]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const cleanName = displayName.trim().slice(0, 100);
    if (!cleanName) {
      setProfileStatus(lang === 'bn' ? 'দয়া করে আপনার নাম লিখুন।' : 'Display name cannot be empty.');
      return;
    }

    setSavingProfile(true);
    setProfileStatus(null);
    const userPath = `users/${user.uid}`;
    const privatePath = `users/${user.uid}/private/profile`;

    try {
      await updateDoc(doc(db, userPath), {
        displayName: cleanName,
        updatedAt: serverTimestamp(),
      });
      onProfileUpdated({ displayName: cleanName });

      const privatePatch = {
        uid: user.uid,
        email: (user.email || '').slice(0, 160),
        phone: phone.trim().slice(0, 32),
        shippingAddress: shippingAddress.trim().slice(0, 300),
        city: city.trim().slice(0, 80),
        postalCode: postalCode.trim().slice(0, 20),
        personalizedOffersConsent: privateInfo?.personalizedOffersConsent ?? true,
        pushNotificationsEnabled: privateInfo?.pushNotificationsEnabled ?? true,
        updatedAt: serverTimestamp(),
      };

      await setDoc(doc(db, privatePath), privatePatch, { merge: true });
      onPrivateUpdated({
        phone: privatePatch.phone,
        shippingAddress: privatePatch.shippingAddress,
        city: privatePatch.city,
        postalCode: privatePatch.postalCode,
      });

      setProfileStatus(
        lang === 'bn'
          ? 'প্রোফাইল ও ডেলিভারি ঠিকানা ক্লাউডে সংরক্ষিত হয়েছে।'
          : 'Profile and delivery address saved to cloud.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, privatePath);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSetupMfa = async () => {
    if (!user) return;
    setSecurityMsg(null);
    const res = await fetch('/api/mfa/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uid: user.uid, email: user.email }),
    });
    const data = await res.json();
    setMfaSetupData(data);
  };

  const handleVerifyEnableMfa = async () => {
    if (!user) return;
    const res = await fetch('/api/mfa/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uid: user.uid, code: otpInput }),
    });
    const data = await res.json();
    if (!res.ok || !data.verified) {
      setSecurityMsg(data.error || (lang === 'bn' ? 'সঠিক ৬-সংখ্যার কোড দিন।' : 'Invalid OTP code.'));
      return;
    }

    const path = `users/${user.uid}`;
    try {
      await updateDoc(doc(db, path), {
        mfaEnabled: true,
        updatedAt: serverTimestamp(),
      });
      onProfileUpdated({ mfaEnabled: true });
      setMfaSetupData(null);
      setOtpInput('');
      setSecurityMsg(
        lang === 'bn' ? 'MFA নিরাপত্তা সফলভাবে সক্রিয় হয়েছে!' : 'MFA security enabled on your account!'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleDisableMfa = async () => {
    if (!user) return;
    const path = `users/${user.uid}`;
    try {
      await updateDoc(doc(db, path), {
        mfaEnabled: false,
        updatedAt: serverTimestamp(),
      });
      onProfileUpdated({ mfaEnabled: false });
      setSecurityMsg(lang === 'bn' ? 'MFA বন্ধ করা হয়েছে।' : 'MFA disabled.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleTogglePrivacy = async (
    field: 'personalizedOffersConsent' | 'pushNotificationsEnabled'
  ) => {
    if (!user) return;
    const nextVal = !(privateInfo?.[field] ?? true);
    if (field === 'pushNotificationsEnabled' && nextVal && 'Notification' in window) {
      await Notification.requestPermission();
    }
    const path = `users/${user.uid}/private/profile`;
    try {
      await setDoc(
        doc(db, path),
        {
          uid: user.uid,
          email: user.email || '',
          personalizedOffersConsent:
            field === 'personalizedOffersConsent'
              ? nextVal
              : privateInfo?.personalizedOffersConsent ?? true,
          pushNotificationsEnabled:
            field === 'pushNotificationsEnabled'
              ? nextVal
              : privateInfo?.pushNotificationsEnabled ?? true,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      onPrivateUpdated({ [field]: nextVal });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  if (!user) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-xl mx-auto p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5 text-center">
          <UserIcon className="w-10 h-10 mx-auto text-accent" />
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
              {t.userPanelTitle}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {lang === 'bn'
                ? 'আপনার অর্ডার ট্র্যাকিং, পছন্দের তালিকা, রিওয়ার্ড পয়েন্ট, ডেলিভারি ঠিকানা এবং MFA নিরাপত্তা পরিচালনা করতে গুগল দিয়ে সাইন ইন করুন।'
                : 'Sign in with Google to manage live order tracking, wishlist items, delivery addresses, reward points, and MFA security.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onSignIn}
              className="btn-accent px-6 py-2.5 rounded-lg text-sm font-medium cursor-pointer"
            >
              {t.signIn}
            </button>
            <button
              type="button"
              onClick={onOpenStore}
              className="px-5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {t.navStore}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const roleLabel =
    profile?.role === 'admin' || isAdmin
      ? lang === 'bn'
        ? 'অ্যাডমিন'
        : 'Admin'
      : profile?.role === 'seller'
        ? lang === 'bn'
          ? 'বিক্রেতা'
          : 'Seller'
        : lang === 'bn'
          ? 'ক্রেতা (ইউজার)'
          : 'Customer';

  const tabs: { id: UserTab; label: string; count?: number }[] = [
    {
      id: 'orders',
      label: lang === 'bn' ? 'অর্ডার ও ট্র্যাকিং' : 'Orders & Tracking',
      count: buyerOrders.length,
    },
    {
      id: 'wishlist',
      label: lang === 'bn' ? 'পছন্দের তালিকা' : 'Wishlist',
      count: wishlistProducts.length,
    },
    {
      id: 'profile',
      label: lang === 'bn' ? 'প্রোফাইল ও ঠিকানা' : 'Profile & Address',
    },
    {
      id: 'security',
      label: lang === 'bn' ? 'নিরাপত্তা ও ব্যাকআপ' : 'Security & Backup',
    },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
            {profile?.displayName || user.displayName || t.userPanelTitle}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>{user.email}</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-700 dark:text-slate-300">{roleLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">UID: {user.uid.slice(0, 10)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="btn-accent px-4 py-2 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
            >
              {lang === 'bn' ? 'অ্যাডমিন প্যানেলে যান' : 'Open Admin Panel'}
            </button>
          )}
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.signOut}</span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5 text-accent" />
            <span>{lang === 'bn' ? 'মোট অর্ডার' : 'My Orders'}</span>
          </p>
          <p className="text-2xl font-bold font-mono-tabular text-slate-900 dark:text-slate-50">
            {buyerOrders.length}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Heart className="w-3.5 h-3.5 text-accent" />
            <span>{lang === 'bn' ? 'পছন্দের পণ্য' : 'Wishlist Items'}</span>
          </p>
          <p className="text-2xl font-bold font-mono-tabular text-slate-900 dark:text-slate-50">
            {wishlistProducts.length}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-accent" />
            <span>{lang === 'bn' ? 'রিওয়ার্ড পয়েন্ট' : 'Reward Points'}</span>
          </p>
          <p className="text-2xl font-bold font-mono-tabular text-slate-900 dark:text-slate-50">
            {profile?.rewardPoints ?? 0}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-accent" />
            <span>{lang === 'bn' ? 'MFA নিরাপত্তা' : 'MFA Security'}</span>
          </p>
          <p
            className={`text-lg font-bold ${
              profile?.mfaEnabled
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-700 dark:text-slate-300'
            }`}
          >
            {profile?.mfaEnabled
              ? lang === 'bn'
                ? 'সক্রিয়'
                : 'Enabled'
              : lang === 'bn'
                ? 'সক্রিয় নয়'
                : 'Not Enabled'}
          </p>
        </div>
      </div>

      {/* Segmented Workspace Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto w-fit max-w-full">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className={`px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isActive
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span className="ml-1.5 font-mono-tabular opacity-75">({tab.count})</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Orders & Real-Time Tracking */}
      {activeTab === 'orders' && (
        <div className="-mx-4 sm:-mx-6 lg:-mx-8 -my-8">
          <OrderTrackingView
            orders={buyerOrders}
            lang={lang}
            user={user}
            onSignIn={onSignIn}
            onOrderUpdated={onOrderUpdated}
          />
        </div>
      )}

      {/* Tab 2: Wishlist */}
      {activeTab === 'wishlist' && (
        <section className="space-y-4">
          {wishlistProducts.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <Heart className="w-8 h-8 mx-auto text-slate-400" />
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {lang === 'bn'
                  ? 'আপনার পছন্দের তালিকায় এখনো কোনো পণ্য যোগ করা হয়নি।'
                  : 'Your wishlist is currently empty.'}
              </p>
              <button
                type="button"
                onClick={onOpenStore}
                className="btn-accent px-5 py-2 rounded-lg text-xs font-medium cursor-pointer"
              >
                {t.heroCta}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {wishlistProducts.map((product) => (
                <article
                  key={product.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800 cursor-pointer"
                  >
                    <ProductImage
                      src={product.imageUrl}
                      alt={lang === 'bn' ? product.titleBn : product.titleEn}
                      className="w-full h-full object-cover"
                    />
                  </button>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {product.sellerName} · {product.category}
                      </p>
                      <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                        {lang === 'bn' ? product.titleBn : product.titleEn}
                      </h3>
                      <p className="text-base font-bold font-mono-tabular text-slate-900 dark:text-slate-50">
                        ৳{product.price.toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={product.stock <= 0}
                        onClick={() => onAddToCart(product)}
                        className="btn-accent flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer disabled:opacity-40"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>{product.stock > 0 ? t.addToCart : t.outOfStock}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleWishlist(product.id)}
                        aria-label="Remove from wishlist"
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Tab 3: Profile & Delivery Address */}
      {activeTab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5"
        >
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-accent" />
              <span>
                {lang === 'bn' ? 'প্রোফাইল ও ডিফল্ট ডেলিভারি ঠিকানা' : 'Profile & Default Delivery Address'}
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {lang === 'bn'
                ? 'আপনার ব্যক্তিগত ঠিকানা এবং ফোন নম্বর নিরাপদ প্রাইভেট সাব-কালেকশনে সংরক্ষিত থাকে।'
                : 'Your phone and shipping address are isolated in your encrypted private profile subcollection.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1.5">
              <span className="font-medium text-slate-700 dark:text-slate-300">{t.fullName}</span>
              <input
                type="text"
                required
                maxLength={100}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="space-y-1.5">
              <span className="font-medium text-slate-700 dark:text-slate-300">{t.phoneNumber}</span>
              <input
                type="tel"
                maxLength={32}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+880 17XX-XXXXXX"
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono-tabular"
              />
            </label>

            <label className="space-y-1.5 sm:col-span-2">
              <span className="font-medium text-slate-700 dark:text-slate-300">{t.address}</span>
              <input
                type="text"
                maxLength={300}
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder={lang === 'bn' ? 'বাসা, রোড ও এলাকা লিখুন' : 'House, street, and area'}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="space-y-1.5">
              <span className="font-medium text-slate-700 dark:text-slate-300">{t.city}</span>
              <input
                type="text"
                maxLength={80}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="space-y-1.5">
              <span className="font-medium text-slate-700 dark:text-slate-300">{t.postalCode}</span>
              <input
                type="text"
                maxLength={20}
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="1212"
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono-tabular"
              />
            </label>
          </div>

          {profileStatus && (
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {profileStatus}
            </p>
          )}

          <button
            type="submit"
            disabled={savingProfile}
            className="btn-accent px-5 py-2.5 rounded-lg text-xs font-medium cursor-pointer disabled:opacity-50"
          >
            {savingProfile
              ? lang === 'bn'
                ? 'সংরক্ষণ হচ্ছে...'
                : 'Saving...'
              : lang === 'bn'
                ? 'প্রোফাইল সংরক্ষণ করুন'
                : 'Save Profile'}
          </button>
        </form>
      )}

      {/* Tab 4: Security (MFA), Privacy & Backup */}
      {activeTab === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Multi-Factor Authentication (MFA) */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-accent" />
                  <span>
                    {lang === 'bn'
                      ? 'মাল্টি-ফ্যাক্টর অথেনটিকেশন (TOTP MFA)'
                      : 'Multi-Factor Authentication (TOTP MFA)'}
                  </span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'bn'
                    ? 'চেকআউট এবং অ্যাকাউন্ট নিরাপত্তার জন্য ৬-সংখ্যার TOTP যাচাইকরণ যুক্ত করুন।'
                    : 'Protect checkout and account changes with RFC 6238 6-digit TOTP codes.'}
                </p>
              </div>
              {profile?.mfaEnabled ? (
                <button
                  type="button"
                  onClick={handleDisableMfa}
                  className="px-3.5 py-2 rounded-lg border border-rose-300 dark:border-rose-800 text-xs font-medium text-rose-600 dark:text-rose-400 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {lang === 'bn' ? 'MFA বন্ধ করুন' : 'Disable MFA'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSetupMfa}
                  className="btn-accent px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
                >
                  {lang === 'bn' ? 'MFA চালু করুন' : 'Enable MFA'}
                </button>
              )}
            </div>

            {mfaSetupData && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-3 text-xs">
                <p className="font-medium text-slate-800 dark:text-slate-200">
                  Secret Key: <code className="font-mono-tabular select-all">{mfaSetupData.secret}</code>
                </p>
                <p className="text-slate-600 dark:text-slate-300">
                  Current 6-digit TOTP Code:{' '}
                  <strong className="font-mono-tabular text-accent">{mfaSetupData.currentOtpPreview}</strong>
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  Recovery Codes: {mfaSetupData.recoveryCodes.join(' · ')}
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    placeholder="Enter 6-digit code"
                    className="flex-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono-tabular"
                  />
                  <button
                    type="button"
                    onClick={handleVerifyEnableMfa}
                    className="btn-accent px-4 py-2 rounded-lg font-medium cursor-pointer"
                  >
                    Verify
                  </button>
                </div>
              </div>
            )}

            {securityMsg && (
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{securityMsg}</p>
            )}
          </div>

          {/* Privacy & Backup */}
          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Lock className="w-4 h-4 text-accent" />
                <span>{lang === 'bn' ? 'ডাটা প্রাইভেসি ও পুশ নোটিফিকেশন' : 'Data Privacy & Notifications'}</span>
              </h2>

              <label className="flex items-center justify-between gap-4 text-xs text-slate-700 dark:text-slate-300 cursor-pointer py-1">
                <span>
                  {lang === 'bn'
                    ? 'পার্সোনালাইজড অফার ও স্মার্ট সুপারিশ অনুমোদন করুন'
                    : 'Allow personalized AI offers based on browsing preferences'}
                </span>
                <input
                  type="checkbox"
                  checked={privateInfo?.personalizedOffersConsent ?? true}
                  onChange={() => handleTogglePrivacy('personalizedOffersConsent')}
                  className="accent-[var(--accent)]"
                />
              </label>

              <label className="flex items-center justify-between gap-4 text-xs text-slate-700 dark:text-slate-300 cursor-pointer py-1">
                <span className="flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5" />
                  {t.enablePush}
                </span>
                <input
                  type="checkbox"
                  checked={privateInfo?.pushNotificationsEnabled ?? true}
                  onChange={() => handleTogglePrivacy('pushNotificationsEnabled')}
                  className="accent-[var(--accent)]"
                />
              </label>
            </div>

            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Cloud className="w-4 h-4 text-accent" />
                  <span>{lang === 'bn' ? 'ব্যাকআপ ও ক্লাউড সিঙ্ক' : 'Backup & Cloud Sync'}</span>
                </h2>
                <span className="text-xs text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'ক্লাউড সিঙ্ক সক্রিয়' : 'Firestore Sync Active'}
                </span>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onExportBackup}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'ব্যাকআপ ডাউনলোড (.JSON)' : 'Download Backup (.JSON)'}</span>
                </button>
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'ব্যাকআপ রিস্টোর করুন' : 'Restore Backup'}</span>
                  <input
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        await onImportBackup(file);
                        setSecurityMsg(
                          lang === 'bn' ? 'ব্যাকআপ রিস্টোর হয়েছে!' : 'Backup restored successfully!'
                        );
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
