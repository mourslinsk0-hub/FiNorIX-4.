import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Heart,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  X,
} from 'lucide-react';
import {
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type { Language, Product, ProductReview } from '../types/marketplace';
import { MARKETPLACE_CATEGORIES } from '../data/catalog';
import { getCopy } from '../i18n/translations';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { ProductImage } from './ProductImage';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  lang: Language;
  user: User | null;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, qty: number) => void;
  onBuyNow: (product: Product, qty: number) => void;
  onSignIn: () => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  lang,
  user,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onSignIn,
}) => {
  const t = getCopy(lang);
  const [quantity, setQuantity] = useState(1);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!product) return;
    setQuantity(1);
    const loadReviews = async () => {
      const path = `products/${product.id}/reviews`;
      try {
        const snap = await getDocs(
          query(collection(db, path), orderBy('createdAt', 'desc'))
        );
        const list = snap.docs.map((d) => d.data() as ProductReview);
        setReviews(list);
      } catch {
        setReviews([]);
      }
    };
    loadReviews();
  }, [product]);

  if (!product) return null;

  const title = lang === 'bn' ? product.titleBn : product.titleEn;
  const description = lang === 'bn' ? product.descriptionBn : product.descriptionEn;
  const catMeta = MARKETPLACE_CATEGORIES.find((c) => c.id === product.category);
  const catLabel = catMeta ? (lang === 'bn' ? catMeta.labelBn : catMeta.labelEn) : product.category;

  const handleShare = async (channel?: 'facebook' | 'whatsapp' | 'x') => {
    const shareUrl = `${window.location.origin}/?product=${encodeURIComponent(product.id)}`;
    const shareText = `${title} — ৳${product.price.toLocaleString()} | BazarHaat`;

    if (!channel && navigator.share) {
      try {
        await navigator.share({ title, text: shareText, url: shareUrl });
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    if (channel === 'facebook') {
      window.open(
        `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
        '_blank',
        'noopener,noreferrer'
      );
      return;
    }
    if (channel === 'whatsapp') {
      window.open(
        `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`,
        '_blank',
        'noopener,noreferrer'
      );
      return;
    }
    if (channel === 'x') {
      window.open(
        `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`,
        '_blank',
        'noopener,noreferrer'
      );
      return;
    }

    await navigator.clipboard?.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || comment.trim().length < 2) return;
    setSubmitting(true);
    const reviewId = `rev_${Date.now().toString(36)}`;
    const path = `products/${product.id}/reviews/${reviewId}`;
    try {
      const payload: ProductReview = {
        id: reviewId,
        productId: product.id,
        userId: user.uid,
        reviewerName: user.displayName || 'Verified Shopper',
        rating,
        comment: comment.trim(),
        verifiedPurchase: true,
        createdAt: serverTimestamp(),
      };
      await setDoc(doc(db, path), payload);

      // Update aggregate product rating cleanly if product exists in Firestore
      try {
        const newCount = product.reviewCount + 1;
        const newAvg = Number(
          (((product.rating * product.reviewCount) + rating) / newCount).toFixed(2)
        );
        await updateDoc(doc(db, `products/${product.id}`), {
          rating: Math.min(5, Math.max(1, newAvg)),
          reviewCount: newCount,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Product may be from local offline seed not yet synced to Firestore
      }

      setReviews((prev) => [{ ...payload, createdAt: new Date().toISOString() }, ...prev]);
      setComment('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-4xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {catLabel} · {product.sellerName} · SKU {product.sku}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-8">
          {/* Contiguous Purchase Module */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-6 aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
              <ProductImage
                src={product.imageUrl}
                alt={title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="md:col-span-6 space-y-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                    <ShieldCheck className="w-4 h-4" />
                    {product.verifiedSeller ? t.verifiedBadge : product.sellerName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono-tabular">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    {product.rating.toFixed(1)} ({product.reviewCount} {t.reviews})
                  </span>
                </div>

                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50 leading-snug">
                  {title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {description}
                </p>
              </div>

              <div className="flex items-baseline gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-3xl font-bold font-mono-tabular text-slate-900 dark:text-slate-50">
                  ৳{product.price.toLocaleString()}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className="text-sm font-mono-tabular text-slate-400 line-through">
                    ৳{product.originalPrice.toLocaleString()}
                  </span>
                )}
                <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400 ml-auto">
                  {product.stock > 0 ? `${product.stock} ${t.inStock}` : t.outOfStock}
                </span>
              </div>

              {/* Quantity & Actions */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center border border-slate-200 dark:border-slate-700 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-2.5 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 text-sm font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                    className="p-2.5 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={() => onAddToCart(product, quantity)}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer disabled:opacity-40"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{t.addToCart}</span>
                </button>

                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={() => onBuyNow(product, quantity)}
                  className="btn-accent flex-1 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap cursor-pointer disabled:opacity-40"
                >
                  {t.buyNow}
                </button>
              </div>

              {/* Wishlist & Social Sharing */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300 hover:text-rose-600 cursor-pointer"
                >
                  <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-600 text-rose-600' : ''}`} />
                  <span>{t.wishlist}</span>
                </button>

                <div className="flex items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">{t.shareProduct}:</span>
                  <button
                    type="button"
                    onClick={() => handleShare('facebook')}
                    className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    Facebook
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShare('whatsapp')}
                    className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShare()}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-3 h-3 text-emerald-600" /> : <Share2 className="w-3 h-3" />}
                    <span>{copiedLink ? t.linkCopied : 'Link'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Reviews & Ratings Section */}
          <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-5">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.reviews} ({reviews.length || product.reviewCount})
            </h3>

            {user ? (
              <form onSubmit={handleReviewSubmit} className="space-y-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t.yourRating}
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            star <= rating
                              ? 'fill-amber-500 text-amber-500'
                              : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={t.reviewPlaceholder}
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--accent)]"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting || comment.trim().length < 2}
                    className="btn-accent px-4 py-2 rounded-lg text-xs font-medium cursor-pointer disabled:opacity-50"
                  >
                    {t.submitReview}
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                <p className="text-xs text-slate-600 dark:text-slate-400">{t.signInToReview}</p>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="btn-accent px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
                >
                  {t.signIn}
                </button>
              </div>
            )}

            <div className="space-y-3">
              {reviews.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'bn'
                    ? 'প্রথম ভেরিফায়েড ক্রেতা হিসেবে আপনার রিভিউ লিখুন।'
                    : 'Be the first verified shopper to leave a review for this item.'}
                </p>
              ) : (
                reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="py-3 border-b border-slate-100 dark:border-slate-800 last:border-b-0 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {rev.reviewerName}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono-tabular text-amber-600 dark:text-amber-400">
                        <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                        {rev.rating}.0
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{rev.comment}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
