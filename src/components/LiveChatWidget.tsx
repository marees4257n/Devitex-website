import { useEffect, useState } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  ensureCustomerChatThread,
  sendChatMessage,
  subscribeChatMessages,
} from '../lib/storeService';
import type { ChatMessage } from '../types';

interface LiveChatWidgetProps {
  user: User | null;
  onSignIn: () => void;
  label: string;
}

const QUICK_FAQS = [
  'What are delivery charges?',
  'Is GPay / UPI accepted?',
  'Store pickup timing?',
];

export function LiveChatWidget({ user, onSignIn, label }: LiveChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open || !user || !user.emailVerified) return;
    let unsub: (() => void) | undefined;
    ensureCustomerChatThread({
      uid: user.uid,
      displayName: user.displayName || user.email?.split('@')[0] || 'Customer',
      email: user.email || '',
    })
      .then((tid) => {
        setThreadId(tid);
        unsub = subscribeChatMessages(tid, setMessages);
      })
      .catch(() => {});
    return () => {
      if (unsub) unsub();
    };
  }, [open, user]);

  const handleSend = async (textToSend?: string) => {
    const clean = (textToSend ?? draft).trim();
    if (!clean || !user) return;
    if (!threadId) return;
    setSending(true);
    try {
      await sendChatMessage({
        threadId,
        senderId: user.uid,
        senderName: user.displayName || 'Customer',
        senderRole: 'customer',
        text: clean,
      });
      if (!textToSend) setDraft('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open ? (
        <div className="w-[340px] max-w-[calc(100vw-2.5rem)] h-[430px] rounded-2xl bg-[#FFFFFF] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] shadow-[0_20px_48px_-16px_rgba(15,23,42,0.17)] flex flex-col overflow-hidden">
          <div className="px-4 py-3.5 bg-[#1D4ED8] dark:bg-[#2563EB] text-white dark:text-white flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">DEVITEX {label}</p>
              <p className="text-[11px] opacity-85">Direct store desk assistance</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close support chat"
              className="p-1.5 rounded-full hover:bg-white/20 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!user ? (
            <div className="flex-1 p-5 flex flex-col justify-center items-center text-center space-y-3 bg-[#F8FAFC] dark:bg-[#020617]">
              <div className="w-12 h-12 rounded-full bg-[#F1F5F9] dark:bg-[#1E293B] flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" />
              </div>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                Sign in with Google to start a live conversation with the DEVITEX store team.
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="px-5 py-2.5 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white dark:text-white text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_18px_-8px_rgba(15,23,42,0.28)] cursor-pointer"
              >
                Sign in with Google
              </button>
            </div>
          ) : (
            <>
              <div className="flex-1 p-4 overflow-y-auto space-y-2.5 bg-[#F8FAFC] dark:bg-[#020617]">
                {messages.length === 0 ? (
                  <div className="space-y-3">
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Ask about saree availability, bulk pricing, delivery slots, or payment confirmation.
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {QUICK_FAQS.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => handleSend(q)}
                          className="text-left text-xs px-3.5 py-2 rounded-full border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#0F172A] hover:border-[#1D4ED8]/60 hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] transition-all cursor-pointer"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((m) => (
                    <div
                      key={m.id}
                      className={`max-w-[82%] p-3 rounded-2xl text-xs leading-relaxed ${
                        m.senderRole === 'customer'
                          ? 'ml-auto bg-[#1D4ED8] dark:bg-[#2563EB] text-white dark:text-white'
                          : 'bg-[#F1F5F9] dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC]'
                      }`}
                    >
                      <p className="font-medium text-[10px] opacity-75 mb-0.5">{m.senderName}</p>
                      <p>{m.text}</p>
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
                className="p-3 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#0F172A] flex gap-2"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message…"
                  className="flex-1 px-4 py-2 text-xs rounded-full bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  aria-label="Send message"
                  className="p-2.5 rounded-full bg-[#1D4ED8] dark:bg-[#2563EB] text-white dark:text-white hover:bg-[#1E40AF] dark:hover:bg-[#3B82F6] disabled:opacity-40 transition-all cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`Open ${label}`}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white dark:text-white text-xs font-semibold shadow-[0_12px_26px_-10px_rgba(15,23,42,0.28)] hover:-translate-y-0.5 active:scale-[0.97] transition-all duration-200 cursor-pointer"
        >
          <MessageSquare className="w-4 h-4" />
          <span>{label}</span>
        </button>
      )}
    </div>
  );
}
