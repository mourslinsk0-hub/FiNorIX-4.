import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  CheckCircle2,
  Film,
  History,
  MessageSquare,
  Save,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AppSettingsDoc,
  AuditLogDoc,
  ChatMessage,
  SupportThreadDoc,
  VideoSlot,
  VideosConfigDoc,
} from '../types/hub';
import {
  adminUpdateThreadStatus,
  fetchAuditLogs,
  saveAppSettings,
  saveVideoSlot,
  sendAdminReply,
  subscribeThreadMessages,
} from '../lib/adminFirestore';
import { toYoutubeEmbedUrl } from '../data/platforms';

interface SettingsTabProps {
  settings: AppSettingsDoc;
  adminUser: User;
  onToast: (msg: string) => void;
}

export const PackagesPaymentSettingsTab: React.FC<SettingsTabProps> = ({
  settings,
  adminUser,
  onToast,
}) => {
  const [draft, setDraft] = useState<AppSettingsDoc>(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveAppSettings(draft, adminUser);
      onToast('Packages & payment numbers updated');
    } catch {
      onToast('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-[24px] bg-white border border-[#F1E2D6] p-5">
        <h3 className="font-display text-lg font-bold text-[#0F172A] mb-4">
          Payment Numbers (bKash / Nagad / Binance)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#475569] mb-1">
              bKash Personal
            </label>
            <input
              type="text"
              value={draft.paymentNumbers.bkashPersonal}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  paymentNumbers: { ...d.paymentNumbers, bkashPersonal: e.target.value },
                }))
              }
              className="w-full h-11 px-3.5 rounded-xl border border-[#E5D5C7] bg-[#FFFCFA] font-mono-tabular text-sm font-semibold focus:outline-none focus:border-[#FF6B1A]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#475569] mb-1">
              Nagad Personal
            </label>
            <input
              type="text"
              value={draft.paymentNumbers.nagadPersonal}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  paymentNumbers: { ...d.paymentNumbers, nagadPersonal: e.target.value },
                }))
              }
              className="w-full h-11 px-3.5 rounded-xl border border-[#E5D5C7] bg-[#FFFCFA] font-mono-tabular text-sm font-semibold focus:outline-none focus:border-[#FF6B1A]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#475569] mb-1">
              Binance Pay ID
            </label>
            <input
              type="text"
              value={draft.paymentNumbers.binancePayId}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  paymentNumbers: { ...d.paymentNumbers, binancePayId: e.target.value },
                }))
              }
              className="w-full h-11 px-3.5 rounded-xl border border-[#E5D5C7] bg-[#FFFCFA] font-mono-tabular text-sm font-semibold focus:outline-none focus:border-[#FF6B1A]"
            />
          </div>
        </div>
      </div>

      <div className="rounded-[24px] bg-white border border-[#F1E2D6] p-5">
        <h3 className="font-display text-lg font-bold text-[#0F172A] mb-4">
          VIP Packages Pricing (3 / 5 / 7 Days)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {draft.packages.map((pkg, idx) => (
            <div key={pkg.id} className="rounded-2xl bg-[#FFFBF7] border border-[#EFE1D4] p-4 space-y-3">
              <div className="font-display text-base font-bold text-[#0F172A]">
                {pkg.name} ({pkg.days} Days)
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#64748B] mb-1">Name (BN)</label>
                <input
                  type="text"
                  value={pkg.nameBn}
                  onChange={(e) => {
                    const next = [...draft.packages];
                    next[idx] = { ...pkg, nameBn: e.target.value };
                    setDraft((d) => ({ ...d, packages: next }));
                  }}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5D5C7] bg-white text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-[#64748B] mb-1">USD</label>
                  <input
                    type="number"
                    value={pkg.usdPrice}
                    onChange={(e) => {
                      const next = [...draft.packages];
                      next[idx] = { ...pkg, usdPrice: Math.max(1, Number(e.target.value) || 0) };
                      setDraft((d) => ({ ...d, packages: next }));
                    }}
                    className="w-full h-10 px-3 rounded-xl border border-[#E5D5C7] bg-white font-mono-tabular text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#64748B] mb-1">BDT</label>
                  <input
                    type="number"
                    value={pkg.bdtPrice}
                    onChange={(e) => {
                      const next = [...draft.packages];
                      next[idx] = { ...pkg, bdtPrice: Math.max(1, Number(e.target.value) || 0) };
                      setDraft((d) => ({ ...d, packages: next }));
                    }}
                    className="w-full h-10 px-3 rounded-xl border border-[#E5D5C7] bg-white font-mono-tabular text-sm"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className="mt-5 h-11 px-6 rounded-xl bg-[#FF6B1A] hover:bg-[#EA580C] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'Saving...' : 'Save Package & Payment Settings'}</span>
        </button>
      </div>
    </div>
  );
};

export const NoticeSettingsTab: React.FC<SettingsTabProps> = ({
  settings,
  adminUser,
  onToast,
}) => {
  const [draft, setDraft] = useState<AppSettingsDoc>(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveAppSettings(draft, adminUser);
      onToast('Notice, links & auto-reply saved');
    } catch {
      onToast('Failed to save notice settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-[24px] bg-white border border-[#F1E2D6] p-5 space-y-4">
      <h3 className="font-display text-lg font-bold text-[#0F172A]">
        Notice, Support Links & Auto-Reply
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-[#475569] mb-1">Popup Title</label>
          <input
            type="text"
            value={draft.notice.title}
            onChange={(e) =>
              setDraft((d) => ({ ...d, notice: { ...d.notice, title: e.target.value } }))
            }
            className="w-full h-11 px-3.5 rounded-xl border border-[#E5D5C7] bg-[#FFFCFA] text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#475569] mb-1">Support Number</label>
          <input
            type="text"
            value={draft.notice.phoneDisplay}
            onChange={(e) =>
              setDraft((d) => ({ ...d, notice: { ...d.notice, phoneDisplay: e.target.value } }))
            }
            className="w-full h-11 px-3.5 rounded-xl border border-[#E5D5C7] bg-[#FFFCFA] font-mono-tabular text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#475569] mb-1">Telegram Link</label>
          <input
            type="url"
            value={draft.notice.telegramUrl}
            onChange={(e) =>
              setDraft((d) => ({ ...d, notice: { ...d.notice, telegramUrl: e.target.value } }))
            }
            className="w-full h-11 px-3.5 rounded-xl border border-[#E5D5C7] bg-[#FFFCFA] text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#475569] mb-1">WhatsApp Link</label>
          <input
            type="url"
            value={draft.notice.whatsappUrl}
            onChange={(e) =>
              setDraft((d) => ({ ...d, notice: { ...d.notice, whatsappUrl: e.target.value } }))
            }
            className="w-full h-11 px-3.5 rounded-xl border border-[#E5D5C7] bg-[#FFFCFA] text-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-[#475569] mb-1">
          Official Announcement Text (BN)
        </label>
        <textarea
          rows={2}
          value={draft.notice.announcementTextBn}
          onChange={(e) =>
            setDraft((d) => ({
              ...d,
              notice: { ...d.notice, announcementTextBn: e.target.value },
            }))
          }
          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5D5C7] bg-[#FFFCFA] text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-[#475569] mb-1">
          Risk Warning Banner (BN)
        </label>
        <input
          type="text"
          value={draft.notice.riskWarningBn}
          onChange={(e) =>
            setDraft((d) => ({ ...d, notice: { ...d.notice, riskWarningBn: e.target.value } }))
          }
          className="w-full h-11 px-3.5 rounded-xl border border-[#E5D5C7] bg-[#FFFCFA] text-sm"
        />
      </div>

      <div className="rounded-2xl bg-[#FFF6EE] border border-[#F0D9C5] p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-[#0F172A]">Live Support Auto-Reply</div>
            <div className="text-xs text-[#64748B]">
              ইউজার মেসেজ দিলে অটোমেটিক এই উত্তর যাবে
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0F172A] cursor-pointer">
            <input
              type="checkbox"
              checked={draft.notice.autoReplyEnabled}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  notice: { ...d.notice, autoReplyEnabled: e.target.checked },
                }))
              }
              className="h-4 w-4 accent-[#FF6B1A]"
            />
            <span>{draft.notice.autoReplyEnabled ? 'Enabled' : 'Disabled'}</span>
          </label>
        </div>

        <textarea
          rows={3}
          value={draft.notice.autoReplyMessageBn}
          onChange={(e) =>
            setDraft((d) => ({
              ...d,
              notice: { ...d.notice, autoReplyMessageBn: e.target.value },
            }))
          }
          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5D5C7] bg-white text-sm"
        />
      </div>

      <button
        type="button"
        onClick={() => void handleSave()}
        disabled={saving}
        className="h-11 px-6 rounded-xl bg-[#FF6B1A] hover:bg-[#EA580C] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
      >
        <Save className="h-4 w-4" />
        <span>{saving ? 'Saving...' : 'Publish Notice & Auto-Reply'}</span>
      </button>
    </div>
  );
};

