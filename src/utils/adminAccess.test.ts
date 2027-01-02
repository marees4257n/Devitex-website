import assert from 'node:assert/strict';
import test from 'node:test';
import {
  emailToAdminDocId,
  evaluateAdminAccessState,
  isValidAdminEmail,
  normalizeAdminEmail,
  resolveCurrentOwnerEmail,
  validateAdminActionInput,
} from './adminAccess.ts';

test('normalizeAdminEmail and emailToAdminDocId produce deterministic safe IDs', () => {
  assert.equal(normalizeAdminEmail('  Maris4257N@Gmail.COM '), 'maris4257n@gmail.com');
  assert.equal(emailToAdminDocId('maris4257n@gmail.com'), 'maris4257n_at_gmail_dot_com');
  assert.equal(emailToAdminDocId('Shop.Owner+1@devitex.co.in'), 'shop_dot_owner_1_at_devitex_dot_co_dot_in');
  assert.match(emailToAdminDocId('Shop.Owner+1@devitex.co.in'), /^[a-zA-Z0-9_\-]+$/);
});

test('isValidAdminEmail enforces format and max length', () => {
  assert.equal(isValidAdminEmail('admin@devitex.in'), true);
  assert.equal(isValidAdminEmail('not-an-email'), false);
  assert.equal(isValidAdminEmail('a@b'), false);
  assert.equal(isValidAdminEmail(`${'a'.repeat(85)}@x.com`), false);
});

test('evaluateAdminAccessState handles initial owner, transfer demotion, and re-grant', () => {
  const initial = 'maris4257n@gmail.com';

  // Before transfer: initial owner has full owner access
  assert.deepEqual(
    evaluateAdminAccessState({
      userEmail: 'maris4257n@gmail.com',
      emailVerified: true,
      initialOwnerEmail: initial,
      memberRecord: null,
      bootstrapTransferred: false,
    }),
    { isAdmin: true, isOwner: true, role: 'owner', isBootstrapOwner: true }
  );

  // Unverified email spoofing initial owner is blocked
  assert.deepEqual(
    evaluateAdminAccessState({
      userEmail: 'maris4257n@gmail.com',
      emailVerified: false,
      initialOwnerEmail: initial,
      memberRecord: null,
      bootstrapTransferred: false,
    }),
    { isAdmin: false, isOwner: false, role: 'customer', isBootstrapOwner: false }
  );

  // After transfer: old owner becomes normal customer immediately
  assert.deepEqual(
    evaluateAdminAccessState({
      userEmail: 'maris4257n@gmail.com',
      emailVerified: true,
      initialOwnerEmail: initial,
      memberRecord: null,
      bootstrapTransferred: true,
    }),
    { isAdmin: false, isOwner: false, role: 'customer', isBootstrapOwner: false }
  );

  // New owner from adminMembers gets full owner role
  assert.deepEqual(
    evaluateAdminAccessState({
      userEmail: 'newowner@gmail.com',
      emailVerified: true,
      initialOwnerEmail: initial,
      memberRecord: { email: 'newowner@gmail.com', role: 'owner', active: true },
      bootstrapTransferred: true,
    }),
    { isAdmin: true, isOwner: true, role: 'owner', isBootstrapOwner: false }
  );

  // Co-admin gets admin role (not owner)
  assert.deepEqual(
    evaluateAdminAccessState({
      userEmail: 'helper@gmail.com',
      emailVerified: true,
      initialOwnerEmail: initial,
      memberRecord: { email: 'helper@gmail.com', role: 'admin', active: true },
      bootstrapTransferred: true,
    }),
    { isAdmin: true, isOwner: false, role: 'admin', isBootstrapOwner: false }
  );

  // Inactive member record is treated as normal customer
  assert.deepEqual(
    evaluateAdminAccessState({
      userEmail: 'former@gmail.com',
      emailVerified: true,
      initialOwnerEmail: initial,
      memberRecord: { email: 'former@gmail.com', role: 'admin', active: false },
      bootstrapTransferred: true,
    }),
    { isAdmin: false, isOwner: false, role: 'customer', isBootstrapOwner: false }
  );

  // Re-granted old owner after transfer works again
  assert.deepEqual(
    evaluateAdminAccessState({
      userEmail: 'maris4257n@gmail.com',
      emailVerified: true,
      initialOwnerEmail: initial,
      memberRecord: { email: 'maris4257n@gmail.com', role: 'admin', active: true },
      bootstrapTransferred: true,
    }),
    { isAdmin: true, isOwner: false, role: 'admin', isBootstrapOwner: false }
  );
});

