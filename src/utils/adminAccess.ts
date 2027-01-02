import type { AdminAccessState, AdminMemberRecord } from '../types';

export const ADMIN_EMAIL_MAX_LENGTH = 90;

export function normalizeAdminEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Produces the exact same Firestore docId as `emailDocId(email)` in firestore.rules.
 */
export function emailToAdminDocId(email: string): string {
  return normalizeAdminEmail(email)
    .replace(/@/g, '_at_')
    .replace(/\./g, '_dot_')
    .replace(/[^a-zA-Z0-9_\-]/g, '_');
}

export function isValidAdminEmail(email: string): boolean {
  const clean = normalizeAdminEmail(email);
  if (clean.length < 5 || clean.length > ADMIN_EMAIL_MAX_LENGTH) return false;
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean);
}

export interface EvaluateAdminInput {
  userEmail: string | null | undefined;
  emailVerified: boolean;
  initialOwnerEmail: string;
  memberRecord: Pick<AdminMemberRecord, 'email' | 'role' | 'active'> | null;
  bootstrapTransferred: boolean;
}

export function evaluateAdminAccessState(input: EvaluateAdminInput): AdminAccessState {
  if (!input.emailVerified || !input.userEmail) {
    return { isAdmin: false, isOwner: false, role: 'customer', isBootstrapOwner: false };
  }

  const email = normalizeAdminEmail(input.userEmail);
  const initialEmail = normalizeAdminEmail(input.initialOwnerEmail);
  const isInitialActive = email === initialEmail && !input.bootstrapTransferred;

  if (
    input.memberRecord &&
    input.memberRecord.active &&
    normalizeAdminEmail(input.memberRecord.email) === email
  ) {
    const isOwner = input.memberRecord.role === 'owner' || isInitialActive;
    return {
      isAdmin: true,
      isOwner,
      role: isOwner ? 'owner' : 'admin',
      isBootstrapOwner: isInitialActive,
    };
  }

  if (isInitialActive) {
    return {
      isAdmin: true,
      isOwner: true,
      role: 'owner',
      isBootstrapOwner: true,
    };
  }

  return { isAdmin: false, isOwner: false, role: 'customer', isBootstrapOwner: false };
}

export type AdminActionType = 'grant_admin' | 'revoke_admin' | 'transfer_owner';

export const PRIMARY_ADMIN_EMAIL = 'maris4257n@gmail.com';

export function isProtectedOwnerTarget(input: {
  targetEmail: string;
  targetExistingRole?: 'owner' | 'admin' | null;
  initialOwnerEmail?: string;
}): boolean {
  const target = normalizeAdminEmail(input.targetEmail);
  const initial = normalizeAdminEmail(input.initialOwnerEmail || PRIMARY_ADMIN_EMAIL);
  return input.targetExistingRole === 'owner' || target === initial;
}

/**
 * Resolves the real currently active Owner Admin email after any ownership transfers.
 * Prefers the latest active member record with `role === 'owner'`, falling back to
 * the bootstrap initial owner only while `bootstrapTransferred` is false.
 */
export function resolveCurrentOwnerEmail(input: {
  members: ReadonlyArray<Pick<AdminMemberRecord, 'email' | 'role' | 'active'> & { updatedAt?: string }>;
  bootstrapTransferred: boolean;
  initialOwnerEmail: string;
}): string {
  const activeOwners = input.members.filter((m) => m.active && m.role === 'owner' && m.email);
  if (activeOwners.length > 0) {
    const sorted = [...activeOwners].sort((a, b) => {
      const ta = a.updatedAt ? Date.parse(a.updatedAt) : 0;
      const tb = b.updatedAt ? Date.parse(b.updatedAt) : 0;
      return (Number.isFinite(tb) ? tb : 0) - (Number.isFinite(ta) ? ta : 0);
    });
    return normalizeAdminEmail(sorted[0].email);
  }
  if (!input.bootstrapTransferred && input.initialOwnerEmail) {
    return normalizeAdminEmail(input.initialOwnerEmail);
  }
  return '';
}

export interface ValidateAdminActionInput {
  action: AdminActionType;
  actorEmail: string;
  actorIsAdmin: boolean;
  actorIsOwner: boolean;
  targetEmail: string;
  targetExistingRole?: 'owner' | 'admin' | null;
  initialOwnerEmail?: string;
}

export function validateAdminActionInput(
  input: ValidateAdminActionInput
): { ok: true; normalizedTarget: string } | { ok: false; error: string } {
  if (!input.actorIsAdmin) {
    return { ok: false, error: 'Only verified store admins can manage admin roles.' };
  }

  const actor = normalizeAdminEmail(input.actorEmail);
  const target = normalizeAdminEmail(input.targetEmail);
  const isProtected = isProtectedOwnerTarget({
    targetEmail: target,
    targetExistingRole: input.targetExistingRole,
    initialOwnerEmail: input.initialOwnerEmail,
  });

  if (!isValidAdminEmail(target)) {
    return {
      ok: false,
      error: `Enter a valid email address (max ${ADMIN_EMAIL_MAX_LENGTH} characters).`,
    };
  }

  if (input.action === 'grant_admin') {
    if (target === actor) {
      return { ok: false, error: 'Your account already has admin access.' };
    }
    if (isProtected && !input.actorIsOwner) {
      return {
        ok: false,
        error: 'Co-Admins cannot modify the Original / Owner Admin account.',
      };
    }
    if (input.targetExistingRole === 'owner') {
      return { ok: false, error: 'This account is already the store owner.' };
    }
    return { ok: true, normalizedTarget: target };
  }

  if (input.action === 'revoke_admin') {
    if (target === actor) {
      return {
        ok: false,
        error: 'Use Transfer Admin Ownership if you want to step down as a normal user.',
      };
    }
    if (isProtected && !input.actorIsOwner) {
      return {
        ok: false,
        error: 'Co-Admins cannot remove or revoke the Original / Owner Admin.',
      };
    }
    return { ok: true, normalizedTarget: target };
  }

  // transfer_owner
  if (!input.actorIsOwner) {
    return { ok: false, error: 'Only the current Owner Admin can transfer ownership.' };
  }
  if (target === actor) {
    return { ok: false, error: 'Enter a different email ID to transfer ownership to.' };
  }
  return { ok: true, normalizedTarget: target };
}
