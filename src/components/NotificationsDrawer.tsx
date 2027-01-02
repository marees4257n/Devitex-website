import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Check, CheckCheck, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import { markAllNotificationsRead, markNotificationRead } from '../lib/storeService';
import type { AppNotification } from '../types';
import { SPRING_SOFT } from './MotionPrimitives';

interface NotificationsDrawerProps {
  open: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  user: User | null;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function NotificationsDrawer({
  open,
  onClose,
  notifications,
  user,
  onNotify,
}: NotificationsDrawerProps) {
  const canAskPush = typeof window !== 'undefined' && 'Notification' in window && Notification.permission !== 'granted';
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleRequestPush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      onNotify('Browser push notifications enabled for order updates.', 'success');
    }
  };

  const handleMarkRead = async (id: string) => {
    if (!user) return;
    try {
      await markNotificationRead(user.uid, id);
      onNotify('Notification marked as read.', 'info');
    } catch {
      onNotify('Could not update notification.', 'error');
    }
  };

  const handleMarkAllRead = async () => {
    if (!user || unreadCount === 0) return;
    try {
      await markAllNotificationsRead(user.uid, notifications);
      onNotify('All notifications marked as read.', 'success');
    } catch {
      onNotify('Could not mark notifications as read.', 'error');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="notif-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex justify-end bg-[#020617]/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Order Notifications"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            key="notif-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={SPRING_SOFT}
            className="w-full max-w-sm h-full bg-white dark:bg-[#0F172A] border-l border-[#E2E8F0] dark:border-[#1E293B] flex flex-col shadow-2xl"
          >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2E8F0] dark:border-[#1E293B]">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#0F172A] dark:text-[#F8FAFC] leading-none">
              Order Updates
            </h2>
            {notifications.length > 0 && (
              <p className="text-[11px] text-[#64748B] mt-1 tabular-nums">
                {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="p-2 rounded-full text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="no-scrollbar p-5 flex-1 overflow-y-auto space-y-4">
          {canAskPush && (
            <button
              type="button"
              onClick={handleRequestPush}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border border-[#E2E8F0] dark:border-[#334155] bg-[#F1F5F9]/70 dark:bg-[#1E293B]/40 text-xs font-medium text-[#520B17] dark:text-[#C4933F] cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              Enable Push Alerts on this Device
            </button>
          )}

          {unreadCount > 0 && user && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F1F5F9] dark:bg-[#1E293B] hover:bg-[#E2E8F0] dark:hover:bg-[#1E293B] text-[11px] font-medium text-[#6E1020] dark:text-[#DFB15B] cursor-pointer transition-colors"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all as read
              </button>
            </div>
          )}

          {notifications.length === 0 ? (
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8] text-center py-10">
              No notifications yet. Order confirmations and dispatch updates will appear here.
            </p>
          ) : (
            <div className="space-y-3">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-3.5 rounded-lg border ${
                    n.read
                      ? 'border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A]'
                      : 'border-[#E2E8F0] dark:border-[#334155] bg-[#F1F5F9]/50 dark:bg-[#1E293B]/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{n.title}</p>
                    {n.read ? (
                      <span className="text-[10px] text-[#94A3B8] shrink-0">Read</span>
                    ) : user ? (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(n.id)}
                        aria-label={`Mark ${n.title} as read`}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[10px] font-medium text-[#6E1020] dark:text-[#DFB15B] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]/50 shrink-0 cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        Mark as read
                      </button>
                    ) : null}
                  </div>
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-1 leading-relaxed">{n.message}</p>
                  <p className="text-[10px] text-[#94A3B8] mt-1.5">
                    {new Date(n.createdAt).toLocaleString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
      )}
    </AnimatePresence>
  );
}
