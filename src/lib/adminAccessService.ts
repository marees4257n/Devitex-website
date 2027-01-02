import {
  EmailAuthProvider,
  linkWithCredential,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import type {
  AdminAccessState,
  AdminAuditLogRecord,
  AdminMemberRecord,
  AdminVerificationMethod,
} from '../types';
import {
  emailToAdminDocId,
  evaluateAdminAccessState,
  normalizeAdminEmail,
  resolveCurrentOwnerEmail,
} from '../utils/adminAccess';
import { ADMIN_EMAIL, db, googleProvider } from './firebase';

function toIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export async function resolveAdminAccess(user: User | null): Promise<AdminAccessState> {
  if (!user || !user.email || !user.emailVerified) {
    return { isAdmin: false, isOwner: false, role: 'customer', isBootstrapOwner: false };
  }

  const email = normalizeAdminEmail(user.email);
  const memberId = emailToAdminDocId(email);
  const initialEmail = normalizeAdminEmail(ADMIN_EMAIL);

  let memberRecord: Pick<AdminMemberRecord, 'email' | 'role' | 'active'> | null = null;
  try {
    const memberSnap = await getDoc(doc(db, 'adminMembers', memberId));
    if (memberSnap.exists()) {
      const data = memberSnap.data();
      memberRecord = {
        email: String(data.email || ''),
        role: data.role === 'owner' ? 'owner' : 'admin',
        active: Boolean(data.active),
      };
    }
  } catch {
    memberRecord = null;
  }

  let bootstrapTransferred = false;
  if (email === initialEmail || Boolean(memberRecord?.active)) {
    try {
      const metaSnap = await getDoc(doc(db, 'adminMeta', 'bootstrap'));
      if (metaSnap.exists()) {
        bootstrapTransferred = Boolean(metaSnap.data().initialOwnerTransferred);
      }
    } catch {
      bootstrapTransferred = false;
    }
  }

  return evaluateAdminAccessState({
    userEmail: email,
    emailVerified: user.emailVerified,
    initialOwnerEmail: ADMIN_EMAIL,
    memberRecord,
    bootstrapTransferred,
  });
}

export async function fetchBootstrapOwnerStatus(): Promise<{
  transferred: boolean;
  ownerEmail: string;
  initialOwnerEmail: string;
}> {
  const initialOwnerEmail = normalizeAdminEmail(ADMIN_EMAIL);
  try {
    const metaSnap = await getDoc(doc(db, 'adminMeta', 'bootstrap'));
    const transferred = metaSnap.exists() ? Boolean(metaSnap.data().initialOwnerTransferred) : false;
    let ownerEmail = transferred ? '' : initialOwnerEmail;

    if (transferred && metaSnap.exists()) {
      const newOwnerDocId = typeof metaSnap.data().newOwnerDocId === 'string'
        ? metaSnap.data().newOwnerDocId
        : '';
      if (newOwnerDocId) {
        try {
          const ownerSnap = await getDoc(doc(db, 'adminMembers', newOwnerDocId));
          if (ownerSnap.exists()) {
            const oData = ownerSnap.data();
            if (oData.active && oData.role === 'owner' && typeof oData.email === 'string') {
              ownerEmail = normalizeAdminEmail(oData.email);
            }
          }
        } catch {
          // fall through to member list scan
        }
      }
    }

    if (!ownerEmail) {
      try {
        const members = await fetchAdminMembers();
        ownerEmail = resolveCurrentOwnerEmail({
          members,
          bootstrapTransferred: transferred,
          initialOwnerEmail,
        });
      } catch {
        // leave empty if unreadable
      }
    }

    return {
      transferred,
      ownerEmail,
      initialOwnerEmail,
    };
  } catch {
    return { transferred: false, ownerEmail: initialOwnerEmail, initialOwnerEmail };
  }
}

export async function fetchCurrentOwnerEmail(): Promise<string> {
  const status = await fetchBootstrapOwnerStatus();
  return status.ownerEmail;
}

export async function fetchAdminMembers(): Promise<AdminMemberRecord[]> {
  const snap = await getDocs(query(collection(db, 'adminMembers'), limit(50)));
  return snap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        email: String(data.email || ''),
        role: (data.role === 'owner' ? 'owner' : 'admin') as 'owner' | 'admin',
        active: Boolean(data.active),
        grantedBy: String(data.grantedBy || ''),
        grantedByEmail: typeof data.grantedByEmail === 'string' ? data.grantedByEmail : undefined,
        note: typeof data.note === 'string' ? data.note : undefined,
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    })
    .sort((a, b) => {
      if (a.role !== b.role) return a.role === 'owner' ? -1 : 1;
      if (a.active !== b.active) return a.active ? -1 : 1;
      return a.email.localeCompare(b.email);
    });
}

