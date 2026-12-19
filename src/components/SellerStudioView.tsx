import React, { useMemo, useState } from 'react';
import { BarChart3, Edit3, PackagePlus, Trash2, Truck } from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type { CategoryId, Language, Order, OrderStatus, Product } from '../types/marketplace';
import { MARKETPLACE_CATEGORIES, STUDIO_IMAGE_PRESETS } from '../data/catalog';
import { getCopy } from '../i18n/translations';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { ProductImage } from './ProductImage';

interface SellerStudioViewProps {
  products: Product[];
  orders: Order[];
  lang: Language;
  user: User | null;
  onSignIn: () => void;
  onProductSaved: (product: Product) => void;
  onProductDeleted: (productId: string) => void;
  onOrderUpdated: (orderId: string, status: OrderStatus) => void;
}

export const SellerStudioView: React.FC<SellerStudioViewProps> = ({
  products,
  orders,
  lang,
  user,
  onSignIn,
  onProductSaved,
  onProductDeleted,
  onOrderUpdated,
}) => {
  const t = getCopy(lang);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [titleEn, setTitleEn] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [descEn, setDescEn] = useState('');
  const [descBn, setDescBn] = useState('');
  const [category, setCategory] = useState<CategoryId>('electronics');
  const [price, setPrice] = useState('2490');
  const [originalPrice, setOriginalPrice] = useState('2990');
  const [stock, setStock] = useState('25');
  const [sku, setSku] = useState('');
  const [imageUrl, setImageUrl] = useState(STUDIO_IMAGE_PRESETS[0].url);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const sellerProducts = useMemo(() => {
    if (!user) return [];
    return products.filter((p) => p.sellerId === user.uid);
  }, [products, user]);

  const sellerOrders = useMemo(() => {
    if (!user) return [];
    return orders.filter((o) => o.sellerId === user.uid);
  }, [orders, user]);

  const metrics = useMemo(() => {
    const revenue = sellerOrders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.total, 0);
    const units = sellerProducts.reduce((sum, p) => sum + p.soldCount, 0);
    const avgRating = sellerProducts.length
      ? (sellerProducts.reduce((s, p) => s + p.rating, 0) / sellerProducts.length).toFixed(1)
      : '5.0';
    return {
      listings: sellerProducts.length,
      units,
      revenue,
      avgRating,
    };
  }, [sellerProducts, sellerOrders]);

  const resetForm = () => {
    setEditingId(null);
    setTitleEn('');
    setTitleBn('');
    setDescEn('');
    setDescBn('');
    setCategory('electronics');
    setPrice('2490');
    setOriginalPrice('2990');
    setStock('25');
    setSku('');
    setImageUrl(STUDIO_IMAGE_PRESETS[0].url);
  };

  const handleEditClick = (p: Product) => {
    setEditingId(p.id);
    setTitleEn(p.titleEn);
    setTitleBn(p.titleBn);
    setDescEn(p.descriptionEn);
    setDescBn(p.descriptionBn);
    setCategory(p.category);
    setPrice(String(p.price));
    setOriginalPrice(String(p.originalPrice || p.price));
    setStock(String(p.stock));
    setSku(p.sku);
    setImageUrl(p.imageUrl);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const numPrice = Math.max(1, Number(price) || 0);
    const numOrig = Math.max(numPrice, Number(originalPrice) || numPrice);
    const numStock = Math.max(0, Math.floor(Number(stock) || 0));

    if (titleEn.trim().length < 2 || titleBn.trim().length < 2) {
      setFeedback(lang === 'bn' ? 'বাংলা ও ইংরেজি নাম দিন।' : 'Enter both English and Bengali titles.');
      return;
    }

    setSaving(true);
    setFeedback(null);
    const prodId = editingId || `prod_${Date.now().toString(36)}`;
    const path = `products/${prodId}`;

    try {
      if (editingId) {
        await updateDoc(doc(db, path), {
          titleEn: titleEn.trim(),
          titleBn: titleBn.trim(),
          descriptionEn: descEn.trim() || titleEn.trim(),
          descriptionBn: descBn.trim() || titleBn.trim(),
          category,
          price: numPrice,
          originalPrice: numOrig,
          stock: numStock,
          sku: sku.trim() || `BH-${prodId.slice(-5).toUpperCase()}`,
          imageUrl: imageUrl.trim() || STUDIO_IMAGE_PRESETS[0].url,
          status: numStock > 0 ? 'active' : 'out_of_stock',
          updatedAt: serverTimestamp(),
        });
        const existing = sellerProducts.find((x) => x.id === editingId);
        if (existing) {
          onProductSaved({
            ...existing,
            titleEn: titleEn.trim(),
            titleBn: titleBn.trim(),
            descriptionEn: descEn.trim() || titleEn.trim(),
            descriptionBn: descBn.trim() || titleBn.trim(),
            category,
            price: numPrice,
            originalPrice: numOrig,
            stock: numStock,
            sku: sku.trim() || existing.sku,
            imageUrl: imageUrl.trim() || existing.imageUrl,
            status: numStock > 0 ? 'active' : 'out_of_stock',
          });
        }
      } else {
        const newProduct: Product = {
          id: prodId,
          sellerId: user.uid,
          sellerName: user.displayName || 'Marketplace Seller',
          titleEn: titleEn.trim(),
          titleBn: titleBn.trim(),
          descriptionEn: descEn.trim() || `${titleEn.trim()} — official seller listing`,
          descriptionBn: descBn.trim() || `${titleBn.trim()} — ভেরিফায়েড বিক্রেতার পণ্য`,
          category,
          price: numPrice,
          originalPrice: numOrig,
          stock: numStock,
          soldCount: 0,
          sku: sku.trim() || `BH-${prodId.slice(-5).toUpperCase()}`,
          imageUrl: imageUrl.trim() || STUDIO_IMAGE_PRESETS[0].url,
          rating: 5.0,
          reviewCount: 0,
          verifiedSeller: false,
          status: numStock > 0 ? 'active' : 'out_of_stock',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(doc(db, path), newProduct);
        onProductSaved({
          ...newProduct,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }

      setFeedback(lang === 'bn' ? 'পণ্য সফলভাবে প্রকাশিত হয়েছে!' : 'Product listing saved and published!');
      resetForm();
    } catch (err) {
      handleFirestoreError(err, editingId ? OperationType.UPDATE : OperationType.CREATE, path);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    const path = `products/${productId}`;
    try {
      await deleteDoc(doc(db, path));
      onProductDeleted(productId);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleAdvanceOrder = async (order: Order, nextStatus: OrderStatus) => {
    const path = `orders/${order.id}`;
    try {
      await updateDoc(doc(db, path), {
        status: nextStatus,
        trackingNote: `Seller updated stage to ${nextStatus.replace(/_/g, ' ')}`,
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
            title: lang === 'bn' ? 'অর্ডার আপডেট হয়েছে' : 'Order Status Updated',
            body: `#${order.id.slice(0, 10)} → ${t.statusLabels[nextStatus]}`,
          },
        }),
      }).catch(() => {});
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  if (!user) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-md mx-auto p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4">
          <PackagePlus className="w-10 h-10 mx-auto text-accent" />
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            {t.sellerTitle}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {lang === 'bn'
              ? 'পণ্য তালিকাভুক্ত করতে ও বিক্রেতা স্টুডিও ব্যবহার করতে গুগল অ্যাকাউন্ট দিয়ে সাইন ইন করুন।'
              : 'Sign in with Google to list products, manage stock, and fulfill customer orders.'}
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="btn-accent px-5 py-2.5 rounded-lg text-sm font-medium cursor-pointer"
          >
            {t.signIn}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
            {t.sellerTitle}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {user.displayName} · {user.email}
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: lang === 'bn' ? 'মোট পণ্য' : 'Active Listings', val: metrics.listings },
          { label: lang === 'bn' ? 'বিক্রিত ইউনিট' : 'Units Sold', val: metrics.units },
          { label: lang === 'bn' ? 'মোট আয়' : 'Seller Revenue', val: `৳${metrics.revenue.toLocaleString()}` },
          { label: lang === 'bn' ? 'গড় রেটিং' : 'Avg Rating', val: `${metrics.avgRating} ★` },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</p>
            <p className="text-2xl font-bold font-mono-tabular text-slate-900 dark:text-slate-50">
              {kpi.val}
            </p>
          </div>
        ))}
      </div>

      {/* Interactive Chart + Product Listing Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSaveProduct}
          className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              {editingId ? t.editProduct : t.addProduct}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-slate-500 hover:underline cursor-pointer"
              >
                {lang === 'bn' ? 'নতুন তৈরি করুন' : 'Cancel Edit'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              placeholder="Product Title (English)"
              className="px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              required
              value={titleBn}
              onChange={(e) => setTitleBn(e.target.value)}
              placeholder="পণ্যের নাম (বাংলায়)"
              className="px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CategoryId)}
              className="px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            >
              {MARKETPLACE_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {lang === 'bn' ? c.labelBn : c.labelEn}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="SKU (e.g. BH-TECH-99)"
              className="px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono-tabular text-slate-900 dark:text-slate-100"
            />
            <input
              type="number"
              min={1}
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Price (৳)"
              className="px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono-tabular text-slate-900 dark:text-slate-100"
            />
            <input
              type="number"
              min={0}
              required
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="Stock Quantity"
              className="px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono-tabular text-slate-900 dark:text-slate-100"
            />
            <textarea
              rows={2}
              value={descEn}
              onChange={(e) => setDescEn(e.target.value)}
              placeholder="Description (English)"
              className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            />
            <textarea
              rows={2}
              value={descBn}
              onChange={(e) => setDescBn(e.target.value)}
              placeholder="পণ্যের বিবরণ (বাংলায়)"
              className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400 block">
              {lang === 'bn' ? 'পণ্যের ছবি নির্বাচন করুন' : 'Product Studio Image'}
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {STUDIO_IMAGE_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setImageUrl(preset.url)}
                  className={`aspect-[4/3] rounded-lg overflow-hidden border-2 cursor-pointer ${
                    imageUrl === preset.url
                      ? 'border-[var(--accent)]'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {feedback && (
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{feedback}</p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="btn-accent px-5 py-2.5 rounded-lg text-sm font-medium cursor-pointer disabled:opacity-50"
          >
            {saving ? '...' : t.saveProduct}
          </button>
        </form>

        {/* Interactive Category Performance SVG Chart */}
        <div className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-accent" />
              <span>{lang === 'bn' ? 'বিক্রয় বিশ্লেষণ' : 'Catalog Stock & Demand'}</span>
            </h2>
          </div>

          <div className="space-y-3 pt-2">
            {(sellerProducts.length > 0 ? sellerProducts : products.slice(0, 5))
              .slice(0, 5)
              .map((p) => {
                const pct = Math.min(100, Math.max(8, Math.round((p.stock / 60) * 100)));
                return (
                  <div key={p.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 dark:text-slate-300 truncate max-w-[220px]">
                        {lang === 'bn' ? p.titleBn : p.titleEn}
                      </span>
                      <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                        {p.stock} {lang === 'bn' ? 'টি' : 'left'}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      {/* Seller Product Listings Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            {lang === 'bn' ? 'আপনার তালিকাভুক্ত পণ্যসমূহ' : 'Your Listed Products'} ({sellerProducts.length})
          </h2>
        </div>

        {sellerProducts.length === 0 ? (
          <p className="p-6 text-xs text-slate-500 dark:text-slate-400">
            {lang === 'bn'
              ? 'আপনি এখনো কোনো পণ্য তালিকাভুক্ত করেননি। উপরের ফর্ম থেকে প্রথম পণ্য যোগ করুন।'
              : 'You have not listed any products yet. Use the form above to publish your first product.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">SKU</th>
                  <th className="px-4 py-3 font-medium text-right">Price</th>
                  <th className="px-4 py-3 font-medium text-right">Stock</th>
                  <th className="px-6 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {sellerProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-6 py-3 flex items-center gap-3">
                      <div className="w-10 h-8 rounded overflow-hidden shrink-0">
                        <ProductImage src={p.imageUrl} alt={p.titleEn} className="w-full h-full object-cover" />
                      </div>
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        {lang === 'bn' ? p.titleBn : p.titleEn}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono-tabular text-slate-500">{p.sku}</td>
                    <td className="px-4 py-3 font-mono-tabular text-right">৳{p.price.toLocaleString()}</td>
                    <td className="px-4 py-3 font-mono-tabular text-right">{p.stock}</td>
                    <td className="px-6 py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => handleEditClick(p)}
                        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id)}
                        className="p-1.5 rounded hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Seller Incoming Orders Fulfillment */}
      {sellerOrders.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <Truck className="w-4 h-4 text-accent" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              {lang === 'bn' ? 'বিক্রেতা অর্ডার ম্যানেজমেন্ট' : 'Incoming Orders to Fulfill'}
            </h2>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {sellerOrders.map((ord) => (
              <div key={ord.id} className="p-4 px-6 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div>
                  <p className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                    #{ord.id.slice(0, 12)} · {ord.customerName}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">
                    ৳{ord.total.toLocaleString()} · {t.statusLabels[ord.status]}
                  </p>
                </div>
                {ord.status !== 'delivered' && ord.status !== 'cancelled' && (
                  <select
                    value={ord.status}
                    onChange={(e) => handleAdvanceOrder(ord, e.target.value as OrderStatus)}
                    className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium"
                  >
                    {(['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered'] as OrderStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {t.statusLabels[st]}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
