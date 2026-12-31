import type { ChatMessage, ChatThread } from '../types';

/**
 * Builds a deterministic, Firestore-safe chat thread document ID for a user.
 * Keeps standard Firebase Auth UIDs verbatim so Firestore security rules can
 * verify `chatId == 'chat_' + request.auth.uid` when checking a non-existent doc.
 */
export function buildChatThreadId(uid: string): string {
  const clean = uid.replace(/[^a-zA-Z0-9_\-]/g, '');
  if (!clean) return 'chat_guest';
  return `chat_${clean}`.slice(0, 128);
}

/**
 * Resolves a non-empty display name for chat sender/thread metadata.
 */
export function resolveChatSenderName(input: {
  displayName?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
}): string {
  const raw =
    input.displayName?.trim() ||
    input.email?.split('@')[0]?.trim() ||
    input.phoneNumber?.trim() ||
    'Customer';
  return raw.slice(0, 100) || 'Customer';
}

/**
 * Extracts a clear, user-friendly error message from Firestore chat errors
 * (including JSON-wrapped errors emitted by `handleFirestoreError`).
 */
export function resolveChatErrorMessage(err: unknown, context: 'connect' | 'send' | 'listen'): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const lower = raw.toLowerCase();

  if (lower.includes('permission') || lower.includes('permission_denied') || lower.includes('insufficient')) {
    if (context === 'send') {
      return 'Unable to send message right now. Please sign in again or check if your account is active.';
    }
    return 'Unable to start support chat right now. Please sign in again or check if your account is active.';
  }

  if (lower.includes('quota')) {
    return 'Support chat is temporarily busy. Please try again later or reach us on WhatsApp.';
  }

  if (lower.includes('offline') || lower.includes('network') || lower.includes('unavailable')) {
    return 'You appear to be offline. Please check your internet connection and retry.';
  }

  if (context === 'send') {
    return 'Message could not be sent. Please try again.';
  }
  if (context === 'listen') {
    return 'Live messages could not be synced. Please tap Retry.';
  }
  return 'Could not connect to DEVITEX Support. Please try again.';
}

/**
 * Sorts chat threads with unread first, then most recently updated.
 */
export function sortChatThreads(threads: ChatThread[]): ChatThread[] {
  return [...threads].sort((a, b) => {
    if (a.unreadByAdmin !== b.unreadByAdmin) {
      return a.unreadByAdmin ? -1 : 1;
    }
    return (b.updatedAt || '').localeCompare(a.updatedAt || '');
  });
}

/**
 * Sorts chat messages chronologically with pending local writes placed at the end.
 */
export function sortChatMessages(messages: ChatMessage[]): ChatMessage[] {
  return [...messages].sort((a, b) => {
    const aTime = Date.parse(a.createdAt || '');
    const bTime = Date.parse(b.createdAt || '');
    const aValid = Number.isFinite(aTime);
    const bValid = Number.isFinite(bTime);
    if (!aValid && !bValid) return 0;
    if (!aValid) return 1;
    if (!bValid) return -1;
    return aTime - bTime;
  });
}
