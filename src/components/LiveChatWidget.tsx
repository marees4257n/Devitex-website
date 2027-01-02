import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageSquare, RefreshCw, Send, X } from 'lucide-react';
import { SILK_EASE, SPRING_CRISP, SPRING_SOFT } from './MotionPrimitives';
import type { User } from 'firebase/auth';
import {
  ensureCustomerChatThread,
  sendChatMessage,
  subscribeChatMessages,
} from '../lib/storeService';
import type { ChatMessage } from '../types';
import { resolveChatErrorMessage, resolveChatSenderName } from '../utils/chat';

interface LiveChatWidgetProps {
  user: User | null;
  onSignIn: () => void;
  label: string;
  openRequestKey?: number;
}

const QUICK_FAQS = [
  'What are delivery charges?',
  'Is GPay / UPI accepted?',
  'Store pickup timing?',
];

export function LiveChatWidget({ user, onSignIn, label, openRequestKey = 0 }: LiveChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [chatError, setChatError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (openRequestKey > 0 && user) {
      setOpen(true);
    }
  }, [openRequestKey, user]);

  useEffect(() => {
    if (!user) {
      setThreadId(null);
      setMessages([]);
      setChatError('');
      setConnecting(false);
      return;
    }
    if (!open) return;

    let active = true;
    let unsub: (() => void) | undefined;
    setConnecting(true);
    setChatError('');

    const senderName = resolveChatSenderName({
      displayName: user.displayName,
      email: user.email,
      phoneNumber: user.phoneNumber,
    });

    ensureCustomerChatThread({
      uid: user.uid,
      displayName: senderName,
      email: user.email || user.phoneNumber || '',
    })
      .then((tid) => {
        if (!active) return;
        setThreadId(tid);
        unsub = subscribeChatMessages(
          tid,
          (nextMsgs) => {
            if (!active) return;
            setMessages(nextMsgs);
            setChatError('');
          },
          (listenErr) => {
            if (!active) return;
            setChatError(resolveChatErrorMessage(listenErr, 'listen'));
          }
        );
      })
      .catch((err) => {
        if (!active) return;
        setThreadId(null);
        setChatError(resolveChatErrorMessage(err, 'connect'));
      })
      .finally(() => {
        if (active) setConnecting(false);
      });

    return () => {
      active = false;
      if (unsub) unsub();
    };
  }, [open, user, retryCount]);

  useEffect(() => {
    if (open && messages.length > 0) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages.length]);

  const handleLauncherClick = () => {
    if (!user) {
      onSignIn();
      return;
    }
    setOpen(true);
  };

  const handleRetry = useCallback(() => {
    setRetryCount((prev) => prev + 1);
  }, []);

  const handleSend = async (textToSend?: string) => {
    const clean = (textToSend ?? draft).trim();
    if (!clean || sending) return;
    if (!user) {
      onSignIn();
      return;
    }
    setSending(true);
    setChatError('');
    const senderName = resolveChatSenderName({
      displayName: user.displayName,
      email: user.email,
      phoneNumber: user.phoneNumber,
    });
    try {
      let tid = threadId;
      if (!tid) {
        tid = await ensureCustomerChatThread({
          uid: user.uid,
          displayName: senderName,
          email: user.email || user.phoneNumber || '',
        });
        setThreadId(tid);
      }
      await sendChatMessage({
        threadId: tid,
        senderId: user.uid,
        senderName,
        senderRole: 'customer',
        text: clean,
      });
      if (!textToSend) setDraft('');
    } catch (err) {
      setChatError(resolveChatErrorMessage(err, 'send'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="devitex-floating-chat fixed bottom-5 right-5 z-40">
      <AnimatePresence mode="wait" initial={false}>
        {open ? (
          <motion.div
            key="chat-dialog"
            role="dialog"
            aria-label={`DEVITEX ${label}`}
            initial={{ opacity: 0, scale: 0.88, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.88, y: 18 }}
            transition={SPRING_SOFT}
            style={{ transformOrigin: 'bottom right' }}
            className="w-[348px] max-w-[calc(100vw-2.5rem)] h-[450px] rounded-2xl bg-[#FFFFFF] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] shadow-[0_20px_48px_-16px_rgba(15,23,42,0.22)] flex flex-col overflow-hidden"
          >
          <div className="px-4 py-3.5 bg-[#6E1020] dark:bg-[#9E2438] text-white flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">DEVITEX {label}</p>
              <p className="text-[11px] opacity-85 truncate">Direct store desk assistance</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close support chat"
              className="p-1.5 rounded-full hover:bg-white/20 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!user ? (
            <div className="flex-1 p-5 flex flex-col justify-center items-center text-center space-y-3 bg-[#F8FAFC] dark:bg-[#020617]">
              <div className="w-12 h-12 rounded-full bg-[#F1F5F9] dark:bg-[#1E293B] flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-[#6E1020] dark:text-[#DFB15B]" />
              </div>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                Please sign in with Google, Email, or Mobile OTP to chat with the DEVITEX support team.
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="px-5 py-2.5 rounded-full bg-[#6E1020] hover:bg-[#520B17] dark:bg-[#9E2438] dark:hover:bg-[#B83349] text-white text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                Sign In / Create Account
              </button>
            </div>
          ) : (
            <>
              <div className="no-scrollbar flex-1 p-4 overflow-y-auto space-y-2.5 bg-[#F8FAFC] dark:bg-[#020617]">
                {chatError && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-[11px] flex items-start justify-between gap-2"
                  >
                    <span className="leading-relaxed">{chatError}</span>
                    <button
                      type="button"
                      onClick={handleRetry}
                      className="inline-flex items-center gap-1 font-semibold underline shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Retry
                    </button>
                  </div>
                )}

                {connecting && messages.length === 0 ? (
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] text-center py-6">
                    Connecting to DEVITEX Support…
                  </p>
                ) : messages.length === 0 ? (
                  <div className="space-y-3">
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                      Ask about saree availability, bulk pricing, delivery slots, or payment confirmation.
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {QUICK_FAQS.map((q, idx) => (
                        <motion.button
                          key={q}
                          type="button"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3, delay: idx * 0.06, ease: SILK_EASE }}
                          whileHover={{ x: 3 }}
                          whileTap={{ scale: 0.98 }}
                          disabled={sending || connecting}
                          onClick={() => handleSend(q)}
                          className="text-left text-xs px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#0F172A] hover:border-[#6E1020]/60 hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {q}
                        </motion.button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((m) => {
                    const isCustomer = m.senderRole === 'customer';
                    return (
                      <motion.div
                        key={m.id}
                        initial={{ opacity: 0, y: 10, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={SPRING_CRISP}
                        className={`max-w-[82%] p-3 rounded-2xl text-xs leading-relaxed break-words ${
                          isCustomer
                            ? 'ml-auto bg-[#6E1020] dark:bg-[#9E2438] text-white'
                            : 'bg-[#FFFFFF] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC]'
                        }`}
                      >
                        <p className="font-medium text-[10px] opacity-75 mb-0.5">{m.senderName}</p>
                        <p>{m.text}</p>
                      </motion.div>
                    );
                  })
                )}
                <div ref={endRef} />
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
                  aria-label="Support chat message"
                  className="flex-1 px-4 py-2 text-xs rounded-full bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#6E1020]/25 focus:border-[#6E1020]"
                />
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.07 }}
                  whileTap={{ scale: 0.92 }}
                  transition={SPRING_CRISP}
                  disabled={sending || !draft.trim()}
                  aria-label="Send message"
                  className="p-2.5 rounded-full bg-[#6E1020] dark:bg-[#9E2438] text-white hover:bg-[#520B17] dark:hover:bg-[#B83349] disabled:opacity-40 transition-colors cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </motion.button>
              </form>
            </>
          )}
          </motion.div>
        ) : (
          <motion.button
            key="chat-launcher"
            type="button"
            onClick={handleLauncherClick}
            aria-label={`Open ${label}`}
            initial={{ opacity: 0, scale: 0.84, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.84, y: 10 }}
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.95 }}
            transition={SPRING_CRISP}
            className="btn-silk-shimmer inline-flex items-center justify-center gap-2 w-11 h-11 sm:w-auto sm:h-auto sm:px-5 sm:py-2.5 rounded-full bg-[#6E1020] hover:bg-[#520B17] dark:bg-[#9E2438] dark:hover:bg-[#B83349] text-white text-xs font-semibold shadow-[0_12px_26px_-10px_rgba(15,23,42,0.28)] cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{label}</span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