interface VideosTabProps {
  videos: VideosConfigDoc;
  adminUser: User;
  onToast: (msg: string) => void;
}

const SingleVideoEditor: React.FC<{
  slot: 1 | 2;
  initial: VideoSlot;
  allVideos: VideosConfigDoc;
  adminUser: User;
  onToast: (msg: string) => void;
}> = ({ slot, initial, allVideos, adminUser, onToast }) => {
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [url, setUrl] = useState(initial.url);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setTitle(initial.title);
    setDescription(initial.description);
    setUrl(initial.url);
  }, [initial.title, initial.description, initial.url]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      onToast('Video must be under 50MB');
      return;
    }
    setUploading(true);
    try {
      const token = await adminUser.getIdToken();
      const ext = file.name.split('.').pop() || 'mp4';
      const res = await fetch(`/api/videos/upload?slot=${slot}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': file.type || 'video/mp4',
          'X-File-Ext': ext,
        },
        body: file,
      });
      const json = (await res.json()) as { ok?: boolean; url?: string; error?: string };
      if (!res.ok || !json.url) {
        throw new Error(json.error || 'Upload failed');
      }
      setUrl(json.url);
      await saveVideoSlot(
        slot,
        { title, description, url: json.url, kind: 'upload' },
        allVideos,
        adminUser
      );
      onToast(`Video Slot ${slot} uploaded & published!`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Video upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveLink = async () => {
    setSaving(true);
    try {
      const cleanUrl = url.trim();
      const kind = !cleanUrl
        ? 'empty'
        : toYoutubeEmbedUrl(cleanUrl)
          ? 'youtube'
          : cleanUrl.startsWith('/uploads/')
            ? 'upload'
            : 'url';
      await saveVideoSlot(slot, { title, description, url: cleanUrl, kind }, allVideos, adminUser);
      onToast(`Video Slot ${slot} saved`);
    } catch {
      onToast('Could not save video slot');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    setSaving(true);
    try {
      setUrl('');
      await saveVideoSlot(slot, { title, description, url: '', kind: 'empty' }, allVideos, adminUser);
      onToast(`Video Slot ${slot} cleared`);
    } finally {
      setSaving(false);
    }
  };

  const yt = url ? toYoutubeEmbedUrl(url) : null;

  return (
    <div className="rounded-[24px] bg-white border border-[#F1E2D6] p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Film className="h-5 w-5 text-[#FF6B1A]" />
          <h3 className="font-display text-lg font-bold text-[#0F172A]">
            Video Upload Slot {slot}
          </h3>
        </div>
        {url && (
          <button
            type="button"
            onClick={() => void handleRemove()}
            className="h-8 px-3 rounded-lg bg-[#FEF2F2] text-[#DC2626] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Remove</span>
          </button>
        )}
      </div>

      {/* Live preview */}
      {url && (
        <div className="aspect-video rounded-2xl overflow-hidden bg-black">
          {yt ? (
            <iframe src={yt} title={title} className="w-full h-full border-0" allowFullScreen />
          ) : (
            <video src={url} controls className="w-full h-full object-contain" />
          )}
        </div>
      )}

      <div>
        <label className="block text-xs font-bold text-[#475569] mb-1">Video Title</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full h-11 px-3.5 rounded-xl border border-[#E5D5C7] bg-[#FFFCFA] text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-[#475569] mb-1">Description</label>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full px-3.5 py-2 rounded-xl border border-[#E5D5C7] bg-[#FFFCFA] text-sm"
        />
      </div>

      <div className="rounded-2xl bg-[#FFF6EE] border border-dashed border-[#F0BFA0] p-4">
        <div className="text-xs font-bold text-[#9A3412] mb-2">
          Option A: সরাসরি ভিডিও ফাইল আপলোড করুন (MP4 / WebM / MOV, সর্বোচ্চ 50MB)
        </div>
        <label className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#FF6B1A] hover:bg-[#EA580C] text-white text-xs font-bold cursor-pointer">
          <Upload className="h-4 w-4" />
          <span>{uploading ? 'Uploading...' : `Upload Video ${slot}`}</span>
          <input
            type="file"
            accept="video/mp4,video/webm,video/quicktime,video/ogg"
            onChange={(e) => void handleFileUpload(e)}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>

      <div>
        <label className="block text-xs font-bold text-[#475569] mb-1">
          Option B: অথবা YouTube / Direct MP4 URL বসান
        </label>
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://youtube.com/watch?v=... or https://.../video.mp4"
          className="w-full h-11 px-3.5 rounded-xl border border-[#E5D5C7] bg-[#FFFCFA] text-sm"
        />
      </div>

      <button
        type="button"
        onClick={() => void handleSaveLink()}
        disabled={saving || uploading}
        className="h-10 px-5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
      >
        <Save className="h-4 w-4" />
        <span>{saving ? 'Saving...' : `Save Slot ${slot}`}</span>
      </button>
    </div>
  );
};

export const VideosManagerTab: React.FC<VideosTabProps> = ({
  videos,
  adminUser,
  onToast,
}) => (
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
    <SingleVideoEditor
      slot={1}
      initial={videos.slot1}
      allVideos={videos}
      adminUser={adminUser}
      onToast={onToast}
    />
    <SingleVideoEditor
      slot={2}
      initial={videos.slot2}
      allVideos={videos}
      adminUser={adminUser}
      onToast={onToast}
    />
  </div>
);

interface SupportInboxTabProps {
  threads: SupportThreadDoc[];
  adminUser: User;
  onToast: (msg: string) => void;
}

export const SupportInboxTab: React.FC<SupportInboxTabProps> = ({
  threads,
  adminUser,
  onToast,
}) => {
  const [activeUid, setActiveUid] = useState<string | null>(threads[0]?.uid ?? null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    if (!activeUid && threads[0]?.uid) {
      setActiveUid(threads[0].uid);
    }
  }, [activeUid, threads]);

  useEffect(() => {
    if (!activeUid) return;
    const unsub = subscribeThreadMessages(activeUid, adminUser.uid, setMessages);
    return unsub;
  }, [activeUid, adminUser.uid]);

  const activeThread = threads.find((t) => t.uid === activeUid);

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !replyText.trim()) return;
    const txt = replyText.trim();
    setReplyText('');
    await sendAdminReply({
      threadUid: activeThread.uid,
      admin: adminUser,
      text: txt,
      userEmail: activeThread.userEmail,
    });
    onToast('Reply sent');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-[480px]">
      <div className="rounded-[24px] bg-white border border-[#F1E2D6] p-4 space-y-2 overflow-y-auto max-h-[540px]">
        <h3 className="font-display text-base font-bold text-[#0F172A] mb-2">
          Support Tickets ({threads.length})
        </h3>
        {threads.length === 0 && (
          <p className="text-xs text-[#64748B] py-6 text-center">No support threads yet.</p>
        )}
        {threads.map((t) => (
          <button
            key={t.uid}
            type="button"
            onClick={() => setActiveUid(t.uid)}
            className={`w-full text-left p-3 rounded-2xl border transition-colors cursor-pointer ${
              activeUid === t.uid
                ? 'bg-[#FFF3E8] border-[#FF6B1A]'
                : 'bg-[#FFFCFA] border-[#EFE1D4] hover:bg-[#FFF8F2]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#0F172A] truncate">{t.userName}</span>
              <span
                className={`text-[10px] font-bold uppercase ${
                  t.status === 'resolved' ? 'text-[#059669]' : 'text-[#D97706]'
                }`}
              >
                {t.unreadForAdmin ? 'NEW' : t.status}
              </span>
            </div>
            <div className="text-xs text-[#64748B] truncate mt-0.5">{t.lastMessage}</div>
            <div className="text-[10px] text-[#94A3B8] mt-1">{t.updatedAtLabel || t.userEmail}</div>
          </button>
        ))}
      </div>

      <div className="lg:col-span-2 rounded-[24px] bg-white border border-[#F1E2D6] flex flex-col overflow-hidden max-h-[540px]">
        {!activeThread ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-[#64748B]">
            <MessageSquare className="h-10 w-10 text-[#CBD5E1] mb-2" />
            <p className="text-sm font-medium">একটি সাপোর্ট থ্রেড সিলেক্ট করুন।</p>
          </div>
        ) : (
          <>
            <div className="px-4 py-3 border-b border-[#EFE1D4] flex items-center justify-between gap-3 bg-[#FFFBF7]">
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#0F172A] truncate">
                  {activeThread.userName}
                </div>
                <div className="text-xs text-[#64748B] truncate">{activeThread.userEmail}</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  void adminUpdateThreadStatus(
                    activeThread.uid,
                    activeThread.status === 'resolved' ? 'open' : 'resolved',
                    adminUser
                  ).then(() =>
                    onToast(
                      activeThread.status === 'resolved'
                        ? 'Ticket reopened'
                        : 'Ticket marked resolved'
                    )
                  )
                }
                className="h-8 px-3 rounded-lg bg-[#ECFDF5] text-[#065F46] text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{activeThread.status === 'resolved' ? 'Reopen' : 'Resolve'}</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FFFCFA]">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.senderRole === 'admin' ? 'items-end' : 'items-start'}`}
                >
                  <span className="text-[10px] font-bold text-[#64748B] mb-0.5 px-1">
                    {m.senderName} · {m.timestamp}
                  </span>
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm ${
                      m.senderRole === 'admin'
                        ? 'bg-[#FF6B1A] text-white'
                        : m.isAutoReply
                          ? 'bg-[#F1F5F9] text-[#334155]'
                          : 'bg-[#0F172A] text-white'
                    }`}
                  >
                    {m.attachmentUrl && (
                      <img
                        src={m.attachmentUrl}
                        alt="Attachment"
                        className="mb-2 rounded-lg max-h-40 object-cover"
                      />
                    )}
                    {m.text}
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => void handleReply(e)}
              className="p-3 border-t border-[#EFE1D4] flex items-center gap-2 bg-white"
            >
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write admin reply..."
                className="flex-1 h-10 px-3.5 rounded-xl border border-[#E5D5C7] bg-[#FFFCFA] text-sm focus:outline-none focus:border-[#FF6B1A]"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-xl bg-[#FF6B1A] hover:bg-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Reply</span>
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export const AuditLogTab: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void fetchAuditLogs()
      .then(setLogs)
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="rounded-[24px] bg-white border border-[#F1E2D6] overflow-hidden">
      <div className="p-4 border-b border-[#EFE1D4] flex items-center gap-2">
        <History className="h-5 w-5 text-[#FF6B1A]" />
        <h3 className="font-display text-base font-bold text-[#0F172A]">Admin Audit Log</h3>
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm text-[#64748B]">Loading logs...</div>
      ) : logs.length === 0 ? (
        <div className="p-8 text-center text-sm text-[#64748B]">No audit entries yet.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FFF8F2] text-[#64748B] font-bold">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Details</th>
                <th className="px-4 py-3">Actor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5EAE0]">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-[#FFFCFA]">
                  <td className="px-4 py-3 whitespace-nowrap font-mono-tabular text-[#64748B]">
                    {log.createdAtLabel || '—'}
                  </td>
                  <td className="px-4 py-3 font-bold text-[#0F172A] whitespace-nowrap">
                    {log.action}
                  </td>
                  <td className="px-4 py-3 font-mono-tabular text-[#334155] whitespace-nowrap">
                    {log.target}
                  </td>
                  <td className="px-4 py-3 text-[#475569] min-w-[200px]">{log.details}</td>
                  <td className="px-4 py-3 text-[#64748B] whitespace-nowrap">{log.actorEmail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
