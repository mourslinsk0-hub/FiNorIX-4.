import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronLeft,
  Heart,
  LogIn,
  MessageCircle,
  Paperclip,
  Send,
  Users,
  X,
} from 'lucide-react';
import { AppSettingsDoc, ChatMessage } from '../types/hub';
import { formatCurrentTimeLabel } from '../data/platforms';

interface LiveSupportViewProps {
  messages: ChatMessage[];
  settings: AppSettingsDoc;
  userName: string;
  isSignedIn: boolean;
  onGoogleSignIn: () => void;
  onSendMessage: (text: string, attachmentUrl?: string) => void;
  onBackHome: () => void;
}

const QUICK_PROMPTS = [
  'লাইসেন্স কি লাগবে',
  'VIP প্যাকেজের দাম কত?',
  'পেমেন্ট করেছি, ভেরিফাই করুন',
];

export const LiveSupportView: React.FC<LiveSupportViewProps> = ({
  messages,
  settings,
  isSignedIn,
  onGoogleSignIn,
  onSendMessage,
  onBackHome,
}) => {
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = text.trim();
    if (!cleaned && !attachment) return;
    onSendMessage(cleaned || 'Image attachment', attachment ?? undefined);
    setText('');
    setAttachment(null);
  };

  const handlePickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 350 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAttachment(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="h-[100dvh] bg-[#0B1018] text-[#F1F5F9] flex flex-col">
      {/* Header with Telegram & WhatsApp Quick Support */}
      <header className="px-4 py-3 bg-[#141B27] border-b border-[#222E40] flex items-center justify-between gap-2 shrink-0 flex-wrap">
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#00E676]" />
          <h1 className="font-display text-lg font-bold text-[#00E676] tracking-tight">
            Live Support
          </h1>
          {settings.notice.autoReplyEnabled && (
            <span className="text-[11px] font-medium text-[#94A3B8]">· Auto-Reply On</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <a
            href={settings.notice.telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="h-9 px-3 rounded-full bg-[#0095D9] hover:bg-[#0082BF] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Send className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Telegram</span>
          </a>
          <a
            href={settings.notice.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="h-9 px-3 rounded-full bg-[#00A86B] hover:bg-[#008F5B] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">WhatsApp</span>
          </a>
          <button
            type="button"
            onClick={onBackHome}
            className="h-9 px-3.5 rounded-full bg-[#243044] hover:bg-[#2F3E57] text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Home</span>
          </button>
        </div>
      </header>

      {/* Messages Canvas */}
      <main className="flex-1 overflow-y-auto px-4 py-5 space-y-4">
        <div className="max-w-3xl mx-auto space-y-4">
          {!isSignedIn && (
            <div className="rounded-2xl bg-[#182231] border border-[#2C3E57] p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-[#CBD5E1] text-center sm:text-left">
                অ্যাডমিনের সাথে রিয়েল-টাইম চ্যাট সিঙ্ক করতে Google দিয়ে লগইন করুন।
              </p>
              <button
                type="button"
                onClick={onGoogleSignIn}
                className="h-9 px-4 rounded-xl bg-[#FF6B1A] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </button>
            </div>
          )}

          {messages.length === 0 && (
            <div className="text-center py-8 text-sm text-[#94A3B8]">
              FiNorIX 4.0 লাইভ সাপোর্টে মেসেজ লিখুন — লাইসেন্স কি নিতে হলে এডমিনকে মেছেজ দিতে হবে।
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.isSelf ? 'items-end' : 'items-start'}`}
            >
              <span
                className={`text-xs font-bold mb-1 px-1 ${
                  msg.isSelf ? 'text-[#00E676]' : 'text-[#94A3B8]'
                }`}
              >
                {msg.isSelf ? 'You' : msg.senderName}
              </span>

              <div
                className={`max-w-[82%] sm:max-w-[68%] rounded-[22px] px-4 py-3 shadow-md ${
                  msg.isSelf
                    ? 'bg-gradient-to-br from-[#00E88F] to-[#1DA1F2] text-[#06131C] rounded-tr-md'
                    : 'bg-[#182231] border border-[#263448] text-[#E2E8F0] rounded-tl-md'
                }`}
              >
                {msg.attachmentUrl && (
                  <img
                    src={msg.attachmentUrl}
                    alt="Attachment"
                    className="mb-2 rounded-xl max-h-48 object-cover border border-black/15"
                  />
                )}
                <p className="text-[15px] font-medium leading-snug break-words">{msg.text}</p>
                <div
                  className={`mt-1.5 text-[11px] font-semibold text-right ${
                    msg.isSelf ? 'text-[#062030]/75' : 'text-[#94A3B8]'
                  }`}
                >
                  {msg.timestamp}
                </div>
              </div>
            </div>
          ))}

          {/* Quick prompts */}
          <div className="pt-2 flex flex-wrap gap-2 justify-end">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onSendMessage(q)}
                className="px-3 py-1.5 rounded-full bg-[#152030] hover:bg-[#1E2E44] border border-[#263850] text-xs font-medium text-[#93C5FD] transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
          <div ref={bottomRef} />
        </div>
      </main>

      {/* Bottom Composer Bar */}
      <footer className="bg-[#121924] border-t border-[#212D40] px-3 py-3 shrink-0 pb-[max(12px,env(safe-area-inset-bottom))]">
        <div className="max-w-3xl mx-auto">
          {attachment && (
            <div className="mb-2 flex items-center gap-2 bg-[#1A2434] p-2 rounded-xl w-fit">
              <img src={attachment} alt="Preview" className="h-10 w-10 rounded-lg object-cover" />
              <span className="text-xs text-[#CBD5E1]">Image ready</span>
              <button
                type="button"
                onClick={() => setAttachment(null)}
                className="h-6 w-6 rounded-full bg-white/10 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-label="Attach image"
              className="h-12 w-12 rounded-full bg-[#1E293B] hover:bg-[#293548] text-[#00E676] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <Paperclip className="h-5 w-5" />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handlePickFile}
              className="hidden"
            />

            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="মেসেজ লিখুন..."
              className="flex-1 h-12 px-5 rounded-full bg-[#0E1520] border border-[#2C3A4E] focus:border-[#00E676] text-[15px] text-white placeholder:text-[#64748B] focus:outline-none transition-colors"
            />

            <button
              type="submit"
              className="h-12 px-6 rounded-full bg-[#00DC7A] hover:bg-[#00C46B] text-[#05180E] text-[15px] font-bold shrink-0 transition-colors cursor-pointer"
            >
              Send
            </button>
          </form>
        </div>
      </footer>
    </div>
  );
};

interface CommunityGroupViewProps {
  messages: ChatMessage[];
  settings: AppSettingsDoc;
  onlineCount: number;
  isSignedIn: boolean;
  onGoogleSignIn: () => void;
  onSendMessage: (text: string) => void;
  onToggleLike: (id: string) => void;
  onOpenAnnouncement: () => void;
  onBackHome: () => void;
}

export const CommunityGroupView: React.FC<CommunityGroupViewProps> = ({
  messages,
  settings,
  onlineCount,
  isSignedIn,
  onGoogleSignIn,
  onSendMessage,
  onToggleLike,
  onOpenAnnouncement,
  onBackHome,
}) => {
  const [text, setText] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = text.trim();
    if (!cleaned) return;
    onSendMessage(cleaned);
    setText('');
  };

  return (
    <div className="h-[100dvh] bg-[#0B1018] text-[#F1F5F9] flex flex-col">
      <header className="h-16 px-4 bg-[#141B27] border-b border-[#222E40] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#FF7B31] to-[#FF5B14] text-white flex items-center justify-center shrink-0">
            <Users className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-base font-bold text-white leading-tight truncate">
              Community Group Chat
            </h1>
            <div className="text-[11px] font-medium text-[#00E676] tabular-nums">
              {onlineCount} members online
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackHome}
          className="h-9 px-4 rounded-full bg-[#243044] hover:bg-[#2F3E57] text-white text-sm font-semibold inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Home</span>
        </button>
      </header>

      <button
        type="button"
        onClick={onOpenAnnouncement}
        className="w-full px-4 py-2.5 bg-[#1B1710] border-b border-[#3B2E1A] flex items-center justify-between gap-3 text-left shrink-0 hover:bg-[#241E14] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Bell className="h-4 w-4 text-[#FBBF24] shrink-0" />
          <span className="text-xs font-medium text-[#FDE68A] truncate">
            Pinned: {settings.notice.announcementTextBn} ({settings.notice.phoneDisplay})
          </span>
        </div>
        <span className="text-[11px] font-bold text-[#FF9B5A] shrink-0">View</span>
      </button>

      <main className="flex-1 overflow-y-auto px-4 py-5 space-y-4">
        <div className="max-w-3xl mx-auto space-y-4">
          {!isSignedIn && (
            <div className="rounded-2xl bg-[#182231] border border-[#2C3E57] p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-[#CBD5E1]">
                কমিউনিটি চ্যাটে মেসেজ দিতে Google দিয়ে লগইন করুন।
              </p>
              <button
                type="button"
                onClick={onGoogleSignIn}
                className="h-9 px-4 rounded-xl bg-[#FF6B1A] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </button>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.isSelf ? 'items-end' : 'items-start'}`}
            >
              <div className="flex items-center gap-2 mb-1 px-1">
                <span
                  className={`text-xs font-bold ${
                    msg.isSelf
                      ? 'text-[#00E676]'
                      : msg.senderRole === 'admin'
                        ? 'text-[#FF9B5A]'
                        : msg.senderRole === 'vip'
                          ? 'text-[#C4B5FD]'
                          : 'text-[#93C5FD]'
                  }`}
                >
                  {msg.isSelf ? 'You' : msg.senderName}
                </span>
                {msg.senderRole && msg.senderRole !== 'member' && !msg.isSelf && (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                    · {msg.senderRole}
                  </span>
                )}
              </div>

              <div
                className={`max-w-[82%] sm:max-w-[68%] rounded-[20px] px-4 py-3 ${
                  msg.isSelf
                    ? 'bg-gradient-to-br from-[#FF7B31] to-[#FF5B14] text-white rounded-tr-md'
                    : 'bg-[#182231] border border-[#263448] text-[#E2E8F0] rounded-tl-md'
                }`}
              >
                <p className="text-[14.5px] leading-snug break-words">{msg.text}</p>
                <div className="mt-2 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => onToggleLike(msg.id)}
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      msg.isSelf
                        ? 'text-white/90 hover:text-white'
                        : msg.likedByMe
                          ? 'text-[#FB7185]'
                          : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    <Heart className={`h-3.5 w-3.5 ${msg.likedByMe ? 'fill-current' : ''}`} />
                    <span className="tabular-nums">{msg.likes ?? 0}</span>
                  </button>
                  <span
                    className={`text-[11px] font-medium ${
                      msg.isSelf ? 'text-white/80' : 'text-[#94A3B8]'
                    }`}
                  >
                    {msg.timestamp}
                  </span>
                </div>
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      </main>

      <footer className="bg-[#121924] border-t border-[#212D40] px-3 py-3 shrink-0 pb-[max(12px,env(safe-area-inset-bottom))]">
        <form onSubmit={handleSubmit} className="max-w-3xl mx-auto flex items-center gap-2.5">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Share with traders · ${formatCurrentTimeLabel()}`}
            className="flex-1 h-12 px-5 rounded-full bg-[#0E1520] border border-[#2C3A4E] focus:border-[#FF6B1A] text-[15px] text-white placeholder:text-[#64748B] focus:outline-none transition-colors"
          />
          <button
            type="submit"
            aria-label="Send message"
            className="h-12 px-5 rounded-full bg-gradient-to-r from-[#FF7B31] to-[#FF5B14] hover:brightness-105 text-white text-sm font-bold inline-flex items-center gap-1.5 shrink-0 transition-all cursor-pointer"
          >
            <Send className="h-4 w-4" />
            <span>Send</span>
          </button>
        </form>
      </footer>
    </div>
  );
};
