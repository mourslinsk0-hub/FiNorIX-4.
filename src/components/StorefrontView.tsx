import React, { useMemo, useState } from 'react';
import {
  Bell,
  Check,
  Copy,
  Download,
  Heart,
  Moon,
  Palette,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AccentTheme,
  CategoryId,
  Language,
  PersonalizedOffer,
  Product,
  ThemeMode,
} from '../types/marketplace';
import { HERO_BANNER_IMAGE, MARKETPLACE_CATEGORIES } from '../data/catalog';
import { getCopy } from '../i18n/translations';
import { ProductImage } from './ProductImage';
import { usePWAInstall } from '../hooks/usePWA';

interface StorefrontViewProps {
  products: Product[];
  lang: Language;
  onToggleLang: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  accent: AccentTheme;
  onChangeAccent: (accent: AccentTheme) => void;
  user: User | null;
  onSignIn: () => void;
  onOpenAccount: () => void;
  onOpenNotifications: () => void;
  unreadNotifications: number;
  wishlistIds: Set<string>;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
  onOpenSellerStudio: () => void;
  offers: PersonalizedOffer[];
  loadingOffers: boolean;
  onRefreshOffers: () => void;
}

export const StorefrontView: React.FC<StorefrontViewProps> = ({
  products,
  lang,
  onToggleLang,
  theme,
  onToggleTheme,
  accent,
  onChangeAccent,
  user,
  onSignIn,
  onOpenAccount,
  onOpenNotifications,
  unreadNotifications,
  wishlistIds,
  onToggleWishlist,
  onAddToCart,
  onSelectProduct,
  onOpenSellerStudio,
  offers,
  loadingOffers,
  onRefreshOffers,
}) => {
  const t = getCopy(lang);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all' | 'wishlist'>('all');
  const [maxPrice, setMaxPrice] = useState<number>(25000);
  const [minRating, setMinRating] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'rating'>('featured');
  const [showFilters, setShowFilters] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const activeProducts = useMemo(() => {
    return products.filter((p) => p.status !== 'paused');
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = activeProducts.filter((p) => {
      if (selectedCategory === 'wishlist') {
        if (!wishlistIds.has(p.id)) return false;
      } else if (selectedCategory !== 'all' && p.category !== selectedCategory) {
        return false;
      }
      if (p.price > maxPrice) return false;
      if (p.rating < minRating) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (verifiedOnly && !p.verifiedSeller) return false;
      if (q) {
        const hay = `${p.titleEn} ${p.titleBn} ${p.sellerName} ${p.category} ${p.sku}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price_asc') sorted.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price_desc') sorted.sort((a, b) => b.price - a.price);
    else if (sortBy === 'rating') sorted.sort((a, b) => b.rating - a.rating);
    else sorted.sort((a, b) => b.soldCount - a.soldCount);
    return sorted;
  }, [activeProducts, searchQuery, selectedCategory, maxPrice, minRating, inStockOnly, verifiedOnly, sortBy, wishlistIds]);

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  const accents: { id: AccentTheme; color: string; label: string }[] = [
    { id: 'terracotta', color: '#EA580C', label: 'Terracotta' },
    { id: 'emerald', color: '#059669', label: 'Emerald' },
    { id: 'indigo', color: '#4F46E5', label: 'Indigo' },
    { id: 'crimson', color: '#E11D48', label: 'Crimson' },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Workspace Utility Strip (Search, Language, Theme, Accent, Notifications, Account, PWA Install) */}
      <section className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="relative flex-1 min-w-[240px] max-w-xl">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[var(--accent)] transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Language Toggle */}
          <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => lang !== 'bn' && onToggleLang()}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                lang === 'bn'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              বাংলা
            </button>
            <button
              type="button"
              onClick={() => lang !== 'en' && onToggleLang()}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                lang === 'en'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              EN
            </button>
          </div>

          {/* Accent Theme Swatches */}
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <Palette className="w-3.5 h-3.5 text-slate-500 mr-0.5" />
            {accents.map((a) => (
              <button
                key={a.id}
                type="button"
                aria-label={`Select ${a.label} accent`}
                onClick={() => onChangeAccent(a.id)}
                className={`w-4 h-4 rounded-full cursor-pointer transition-transform ${
                  accent === a.id ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white scale-110' : 'opacity-75 hover:opacity-100'
                }`}
                style={{ backgroundColor: a.color }}
              />
            ))}
          </div>

          {/* Dark / Light Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle dark mode"
            className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Notifications Trigger */}
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={t.notifications}
            className="relative p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifications > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--accent)] text-white text-[10px] font-mono-tabular font-semibold flex items-center justify-center">
                {unreadNotifications}
              </span>
            )}
          </button>

          {/* PWA Install Button */}
          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={install}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.installApp}</span>
            </button>
          )}
          {!isInstalled && !isInstallable && isIOS && (
            <button
              type="button"
              onClick={() => setShowIOSGuide(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.installApp}</span>
            </button>
          )}

          {/* Account / Sign In */}
          {user ? (
            <button
              type="button"
              onClick={onOpenAccount}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserIcon className="w-3.5 h-3.5 text-accent" />
              <span className="max-w-[120px] truncate">{user.displayName || user.email}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span>{t.signIn}</span>
            </button>
          )}
        </div>
      </section>

      {/* Section 1: Storefront Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <p className="text-xs font-medium tracking-wide text-accent">
              {t.heroKicker}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 dark:text-slate-50 leading-[1.18] [text-wrap:balance]">
              {t.heroTitle}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
              {t.heroSubtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="#catalog-grid"
              className="btn-accent px-5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0"
            >
              {t.heroCta}
            </a>
            <button
              type="button"
              onClick={onOpenSellerStudio}
              className="px-5 py-2.5 rounded-lg text-sm font-medium border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {t.heroSellerCta}
            </button>
          </div>
        </div>
        <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[360px] bg-slate-100 dark:bg-slate-800">
          <ProductImage
            src={HERO_BANNER_IMAGE}
            alt={t.heroTitle}
            className="w-full h-full lg:h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
          <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-white/95">
            <span>bKash · Nagad · Card · COD</span>
            <span className="font-mono-tabular">10 Categories · 7-Day Returns</span>
          </div>
        </div>
      </section>

      {/* Section 2: Personalized Offers Strip */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t.personalizedOffersTitle}
          </h2>
          <button
            type="button"
            onClick={onRefreshOffers}
            disabled={loadingOffers}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingOffers ? 'animate-spin' : ''}`} />
            <span>{t.refreshOffers}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {offers.map((offer) => (
            <div
              key={offer.code}
              className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1">
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {offer.category} · {offer.discountPercent}% OFF
                </p>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {offer.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1">
                  {offer.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopyCode(offer.code)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-mono-tabular font-semibold text-slate-900 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedCode === offer.code ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{offer.code}</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: Categories & Faceted Filter Controls + Product Catalog Grid */}
      <section id="catalog-grid" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Category Segmented Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedCategory === 'all'
                  ? 'btn-accent'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {t.allCategories}
            </button>
            <button
              type="button"
              onClick={() => setSelectedCategory('wishlist')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedCategory === 'wishlist'
                  ? 'btn-accent'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              <span>{t.wishlist}</span>
              <span className="font-mono-tabular">({wishlistIds.size})</span>
            </button>
            {MARKETPLACE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  selectedCategory === cat.id
                    ? 'btn-accent'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {lang === 'bn' ? cat.labelBn : cat.labelEn}
              </button>
            ))}
          </div>

          {/* Sort & Filter Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{t.filters}</span>
            </button>

            <select
              aria-label={t.sortBy}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[var(--accent)]"
            >
              <option value="featured">{t.sortFeatured}</option>
              <option value="price_asc">{t.sortPriceAsc}</option>
              <option value="price_desc">{t.sortPriceDesc}</option>
              <option value="rating">{t.sortRating}</option>
            </select>
          </div>
        </div>

        {/* Expandable Faceted Filter Strip */}
        {showFilters && (
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-center">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>{t.priceRange}</span>
                <span className="font-mono-tabular">≤ ৳{maxPrice.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min={500}
                max={25000}
                step={500}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-[var(--accent)]"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                {t.minRating}
              </span>
              <div className="flex items-center gap-1.5">
                {[0, 4, 4.5, 4.8].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setMinRating(r)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-mono-tabular font-medium cursor-pointer ${
                      minRating === r
                        ? 'btn-accent'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {r === 0 ? 'All' : `${r}★+`}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="rounded accent-[var(--accent)]"
              />
              <span>{t.inStockOnly}</span>
            </label>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="rounded accent-[var(--accent)]"
              />
              <span>{t.verifiedOnly}</span>
            </label>
          </div>
        )}

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="p-12 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {lang === 'bn'
                ? 'এই ফিল্টারে কোনো পণ্য পাওয়া যায়নি।'
                : 'No products matched your selected filters.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
                setMaxPrice(25000);
                setMinRating(0);
                setInStockOnly(false);
                setVerifiedOnly(false);
              }}
              className="btn-accent px-4 py-2 rounded-lg text-xs font-medium cursor-pointer"
            >
              {lang === 'bn' ? 'ফিল্টার রিসেট করুন' : 'Reset Filters'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => {
              const title = lang === 'bn' ? product.titleBn : product.titleEn;
              const catMeta = MARKETPLACE_CATEGORIES.find((c) => c.id === product.category);
              const catLabel = catMeta ? (lang === 'bn' ? catMeta.labelBn : catMeta.labelEn) : product.category;
              const isWishlisted = wishlistIds.has(product.id);
              const discountPct =
                product.originalPrice && product.originalPrice > product.price
                  ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
                  : 0;

              return (
                <article
                  key={product.id}
                  className="group rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5"
                >
                  {/* Image Container (4:3) */}
                  <div className="relative aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="w-full h-full block text-left cursor-pointer"
                    >
                      <ProductImage
                        src={product.imageUrl}
                        alt={title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </button>
                    <button
                      type="button"
                      aria-label="Toggle wishlist"
                      onClick={() => onToggleWishlist(product.id)}
                      className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:text-rose-600 cursor-pointer transition-colors"
                    >
                      <Heart
                        className={`w-4 h-4 ${isWishlisted ? 'fill-rose-600 text-rose-600' : ''}`}
                      />
                    </button>
                  </div>

                  {/* Card Body — Clean Unboxed Metadata */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                        <span>{catLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{product.sellerName}</span>
                        {product.verifiedSeller && (
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="text-left block w-full cursor-pointer"
                      >
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 hover:text-accent transition-colors">
                          {title}
                        </h3>
                      </button>

                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-0.5">
                        <span className="inline-flex items-center gap-1 font-mono-tabular text-slate-800 dark:text-slate-200 font-medium">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          {product.rating.toFixed(1)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {product.soldCount} {t.sold}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {product.stock > 0 ? `${product.stock} ${t.inStock}` : t.outOfStock}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-baseline gap-2 min-w-0">
                        <span className="text-lg font-bold font-mono-tabular text-slate-900 dark:text-slate-50">
                          ৳{product.price.toLocaleString()}
                        </span>
                        {discountPct > 0 && product.originalPrice && (
                          <span className="text-xs font-mono-tabular text-slate-400 line-through">
                            ৳{product.originalPrice.toLocaleString()}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={product.stock <= 0}
                        onClick={() => onAddToCart(product)}
                        className="btn-accent inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>{product.stock > 0 ? t.addToCart : t.outOfStock}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* iOS Install Guide Modal */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {lang === 'bn' ? 'আইফোন / আইপ্যাডে ইনস্টল করুন' : 'Install on iPhone / iPad'}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {lang === 'bn'
                ? '১. সাফারি ব্রাউজারের Share বাটনে ট্যাপ করুন। ২. নিচে স্ক্রল করে Add to Home Screen নির্বাচন করুন।'
                : '1. Tap the Share button in Safari toolbar. 2. Scroll down and tap Add to Home Screen.'}
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="btn-accent w-full py-2.5 rounded-lg text-sm font-medium cursor-pointer"
            >
              {lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