export async function fetchAdminAuditLogs(): Promise<AdminAuditLogRecord[]> {
  const snap = await getDocs(
    query(collection(db, 'adminAuditLogs'), orderBy('createdAt', 'desc'), limit(40))
  );
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      action: data.action as AdminAuditLogRecord['action'],
      actorUid: String(data.actorUid || ''),
      actorEmail: String(data.actorEmail || ''),
      targetEmail: String(data.targetEmail || ''),
      verificationMethod: data.verificationMethod as AdminVerificationMethod,
      note: typeof data.note === 'string' ? data.note : undefined,
      createdAt: toIso(data.createdAt),
    };
  });
}

export async function reauthenticateAdminWithPassword(user: User, password: string): Promise<void> {
  if (!user.email) {
    throw new Error('No email address found on your account.');
  }
  const cred = EmailAuthProvider.credential(user.email, password);
  await reauthenticateWithCredential(user, cred);
}

export async function reauthenticateAdminWithGoogle(user: User): Promise<void> {
  await reauthenticateWithPopup(user, googleProvider);
}

export async function linkPasswordToGoogleAdmin(user: User, newPassword: string): Promise<void> {
  if (!user.email) {
    throw new Error('No email address found on your account.');
  }
  const cred = EmailAuthProvider.credential(user.email, newPassword);
  await linkWithCredential(user, cred);
}