test('validateAdminActionInput enforces owner-only transfer and prevents self/customer abuse', () => {
  assert.equal(
    validateAdminActionInput({
      action: 'grant_admin',
      actorEmail: 'cust@gmail.com',
      actorIsAdmin: false,
      actorIsOwner: false,
      targetEmail: 'other@gmail.com',
    }).ok,
    false
  );

  assert.equal(
    validateAdminActionInput({
      action: 'transfer_owner',
      actorEmail: 'co@gmail.com',
      actorIsAdmin: true,
      actorIsOwner: false,
      targetEmail: 'new@gmail.com',
    }).ok,
    false
  );

  assert.equal(
    validateAdminActionInput({
      action: 'transfer_owner',
      actorEmail: 'owner@gmail.com',
      actorIsAdmin: true,
      actorIsOwner: true,
      targetEmail: 'OWNER@gmail.com',
    }).ok,
    false
  );

  assert.equal(
    validateAdminActionInput({
      action: 'revoke_admin',
      actorEmail: 'co@gmail.com',
      actorIsAdmin: true,
      actorIsOwner: false,
      targetEmail: 'owner@gmail.com',
      targetExistingRole: 'owner',
    }).ok,
    false
  );

  const okTransfer = validateAdminActionInput({
    action: 'transfer_owner',
    actorEmail: 'maris4257n@gmail.com',
    actorIsAdmin: true,
    actorIsOwner: true,
    targetEmail: '  NewOwner@Gmail.COM ',
  });
  assert.deepEqual(okTransfer, { ok: true, normalizedTarget: 'newowner@gmail.com' });

  // Co-admin cannot revoke OR overwrite the original owner even without explicit owner role passed
  assert.equal(
    validateAdminActionInput({
      action: 'revoke_admin',
      actorEmail: 'co@gmail.com',
      actorIsAdmin: true,
      actorIsOwner: false,
      targetEmail: 'MARIS4257N@gmail.com',
      targetExistingRole: 'admin',
    }).ok,
    false
  );
  assert.equal(
    validateAdminActionInput({
      action: 'grant_admin',
      actorEmail: 'co@gmail.com',
      actorIsAdmin: true,
      actorIsOwner: false,
      targetEmail: 'maris4257n@gmail.com',
      targetExistingRole: null,
    }).ok,
    false
  );
  // Co-admin CAN still grant or revoke another regular co-admin
  assert.equal(
    validateAdminActionInput({
      action: 'grant_admin',
      actorEmail: 'co@gmail.com',
      actorIsAdmin: true,
      actorIsOwner: false,
      targetEmail: 'staff@gmail.com',
      targetExistingRole: null,
    }).ok,
    true
  );
});

test('resolveCurrentOwnerEmail always reflects the real active owner after transfers', () => {
  const initial = 'maris4257n@gmail.com';

  // Before transfer: returns initial owner email
  assert.equal(
    resolveCurrentOwnerEmail({
      members: [],
      bootstrapTransferred: false,
      initialOwnerEmail: initial,
    }),
    'maris4257n@gmail.com'
  );

  // After transfer A -> B: returns B (never stale initial owner A)
  assert.equal(
    resolveCurrentOwnerEmail({
      members: [
        { email: 'NewOwner@gmail.com', role: 'owner', active: true, updatedAt: '2027-01-01T10:00:00Z' },
        { email: 'helper@gmail.com', role: 'admin', active: true, updatedAt: '2027-01-01T11:00:00Z' },
      ],
      bootstrapTransferred: true,
      initialOwnerEmail: initial,
    }),
    'newowner@gmail.com'
  );

  // After chained transfer A -> B -> C: returns C (latest active owner)
  assert.equal(
    resolveCurrentOwnerEmail({
      members: [
        { email: 'second@gmail.com', role: 'owner', active: true, updatedAt: '2027-01-01T10:00:00Z' },
        { email: 'third@gmail.com', role: 'owner', active: true, updatedAt: '2027-01-01T12:00:00Z' },
      ],
      bootstrapTransferred: true,
      initialOwnerEmail: initial,
    }),
    'third@gmail.com'
  );

  // After transfer with no active owner in snapshot: does NOT leak old initial owner
  assert.equal(
    resolveCurrentOwnerEmail({
      members: [],
      bootstrapTransferred: true,
      initialOwnerEmail: initial,
    }),
    ''
  );
});
