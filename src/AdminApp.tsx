import React, { useCallback, useEffect, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { Lock, LogIn, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import { auth, googleProvider, testConnection } from './lib/firebase';
import {
  isAdminEmail,
  registerAdminSession,
  subscribeAdminSettings,
  subscribeAdminVideos,
} from './lib/adminFirestore';
import { AppSettingsDoc, VideosConfigDoc } from './types/hub';
import {
  ADMIN_EMAIL,
  DEFAULT_APP_SETTINGS,
  DEFAULT_VIDEOS_CONFIG,
} from './data/platforms';
import { AdminPanelView } from './components/AdminPanelView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PWAInstallButton } from './components/PWAInstallButton';

export default function AdminApp() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<AppSettingsDoc>(DEFAULT_APP_SETTINGS);
  const [videos, setVideos] = useState<VideosConfigDoc>(DEFAULT_VIDEOS_CONFIG);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const isAuthorizedAdmin = isAdminEmail(firebaseUser?.email);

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
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user && isAdminEmail(user.email)) {
        await registerAdminSession(user).catch((err) =>
          console.warn('Admin session register warning:', err)
        );
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady || !isAuthorizedAdmin) return;
    const u1 = subscribeAdminSettings(setSettings);
    const u2 = subscribeAdminVideos(setVideos);
    return () => {
      u1();
      u2();
    };
  }, [authReady, isAuthorizedAdmin]);

  const handleLogin = async () => {
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      showToast('অ্যাডমিন লগইন বাতিল করা হয়েছে');
    } finally {
      setSigningIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      showToast('Admin signed out');
    } catch {
      showToast('Could not sign out');
    }
  };

  return (
    <ErrorBoundary>
      {!authReady ? (
        <div className="min-h-screen bg-[#FFF7F0] flex items-center justify-center p-6">
          <div className="text-sm font-semibold text-[#64748B]">
            FiNorIX 4.0 Admin Panel লোড হচ্ছে...
          </div>
        </div>
      ) : !firebaseUser ? (
        <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#FFE8D6_0%,#FFF7F0_52%,#FFFFFF_100%)] flex items-center justify-center p-4">
          <div className="w-full max-w-[420px] rounded-[28px] bg-white border border-[#F1E2D6] shadow-[0_24px_60px_rgba(15,23,42,0.1)] overflow-hidden">
            <div className="h-1.5 w-full bg-gradient-to-r from-[#FF7B31] via-[#FF6B1A] to-[#0F172A]" />
            <div className="p-7 text-center">
              <div className="h-16 w-16 rounded-2xl bg-[#0F172A] text-[#FF8A47] flex items-center justify-center mx-auto mb-4 shadow-md">
                <ShieldCheck className="h-8 w-8" />
              </div>
              <div className="text-xs font-extrabold tracking-widest text-[#FF6B1A] uppercase">
                Restricted Access
              </div>
              <h1 className="font-display text-2xl font-bold text-[#0F172A] mt-1">
                FiNorIX 4.0 Admin Panel
              </h1>
              <p className="text-sm text-[#64748B] mt-2 leading-relaxed">
                এটি একটি আলাদা সুরক্ষিত অ্যাডমিন কন্ট্রোল প্যানেল। শুধুমাত্র অনুমোদিত অ্যাডমিন অ্যাকাউন্ট দিয়ে প্রবেশ করা যাবে।
              </p>

              <button
                type="button"
                onClick={() => void handleLogin()}
                disabled={signingIn}
                className="mt-6 w-full h-12 rounded-2xl bg-gradient-to-r from-[#FF7B31] to-[#FF5B14] hover:brightness-105 disabled:opacity-60 text-white font-display text-[15px] font-bold shadow-[0_10px_24px_rgba(255,107,26,0.32)] inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <LogIn className="h-4 w-4" />
                <span>{signingIn ? 'Signing in...' : 'Admin Google Sign In'}</span>
              </button>

              <div className="mt-3">
                <PWAInstallButton
                  variant="primary"
                  label="Install Admin App (Android/iOS)"
                  appTitle="FiNorIX 4.0 Admin"
                />
              </div>

              <div className="mt-5 pt-4 border-t border-[#F2E3D7] text-xs text-[#94A3B8] flex items-center justify-center gap-1.5">
                <Lock className="h-3.5 w-3.5" />
                <span>ইউজার প্যানেল থেকে সম্পূর্ণ আলাদা</span>
              </div>
            </div>
          </div>
        </div>
      ) : !isAuthorizedAdmin ? (
        <div className="min-h-screen bg-[#FFF7F0] flex items-center justify-center p-4">
          <div className="w-full max-w-[420px] rounded-[28px] bg-white border border-[#FECACA] shadow-xl p-7 text-center">
            <div className="h-14 w-14 rounded-2xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center mx-auto mb-4">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <h1 className="font-display text-xl font-bold text-[#0F172A]">
              প্রবেশাধিকার নেই (Access Denied)
            </h1>
            <p className="text-sm text-[#475569] mt-2 leading-relaxed">
              আপনি <span className="font-semibold text-[#0F172A]">{firebaseUser.email}</span> দিয়ে লগইন আছেন। এই প্যানেলটি শুধুমাত্র অ্যাডমিন অ্যাকাউন্ট (<span className="font-mono-tabular text-xs">{ADMIN_EMAIL}</span>) এর জন্য সংরক্ষিত।
            </p>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="mt-5 w-full h-11 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out &amp; Switch Account</span>
            </button>
          </div>
        </div>
      ) : (
        <AdminPanelView
          adminUser={firebaseUser}
          settings={settings}
          videos={videos}
          onLogout={() => void handleLogout()}
          onToast={showToast}
        />
      )}

      {toastMsg && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-full bg-[#0F172A] text-white text-xs font-semibold shadow-xl whitespace-nowrap">
          {toastMsg}
        </div>
      )}
    </ErrorBoundary>
  );
}