function makeAuditLogId(): string {
  return `alog_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function grantAdminRole(params: {
  actor: User;
  targetEmail: string;
  note?: string;
  verificationMethod: AdminVerificationMethod;
}): Promise<void> {
  const actorEmail = normalizeAdminEmail(params.actor.email || '');
  const targetEmail = normalizeAdminEmail(params.targetEmail);
  const memberId = emailToAdminDocId(targetEmail);
  const memberRef = doc(db, 'adminMembers', memberId);
  const existing = await getDoc(memberRef);

  const batch = writeBatch(db);
  if (existing.exists()) {
    batch.update(memberRef, {
      role: existing.data().role === 'owner' ? 'owner' : 'admin',
      active: true,
      grantedBy: params.actor.uid,
      grantedByEmail: actorEmail.slice(0, 120),
      note: (params.note || '').trim().slice(0, 160),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(memberRef, {
      email: targetEmail,
      role: 'admin',
      active: true,
      grantedBy: params.actor.uid,
      grantedByEmail: actorEmail.slice(0, 120),
      note: (params.note || '').trim().slice(0, 160),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'adminAuditLogs', makeAuditLogId()), {
    action: 'grant_admin',
    actorUid: params.actor.uid,
    actorEmail: actorEmail.slice(0, 120),
    targetEmail,
    verificationMethod: params.verificationMethod,
    note: (params.note || 'Granted co-admin access').trim().slice(0, 200),
    createdAt: serverTimestamp(),
  });

  await batch.commit();
}

export async function revokeAdminRole(params: {
  actor: User;
  targetEmail: string;
  note?: string;
  verificationMethod: AdminVerificationMethod;
}): Promise<void> {
  const actorEmail = normalizeAdminEmail(params.actor.email || '');
  const targetEmail = normalizeAdminEmail(params.targetEmail);
  const memberId = emailToAdminDocId(targetEmail);
  const memberRef = doc(db, 'adminMembers', memberId);
  const [targetSnap, bootstrap] = await Promise.all([
    getDoc(memberRef),
    fetchBootstrapOwnerStatus(),
  ]);
  const targetRole = targetSnap.exists() && targetSnap.data().role === 'owner' ? 'owner' : 'admin';
  const currentOwnerEmail = normalizeAdminEmail(bootstrap.ownerEmail || '');
  const isInitialProtected =
    !bootstrap.transferred && targetEmail === normalizeAdminEmail(bootstrap.initialOwnerEmail);
  if (
    (targetRole === 'owner' || isInitialProtected) &&
    (!currentOwnerEmail || actorEmail !== currentOwnerEmail)
  ) {
    throw new Error('Co-Admins cannot remove or revoke the current Owner Admin.');
  }

  const batch = writeBatch(db);
  batch.delete(memberRef);
  batch.set(doc(db, 'adminAuditLogs', makeAuditLogId()), {
    action: 'revoke_admin',
    actorUid: params.actor.uid,
    actorEmail: actorEmail.slice(0, 120),
    targetEmail,
    verificationMethod: params.verificationMethod,
    note: (params.note || 'Revoked admin access').trim().slice(0, 200),
    createdAt: serverTimestamp(),
  });

  await batch.commit();
}

/**
 * Atomically promotes `targetEmail` to Owner Admin and turns the current owner
 * into a normal customer account. Firestore rules enforce `existsAfter` / `getAfter`
 * on `/adminMeta/bootstrap` so the store can never end up with zero owners.
 */
export async function transferAdminOwnership(params: {
  actor: User;
  targetEmail: string;
  note?: string;
  verificationMethod: AdminVerificationMethod;
}): Promise<void> {
  const actorEmail = normalizeAdminEmail(params.actor.email || '');
  const initialEmail = normalizeAdminEmail(ADMIN_EMAIL);
  const targetEmail = normalizeAdminEmail(params.targetEmail);

  const selfId = emailToAdminDocId(actorEmail);
  const targetId = emailToAdminDocId(targetEmail);
  const targetRef = doc(db, 'adminMembers', targetId);
  const selfRef = doc(db, 'adminMembers', selfId);

  const [targetSnap, selfSnap] = await Promise.all([getDoc(targetRef), getDoc(selfRef)]);

  const batch = writeBatch(db);

  // 1. Promote target email to Owner Admin
  if (targetSnap.exists()) {
    batch.update(targetRef, {
      role: 'owner',
      active: true,
      grantedBy: params.actor.uid,
      grantedByEmail: actorEmail.slice(0, 120),
      note: (params.note || 'Transferred store ownership').trim().slice(0, 160),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(targetRef, {
      email: targetEmail,
      role: 'owner',
      active: true,
      grantedBy: params.actor.uid,
      grantedByEmail: actorEmail.slice(0, 120),
      note: (params.note || 'Transferred store ownership').trim().slice(0, 160),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // 2. If initial bootstrap owner is stepping down, atomically flip bootstrap flag
  if (actorEmail === initialEmail) {
    batch.set(doc(db, 'adminMeta', 'bootstrap'), {
      initialOwnerTransferred: true,
      newOwnerDocId: targetId,
      updatedBy: params.actor.uid,
      updatedAt: serverTimestamp(),
    });
  }

  // 3. Remove current owner from active adminMembers so they immediately become a normal customer
  if (selfSnap.exists() && selfId !== targetId) {
    batch.delete(selfRef);
  }

  // 4. Write immutable audit record while current actor is still verified as admin
  batch.set(doc(db, 'adminAuditLogs', makeAuditLogId()), {
    action: 'transfer_owner',
    actorUid: params.actor.uid,
    actorEmail: actorEmail.slice(0, 120),
    targetEmail,
    verificationMethod: params.verificationMethod,
    note: (params.note || 'Ownership transferred; previous owner demoted to customer').trim().slice(0, 200),
    createdAt: serverTimestamp(),
  });

  await batch.commit();
}
