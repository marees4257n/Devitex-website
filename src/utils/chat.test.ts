import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildChatThreadId,
  resolveChatErrorMessage,
  resolveChatSenderName,
  sortChatMessages,
  sortChatThreads,
} from './chat';
import type { ChatMessage, ChatThread } from '../types';

test('buildChatThreadId preserves standard Firebase UIDs for rule verification', () => {
  assert.equal(buildChatThreadId('abc123XYZ789'), 'chat_abc123XYZ789');
  assert.equal(buildChatThreadId('user-1_a'), 'chat_user-1_a');
  assert.equal(buildChatThreadId('bad!@#id'), 'chat_badid');
  assert.equal(buildChatThreadId(''), 'chat_guest');
  assert.ok(buildChatThreadId('x'.repeat(200)).length <= 128);
});

test('resolveChatSenderName falls back cleanly across auth providers', () => {
  assert.equal(resolveChatSenderName({ displayName: 'Priya', email: 'priya@example.com' }), 'Priya');
  assert.equal(resolveChatSenderName({ displayName: '', email: 'devi.shop@gmail.com' }), 'devi.shop');
  assert.equal(resolveChatSenderName({ phoneNumber: '+916382655865' }), '+916382655865');
  assert.equal(resolveChatSenderName({}), 'Customer');
});

test('resolveChatErrorMessage translates Firestore permission, quota, and offline errors', () => {
  assert.match(
    resolveChatErrorMessage(new Error('{"error":"Missing or insufficient permissions."}'), 'connect'),
    /account is active/i
  );
  assert.match(
    resolveChatErrorMessage(new Error('PERMISSION_DENIED'), 'send'),
    /Unable to send/i
  );
  assert.match(
    resolveChatErrorMessage(new Error('Quota exceeded'), 'connect'),
    /temporarily busy/i
  );
  assert.match(
    resolveChatErrorMessage(new Error('Failed to get document because the client is offline'), 'listen'),
    /offline/i
  );
  assert.match(resolveChatErrorMessage(new Error('Unknown boom'), 'connect'), /Could not connect/i);
});

test('sortChatThreads puts unread threads first, then newest updatedAt', () => {
  const base: ChatThread = {
    id: '1',
    userId: 'u1',
    userName: 'A',
    status: 'open',
    lastMessage: 'hi',
    unreadByAdmin: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T10:00:00.000Z',
  };
  const sorted = sortChatThreads([
    { ...base, id: 'read-new', unreadByAdmin: false, updatedAt: '2026-01-03T10:00:00.000Z' },
    { ...base, id: 'unread-old', unreadByAdmin: true, updatedAt: '2026-01-01T10:00:00.000Z' },
    { ...base, id: 'unread-new', unreadByAdmin: true, updatedAt: '2026-01-02T10:00:00.000Z' },
  ]);
  assert.deepEqual(
    sorted.map((t) => t.id),
    ['unread-new', 'unread-old', 'read-new']
  );
});

test('sortChatMessages keeps messages chronological with pending timestamps at end', () => {
  const mk = (id: string, createdAt: string): ChatMessage => ({
    id,
    senderId: 'u1',
    senderName: 'A',
    senderRole: 'customer',
    text: id,
    createdAt,
  });
  const sorted = sortChatMessages([
    mk('pending', ''),
    mk('second', '2026-01-01T10:02:00.000Z'),
    mk('first', '2026-01-01T10:01:00.000Z'),
  ]);
  assert.deepEqual(
    sorted.map((m) => m.id),
    ['first', 'second', 'pending']
  );
});
