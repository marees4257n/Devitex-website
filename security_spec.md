# DEVITEX Security Specification (Phase 0)

## 1. Data Invariants
- Only verified admin (`maris4257n@gmail.com` with `email_verified == true` or UID in `/admins/{uid}`) may create, update, or delete `/products`, `/coupons`, and read `/analyticsEvents` or all `/orders` and `/chats`.
- Private PII (`/users/{userId}`) is strictly isolated to `isOwner(userId)` or `isAdmin()`.
- Orders (`/orders/{orderId}`) must have `userId == request.auth.uid`, valid INR totals (`subtotal >= 0`, `discount >= 0`, `total >= 0`), strictly bounded `items` list (`<= 40`), valid initial status `'placed'`, and server timestamps (`request.time`).
- Delivered or cancelled orders are terminal for customers; only admins can correct them.
- Live chat messages (`/chats/{chatId}/messages/{messageId}`) inherit ownership via `get()` on parent `/chats/{chatId}` (Master Gate) and enforce `senderRole == 'admin'` only for admins.
- Reviews require authenticated verified users, `userId == request.auth.uid`, and `rating` between 1 and 5.

## 2. The Dirty Dozen Adversarial Payloads
1. Unverified email spoofing admin: `auth: { email: 'maris4257n@gmail.com', email_verified: false }` trying to write `/products/p1` -> DENIED.
2. Shadow field injection on `/users/{uid}`: `{ userId, displayName, isAdmin: true, updatedAt }` -> DENIED.
3. Non-admin creating/editing product price: customer sets `price: 1` on `/products/prod_5001` -> DENIED.
4. Order spoofing another userId: `{ userId: 'victim_uid', ... }` -> DENIED.
5. Order state shortcutting: customer updates status from `'placed'` directly to `'delivered'` -> DENIED.
6. Reading another user's `/users/victim_uid` PII -> DENIED.
7. Blank list query on `/orders` by non-admin customer -> DENIED (rule enforces `resource.data.userId == request.auth.uid`).
8. Oversized ID poisoning on `/products/{1500_char_id}` -> DENIED (`isValidId`).
9. Oversized array in `/orders` (`items.size() > 40`) -> DENIED.
10. Invalid rating (`rating: 99`) or missing comment in `/reviews` -> DENIED.
11. Customer sending chat message with `senderRole: 'admin'` -> DENIED.
12. Client-forged timestamp (`createdAt != request.time`) on `/orders` -> DENIED.
