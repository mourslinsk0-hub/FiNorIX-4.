import React from 'react';
import { Headphones, Home, Menu, MessageSquare, User } from 'lucide-react';
import { HubRoute } from '../types/hub';

interface BottomNavBarProps {
  activeRoute: HubRoute;
  onNavigate: (route: HubRoute) => void;
  onOpenMenu: () => void;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeRoute,
  onNavigate,
  onOpenMenu,
}) => {
  const tabClass = (isActive: boolean) =>
    `flex flex-col items-center justify-center gap-1 min-h-[48px] text-[11px] font-semibold transition-colors cursor-pointer ${
      isActive ? 'text-[#FF6A1A]' : 'text-[#7B8798] hover:text-[#334155]'
    }`;

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-30 md:hidden bg-white/95 backdrop-blur-md border-t border-[#EFE6DE] shadow-[0_-6px_24px_rgba(15,23,42,0.06)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="max-w-lg mx-auto grid grid-cols-5 items-end h-[64px] px-2">
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className={tabClass(activeRoute === 'profile')}
        >
          <User className="h-[20px] w-[20px]" />
          <span>Profile</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('group')}
          className={tabClass(activeRoute === 'group')}
        >
          <MessageSquare className="h-[20px] w-[20px]" />
          <span>Group</span>
        </button>

        {/* Centered raised orange Home action */}
        <div className="flex items-center justify-center pb-2">
          <button
            type="button"
            aria-label="Home Dashboard"
            onClick={() => onNavigate('home')}
            className="h-[58px] w-[58px] -mt-7 rounded-full bg-gradient-to-br from-[#FF8139] to-[#FF5A14] text-white border-[5px] border-[#FFF7F0] shadow-[0_8px_22px_rgba(255,106,26,0.42)] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
          >
            <Home className="h-6 w-6 fill-white/20 stroke-[2.3]" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('support')}
          className={tabClass(activeRoute === 'support')}
        >
          <Headphones className="h-[20px] w-[20px]" />
          <span>Support</span>
        </button>

        <button
          type="button"
          onClick={onOpenMenu}
          className={tabClass(false)}
        >
          <Menu className="h-[20px] w-[20px]" />
          <span>Menu</span>
        </button>
      </div>
    </nav>
  );
};
