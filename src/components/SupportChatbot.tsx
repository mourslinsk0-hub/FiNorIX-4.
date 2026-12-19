import React, { useState } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import type { Language, Order, Product } from '../types/marketplace';
import { getCopy } from '../i18n/translations';

interface SupportChatbotProps {
  lang: Language;
  products: Product[];
  orders: Order[];
}

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export const SupportChatbot: React.FC<SupportChatbotProps> = ({ lang, products, orders }) => {
  const t = getCopy(lang);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'model',
      text:
        lang === 'bn'
          ? 'আসসালামু আলাইকুম! আমি বাজারহাট কাস্টমার সাপোর্ট সহকারী। অর্ডার ট্র্যাকিং, পেমেন্ট বা পণ্য সম্পর্কে যেকোনো প্রশ্ন করুন।'
          : 'Hello! I am the BazarHaat Support Assistant. Ask me anything about products, payments, order tracking, or returns.',
    },
  ]);

  const sendMessage = async (textToSend?: string) => {
    const message = (textToSend ?? input).trim();
    if (!message || loading) return;

    const nextHistory = [...messages, { role: 'user' as const, text: message }];
    setMessages(nextHistory);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const catalogContext = products
        .slice(0, 8)
        .map((p) => `${p.titleEn} (${p.titleBn}) - ৳${p.price} [${p.category}, stock:${p.stock}]`)
        .join('\n');
      const orderSummary = orders
        .slice(0, 4)
        .map((o) => `Order ${o.id}: ${o.status}, ৳${o.total}`)
        .join('\n');

      const res = await fetch('/api/support/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          lang,
          history: nextHistory.slice(-6),
          catalogContext,
          orderSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Support service unavailable');
      }
      setMessages((prev) => [...prev, { role: 'model', text: data.reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          text:
            err instanceof Error
              ? err.message
              : lang === 'bn'
              ? 'সাপোর্ট সার্ভারের সাথে সংযোগ করা যায়নি।'
              : 'Unable to reach support service.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts =
    lang === 'bn'
      ? ['কিভাবে bKash এ পেমেন্ট করব?', '৭ দিনের রিটার্ন পলিসি কী?', 'অর্ডার ট্র্যাক করব কিভাবে?']
      : ['How do I pay with bKash?', 'What is the return policy?', 'How do reward points work?'];

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t.supportTitle}
          className="fixed bottom-5 right-5 z-40 btn-accent inline-flex items-center gap-2 px-4 py-3 rounded-full shadow-lg text-xs font-semibold cursor-pointer"
        >
          <MessageSquare className="w-4 h-4" />
          <span>{t.supportTitle}</span>
        </button>
      )}

      {open && (
        <div className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2.5rem)] sm:w-96 h-[500px] max-h-[80vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/60">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-accent" />
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.supportTitle}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'ml-auto btn-accent'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                }`}
              >
                {msg.text}
              </div>
            ))}
            {loading && (
              <div className="max-w-[65%] rounded-2xl px-3.5 py-2.5 text-xs bg-slate-100 dark:bg-slate-800 text-slate-500">
                ...
              </div>
            )}
          </div>

          <div className="px-3 pb-2 flex gap-1.5 overflow-x-auto">
            {quickPrompts.map((qp) => (
              <button
                key={qp}
                type="button"
                onClick={() => sendMessage(qp)}
                className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-700 dark:text-slate-300 whitespace-nowrap shrink-0 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                {qp}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.supportPlaceholder}
              className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="btn-accent p-2 rounded-lg cursor-pointer disabled:opacity-40"
              aria-label="Send"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
