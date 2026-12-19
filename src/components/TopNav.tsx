import React from 'react';
import { ShoppingBag } from 'lucide-react';
import type { AppView, Language } from '../types/marketplace';
import { getCopy } from '../i18n/translations';

interface TopNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  lang: Language;
  cartCount: number;
  onOpenCart: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeView,
  onNavigate,
  lang,
  cartCount,
  onOpenCart,
}) => {
  const t = getCopy(lang);

  const navItems: { id: AppView; label: string }[] = [
    { id: 'storefront', label: t.navStore },
    { id: 'user', label: t.navUser },
    { id: 'seller', label: t.navSeller },
    { id: 'admin', label: t.navAdmin },
    { id: 'help', label: t.navHelp },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-[#090D16]/95 backdrop-blur-md">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('storefront')}
          className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded"
        >
          {t.brandName}
        </button>

        {/* Zone 2: 5 concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                  isActive
                    ? 'border-[var(--accent)] text-slate-900 dark:text-slate-100'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="btn-accent inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-orange-500"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{t.cart}</span>
            <span className="font-mono-tabular text-xs opacity-90">({cartCount})</span>
          </button>
        </div>
      </div>

      {/* Compact single-row mobile navigation strip */}
      <nav className="md:hidden border-t border-slate-100 dark:border-slate-800/80 px-4 py-1.5 flex items-center gap-4 overflow-x-auto text-xs font-medium">
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                isActive
                  ? 'border-[var(--accent)] text-slate-900 dark:text-slate-100'
                  : 'border-transparent text-slate-600 dark:text-slate-400'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
