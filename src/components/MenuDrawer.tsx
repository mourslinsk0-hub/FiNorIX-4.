import React from 'react';
import {
  Bell,
  Crown,
  Headphones,
  LogIn,
  LogOut,
  MessageCircle,
  Send,
  ShieldAlert,
  User,
  X,
} from 'lucide-react';
import { AppSettingsDoc, HubRoute } from '../types/hub';
import { PWAInstallButton } from './PWAInstallButton';

interface MenuDrawerProps {
  open: boolean;
  settings: AppSettingsDoc;
  onClose: () => void;
  onNavigate: (route: HubRoute) => void;
  onOpenAnnouncement: () => void;
  onOpenNotice: () => void;
  onOpenPlans: () => void;
  isGoogleLinked: boolean;
  onGoogleSignIn: () => void;
  onLogout: () => void;
}

export const MenuDrawer: React.FC<MenuDrawerProps> = ({
  open,
  settings,
  onClose,
  onNavigate,
  onOpenAnnouncement,
  onOpenNotice,
  onOpenPlans,
  isGoogleLinked,
  onGoogleSignIn,
  onLogout,
}) => {
  if (!open) return null;

  const items: Array<{
    id: string;
    label: string;
    icon: React.ReactNode;
    iconColor: string;
    onClick: () => void;
  }> = [
    {
      id: 'profile',
      label: 'My Profile',
      icon: <User className="h-[18px] w-[18px]" />,
      iconColor: 'text-[#2563EB]',
      onClick: () => {
        onNavigate('profile');
        onClose();
      },
    },
    {
      id: 'plans',
      label: 'VIP Packages & Payment',
      icon: <Crown className="h-[18px] w-[18px]" />,
      iconColor: 'text-[#FF6B1A]',
      onClick: () => {
        onClose();
        onOpenPlans();
      },
    },
    {
      id: 'group',
      label: 'Community Group Chat',
      icon: <MessageCircle className="h-[18px] w-[18px]" />,
      iconColor: 'text-[#0F172A]',
      onClick: () => {
        onNavigate('group');
        onClose();
      },
    },
    {
      id: 'support',
      label: 'Live Support Chat',
      icon: <Headphones className="h-[18px] w-[18px]" />,
      iconColor: 'text-[#334155]',
      onClick: () => {
        onNavigate('support');
        onClose();
      },
    },
    {
      id: 'announcement',
      label: 'Official Announcement',
      icon: <Bell className="h-[18px] w-[18px]" />,
      iconColor: 'text-[#F59E0B]',
      onClick: () => {
        onClose();
        onOpenAnnouncement();
      },
    },
    {
      id: 'notice',
      label: 'Risk Notice',
      icon: <ShieldAlert className="h-[18px] w-[18px]" />,
      iconColor: 'text-[#C2410C]',
      onClick: () => {
        onClose();
        onOpenNotice();
      },
    },
    {
      id: 'telegram',
      label: 'Telegram Support',
      icon: <Send className="h-[18px] w-[18px]" />,
      iconColor: 'text-[#0284C7]',
      onClick: () => {
        onClose();
        window.open(settings.notice.telegramUrl, '_blank', 'noopener,noreferrer');
      },
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp Support',
      icon: <MessageCircle className="h-[18px] w-[18px]" />,
      iconColor: 'text-[#00A86B]',
      onClick: () => {
        onClose();
        window.open(settings.notice.whatsappUrl, '_blank', 'noopener,noreferrer');
      },
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="FiNorIX 4.0 Menu">
      <button
        type="button"
        aria-label="Close menu"
        onClick={onClose}
        className="fixed inset-0 bg-[#1E293B]/35 backdrop-blur-[2px] cursor-pointer"
      />

      <aside className="relative z-10 h-full w-[82%] max-w-[320px] bg-white shadow-2xl flex flex-col px-5 py-6 overflow-y-auto">
        <div className="flex items-center justify-between pb-5 border-b border-[#F1E8E0]">
          <span className="font-display text-xl font-bold text-[#FF6B1A] tracking-tight">
            FiNorIX 4.0 Menu
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="h-10 w-10 rounded-full border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-5 flex flex-col gap-2.5 flex-1">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className="w-full min-h-[48px] px-4 rounded-2xl bg-[#FFF6EE] hover:bg-[#FFEAD9] text-[#0F172A] text-[14.5px] font-semibold flex items-center gap-3.5 text-left transition-colors cursor-pointer"
            >
              <span className={`shrink-0 ${item.iconColor}`}>{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </button>
          ))}

          <div className="pt-2 flex flex-col gap-2.5">
            <PWAInstallButton
              variant="menu"
              label="Install User App (Android/iOS)"
              appTitle="FiNorIX 4.0"
            />
            {!isGoogleLinked && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoogleSignIn();
                }}
                className="w-full min-h-[48px] px-4 rounded-2xl bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#3730A3] text-[14.5px] font-semibold flex items-center gap-3.5 text-left transition-colors cursor-pointer"
              >
                <LogIn className="h-[18px] w-[18px] shrink-0" />
                <span>Sign In with Google</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onLogout();
              }}
              className="w-full min-h-[48px] px-4 rounded-2xl bg-[#FFF1F2] hover:bg-[#FFE4E6] text-[#DC2626] text-[14.5px] font-semibold flex items-center gap-3.5 text-left transition-colors cursor-pointer"
            >
              <LogOut className="h-[18px] w-[18px] shrink-0" />
              <span>Logout</span>
            </button>
          </div>
        </nav>

        <div className="mt-6 pt-4 border-t border-[#F1E8E0] text-xs text-[#94A3B8]">
          © 2026 FiNorIX 4.0 · Member Space
        </div>
      </aside>
    </div>
  );
};
