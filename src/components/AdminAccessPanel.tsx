import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  History,
  KeyRound,
  Lock,
  Shield,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  fetchAdminAuditLogs,
  fetchAdminMembers,
  fetchBootstrapOwnerStatus,
  grantAdminRole,
  linkPasswordToGoogleAdmin,
  reauthenticateAdminWithGoogle,
  reauthenticateAdminWithPassword,
  revokeAdminRole,
  transferAdminOwnership,
} from '../lib/adminAccessService';
import type {
  AdminAccessState,
  AdminAuditLogRecord,
  AdminMemberRecord,
  AdminVerificationMethod,
} from '../types';
import {
  normalizeAdminEmail,
  PRIMARY_ADMIN_EMAIL,
  resolveCurrentOwnerEmail,
  validateAdminActionInput,
  type AdminActionType,
} from '../utils/adminAccess';
import { evaluatePasswordStrength, getFriendlyAuthError } from '../utils/account';

interface AdminAccessPanelProps {
  user: User;
  adminAccess: AdminAccessState;
  onOwnershipTransferred: (newOwnerEmail: string) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

interface PendingConfirmState {
  action: AdminActionType;
  targetEmail: string;
  note: string;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
}

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

export function AdminAccessPanel({
  user,
  adminAccess,
  onOwnershipTransferred,
  onNotify,
}: AdminAccessPanelProps) {
  const [members, setMembers] = useState<AdminMemberRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogRecord[]>([]);
  const [bootstrapOwner, setBootstrapOwner] = useState<{
    transferred: boolean;
    ownerEmail: string;
    initialOwnerEmail: string;
  }>({
    transferred: false,
    ownerEmail: PRIMARY_ADMIN_EMAIL,
    initialOwnerEmail: PRIMARY_ADMIN_EMAIL,
  });
  const [loading, setLoading] = useState(true);

  // Grant Co-Admin form
  const [grantEmail, setGrantEmail] = useState('');
  const [grantNote, setGrantNote] = useState('');

  // Transfer Ownership form
  const [transferEmail, setTransferEmail] = useState('');
  const [transferNote, setTransferNote] = useState('');
  const [transferAck, setTransferAck] = useState(false);

  // Verification modal state
  const [pending, setPending] = useState<PendingConfirmState | null>(null);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [transferWord, setTransferWord] = useState('');
  const [modalError, setModalError] = useState('');
  const [busy, setBusy] = useState(false);

  // Optional set-password section for Google-only admins
  const [showLinkPassword, setShowLinkPassword] = useState(false);
  const [newAppPassword, setNewAppPassword] = useState('');
  const [newAppPasswordConfirm, setNewAppPasswordConfirm] = useState('');
  const [linkingPw, setLinkingPw] = useState(false);
  const [hasPasswordState, setHasPasswordState] = useState<boolean>(() =>
    user.providerData.some((p) => p.providerId === 'password')
  );

  const actorEmail = normalizeAdminEmail(user.email || '');
  const hasGoogle = user.providerData.some((p) => p.providerId === 'google.com');
  const pwStrength = evaluatePasswordStrength(newAppPassword);

  const refreshData = useCallback(async () => {
    setLoading(true);
    try {
      const [mList, aList, boot] = await Promise.all([
        fetchAdminMembers().catch(() => []),
        fetchAdminAuditLogs().catch(() => []),
        fetchBootstrapOwnerStatus().catch(() => ({
          transferred: false,
          ownerEmail: PRIMARY_ADMIN_EMAIL,
          initialOwnerEmail: PRIMARY_ADMIN_EMAIL,
        })),
      ]);
      setMembers(mList);
      setAuditLogs(aList);
      setBootstrapOwner(boot);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setHasPasswordState(user.providerData.some((p) => p.providerId === 'password'));
  }, [user]);

  useEffect(() => {
    if (adminAccess.isAdmin) {
      refreshData();
    }
  }, [adminAccess.isAdmin, refreshData]);

  useEffect(() => {
    if (!pending) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        setPending(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pending, busy]);

  const activeMembers = useMemo(() => members.filter((m) => m.active), [members]);
  const currentOwnerEmail = useMemo(() => {
    const resolved = resolveCurrentOwnerEmail({
      members: activeMembers,
      bootstrapTransferred: bootstrapOwner.transferred,
      initialOwnerEmail: bootstrapOwner.initialOwnerEmail || PRIMARY_ADMIN_EMAIL,
    });
    if (resolved) return resolved;
    if (bootstrapOwner.ownerEmail) return normalizeAdminEmail(bootstrapOwner.ownerEmail);
    return adminAccess.isOwner ? actorEmail : '';
  }, [activeMembers, bootstrapOwner, adminAccess.isOwner, actorEmail]);

  const openConfirm = (state: PendingConfirmState) => {
    setConfirmPassword('');
    setShowPassword(false);
    setTransferWord('');
    setModalError('');
    setShowLinkPassword(false);
    setNewAppPassword('');
    setNewAppPasswordConfirm('');
    setPending(state);
  };

  const handleGrantSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const existingMember = members.find((m) => normalizeAdminEmail(m.email) === normalizeAdminEmail(grantEmail));
    const check = validateAdminActionInput({
      action: 'grant_admin',
      actorEmail,
      actorIsAdmin: adminAccess.isAdmin,
      actorIsOwner: adminAccess.isOwner,
      targetEmail: grantEmail,
      targetExistingRole: existingMember?.active ? existingMember.role : null,
      initialOwnerEmail: currentOwnerEmail || (bootstrapOwner.transferred ? '' : bootstrapOwner.initialOwnerEmail),
    });
    if ('error' in check) {
      onNotify(check.error, 'error');
      return;
    }
    openConfirm({
      action: 'grant_admin',
      targetEmail: check.normalizedTarget,
      note: grantNote.trim(),
      title: 'Confirm Admin Access Grant',
      description: `Grant co-admin access to ${check.normalizedTarget}. They will be able to manage products, inventory, orders, and invoices once signed in with this verified email.`,
      confirmLabel: 'Verify & Grant Admin',
    });
  };

  const handleRevokeClick = (member: AdminMemberRecord) => {
    const check = validateAdminActionInput({
      action: 'revoke_admin',
      actorEmail,
      actorIsAdmin: adminAccess.isAdmin,
      actorIsOwner: adminAccess.isOwner,
      targetEmail: member.email,
      targetExistingRole: member.role,
      initialOwnerEmail: currentOwnerEmail || (bootstrapOwner.transferred ? '' : bootstrapOwner.initialOwnerEmail),
    });
    if ('error' in check) {
      onNotify(check.error, 'error');
      return;
    }
    openConfirm({
      action: 'revoke_admin',
      targetEmail: check.normalizedTarget,
      note: `Revoked by ${actorEmail}`,
      title: 'Confirm Revoke Admin Access',
      description: `Remove admin permissions from ${check.normalizedTarget}. Their account will immediately revert to a normal customer account.`,
      confirmLabel: 'Verify & Revoke Admin',
      destructive: true,
    });
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferAck) {
      onNotify('Please tick the confirmation box acknowledging your account will become a normal customer.', 'error');
      return;
    }
    const existingMember = members.find((m) => normalizeAdminEmail(m.email) === normalizeAdminEmail(transferEmail));
    const check = validateAdminActionInput({
      action: 'transfer_owner',
      actorEmail,
      actorIsAdmin: adminAccess.isAdmin,
      actorIsOwner: adminAccess.isOwner,
      targetEmail: transferEmail,
      targetExistingRole: existingMember?.active ? existingMember.role : null,
    });
    if ('error' in check) {
      onNotify(check.error, 'error');
      return;
    }
    openConfirm({
      action: 'transfer_owner',
      targetEmail: check.normalizedTarget,
      note: transferNote.trim(),
      title: 'Transfer Admin Ownership',
      description: `Ownership will immediately transfer to ${check.normalizedTarget}, and your current account (${actorEmail}) will be downgraded to a normal customer account.`,
      confirmLabel: 'Verify & Transfer Ownership',
      destructive: true,
    });
  };

  const executeVerifiedAction = async (method: AdminVerificationMethod) => {
    if (!pending) return;
    if (pending.action === 'grant_admin') {
      await grantAdminRole({
        actor: user,
        targetEmail: pending.targetEmail,
        note: pending.note,
        verificationMethod: method,
      });
      setGrantEmail('');
      setGrantNote('');
      setPending(null);
      await refreshData();
      onNotify(`Admin access granted to ${pending.targetEmail}.`, 'success');
      return;
    }
    if (pending.action === 'revoke_admin') {
      await revokeAdminRole({
        actor: user,
        targetEmail: pending.targetEmail,
        note: pending.note,
        verificationMethod: method,
      });
      setPending(null);
      await refreshData();
      onNotify(`Admin access revoked for ${pending.targetEmail}.`, 'success');
      return;
    }
    // transfer_owner
    const newOwner = pending.targetEmail;
    await transferAdminOwnership({
      actor: user,
      targetEmail: newOwner,
      note: pending.note,
      verificationMethod: method,
    });
    setTransferEmail('');
    setTransferNote('');
    setTransferAck(false);
    setPending(null);
    setBootstrapOwner((prev) => ({
      ...prev,
      transferred: true,
      ownerEmail: newOwner,
    }));
    onOwnershipTransferred(newOwner);
  };

  const handleConfirmWithPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pending) return;
    if (pending.action === 'transfer_owner' && transferWord.trim().toUpperCase() !== 'TRANSFER') {
      setModalError('Type TRANSFER in uppercase to confirm ownership handover.');
      return;
    }
    if (!confirmPassword) {
      setModalError('Please enter your current login password to continue.');
      return;
    }
    setModalError('');
    setBusy(true);
    try {
      await reauthenticateAdminWithPassword(user, confirmPassword);
      await executeVerifiedAction('password');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        setModalError('Incorrect login password. No admin changes were made.');
      } else if (code === 'auth/too-many-requests') {
        setModalError('Too many failed attempts. Please wait a minute and try again.');
      } else if (code) {
        setModalError(getFriendlyAuthError(code));
      } else {
        setModalError(err instanceof Error ? err.message : 'Verification failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmWithGoogle = async () => {
    if (!pending) return;
    if (pending.action === 'transfer_owner' && transferWord.trim().toUpperCase() !== 'TRANSFER') {
      setModalError('Type TRANSFER in uppercase to confirm ownership handover.');
      return;
    }
    setModalError('');
    setBusy(true);
    try {
      await reauthenticateAdminWithGoogle(user);
      await executeVerifiedAction('google_reauth');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/user-mismatch') {
        setModalError(`Please verify using the currently signed-in admin account (${actorEmail}).`);
      } else if (code === 'auth/popup-closed-by-user') {
        setModalError('Google verification popup closed before completing.');
      } else if (code) {
        setModalError(getFriendlyAuthError(code));
      } else {
        setModalError('Google verification failed. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSetAppPassword = async () => {
    if (!pwStrength.valid) {
      setModalError('Password needs 8+ characters with uppercase, lowercase, and a number.');
      return;
    }
    if (newAppPassword !== newAppPasswordConfirm) {
      setModalError('Passwords do not match.');
      return;
    }
    setModalError('');
    setLinkingPw(true);
    try {
      await linkPasswordToGoogleAdmin(user, newAppPassword);
      setHasPasswordState(true);
      setShowLinkPassword(false);
      setConfirmPassword(newAppPassword);
      setNewAppPassword('');
      setNewAppPasswordConfirm('');
      onNotify('App login password saved! Enter it below to confirm.', 'success');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/requires-recent-login') {
        setModalError('Please verify with Google Login first, then set your login password.');
      } else if (code === 'auth/operation-not-allowed') {
        setModalError('Email/Password sign-in is not enabled in Firebase Console. Use Verify with Google Login above.');
      } else if (code) {
        setModalError(getFriendlyAuthError(code));
      } else {
        setModalError('Could not set login password.');
      }
    } finally {
      setLinkingPw(false);
    }
  };

  if (!adminAccess.isAdmin) return null;

  return (
    <div className="space-y-6">
      {/* Summary Header */}
      <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-[#F1F5F9] dark:bg-[#1E293B]/60 text-[#1D4ED8] dark:text-[#60A5FA]">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold">Admin Access & Ownership Control</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Grant co-admin access or transfer store ownership to another email ID. Every change requires login password verification.
            </p>
          </div>
        </div>
        <div className="text-right text-xs">
          <p className="font-mono-num font-medium">{actorEmail}</p>
          <p className="text-[11px] text-[#1D4ED8] dark:text-[#60A5FA] font-semibold uppercase tracking-wider mt-0.5">
            {adminAccess.isOwner ? 'Owner Admin' : 'Co-Admin'}
          </p>
        </div>
      </div>

      {/* Action Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Grant Co-Admin */}
        <form
          onSubmit={handleGrantSubmit}
          className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-4 text-sm"
        >
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
            <h3 className="text-sm font-semibold">Give Admin Access to Another ID</h3>
          </div>
          <p className="text-xs text-[#64748B] leading-relaxed">
            The selected email will get full Co-Admin access to the Admin Dashboard (products, inventory, orders, invoices, coupons, customers &amp; chats) once they sign in with a verified account. Co-Admins cannot remove or modify the current Owner Admin.
          </p>
          <label className="block space-y-1 text-xs">
            <span className="font-medium text-[#475569] dark:text-[#94A3B8]">New Admin Email ID *</span>
            <input
              type="email"
              required
              value={grantEmail}
              onChange={(e) => setGrantEmail(e.target.value)}
              placeholder="e.g. manager@gmail.com"
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="font-medium text-[#475569] dark:text-[#94A3B8]">Role Note (optional)</span>
            <input
              type="text"
              maxLength={160}
              value={grantNote}
              onChange={(e) => setGrantNote(e.target.value)}
              placeholder="e.g. Showroom manager"
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
            />
          </label>
          <button
            type="submit"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1D4ED8] dark:bg-[#2563EB] hover:bg-[#1E40AF] dark:hover:bg-[#3B82F6] text-white dark:text-white text-xs font-medium cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            Grant Admin Access
          </button>
        </form>

        {/* Transfer Ownership (Owner Only) */}
        <form
          onSubmit={handleTransferSubmit}
          className="p-6 rounded-2xl border border-amber-200 dark:border-amber-900/70 bg-amber-50/40 dark:bg-amber-950/20 space-y-4 text-sm"
        >
          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
            <ArrowRightLeft className="w-4 h-4" />
            <h3 className="text-sm font-semibold">Transfer Admin & Become Normal User</h3>
          </div>
          <p className="text-xs text-amber-900/80 dark:text-amber-200/80 leading-relaxed">
            {adminAccess.isOwner ? (
              <>
                Hands full Owner Admin control to the new email ID and immediately converts your current account (
                <strong className="font-mono-num">{currentOwnerEmail || actorEmail}</strong>) into a regular customer account.
              </>
            ) : (
              <>
                Hands full Owner Admin control to the new email ID and immediately converts the current Owner Admin account (
                <strong className="font-mono-num">{currentOwnerEmail || 'Owner Admin'}</strong>) into a regular customer account.
              </>
            )}
          </p>

          {!adminAccess.isOwner ? (
            <div className="p-3 rounded-lg bg-white/80 dark:bg-[#0F172A]/80 border border-amber-200 dark:border-amber-900 text-xs text-[#475569] dark:text-[#94A3B8]">
              Only the current <strong>Owner Admin</strong> can transfer ownership and step down.
            </div>
          ) : (
            <>
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-[#334155] dark:text-[#CBD5E1]">New Owner Email ID *</span>
                <input
                  type="email"
                  required
                  value={transferEmail}
                  onChange={(e) => setTransferEmail(e.target.value)}
                  placeholder="e.g. newowner@gmail.com"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#020617] border border-amber-300 dark:border-amber-800"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-[#334155] dark:text-[#CBD5E1]">Handover Note (optional)</span>
                <input
                  type="text"
                  maxLength={160}
                  value={transferNote}
                  onChange={(e) => setTransferNote(e.target.value)}
                  placeholder="e.g. Business ownership handover"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#020617] border border-amber-300 dark:border-amber-800"
                />
              </label>
              <label className="flex items-start gap-2 text-xs text-amber-950 dark:text-amber-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={transferAck}
                  onChange={(e) => setTransferAck(e.target.checked)}
                  className="mt-0.5 accent-amber-700"
                />
                <span>
                  I understand my current account will lose Admin Dashboard access immediately and become a normal customer account.
                </span>
              </label>
              <button
                type="submit"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-amber-700 hover:bg-amber-800 text-white text-xs font-medium cursor-pointer"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                Transfer Ownership
              </button>
            </>
          )}
        </form>
      </div>

      {/* Active Admin List */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
            Active Admins
          </h3>
          <span className="text-[11px] text-[#64748B]">
            {loading
              ? 'Loading…'
              : `${
                  activeMembers.length +
                  (!bootstrapOwner.transferred &&
                  bootstrapOwner.initialOwnerEmail &&
                  !activeMembers.some(
                    (m) => normalizeAdminEmail(m.email) === normalizeAdminEmail(bootstrapOwner.initialOwnerEmail)
                  )
                    ? 1
                    : 0)
                } total`}
          </span>
        </div>
        <div className="divide-y divide-[#F1F5F9] dark:divide-[#1E293B] text-xs">
          {!bootstrapOwner.transferred &&
            bootstrapOwner.initialOwnerEmail &&
            !activeMembers.some(
              (m) => normalizeAdminEmail(m.email) === normalizeAdminEmail(bootstrapOwner.initialOwnerEmail)
            ) && (
              <div className="px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono-num font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                    {bootstrapOwner.initialOwnerEmail}{' '}
                    {normalizeAdminEmail(bootstrapOwner.initialOwnerEmail) === actorEmail && (
                      <span className="text-[#94A3B8] font-sans">(You)</span>
                    )}
                  </p>
                  <p className="text-[11px] text-[#64748B]">Current Owner Admin · Cannot be removed by Co-Admins</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 text-[#1D4ED8] dark:text-[#93C5FD] font-semibold uppercase tracking-wide text-[10px]">
                    Owner Admin
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E2E8F0] dark:border-[#334155] text-[#64748B] text-[10px] font-medium">
                    <Lock className="w-3 h-3" />
                    Protected
                  </span>
                </div>
              </div>
            )}

          {activeMembers.map((m) => {
            const isSelf = normalizeAdminEmail(m.email) === actorEmail;
            const isProtectedInitial =
              !bootstrapOwner.transferred &&
              normalizeAdminEmail(m.email) === normalizeAdminEmail(bootstrapOwner.initialOwnerEmail);
            const isProtectedOwner = m.role === 'owner' || isProtectedInitial;
            const canRevoke = !isSelf && (!isProtectedOwner || adminAccess.isOwner);
            return (
              <div key={m.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono-num font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                    {m.email} {isSelf && <span className="text-[#94A3B8] font-sans">(You)</span>}
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    {isProtectedOwner
                      ? 'Current Owner Admin · Protected from Co-Admin removal'
                      : `${m.note ? `${m.note} · ` : ''}Added ${formatDateTime(m.updatedAt)}`}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span
                    className={`px-2.5 py-1 rounded font-semibold uppercase tracking-wide text-[10px] ${
                      isProtectedOwner
                        ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 text-[#1D4ED8] dark:text-[#93C5FD]'
                        : 'bg-[#F1F5F9] dark:bg-[#1E293B] text-[#334155] dark:text-[#CBD5E1]'
                    }`}
                  >
                    {isProtectedOwner ? 'Owner' : 'Co-Admin'}
                  </span>
                  {canRevoke ? (
                    <button
                      type="button"
                      onClick={() => handleRevokeClick(m)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Revoke
                    </button>
                  ) : isProtectedOwner && !isSelf ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E2E8F0] dark:border-[#334155] text-[#64748B] text-[10px] font-medium">
                      <Lock className="w-3 h-3" />
                      Protected
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}

          {!loading && activeMembers.length === 0 && bootstrapOwner.transferred && (
            <p className="px-5 py-6 text-center text-[#64748B]">No delegated admin accounts yet.</p>
          )}
        </div>
      </div>

      {/* Audit Log */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#1E293B]">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <History className="w-4 h-4 text-[#64748B]" />
            Admin Role History
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] dark:bg-[#020617] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B]">
              <tr>
                <th className="py-2.5 px-4">Action</th>
                <th className="py-2.5 px-4">Target Email</th>
                <th className="py-2.5 px-4">Changed By</th>
                <th className="py-2.5 px-4">Verification</th>
                <th className="py-2.5 px-4">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#1E293B]">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#64748B]">
                    No admin role changes recorded yet.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 px-4 font-medium whitespace-nowrap">
                      {log.action === 'grant_admin'
                        ? 'Granted Co-Admin'
                        : log.action === 'revoke_admin'
                        ? 'Revoked Admin'
                        : 'Transferred Ownership'}
                    </td>
                    <td className="py-2.5 px-4 font-mono-num">{log.targetEmail}</td>
                    <td className="py-2.5 px-4 font-mono-num text-[#64748B]">{log.actorEmail}</td>
                    <td className="py-2.5 px-4 whitespace-nowrap text-[#64748B]">
                      {log.verificationMethod === 'password' ? 'Login Password' : 'Google Re-Auth'}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap text-[#64748B]">
                      {formatDateTime(log.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Password / Identity Re-Authentication Modal */}
      {pending && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-verify-title"
          onClick={() => !busy && setPending(null)}
          className="fixed inset-0 z-50 bg-[#020617]/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] shadow-2xl overflow-hidden my-auto"
          >
            <div className="px-6 py-4 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {pending.destructive ? (
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                ) : (
                  <KeyRound className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                )}
                <h2 id="admin-verify-title" className="text-base font-semibold">
                  {pending.title}
                </h2>
              </div>
              <button
                type="button"
                disabled={busy}
                aria-label="Close verification dialog"
                onClick={() => setPending(null)}
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer disabled:opacity-40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <p className="text-[#475569] dark:text-[#94A3B8] leading-relaxed">{pending.description}</p>

              {pending.action === 'transfer_owner' && (
                <label className="block space-y-1">
                  <span className="font-medium text-[#334155] dark:text-[#CBD5E1]">
                    Type <strong className="font-mono-num">TRANSFER</strong> to confirm
                  </span>
                  <input
                    type="text"
                    value={transferWord}
                    onChange={(e) => setTransferWord(e.target.value)}
                    placeholder="TRANSFER"
                    className="w-full px-3 py-2 font-mono-num text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#CBD5E1] dark:border-[#334155]"
                  />
                </label>
              )}

              {modalError && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300">
                  {modalError}
                </div>
              )}

              {hasPasswordState ? (
                <form onSubmit={handleConfirmWithPassword} className="space-y-3">
                  <label className="block space-y-1">
                    <span className="font-medium text-[#334155] dark:text-[#CBD5E1]">
                      Current Admin Login Password ({actorEmail})
                    </span>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoFocus
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Enter your login password"
                        className="w-full pl-3 pr-10 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#CBD5E1] dark:border-[#334155]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#1E293B] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </label>
                  <button
                    type="submit"
                    disabled={busy}
                    className={`w-full py-2.5 rounded-full text-white text-xs font-medium cursor-pointer disabled:opacity-50 ${
                      pending.destructive
                        ? 'bg-amber-700 hover:bg-amber-800'
                        : 'bg-[#1D4ED8] dark:bg-[#2563EB] hover:bg-[#1E40AF] dark:hover:bg-[#3B82F6]'
                    }`}
                  >
                    {busy ? 'Verifying…' : pending.confirmLabel}
                  </button>
                </form>
              ) : (
                <div className="space-y-3">
                  <div className="p-3 rounded-lg bg-[#F1F5F9] dark:bg-[#1E293B]/40 border border-[#E2E8F0] dark:border-[#334155] text-[#1E3A8A] dark:text-[#F1F5F9] space-y-1">
                    <p className="font-medium flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Signed in with Google ({actorEmail})
                    </p>
                    <p className="text-[11px] opacity-85">
                      Google accounts don&apos;t share your Gmail password with websites. Verify your identity via Google Login below, or set an app login password for future changes.
                    </p>
                  </div>

                  {hasGoogle && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleConfirmWithGoogle}
                      className={`w-full py-2.5 rounded-full text-white text-xs font-medium cursor-pointer disabled:opacity-50 ${
                        pending.destructive
                          ? 'bg-amber-700 hover:bg-amber-800'
                          : 'bg-[#1D4ED8] dark:bg-[#2563EB] hover:bg-[#1E40AF] dark:hover:bg-[#3B82F6]'
                      }`}
                    >
                      {busy ? 'Verifying…' : `Verify with Google & ${pending.confirmLabel.replace('Verify & ', '')}`}
                    </button>
                  )}

                  <div className="pt-2 border-t border-[#F1F5F9] dark:border-[#1E293B]">
                    <button
                      type="button"
                      onClick={() => setShowLinkPassword((v) => !v)}
                      className="text-[#1D4ED8] dark:text-[#60A5FA] font-medium underline cursor-pointer"
                    >
                      {showLinkPassword ? 'Hide password setup' : 'Or set an app login password for this admin ID'}
                    </button>
                    {showLinkPassword && (
                      <div className="mt-3 space-y-2.5">
                        <input
                          type="password"
                          value={newAppPassword}
                          onChange={(e) => setNewAppPassword(e.target.value)}
                          placeholder="New password (8+ chars, A-Z, a-z, 0-9)"
                          className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#CBD5E1] dark:border-[#334155]"
                        />
                        <input
                          type="password"
                          value={newAppPasswordConfirm}
                          onChange={(e) => setNewAppPasswordConfirm(e.target.value)}
                          placeholder="Confirm new password"
                          className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#CBD5E1] dark:border-[#334155]"
                        />
                        <button
                          type="button"
                          disabled={linkingPw}
                          onClick={handleSetAppPassword}
                          className="w-full py-2 rounded-full bg-[#0F172A] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] font-medium cursor-pointer disabled:opacity-50"
                        >
                          {linkingPw ? 'Saving…' : 'Save Login Password'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={busy}
                onClick={() => setPending(null)}
                className="w-full py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[#334155] dark:text-[#CBD5E1] font-medium cursor-pointer disabled:opacity-40"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
