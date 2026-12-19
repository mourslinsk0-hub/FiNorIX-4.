import React, { useCallback, useEffect, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { MessageSquareWarning } from 'lucide-react';
import { auth, googleProvider, testConnection } from './lib/firebase';
import {
  ensureMemberProfile,
  postGroupMessage,
  sendUserSupportMessage,
  submitPaymentRequest,
  subscribeAppSettings,
  subscribeGroupMessages,
  subscribeMyPayments,
  subscribeMyProfile,
  subscribeUserSupportMessages,
  subscribeVideosConfig,
  toggleGroupMessageLike,
  updateMyProfileFields,
  verifyLicenseKeyForUser,
} from './lib/userFirestore';
import {
  AppSettingsDoc,
  ChatMessage,
  HubRoute,
  PaymentMethod,
  PaymentRequestDoc,
  TradingPlatform,
  UserProfileData,
  VideosConfigDoc,
} from './types/hub';
import {
  DEFAULT_APP_SETTINGS,
  DEFAULT_VIDEOS_CONFIG,
  TRADING_PLATFORMS,
  detectDeviceModel,
  formatCurrentTimeLabel,
} from './data/platforms';
import { HubDashboard } from './components/HubDashboard';
import { MenuDrawer } from './components/MenuDrawer';
import { BottomNavBar } from './components/BottomNavBar';
import { AnnouncementModal, NoticeModal } from './components/HubModals';
import { PlatformAccessGate } from './components/PlatformAccessGate';
import { ProfileView } from './components/ProfileView';
import { CommunityGroupView, LiveSupportView } from './components/ChatViews';
import { TradingTerminalView } from './components/TradingTerminalView';
import { VipPaymentView } from './components/VipPaymentView';
import { ErrorBoundary } from './components/ErrorBoundary';

function createGuestProfile(): UserProfileData {
  return {
    fullName: 'Guest Member',
    email: 'Sign in to sync account',
    mobile: '',
    pin: '0000',
    country: 'Bangladesh',
    status: 'PENDING',
    deviceModel: detectDeviceModel(),
    plan: 'free',
    planLabel: 'Free Plan',
    planExpiresAt: null,
    activeKey: '',
    avatarUrl: '',
    isGoogleLinked: false,
    role: 'user',
  };
}

export default function App() {
  const [route, setRoute] = useState<HubRoute>('home');
  const [selectedPlatform, setSelectedPlatform] = useState<TradingPlatform>(TRADING_PLATFORMS[6]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [announcementOpen, setAnnouncementOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [onlineCount, setOnlineCount] = useState(785);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileData>(() => createGuestProfile());
  const [settings, setSettings] = useState<AppSettingsDoc>(DEFAULT_APP_SETTINGS);
  const [videos, setVideos] = useState<VideosConfigDoc>(DEFAULT_VIDEOS_CONFIG);
  const [myPayments, setMyPayments] = useState<PaymentRequestDoc[]>([]);
  const [unlockedIds, setUnlockedIds] = useState<string[]>([]);
  const [supportMessages, setSupportMessages] = useState<ChatMessage[]>([]);
  const [groupMessages, setGroupMessages] = useState<ChatMessage[]>([]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  useEffect(() => {
    void testConnection();
  }, []);

  useEffect(() => {
    const u1 = subscribeAppSettings(setSettings);
    const u2 = subscribeVideosConfig(setVideos);
    return () => {
      u1();
      u2();
    };
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setOnlineCount((prev) => {
        const delta = Math.random() > 0.5 ? 1 : -1;
        return Math.min(842, Math.max(758, prev + delta));
      });
    }, 9000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await ensureMemberProfile(user).catch((err) =>
          console.warn('Profile sync warning:', err)
        );
      } else {
        setProfile(createGuestProfile());
        setMyPayments([]);
        setSupportMessages([]);
        setUnlockedIds([]);
      }
    });
    return unsub;
  }, []);

  const uid = firebaseUser?.uid ?? null;
  useEffect(() => {
    if (!uid) return;
    const u1 = subscribeMyProfile(uid, (p) => {
      setProfile(p);
      if (!p.activeKey && p.plan === 'free') {
        setUnlockedIds([]);
      }
    });
    const u2 = subscribeMyPayments(uid, setMyPayments);
    const u3 = subscribeUserSupportMessages(uid, setSupportMessages);
    const u4 = subscribeGroupMessages(uid, setGroupMessages);
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, [uid]);

  const handleGoogleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Google অ্যাকাউন্ট সফলভাবে যুক্ত হয়েছে');
    } catch {
      showToast('সাইন-ইন বাতিল করা হয়েছে');
    }
  };

  const handleLogout = async () => {
    try {
      if (auth.currentUser) {
        await signOut(auth);
      }
      setUnlockedIds([]);
      setRoute('home');
      showToast('সফলভাবে লগআউট হয়েছে');
    } catch {
      showToast('লগআউট সম্পন্ন করা যায়নি');
    }
  };

  const handleSelectPlatform = (platform: TradingPlatform) => {
    setSelectedPlatform(platform);
    setRoute('access');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleVerifyKey = async (
    platformId: string,
    keyCode: string
  ): Promise<{ ok: boolean; reasonBn: string }> => {
    const result = await verifyLicenseKeyForUser({
      code: keyCode,
      platformId,
      uid: firebaseUser?.uid,
    });
    if (result.ok) {
      setUnlockedIds((prev) => (prev.includes(platformId) ? prev : [...prev, platformId]));
      setRoute('terminal');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(`${selectedPlatform.name} আনলক হয়েছে!`);
    }
    return { ok: result.ok, reasonBn: result.reasonBn };
  };

  const handleUpdateProfile = (next: Partial<UserProfileData>) => {
    setProfile((prev) => ({ ...prev, ...next }));
    if (firebaseUser) {
      void updateMyProfileFields(firebaseUser.uid, {
        fullName: next.fullName,
        mobile: next.mobile,
        pin: next.pin,
        country: next.country,
      })
        .then(() => showToast('প্রোফাইল সেভ হয়েছে'))
        .catch(() => showToast('প্রোফাইল আপডেট ব্যর্থ হয়েছে'));
    } else {
      showToast('ডাটা সেভ করতে আগে Google দিয়ে সাইন ইন করুন');
    }
  };

  const handleSubmitPayment = async (payload: {
    packageId: 'vip3' | 'vip5' | 'vip7';
    method: PaymentMethod;
    amountPaid: string;
    transactionId: string;
  }) => {
    if (!firebaseUser) {
      throw new Error('পেমেন্ট সাবমিট করতে আগে Google দিয়ে সাইন ইন করুন।');
    }
    const pkg = settings.packages.find((p) => p.id === payload.packageId);
    if (!pkg) throw new Error('Package not found.');
    await submitPaymentRequest({
      user: firebaseUser,
      profile,
      packageId: pkg.id,
      packageName: pkg.name,
      planDays: pkg.days,
      expectedUsd: pkg.usdPrice,
      expectedBdt: pkg.bdtPrice,
      method: payload.method,
      amountPaid: payload.amountPaid,
      transactionId: payload.transactionId,
    });
    showToast('পেমেন্ট রিকোয়েস্ট জমা হয়েছে!');
  };

  const handleSendSupport = (text: string, attachmentUrl?: string) => {
    if (!firebaseUser) {
      const localUserMsg: ChatMessage = {
        id: `local-${Date.now()}`,
        senderName: profile.fullName,
        senderRole: 'member',
        text,
        attachmentUrl,
        timestamp: formatCurrentTimeLabel(),
        isSelf: true,
      };
      setSupportMessages((prev) => [...prev, localUserMsg]);
      if (settings.notice.autoReplyEnabled) {
        window.setTimeout(() => {
          setSupportMessages((prev) => [
            ...prev,
            {
              id: `bot-${Date.now()}`,
              senderName: 'FiNorIX Auto Reply',
              senderRole: 'support',
              text: settings.notice.autoReplyMessageBn,
              timestamp: formatCurrentTimeLabel(),
              isSelf: false,
              isAutoReply: true,
            },
          ]);
        }, 500);
      }
      return;
    }

    void sendUserSupportMessage({
      user: firebaseUser,
      senderName: profile.fullName,
      text,
      attachmentUrl,
      autoReplyEnabled: settings.notice.autoReplyEnabled,
      autoReplyText: settings.notice.autoReplyMessageBn,
    }).catch(() => showToast('মেসেজ পাঠানো যায়নি'));
  };

  const handleSendGroup = (text: string) => {
    if (!firebaseUser) {
      showToast('কমিউনিটি চ্যাটে লিখতে আগে Google দিয়ে লগইন করুন');
      return;
    }
    void postGroupMessage({
      user: firebaseUser,
      senderName: profile.fullName,
      senderRole: profile.plan !== 'free' ? 'vip' : 'member',
      text,
    }).catch(() => showToast('মেসেজ পাঠানো যায়নি'));
  };

  const handleToggleLike = (id: string) => {
    if (!firebaseUser) {
      showToast('লাইক দিতে Google দিয়ে লগইন করুন');
      return;
    }
    const target = groupMessages.find((m) => m.id === id);
    if (!target) return;
    const delta = target.likedByMe ? -1 : 1;
    setGroupMessages((prev) =>
      prev.map((m) =>
        m.id === id
          ? { ...m, likedByMe: !m.likedByMe, likes: Math.max(0, (m.likes ?? 0) + delta) }
          : m
      )
    );
    void toggleGroupMessageLike(id, delta);
  };

  const openPlansPage = () => {
    setRoute('plans');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showMobileBottomNav = route === 'home' || route === 'profile' || route === 'plans';

  return (
    <ErrorBoundary>
      <div className="min-h-screen relative">
        {route === 'home' && (
          <HubDashboard
            profile={profile}
            settings={settings}
            videos={videos}
            unlockedIds={unlockedIds}
            onlineCount={onlineCount}
            onOpenMenu={() => setMenuOpen(true)}
            onNavigate={(r) => {
              setRoute(r);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectPlatform={handleSelectPlatform}
            onOpenAnnouncement={() => setAnnouncementOpen(true)}
            onOpenNotice={() => setNoticeOpen(true)}
            onOpenPlans={openPlansPage}
            onGoogleSignIn={handleGoogleSignIn}
            onLogout={handleLogout}
          />
        )}

        {route === 'profile' && (
          <ProfileView
            profile={profile}
            onBack={() => setRoute('home')}
            onUpdateProfile={handleUpdateProfile}
            onOpenPlans={openPlansPage}
            onGoogleSignIn={handleGoogleSignIn}
          />
        )}

        {route === 'plans' && (
          <VipPaymentView
            settings={settings}
            profile={profile}
            myPayments={myPayments}
            isSignedIn={Boolean(firebaseUser)}
            onBack={() => setRoute('home')}
            onGoogleSignIn={handleGoogleSignIn}
            onSubmitPayment={handleSubmitPayment}
            onUseApprovedKey={(code) => {
              setProfile((prev) => ({ ...prev, activeKey: code }));
              setRoute('access');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {route === 'access' && (
          <PlatformAccessGate
            platform={selectedPlatform}
            settings={settings}
            videos={videos}
            alreadyUnlocked={unlockedIds.includes(selectedPlatform.id)}
            userActiveKey={profile.activeKey}
            onBack={() => setRoute('home')}
            onVerifyKey={handleVerifyKey}
            onOpenPlans={openPlansPage}
            onOpenSupport={() => setRoute('support')}
          />
        )}

        {route === 'terminal' && (
          <TradingTerminalView
            platform={selectedPlatform}
            onBackHub={() => setRoute('home')}
            onOpenSupport={() => setRoute('support')}
            onOpenNotice={() => setNoticeOpen(true)}
          />
        )}

        {route === 'support' && (
          <LiveSupportView
            messages={supportMessages}
            settings={settings}
            userName={profile.fullName}
            isSignedIn={Boolean(firebaseUser)}
            onGoogleSignIn={handleGoogleSignIn}
            onSendMessage={handleSendSupport}
            onBackHome={() => setRoute('home')}
          />
        )}

        {route === 'group' && (
          <CommunityGroupView
            messages={groupMessages}
            settings={settings}
            onlineCount={onlineCount}
            isSignedIn={Boolean(firebaseUser)}
            onGoogleSignIn={handleGoogleSignIn}
            onSendMessage={handleSendGroup}
            onToggleLike={handleToggleLike}
            onOpenAnnouncement={() => setAnnouncementOpen(true)}
            onBackHome={() => setRoute('home')}
          />
        )}

        <MenuDrawer
          open={menuOpen}
          settings={settings}
          onClose={() => setMenuOpen(false)}
          onNavigate={(r) => {
            setRoute(r);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenAnnouncement={() => setAnnouncementOpen(true)}
          onOpenNotice={() => setNoticeOpen(true)}
          onOpenPlans={openPlansPage}
          isGoogleLinked={Boolean(firebaseUser)}
          onGoogleSignIn={handleGoogleSignIn}
          onLogout={handleLogout}
        />

        {route === 'home' && (
          <button
            type="button"
            onClick={() => setAnnouncementOpen(true)}
            aria-label="Official Announcement & Support"
            className="fixed bottom-24 right-4 md:bottom-6 md:right-6 z-30 h-14 w-14 rounded-full bg-gradient-to-br from-[#00B873] to-[#008C58] text-white border-[4px] border-white shadow-[0_12px_28px_rgba(0,168,107,0.42)] flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            <MessageSquareWarning className="h-6 w-6" />
          </button>
        )}

        {showMobileBottomNav && (
          <BottomNavBar
            activeRoute={route}
            onNavigate={(r) => {
              setRoute(r);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenMenu={() => setMenuOpen(true)}
          />
        )}

        <AnnouncementModal
          open={announcementOpen}
          settings={settings}
          onClose={() => setAnnouncementOpen(false)}
          onOpenSupport={() => setRoute('support')}
        />

        <NoticeModal
          open={noticeOpen}
          settings={settings}
          onClose={() => setNoticeOpen(false)}
          onBuyPlan={openPlansPage}
        />

        {toastMsg && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-full bg-[#0F172A] text-white text-xs font-semibold shadow-xl whitespace-nowrap">
            {toastMsg}
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
