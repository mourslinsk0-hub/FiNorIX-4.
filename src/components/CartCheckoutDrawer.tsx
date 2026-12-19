import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Lock,
  Minus,
  Plus,
  ShieldCheck,
  Smartphone,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type {
  CartItem,
  Language,
  Order,
  PaymentMethod,
  UserPrivateInfo,
  UserProfile,
} from '../types/marketplace';
import { getCopy } from '../i18n/translations';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { ProductImage } from './ProductImage';

interface CartCheckoutDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  items: CartItem[];
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  user: User | null;
  profile: UserProfile | null;
  privateInfo: UserPrivateInfo | null;
  onSignIn: () => void;
  onOrderCreated: (orders: Order[], newPointsBalance: number) => void;
  onTrackOrder: () => void;
}

const PROMO_CODES: Record<string, number> = {
  BAZAR10: 0.1,
  TECH15: 0.15,
  LOYAL20: 0.2,
  WELCOME5: 0.05,
};

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  open,
  onClose,
  lang,
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  user,
  profile,
  privateInfo,
  onSignIn,
  onOrderCreated,
  onTrackOrder,
}) => {
  const t = getCopy(lang);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [redeemPoints, setRedeemPoints] = useState(false);

  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [phone, setPhone] = useState(privateInfo?.phone || '01711-000000');
  const [address, setAddress] = useState(privateInfo?.shippingAddress || 'House 14, Road 6, Dhanmondi');
  const [city, setCity] = useState(privateInfo?.city || 'Dhaka');
  const [postalCode, setPostalCode] = useState(privateInfo?.postalCode || '1205');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bkash');
  const [accountRef, setAccountRef] = useState('01711-000000');

  const [mfaChallengeOpen, setMfaChallengeOpen] = useState(false);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaHint, setMfaHint] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedReceipt, setConfirmedReceipt] = useState<{
    orders: Order[];
    txnId: string;
    pointsEarned: number;
  } | null>(null);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [items]
  );

  const promoDiscount = appliedPromo ? Math.round(subtotal * (PROMO_CODES[appliedPromo] || 0)) : 0;
  const availablePoints = profile?.rewardPoints || 0;
  const pointsDiscount = redeemPoints
    ? Math.min(availablePoints, Math.max(0, subtotal - promoDiscount))
    : 0;
  const deliveryFee = subtotal >= 2000 || subtotal === 0 ? 0 : 80;
  const total = Math.max(0, subtotal - promoDiscount - pointsDiscount + deliveryFee);

  if (!open) return null;

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (PROMO_CODES[code]) {
      setAppliedPromo(code);
      setErrorMsg(null);
    } else {
      setErrorMsg(lang === 'bn' ? 'অবৈধ প্রোমো কোড (ব্যবহার করুন: BAZAR10)' : 'Invalid promo code (try BAZAR10)');
    }
  };

  const triggerMfaOtp = async () => {
    if (!user) return;
    setErrorMsg(null);
    try {
      const res = await fetch('/api/mfa/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid: user.uid }),
      });
      const data = await res.json();
      if (data.codeHint) {
        setMfaHint(data.codeHint);
      }
    } catch {
      setErrorMsg('Failed to send OTP.');
    }
  };

  const executeCheckout = async () => {
    if (!user) {
      onSignIn();
      return;
    }
    if (items.length === 0) return;
    if (!customerName.trim() || phone.trim().length < 6 || address.trim().length < 4) {
      setErrorMsg(lang === 'bn' ? 'অনুগ্রহ করে সঠিক ডেলিভারি তথ্য দিন।' : 'Please enter complete delivery details.');
      return;
    }

    // Check MFA if user enabled it
    if (profile?.mfaEnabled && !mfaChallengeOpen) {
      setMfaChallengeOpen(true);
      await triggerMfaOtp();
      return;
    }

    if (profile?.mfaEnabled && mfaChallengeOpen) {
      const verifyRes = await fetch('/api/mfa/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid: user.uid, code: mfaCode }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok || !verifyData.verified) {
        setErrorMsg(verifyData.error || 'MFA verification failed.');
        return;
      }
    }

    setProcessing(true);
    setErrorMsg(null);

    try {
      // 1. Server-side Payment Gateway verification
      const payRes = await fetch('/api/payment/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethod,
          subtotal: subtotal + deliveryFee,
          discount: promoDiscount + pointsDiscount,
          accountRef,
        }),
      });
      const payData = await payRes.json();
      if (!payRes.ok || !payData.verified) {
        throw new Error(payData.error || 'Payment gateway declined');
      }

      // 2. Group items by sellerId (marketplace multi-vendor split)
      const bySeller = new Map<string, CartItem[]>();
      for (const item of items) {
        const list = bySeller.get(item.product.sellerId) || [];
        list.push(item);
        bySeller.set(item.product.sellerId, list);
      }

      const createdOrders: Order[] = [];
      let totalEarned = 0;

      for (const [sellerId, sellerItems] of bySeller.entries()) {
        const sellerSub = sellerItems.reduce((s, i) => s + i.product.price * i.quantity, 0);
        const ratio = subtotal > 0 ? sellerSub / subtotal : 1;
        const sellerDisc = Math.round((promoDiscount + pointsDiscount) * ratio);
        const sellerTotal = Math.max(0, sellerSub - sellerDisc + (createdOrders.length === 0 ? deliveryFee : 0));
        const earned = Math.max(5, Math.floor(sellerTotal / 100));
        totalEarned += earned;

        const orderId = `ord_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        const orderDoc: Order = {
          id: orderId,
          userId: user.uid,
          sellerId,
          customerName: customerName.trim(),
          shippingPhone: phone.trim(),
          shippingAddress: `${address.trim()}, ${city.trim()} ${postalCode.trim()}`.trim(),
          paymentMethod,
          paymentStatus: payData.paymentStatus,
          transactionId: payData.transactionId,
          subtotal: sellerSub,
          discount: sellerDisc,
          pointsRedeemed: createdOrders.length === 0 ? pointsDiscount : 0,
          pointsEarned: earned,
          total: sellerTotal,
          status: 'placed',
          trackingNote: lang === 'bn' ? 'অর্ডার গ্রহণ করা হয়েছে' : 'Order received and awaiting seller confirmation',
          items: sellerItems.map((i) => ({
            productId: i.product.id,
            titleEn: i.product.titleEn,
            titleBn: i.product.titleBn,
            price: i.product.price,
            quantity: i.quantity,
            imageUrl: i.product.imageUrl,
          })),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        try {
          await setDoc(doc(db, `orders/${orderId}`), orderDoc);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `orders/${orderId}`);
        }

        // Decrement stock cleanly if product exists in Firestore
        for (const si of sellerItems) {
          try {
            const newStock = Math.max(0, si.product.stock - si.quantity);
            await updateDoc(doc(db, `products/${si.product.id}`), {
              stock: newStock,
              soldCount: si.product.soldCount + si.quantity,
              updatedAt: serverTimestamp(),
            });
          } catch {
            // Seed product may not yet exist in Firestore
          }
        }

        createdOrders.push({ ...orderDoc, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
      }

      // 3. Update User Reward Points & Private Address in Firestore
      const nextPoints = Math.max(0, availablePoints - pointsDiscount + totalEarned);
      try {
        await updateDoc(doc(db, `users/${user.uid}`), {
          rewardPoints: nextPoints,
          updatedAt: serverTimestamp(),
        });
        await setDoc(
          doc(db, `users/${user.uid}/private/profile`),
          {
            uid: user.uid,
            email: user.email || '',
            phone: phone.trim(),
            shippingAddress: address.trim(),
            city: city.trim(),
            postalCode: postalCode.trim(),
            personalizedOffersConsent: privateInfo?.personalizedOffersConsent ?? true,
            pushNotificationsEnabled: privateInfo?.pushNotificationsEnabled ?? true,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch {
        // Ignore if offline or profile doc pending
      }

      // 4. Create Notification & Broadcast over WebSocket
      const notifId = `notif_${Date.now().toString(36)}`;
      try {
        await setDoc(doc(db, `users/${user.uid}/notifications/${notifId}`), {
          id: notifId,
          title: lang === 'bn' ? 'অর্ডার কনফার্ম হয়েছে' : 'Order Confirmed',
          body: `${payData.transactionId} · +${totalEarned} pts`,
          type: 'order',
          read: false,
          createdAt: serverTimestamp(),
        });
      } catch {
        // Ignore
      }

      fetch('/api/realtime/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'order:created',
          targetUserId: user.uid,
          payload: {
            title: lang === 'bn' ? 'অর্ডার কনফার্ম হয়েছে' : 'Order Confirmed',
            body: `TXN ${payData.transactionId}`,
          },
        }),
      }).catch(() => {});

      setConfirmedReceipt({
        orders: createdOrders,
        txnId: payData.transactionId,
        pointsEarned: totalEarned,
      });
      setMfaChallengeOpen(false);
      onOrderCreated(createdOrders, nextPoints);
      onClearCart();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      setProcessing(false);
    }
  };

  const gateways: { id: PaymentMethod; label: string; icon: React.ReactNode }[] = [
    { id: 'bkash', label: 'bKash', icon: <Smartphone className="w-4 h-4" /> },
    { id: 'nagad', label: 'Nagad', icon: <Smartphone className="w-4 h-4" /> },
    { id: 'rocket', label: 'Rocket', icon: <Smartphone className="w-4 h-4" /> },
    { id: 'card', label: 'Visa / Card', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'cod', label: 'Cash on Delivery', icon: <Truck className="w-4 h-4" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t.cartTitle}
          </h2>
          <button
            type="button"
            onClick={() => {
              setConfirmedReceipt(null);
              onClose();
            }}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {confirmedReceipt ? (
            <div className="p-6 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-4">
              <div className="flex items-center gap-3 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-6 h-6 shrink-0" />
                <h3 className="font-display text-lg font-bold">{t.orderConfirmed}</h3>
              </div>
              <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                <div className="flex justify-between">
                  <span>{t.transactionId}</span>
                  <span className="font-mono-tabular font-semibold">{confirmedReceipt.txnId}</span>
                </div>
                <div className="flex justify-between">
                  <span>{t.pointsEarned}</span>
                  <span className="font-mono-tabular font-semibold text-emerald-600 dark:text-emerald-400">
                    +{confirmedReceipt.pointsEarned} pts
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setConfirmedReceipt(null);
                  onClose();
                  onTrackOrder();
                }}
                className="btn-accent w-full py-2.5 rounded-lg text-sm font-medium cursor-pointer"
              >
                {t.navOrders}
              </button>
            </div>
          ) : items.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-16">
              {t.emptyCart}
            </p>
          ) : (
            <>
              {/* Itemized List */}
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800"
                  >
                    <div className="w-16 h-14 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                      <ProductImage
                        src={item.product.imageUrl}
                        alt={lang === 'bn' ? item.product.titleBn : item.product.titleEn}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {lang === 'bn' ? item.product.titleBn : item.product.titleEn}
                      </p>
                      <p className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                        ৳{item.product.price.toLocaleString()} × {item.quantity}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.product.id, -1)}
                        className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-mono-tabular">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.product.id, 1)}
                        className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.product.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Promo Code & Reward Points */}
              <div className="space-y-3 pt-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder={t.promoCode}
                    className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium whitespace-nowrap cursor-pointer"
                  >
                    {t.applyPromo}
                  </button>
                </div>

                {availablePoints > 0 && (
                  <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs cursor-pointer">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {t.redeemPoints} ({t.availablePoints}: <strong className="font-mono-tabular">{availablePoints}</strong>)
                    </span>
                    <input
                      type="checkbox"
                      checked={redeemPoints}
                      onChange={(e) => setRedeemPoints(e.target.checked)}
                      className="accent-[var(--accent)]"
                    />
                  </label>
                )}
              </div>

              {/* Shipping Address */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.shippingDetails}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={t.fullName}
                    className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t.phoneNumber}
                    className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={t.address}
                    className="sm:col-span-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder={t.city}
                    className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder={t.postalCode}
                    className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              {/* Payment Gateway */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.paymentGateway}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {gateways.map((gw) => (
                    <button
                      key={gw.id}
                      type="button"
                      onClick={() => setPaymentMethod(gw.id)}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                        paymentMethod === gw.id
                          ? 'border-[var(--accent)] bg-accent-soft text-accent'
                          : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {gw.icon}
                      <span className="truncate">{gw.label}</span>
                    </button>
                  ))}
                </div>
                {paymentMethod !== 'cod' && (
                  <input
                    type="text"
                    value={accountRef}
                    onChange={(e) => setAccountRef(e.target.value)}
                    placeholder={t.walletOrCard}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono-tabular text-slate-900 dark:text-slate-100"
                  />
                )}
              </div>

              {/* MFA Verification Challenge when enabled */}
              {mfaChallengeOpen && (
                <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-3">
                  <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
                    <Lock className="w-4 h-4" />
                    <span className="text-xs font-semibold">{t.mfaRequiredTitle}</span>
                  </div>
                  <p className="text-xs text-amber-700 dark:text-amber-400">{t.mfaRequiredDesc}</p>
                  {mfaHint && (
                    <p className="text-xs font-mono-tabular text-slate-700 dark:text-slate-300">
                      OTP Code: <strong>{mfaHint}</strong>
                    </p>
                  )}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      value={mfaCode}
                      onChange={(e) => setMfaCode(e.target.value)}
                      placeholder="6-digit OTP"
                      className="flex-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-sm font-mono-tabular"
                    />
                    <button
                      type="button"
                      onClick={triggerMfaOtp}
                      className="px-3 py-2 rounded-lg border border-amber-300 dark:border-amber-700 text-xs font-medium cursor-pointer"
                    >
                      {t.sendOtp}
                    </button>
                  </div>
                </div>
              )}

              {errorMsg && (
                <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{errorMsg}</p>
              )}
            </>
          )}
        </div>

        {/* Summary Footer */}
        {!confirmedReceipt && items.length > 0 && (
          <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-4">
            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex justify-between">
                <span>{t.subtotal}</span>
                <span className="font-mono-tabular">৳{subtotal.toLocaleString()}</span>
              </div>
              {(promoDiscount + pointsDiscount) > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>{t.discount}</span>
                  <span className="font-mono-tabular">
                    -৳{(promoDiscount + pointsDiscount).toLocaleString()}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span>{t.deliveryFee}</span>
                <span className="font-mono-tabular">
                  {deliveryFee === 0 ? t.free : `৳${deliveryFee}`}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 dark:text-slate-100 pt-2 border-t border-slate-200 dark:border-slate-800">
                <span>{t.total}</span>
                <span className="font-mono-tabular">৳{total.toLocaleString()}</span>
              </div>
            </div>

            {user ? (
              <button
                type="button"
                disabled={processing}
                onClick={executeCheckout}
                className="btn-accent w-full py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {processing
                    ? t.processingPayment
                    : mfaChallengeOpen
                    ? t.verifyAndPay
                    : t.placeOrder}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="btn-accent w-full py-3 rounded-xl text-sm font-semibold cursor-pointer"
              >
                {t.signIn}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
