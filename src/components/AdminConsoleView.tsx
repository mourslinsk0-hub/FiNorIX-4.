import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CloudUpload,
  Download,
  Minus,
  Package,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type {
  Language,
  Order,
  OrderStatus,
  Product,
  UserProfile,
  UserRole,
} from '../types/marketplace';
import { SEED_PRODUCTS } from '../data/catalog';
import { getCopy } from '../i18n/translations';
import { BOOTSTRAP_ADMIN_EMAIL, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { ProductImage } from './ProductImage';

interface AdminConsoleViewProps {
  products: Product[];
  orders: Order[];
  usersList: UserProfile[];
  lang: Language;
  user: User | null;
  isAdmin: boolean;
  onSignIn: () => void;
  onOpenUserPanel: () => void;
  onProductUpdated: (product: Product) => void;
  onOrderUpdated: (orderId: string, status: OrderStatus) => void;
  onUserUpdated: (uid: string, patch: Partial<UserProfile>) => void;
}

type AdminTab = 'users' | 'inventory' | 'orders';

export const AdminConsoleView: React.FC<AdminConsoleViewProps> = ({
  products,
  orders,
  usersList,
  lang,
  user,
  isAdmin,
  onSignIn,
  onOpenUserPanel,
  onProductUpdated,
  onOrderUpdated,
  onUserUpdated,
}) => {
  const t = getCopy(lang);
  const [activeTab, setActiveTab] = useState<AdminTab>('users');

  // Inventory filter state
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'low'>('all');
  const [syncingCatalog, setSyncingCatalog] = useState(false);

  // Users filter state
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');

  // Orders filter state
  const [orderSearch, setOrderSearch] = useState('');

  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const metrics = useMemo(() => {
    const gmv = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.total, 0);
    const lowStock = products.filter((p) => p.stock <= 5).length;
    const totalStockUnits = products.reduce((sum, p) => sum + p.stock, 0);
    const sellersCount = usersList.filter((u) => u.role === 'seller').length;
    const adminsCount = usersList.filter((u) => u.role === 'admin').length;
    return {
      gmv,
      totalOrders: orders.length,
      activeSkus: products.length,
      lowStock,
      totalStockUnits,
      totalUsers: usersList.length,
      sellersCount,
      adminsCount,
    };
  }, [products, orders, usersList]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (stockFilter === 'low' && p.stock > 5) return false;
      if (q) {
        const hay = `${p.titleEn} ${p.titleBn} ${p.sku} ${p.sellerName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, search, stockFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return usersList.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (q) {
        const hay = `${u.displayName} ${u.uid} ${u.role}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [usersList, userSearch, roleFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (!q) return true;
      const hay = `${o.id} ${o.customerName} ${o.transactionId} ${o.shippingPhone}`.toLowerCase();
      return hay.includes(q);
    });
  }, [orders, orderSearch]);

  const handleRoleChange = async (targetUser: UserProfile, nextRole: UserRole) => {
    if (!isAdmin || !user || targetUser.uid === user.uid) return;
    setStatusMessage(null);
    const userPath = `users/${targetUser.uid}`;
    const adminPath = `admins/${targetUser.uid}`;
    try {
      await updateDoc(doc(db, userPath), {
        role: nextRole,
        updatedAt: serverTimestamp(),
      });

      if (nextRole === 'admin') {
        await setDoc(doc(db, adminPath), {
          uid: targetUser.uid,
          grantedBy: user.uid,
          createdAt: serverTimestamp(),
        });
      } else if (targetUser.role === 'admin') {
        await deleteDoc(doc(db, adminPath));
      }

      onUserUpdated(targetUser.uid, { role: nextRole });
      setStatusMessage(
        lang === 'bn'
          ? `${targetUser.displayName}-এর রোল "${nextRole}"-এ আপডেট হয়েছে।`
          : `Updated ${targetUser.displayName}'s role to ${nextRole}.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, userPath);
    }
  };

  const handleAdjustPoints = async (targetUser: UserProfile, delta: number) => {
    if (!isAdmin) return;
    setStatusMessage(null);
    const nextPoints = Math.min(1000000, Math.max(0, (targetUser.rewardPoints || 0) + delta));
    const userPath = `users/${targetUser.uid}`;
    try {
      await updateDoc(doc(db, userPath), {
        rewardPoints: nextPoints,
        updatedAt: serverTimestamp(),
      });
      onUserUpdated(targetUser.uid, { rewardPoints: nextPoints });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, userPath);
    }
  };

  const handleAdjustStock = async (product: Product, delta: number) => {
    if (!isAdmin) return;
    const nextStock = Math.max(0, product.stock + delta);
    const nextStatus = nextStock > 0 ? 'active' : 'out_of_stock';
    const path = `products/${product.id}`;
    try {
      await updateDoc(doc(db, path), {
        stock: nextStock,
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      onProductUpdated({ ...product, stock: nextStock, status: nextStatus });
    } catch {
      const payload = {
        ...product,
        stock: nextStock,
        status: nextStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, path), payload);
        onProductUpdated({ ...product, stock: nextStock, status: nextStatus });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    }
  };

  const handleToggleVerified = async (product: Product) => {
    if (!isAdmin) return;
    const nextVerified = !product.verifiedSeller;
    const path = `products/${product.id}`;
    try {
      await updateDoc(doc(db, path), {
        verifiedSeller: nextVerified,
        updatedAt: serverTimestamp(),
      });
      onProductUpdated({ ...product, verifiedSeller: nextVerified });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleSyncCatalogToCloud = async () => {
    if (!isAdmin) return;
    setSyncingCatalog(true);
    setStatusMessage(null);
    try {
      for (const item of SEED_PRODUCTS) {
        await setDoc(
          doc(db, `products/${item.id}`),
          {
            ...item,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }
      setStatusMessage(
        lang === 'bn'
          ? 'ক্যাটালগের সব পণ্য ক্লাউড ডাটাবেজে সিঙ্ক হয়েছে।'
          : 'All marketplace catalog SKUs synchronized to Firestore.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
    } finally {
      setSyncingCatalog(false);
    }
  };

  const handleAdminOrderStatus = async (order: Order, nextStatus: OrderStatus) => {
    if (!isAdmin) return;
    const path = `orders/${order.id}`;
    try {
      await updateDoc(doc(db, path), {
        status: nextStatus,
        trackingNote: `Admin updated stage to ${nextStatus.replace(/_/g, ' ')}`,
        updatedAt: serverTimestamp(),
      });
      onOrderUpdated(order.id, nextStatus);
      fetch('/api/realtime/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'order:status_changed',
          targetUserId: order.userId,
          payload: {
            orderId: order.id,
            status: nextStatus,
            title: lang === 'bn' ? 'অর্ডার আপডেট' : 'Order Update',
            body: `#${order.id.slice(0, 10)} → ${t.statusLabels[nextStatus]}`,
          },
        }),
      }).catch(() => {});
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleExportCsv = () => {
    const header = 'ID,SKU,Title,Category,Seller,Price,Stock,Sold,Status\n';
    const rows = products
      .map(
        (p) =>
          `"${p.id}","${p.sku}","${p.titleEn.replace(/"/g, '""')}","${p.category}","${p.sellerName}",${p.price},${p.stock},${p.soldCount},"${p.status}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bazarhaat-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const adminTabs: { id: AdminTab; label: string; count: number }[] = [
    {
      id: 'users',
      label: lang === 'bn' ? 'ইউজার ও রোল ম্যানেজমেন্ট' : 'Users & Roles',
      count: usersList.length,
    },
    {
      id: 'inventory',
      label: lang === 'bn' ? 'ইনভেন্টরি ও পণ্য' : 'Inventory & Catalog',
      count: products.length,
    },
    {
      id: 'orders',
      label: lang === 'bn' ? 'সব অর্ডার' : 'All Orders',
      count: orders.length,
    },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
            {t.adminTitle}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {isAdmin
              ? `${lang === 'bn' ? 'ভেরিফায়েড অ্যাডমিন সেশন' : 'Verified Admin Session'} · ${user?.email}`
              : `${lang === 'bn' ? 'অ্যাডমিন অনুমোদন প্রয়োজন' : 'Admin Privileges Required'} (${BOOTSTRAP_ADMIN_EMAIL})`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!user && (
            <button
              type="button"
              onClick={onSignIn}
              className="btn-accent px-4 py-2 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.signIn}
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={handleSyncCatalogToCloud}
              disabled={syncingCatalog}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'ক্লাউডে সিঙ্ক করুন' : 'Sync Catalog to Firestore'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.exportCsv}</span>
          </button>
        </div>
      </div>

      {/* Role Access Notice for Non-Admin / Signed-Out Visitors */}
      {!isAdmin && (
        <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                {user
                  ? lang === 'bn'
                    ? `আপনি বর্তমানে সাধারণ ইউজার (${user.email}) হিসেবে সাইন-ইন আছেন`
                    : `Signed in as standard user (${user.email})`
                  : lang === 'bn'
                    ? 'অ্যাডমিন প্যানেল আনলক করতে অ্যাডমিন অ্যাকাউন্ট দিয়ে সাইন-ইন করুন'
                    : 'Sign in with an Admin account to unlock User & Role controls'}
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {lang === 'bn'
                  ? `সকল ইউজারের রোল পরিবর্তন, ইনভেন্টরি নিয়ন্ত্রণ ও প্ল্যাটফর্ম অর্ডার পরিচালনার জন্য ${BOOTSTRAP_ADMIN_EMAIL} বা অনুমোদিত অ্যাডমিন অ্যাকাউন্ট প্রয়োজন।`
                  : `Managing platform users, roles, and inventory requires ${BOOTSTRAP_ADMIN_EMAIL} or an admin-granted account.`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenUserPanel}
              className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap"
            >
              {lang === 'bn' ? 'ইউজার প্যানেলে যান' : 'Go to User Panel'}
            </button>
            <button
              type="button"
              onClick={onSignIn}
              className="btn-accent px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              {user
                ? lang === 'bn'
                  ? 'অন্য অ্যাকাউন্টে সাইন-ইন'
                  : 'Switch Account'
                : t.signIn}
            </button>
          </div>
        </div>
      )}

      {statusMessage && (
        <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{statusMessage}</p>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'bn' ? 'প্ল্যাটফর্ম GMV' : 'Platform GMV'}
          </p>
          <p className="text-2xl font-bold font-mono-tabular text-slate-900 dark:text-slate-50">
            ৳{metrics.gmv.toLocaleString()}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-accent" />
            <span>{lang === 'bn' ? 'ইউজার / বিক্রেতা / অ্যাডমিন' : 'Users / Sellers / Admins'}</span>
          </p>
          <p className="text-2xl font-bold font-mono-tabular text-slate-900 dark:text-slate-50">
            {metrics.totalUsers} / {metrics.sellersCount} / {metrics.adminsCount}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Package className="w-3.5 h-3.5 text-accent" />
            <span>{lang === 'bn' ? 'সক্রিয় SKU / স্টক' : 'Active SKUs / Units'}</span>
          </p>
          <p className="text-2xl font-bold font-mono-tabular text-slate-900 dark:text-slate-50">
            {metrics.activeSkus} / {metrics.totalStockUnits}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
            <span>{lang === 'bn' ? 'লো-স্টক সতর্কতা (≤5)' : 'Low Stock Alerts (≤5)'}</span>
          </p>
          <p className="text-2xl font-bold font-mono-tabular text-amber-600 dark:text-amber-400">
            {metrics.lowStock}
          </p>
        </div>
      </div>

      {/* Segmented Admin Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto w-fit max-w-full">
        {adminTabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <span>{tab.label}</span>
              <span className="ml-1.5 font-mono-tabular opacity-75">({tab.count})</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Users & Roles Management */}
      {activeTab === 'users' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder={
                  lang === 'bn' ? 'নাম, রোল বা UID দিয়ে ইউজার খুঁজুন...' : 'Search users by name, role, or UID...'
                }
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {(['all', 'customer', 'seller', 'admin'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize cursor-pointer whitespace-nowrap shrink-0 ${
                    roleFilter === r
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {r === 'all' ? (lang === 'bn' ? 'সব ইউজার' : 'All') : r}
                </button>
              ))}
            </div>
          </div>

          {!isAdmin ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                {lang === 'bn'
                  ? 'ইউজার ডিরেক্টরি শুধুমাত্র অ্যাডমিন সেশনে দৃশ্যমান'
                  : 'User directory is restricted to verified Admin sessions'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'bn'
                  ? 'ডাটা নিরাপত্তার জন্য সাধারণ ইউজাররা অন্য ইউজারদের তালিকা দেখতে পারেন না।'
                  : 'Firestore rules isolate user records so only admins can list and assign roles.'}
              </p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
              {lang === 'bn' ? 'কোনো ইউজার পাওয়া যায়নি।' : 'No matching users found.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-6 py-3 font-medium">{lang === 'bn' ? 'ইউজার' : 'User'}</th>
                    <th className="px-4 py-3 font-medium">UID</th>
                    <th className="px-4 py-3 font-medium">{lang === 'bn' ? 'রোল নির্ধারণ' : 'Role'}</th>
                    <th className="px-4 py-3 font-medium">MFA</th>
                    <th className="px-4 py-3 font-medium">{lang === 'bn' ? 'পছন্দ' : 'Prefs'}</th>
                    <th className="px-6 py-3 font-medium text-right">
                      {lang === 'bn' ? 'রিওয়ার্ড পয়েন্ট' : 'Reward Points'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredUsers.map((u) => {
                    const isSelf = u.uid === user?.uid;
                    return (
                      <tr key={u.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                        <td className="px-6 py-3 font-medium text-slate-900 dark:text-slate-100">
                          {u.displayName}
                          {isSelf && (
                            <span className="ml-2 text-[11px] text-accent font-normal">
                              ({lang === 'bn' ? 'আপনি' : 'You'})
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono-tabular text-slate-500">
                          {u.uid.slice(0, 12)}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={u.role}
                            disabled={isSelf}
                            onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                            aria-label={`Role for ${u.displayName}`}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 disabled:opacity-60"
                          >
                            <option value="customer">customer</option>
                            <option value="seller">seller</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={
                              u.mfaEnabled
                                ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                                : 'text-slate-500 dark:text-slate-400'
                            }
                          >
                            {u.mfaEnabled
                              ? lang === 'bn'
                                ? 'সক্রিয়'
                                : 'Enabled'
                              : lang === 'bn'
                                ? 'বন্ধ'
                                : 'Off'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                          {u.preferredLang.toUpperCase()} · {u.theme}
                        </td>
                        <td className="px-6 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleAdjustPoints(u, -50)}
                              className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 font-mono-tabular text-[11px] cursor-pointer"
                            >
                              -50
                            </button>
                            <span className="font-mono-tabular font-semibold min-w-[48px] text-center text-slate-900 dark:text-slate-100">
                              {u.rewardPoints}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAdjustPoints(u, 50)}
                              className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 font-mono-tabular text-[11px] cursor-pointer"
                            >
                              +50
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Inventory Management Table */}
      {activeTab === 'inventory' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={lang === 'bn' ? 'SKU বা পণ্যের নাম খুঁজুন...' : 'Search SKUs or sellers...'}
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setStockFilter('all')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  stockFilter === 'all'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {lang === 'bn' ? 'সব SKU' : 'All SKUs'}
              </button>
              <button
                type="button"
                onClick={() => setStockFilter('low')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  stockFilter === 'low'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {lang === 'bn' ? 'লো-স্টক' : 'Low Stock'}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">SKU</th>
                  <th className="px-4 py-3 font-medium">Seller</th>
                  <th className="px-4 py-3 font-medium text-right">Price</th>
                  <th className="px-4 py-3 font-medium text-right">Stock</th>
                  <th className="px-6 py-3 font-medium text-right">Inventory Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-6 py-3 flex items-center gap-3">
                      <div className="w-10 h-8 rounded overflow-hidden shrink-0">
                        <ProductImage src={p.imageUrl} alt={p.titleEn} className="w-full h-full object-cover" />
                      </div>
                      <span className="font-medium text-slate-900 dark:text-slate-100 max-w-[220px] truncate">
                        {lang === 'bn' ? p.titleBn : p.titleEn}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono-tabular text-slate-500">{p.sku}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{p.sellerName}</td>
                    <td className="px-4 py-3 font-mono-tabular text-right">৳{p.price.toLocaleString()}</td>
                    <td
                      className={`px-4 py-3 font-mono-tabular text-right font-semibold ${
                        p.stock <= 5 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {p.stock}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!isAdmin}
                          onClick={() => handleAdjustStock(p, -1)}
                          className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                          aria-label="Decrease stock"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={!isAdmin}
                          onClick={() => handleAdjustStock(p, 10)}
                          className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 font-mono-tabular text-[11px] disabled:opacity-40 cursor-pointer"
                        >
                          +10
                        </button>
                        <button
                          type="button"
                          disabled={!isAdmin}
                          onClick={() => handleToggleVerified(p)}
                          className={`p-1.5 rounded border cursor-pointer disabled:opacity-40 ${
                            p.verifiedSeller
                              ? 'border-emerald-300 dark:border-emerald-700 text-emerald-600 dark:text-emerald-400'
                              : 'border-slate-200 dark:border-slate-700 text-slate-400'
                          }`}
                          title="Toggle Verified Seller"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Platform Order Override Ledger */}
      {activeTab === 'orders' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              {lang === 'bn' ? 'সব অর্ডার পরিচালনা' : 'Platform Order Fulfillment'}
            </h2>
            <div className="relative min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder={lang === 'bn' ? 'অর্ডার আইডি বা ক্রেতা খুঁজুন...' : 'Search order ID or customer...'}
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {!isAdmin ? (
            <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
              {lang === 'bn'
                ? 'সকল অর্ডার পরিচালনা করতে অ্যাডমিন অনুমোদন প্রয়োজন।'
                : 'Admin privileges required to manage platform-wide orders.'}
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
              {t.noOrders}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredOrders.map((ord) => (
                <div key={ord.id} className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div className="space-y-0.5">
                    <p className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                      #{ord.id.slice(0, 12)} · {ord.customerName}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      ৳{ord.total.toLocaleString()} · {ord.transactionId} · {ord.shippingPhone}
                    </p>
                  </div>
                  <select
                    value={ord.status}
                    onChange={(e) => handleAdminOrderStatus(ord, e.target.value as OrderStatus)}
                    className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200"
                  >
                    {(['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'] as OrderStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {t.statusLabels[st]}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
