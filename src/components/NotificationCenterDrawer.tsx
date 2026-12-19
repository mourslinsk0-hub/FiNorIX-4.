import React from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import type { AppNotification, Language } from '../types/marketplace';
import { getCopy } from '../i18n/translations';

interface NotificationCenterDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  notifications: AppNotification[];
  onMarkAllRead: () => void;
  onEnablePush: () => void;
  pushPermission: NotificationPermission | 'unsupported';
}

export const NotificationCenterDrawer: React.FC<NotificationCenterDrawerProps> = ({
  open,
  onClose,
  lang,
  notifications,
  onMarkAllRead,
  onEnablePush,
  pushPermission,
}) => {
  const t = getCopy(lang);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-accent" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.notifications}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          {pushPermission !== 'granted' && pushPermission !== 'unsupported' ? (
            <button
              type="button"
              onClick={onEnablePush}
              className="text-xs font-medium text-accent hover:underline cursor-pointer"
            >
              {t.enablePush}
            </button>
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {pushPermission === 'granted'
                ? lang === 'bn'
                  ? 'পুশ অ্যালার্ট সক্রিয়'
                  : 'Browser Push Active'
                : ''}
            </span>
          )}
          {notifications.length > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>{t.markAllRead}</span>
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {notifications.length === 0 ? (
            <p className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              {t.noNotifications}
            </p>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`p-4 px-6 space-y-1 ${
                  !n.read ? 'bg-accent-soft' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {n.title}
                  </p>
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">
                    {n.type}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{n.body}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
