import React from 'react';
import { CheckCircle2, Clock, PackageCheck, ShieldAlert, Truck, XCircle } from 'lucide-react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type { Language, Order } from '../types/marketplace';
import { ORDER_STEPS } from '../data/catalog';
import { getCopy } from '../i18n/translations';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { ProductImage } from './ProductImage';

interface OrderTrackingViewProps {
  orders: Order[];
  lang: Language;
  user: User | null;
  onSignIn: () => void;
  onOrderUpdated: (orderId: string, status: Order['status']) => void;
}

export const OrderTrackingView: React.FC<OrderTrackingViewProps> = ({
  orders,
  lang,
  user,
  onSignIn,
  onOrderUpdated,
}) => {
  const t = getCopy(lang);

  const handleCancelOrder = async (order: Order) => {
    if (!user || order.status !== 'placed') return;
    const path = `orders/${order.id}`;
    try {
      await updateDoc(doc(db, path), {
        status: 'cancelled',
        trackingNote: lang === 'bn' ? 'গ্রাহক কর্তৃক বাতিল' : 'Cancelled by customer',
        updatedAt: serverTimestamp(),
      });
      onOrderUpdated(order.id, 'cancelled');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  if (!user) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-md mx-auto p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4">
          <Truck className="w-10 h-10 mx-auto text-accent" />
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            {t.orderTrackingTitle}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {lang === 'bn'
              ? 'আপনার অর্ডারগুলো রিয়েল-টাইমে ট্র্যাক করতে অনুগ্রহ করে গুগল দিয়ে সাইন ইন করুন।'
              : 'Sign in with Google to track your live shipments and order receipts.'}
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
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
            {t.orderTrackingTitle}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {lang === 'bn'
              ? 'ফায়ারস্টোর ও ওয়েবসকেটের মাধ্যমে রিয়েল-টাইম সিঙ্ক সক্রিয়'
              : 'Live Firestore & WebSocket status synchronization'}
          </p>
        </div>
        <span className="text-xs font-mono-tabular text-slate-600 dark:text-slate-300">
          {orders.length} {lang === 'bn' ? 'টি অর্ডার' : 'Orders'}
        </span>
      </div>

      {orders.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-sm text-slate-500 dark:text-slate-400">{t.noOrders}</p>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const currentStepIdx = ORDER_STEPS.indexOf(order.status);
            const isCancelled = order.status === 'cancelled';

            return (
              <article
                key={order.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-6"
              >
                {/* Header Metadata */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                        #{order.id.slice(0, 14).toUpperCase()}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{order.transactionId}</span>
                      <span aria-hidden="true">·</span>
                      <span className="uppercase">{order.paymentMethod}</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {order.shippingAddress} · {order.shippingPhone}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xs text-slate-500 dark:text-slate-400">{t.total}</p>
                      <p className="text-lg font-bold font-mono-tabular text-slate-900 dark:text-slate-50">
                        ৳{order.total.toLocaleString()}
                      </p>
                    </div>
                    {order.status === 'placed' && (
                      <button
                        type="button"
                        onClick={() => handleCancelOrder(order)}
                        className="px-3 py-2 rounded-lg border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                      >
                        {t.cancelOrder}
                      </button>
                    )}
                  </div>
                </div>

                {/* Live Step-by-Step Timeline */}
                {isCancelled ? (
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm">
                    <XCircle className="w-5 h-5 shrink-0" />
                    <span>
                      {t.statusLabels.cancelled}
                      {order.trackingNote ? ` — ${order.trackingNote}` : ''}
                    </span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                      {ORDER_STEPS.map((step, idx) => {
                        const completed = idx <= currentStepIdx;
                        const active = idx === currentStepIdx;
                        return (
                          <div
                            key={step}
                            className={`p-3 rounded-xl border transition-colors ${
                              completed
                                ? 'border-[var(--accent)] bg-accent-soft'
                                : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 opacity-60'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1.5">
                              {completed ? (
                                <CheckCircle2 className="w-4 h-4 text-accent" />
                              ) : (
                                <Clock className="w-4 h-4 text-slate-400" />
                              )}
                              <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                                0{idx + 1}
                              </span>
                            </div>
                            <p
                              className={`text-xs font-medium ${
                                active
                                  ? 'text-slate-900 dark:text-slate-50 font-semibold'
                                  : 'text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {t.statusLabels[step]}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                    {order.trackingNote && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2">
                        <PackageCheck className="w-4 h-4 text-accent shrink-0" />
                        <span>{order.trackingNote}</span>
                      </p>
                    )}
                  </div>
                )}

                {/* Order Items */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
                  {order.items.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800"
                    >
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-700 shrink-0">
                        <ProductImage
                          src={item.imageUrl}
                          alt={lang === 'bn' ? item.titleBn : item.titleEn}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                          {lang === 'bn' ? item.titleBn : item.titleEn}
                        </p>
                        <p className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                          ৳{item.price.toLocaleString()} × {item.quantity}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
