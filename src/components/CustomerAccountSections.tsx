import { useRef, useState } from 'react';
import { PremiumSelect } from './PremiumSelect';
import {
  EmailAuthProvider,
  linkWithPopup,
  reauthenticateWithCredential,
  sendEmailVerification,
  updatePassword,
  type User,
} from 'firebase/auth';
import {
  Bell,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Crop,
  HelpCircle,
  KeyRound,
  LifeBuoy,
  MailCheck,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Share2,
  Shield,
  ShieldAlert,
  Smartphone,
  Star,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  deactivateAllUserSessions,
  deleteReviewById,
  deleteUserAddress,
  requestAccountDeactivationOrDelete,
  saveFullUserProfile,
  saveUserAddress,
  createSupportTicket,
  updateOwnReview,
} from '../lib/accountService';
import { googleProvider } from '../lib/firebase';
import { markAllNotificationsRead, markNotificationRead } from '../lib/storeService';
import {
  buildInviteUrl,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_PHONE_RAW,
  SUPPORT_WHATSAPP_NUMBER,
} from '../utils/commerce';
import type {
  AppNotification,
  CommunicationPreferences,
  InfoPageId,
  Product,
  ReviewRecord,
  StoreSettings,
  SupportTicket,
  UserAddress,
  UserProfile,
  UserSessionRecord,
} from '../types';
import {
  DEFAULT_COMMUNICATION_PREFS,
  evaluatePasswordStrength,
  getFriendlyAuthError,
} from '../utils/account';
import { checkPincodeDelivery } from '../utils/commerce';

/* ---------------- 1. PROFILE + CANVAS SQUARE CROPPER ---------------- */
export function ProfileSection({
  user,
  profile,
  avatarDataUrl,
  onAvatarChanged,
  onProfileSaved,
  onNotify,
}: {
  user: User;
  profile: UserProfile | null;
  avatarDataUrl: string;
  onAvatarChanged: (dataUrl: string) => void;
  onProfileSaved: (p: UserProfile) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [firstName, setFirstName] = useState(profile?.firstName || user.displayName?.split(' ')[0] || '');
  const [lastName, setLastName] = useState(profile?.lastName || user.displayName?.split(' ').slice(1).join(' ') || '');
  const [displayName, setDisplayName] = useState(profile?.displayName || user.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [altEmail, setAltEmail] = useState(profile?.altEmail || '');
  const [primaryContact, setPrimaryContact] = useState<'email' | 'phone'>(profile?.primaryContact || 'email');
  const [dob, setDob] = useState(profile?.dob || '');
  const [gender, setGender] = useState<UserProfile['gender']>(profile?.gender || '');

  // Image Cropper State
  const [cropSrc, setCropSrc] = useState('');
  const [cropZoom, setCropZoom] = useState(1);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 3 * 1024 * 1024) {
      onNotify('Select a JPG/PNG image under 3 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setCropZoom(1);
      setCropSrc(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const handleApplyCrop = () => {
    const img = imgRef.current;
    if (!img) return;
    const canvas = document.createElement('canvas');
    const size = 240;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const minSide = Math.min(img.naturalWidth, img.naturalHeight);
    const cropSize = minSide / cropZoom;
    const sx = (img.naturalWidth - cropSize) / 2;
    const sy = (img.naturalHeight - cropSize) / 2;
    ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, size, size);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    try {
      localStorage.setItem(`devitex_avatar_${user.uid}`, dataUrl);
    } catch {}
    onAvatarChanged(dataUrl);
    setCropSrc('');
    onNotify('Profile photo cropped & saved on this device.', 'success');
  };

  const handleRemovePhoto = () => {
    try {
      localStorage.removeItem(`devitex_avatar_${user.uid}`);
    } catch {}
    onAvatarChanged('');
    onNotify('Profile photo removed.', 'info');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const next: UserProfile = {
        ...(profile || { userId: user.uid, displayName: displayName || 'Customer' }),
        userId: user.uid,
        email: user.email || '',
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        displayName: (displayName.trim() || `${firstName.trim()} ${lastName.trim()}`.trim() || 'Customer'),
        phone: phone.trim(),
        altEmail: altEmail.trim(),
        primaryContact,
        dob,
        gender,
        photoUrl: user.photoURL?.startsWith('https://') ? user.photoURL : profile?.photoUrl || '',
      };
      await saveFullUserProfile(next);
      onProfileSaved(next);
      setEditing(false);
      onNotify('Profile updated successfully.', 'success');
    } catch {
      onNotify('Could not save profile changes.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const currentAvatar = avatarDataUrl || profile?.photoUrl || user.photoURL || '';

  return (
    <div className="space-y-6">
      {/* Photo & Quick Info Card */}
      <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-full overflow-hidden bg-[#1D4ED8] dark:bg-[#2563EB] text-white dark:text-white flex items-center justify-center text-2xl font-semibold shrink-0 border-2 border-[#E2E8F0] dark:border-[#334155]">
            {currentAvatar ? (
              <img src={currentAvatar} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              (displayName || user.email || 'U').charAt(0).toUpperCase()
            )}
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-2xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              {profile?.displayName || user.displayName || 'Customer'}
            </h3>
            <p className="text-xs text-[#64748B] flex items-center gap-2 flex-wrap">
              <span>{user.email || profile?.email}</span>
              {user.emailVerified ? (
                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                  <MailCheck className="w-3.5 h-3.5" /> Verified
                </span>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await sendEmailVerification(user);
                      onNotify('Verification email sent! Check your inbox.', 'success');
                    } catch {
                      onNotify('Could not send verification email right now.', 'error');
                    }
                  }}
                  className="text-amber-700 dark:text-amber-400 underline cursor-pointer"
                >
                  Verify Email
                </button>
              )}
            </p>
            <div className="flex items-center gap-3 pt-1 text-xs">
              <label className="inline-flex items-center gap-1 text-[#1D4ED8] dark:text-[#60A5FA] font-medium cursor-pointer hover:underline">
                <Camera className="w-3.5 h-3.5" />
                {currentAvatar ? 'Change Photo' : 'Upload Photo'}
                <input type="file" accept="image/*" onChange={handleFilePick} className="sr-only" />
              </label>
              {currentAvatar && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="text-rose-600 hover:underline cursor-pointer"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-medium cursor-pointer self-start sm:self-center"
        >
          <Pencil className="w-3.5 h-3.5" />
          {editing ? 'Cancel Edit' : 'Edit Profile'}
        </button>
      </div>

      {/* Inline Square Image Cropper */}
      {cropSrc && (
        <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F1F5F9]/40 dark:bg-[#0F172A] space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1E40AF] dark:text-[#93C5FD]">
            <Crop className="w-4 h-4" />
            Crop Profile Picture (Square Preview)
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="w-40 h-40 rounded-full overflow-hidden border-2 border-[#1D4ED8] bg-[#E2E8F0] dark:bg-[#1E293B] flex items-center justify-center">
              <img
                ref={imgRef}
                src={cropSrc}
                alt="Crop preview"
                className="w-full h-full object-cover transition-transform"
                style={{ transform: `scale(${cropZoom})` }}
              />
            </div>
            <div className="space-y-3 flex-1 w-full">
              <label className="block text-xs space-y-1">
                <span className="text-[#475569] dark:text-[#94A3B8]">Zoom ({cropZoom.toFixed(1)}×)</span>
                <input
                  type="range"
                  min={1}
                  max={2.4}
                  step={0.1}
                  value={cropZoom}
                  onChange={(e) => setCropZoom(Number(e.target.value))}
                  className="w-full accent-[#1D4ED8]"
                />
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleApplyCrop}
                  className="px-4 py-2 rounded-full bg-[#1D4ED8] dark:bg-[#2563EB] text-white dark:text-white text-xs font-medium cursor-pointer"
                >
                  Apply & Save Photo
                </button>
                <button
                  type="button"
                  onClick={() => setCropSrc('')}
                  className="px-4 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Personal Information Form */}
      <form
        onSubmit={handleSave}
        className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-4 text-sm"
      >
        <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
          Personal Information & Contact Management
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <label className="space-y-1">
            <span className="text-[#64748B]">First Name</span>
            <input
              disabled={!editing}
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155] disabled:opacity-75"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#64748B]">Last Name</span>
            <input
              disabled={!editing}
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155] disabled:opacity-75"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="text-[#64748B]">Full Display Name</span>
            <input
              disabled={!editing}
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155] disabled:opacity-75"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#64748B]">Mobile Number</span>
            <input
              disabled={!editing}
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full px-3 py-2 font-mono-num text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155] disabled:opacity-75"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#64748B]">Alternate Email (Optional)</span>
            <input
              disabled={!editing}
              type="email"
              value={altEmail}
              onChange={(e) => setAltEmail(e.target.value)}
              placeholder="alternate@example.com"
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155] disabled:opacity-75"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#64748B]">Date of Birth</span>
            <input
              disabled={!editing}
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155] disabled:opacity-75"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#64748B]">Gender</span>
            <PremiumSelect
              disabled={!editing}
              value={gender || ''}
              onChange={(val) => setGender(val as UserProfile['gender'])}
              ariaLabel="Gender"
              fullWidth
              options={[
                { value: '', label: 'Prefer not to say' },
                { value: 'female', label: 'Female' },
                { value: 'male', label: 'Male' },
                { value: 'other', label: 'Other' },
              ]}
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="text-[#64748B]">Primary Contact Channel</span>
            <PremiumSelect<'email' | 'phone'>
              disabled={!editing}
              value={primaryContact}
              onChange={(val) => setPrimaryContact(val)}
              ariaLabel="Primary contact channel"
              fullWidth
              options={[
                { value: 'email', label: `Primary Email (${user.email || 'not set'})` },
                { value: 'phone', label: `Primary Mobile (${phone || 'not set'})` },
              ]}
            />
          </label>
        </div>

        {editing && (
          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-full bg-[#1D4ED8] dark:bg-[#2563EB] hover:bg-[#1E40AF] dark:hover:bg-[#3B82F6] text-white dark:text-white text-xs font-medium cursor-pointer"
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </form>

      {/* Invite Friends Card */}
      {(() => {
        const refCode = profile?.referralCode || `DVX${user.uid.slice(0, 6).toUpperCase()}`;
        const inviteUrl = buildInviteUrl(refCode);
        const shareMsg = `Shop DEVITEX sarees & apparel! Use my invite link (${refCode}): ${inviteUrl}`;
        return (
          <div className="p-5 sm:p-6 rounded-2xl border border-[#BFDBFE] dark:border-[#1E3A8A] bg-[#EFF6FF]/60 dark:bg-[#1E3A8A]/15 space-y-3 text-xs">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="space-y-0.5">
                <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
                  Invite Friends to DEVITEX
                </h4>
                <p className="text-[#475569] dark:text-[#CBD5E1]">
                  Share your personal invite link with family &amp; friends on WhatsApp or social apps.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-white dark:bg-[#0F172A] border border-[#BFDBFE] dark:border-[#1E3A8A] font-mono-num text-[11px] font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
                {refCode}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                readOnly
                value={inviteUrl}
                aria-label="Your DEVITEX invite link"
                className="flex-1 min-w-0 px-3 py-2 text-xs font-mono-num rounded-lg bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC]"
              />
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(inviteUrl);
                    onNotify('Invite link copied! Share it with friends.', 'success');
                  } catch {
                    onNotify(`Copy manually: ${inviteUrl}`, 'info');
                  }
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold cursor-pointer shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Link
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareMsg)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shrink-0"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp
              </a>
              <button
                type="button"
                onClick={async () => {
                  try {
                    if (navigator.share) {
                      await navigator.share({ title: 'Invite to DEVITEX', text: shareMsg, url: inviteUrl });
                      return;
                    }
                  } catch {}
                  try {
                    await navigator.clipboard.writeText(inviteUrl);
                    onNotify('Invite link copied to share!', 'success');
                  } catch {}
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] font-medium cursor-pointer shrink-0"
              >
                <Share2 className="w-3.5 h-3.5" />
                Share
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

/* ---------------- 2. SAVED ADDRESSES ---------------- */
export function AddressesSection({
  user,
  addresses,
  onAddressesChanged,
  onNotify,
}: {
  user: User;
  addresses: UserAddress[];
  onAddressesChanged: (next: UserAddress[]) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pinCheck, setPinCheck] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState<Omit<UserAddress, 'id' | 'createdAt' | 'updatedAt'>>({
    fullName: user.displayName || '',
    phone: '',
    altPhone: '',
    houseNo: '',
    street: '',
    area: '',
    city: 'Virudhunagar',
    state: 'Tamil Nadu',
    country: 'India',
    pincode: '',
    landmark: '',
    label: 'home',
    isDefault: addresses.length === 0,
  });

  const startEdit = (addr: UserAddress) => {
    setEditingId(addr.id);
    setDraft({
      fullName: addr.fullName,
      phone: addr.phone,
      altPhone: addr.altPhone || '',
      houseNo: addr.houseNo,
      street: addr.street,
      area: addr.area || '',
      city: addr.city,
      state: addr.state,
      country: addr.country,
      pincode: addr.pincode,
      landmark: addr.landmark || '',
      label: addr.label,
      isDefault: addr.isDefault,
    });
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const id = await saveUserAddress(user.uid, draft, editingId || undefined, addresses);
      const saved: UserAddress = { id, ...draft };
      const cleared = draft.isDefault
        ? addresses.map((a) => ({ ...a, isDefault: false }))
        : addresses;
      const next = editingId
        ? cleared.map((a) => (a.id === editingId ? saved : a))
        : [saved, ...cleared];
      onAddressesChanged(next);
      setFormOpen(false);
      setEditingId(null);
      onNotify(editingId ? 'Address updated.' : 'New delivery address saved.', 'success');
    } catch {
      onNotify('Could not save address.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-[#64748B]">Manage Home, Office, and alternate delivery addresses.</p>
        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setDraft({
              fullName: user.displayName || '',
              phone: '',
              altPhone: '',
              houseNo: '',
              street: '',
              area: '',
              city: 'Virudhunagar',
              state: 'Tamil Nadu',
              country: 'India',
              pincode: '',
              landmark: '',
              label: 'home',
              isDefault: addresses.length === 0,
            });
            setFormOpen((v) => !v);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] dark:bg-[#2563EB] hover:bg-[#1E40AF] dark:hover:bg-[#3B82F6] text-white dark:text-white text-xs font-medium cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add New Address
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSave}
          className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F1F5F9]/30 dark:bg-[#0F172A] space-y-3 text-xs"
        >
          <h4 className="text-sm font-semibold">{editingId ? 'Edit Address' : 'New Delivery Address'}</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input required value={draft.fullName} onChange={(e) => setDraft({ ...draft, fullName: e.target.value })} placeholder="Full Name *" className="px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]" />
            <input required value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} placeholder="Mobile Number *" className="px-3 py-2 font-mono-num text-sm rounded-lg bg-white dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]" />
            <input value={draft.altPhone} onChange={(e) => setDraft({ ...draft, altPhone: e.target.value })} placeholder="Alternate Mobile" className="px-3 py-2 font-mono-num text-sm rounded-lg bg-white dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]" />
            <input required value={draft.houseNo} onChange={(e) => setDraft({ ...draft, houseNo: e.target.value })} placeholder="House / Door No. *" className="px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]" />
            <input required value={draft.street} onChange={(e) => setDraft({ ...draft, street: e.target.value })} placeholder="Street Name *" className="px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155] sm:col-span-2" />
            <input value={draft.area} onChange={(e) => setDraft({ ...draft, area: e.target.value })} placeholder="Area / Locality" className="px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]" />
            <input required value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} placeholder="City *" className="px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]" />
            <input required value={draft.state} onChange={(e) => setDraft({ ...draft, state: e.target.value })} placeholder="State *" className="px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]" />
            <input required value={draft.country} onChange={(e) => setDraft({ ...draft, country: e.target.value })} placeholder="Country *" className="px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]" />
            <input required value={draft.pincode} onChange={(e) => setDraft({ ...draft, pincode: e.target.value })} placeholder="Pincode *" className="px-3 py-2 font-mono-num text-sm rounded-lg bg-white dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]" />
            <input value={draft.landmark} onChange={(e) => setDraft({ ...draft, landmark: e.target.value })} placeholder="Landmark (optional)" className="px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-3">
              {(['home', 'office', 'other'] as const).map((lbl) => (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => setDraft({ ...draft, label: lbl })}
                  className={`px-3 py-1 rounded-md capitalize font-medium border cursor-pointer ${
                    draft.label === lbl
                      ? 'bg-[#1D4ED8] dark:bg-[#2563EB] text-white dark:text-white border-[#1D4ED8]'
                      : 'bg-white dark:bg-[#020617] border-[#CBD5E1] dark:border-[#334155]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
              <label className="inline-flex items-center gap-1.5 cursor-pointer ml-2">
                <input
                  type="checkbox"
                  checked={draft.isDefault}
                  onChange={(e) => setDraft({ ...draft, isDefault: e.target.checked })}
                  className="accent-[#1D4ED8]"
                />
                Set as Default
              </label>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="px-4 py-2 rounded-full bg-[#1D4ED8] dark:bg-[#2563EB] text-white dark:text-white font-medium cursor-pointer">
                Save Address
              </button>
              <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] cursor-pointer">
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      {addresses.length === 0 ? (
        <div className="p-10 text-center rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] text-xs text-[#64748B]">
          <MapPin className="w-7 h-7 mx-auto mb-2 text-[#94A3B8]" />
          No saved delivery addresses yet. Add your Home or Office address for faster checkout.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((a) => (
            <article
              key={a.id}
              className={`p-5 rounded-2xl border bg-white dark:bg-[#0F172A] space-y-2 text-xs ${
                a.isDefault ? 'border-[#1D4ED8]' : 'border-[#E2E8F0] dark:border-[#1E293B]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm uppercase tracking-wide text-[#0F172A] dark:text-[#F8FAFC]">
                    {a.label}
                  </span>
                  {a.isDefault && (
                    <span className="text-[11px] font-medium text-[#1D4ED8] dark:text-[#60A5FA]">· Default</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => startEdit(a)} className="text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer">
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteUserAddress(user.uid, a.id);
                      onAddressesChanged(addresses.filter((x) => x.id !== a.id));
                      onNotify('Address deleted.', 'info');
                    }}
                    className="text-rose-600 hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
              <p className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">{a.fullName} · {a.phone}</p>
              <p className="text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                {a.houseNo}, {a.street}{a.area ? `, ${a.area}` : ''}, {a.city}, {a.state} {a.pincode}, {a.country}
                {a.landmark ? ` (Near ${a.landmark})` : ''}
              </p>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9] dark:border-[#1E293B]">
                <button
                  type="button"
                  onClick={() => {
                    const check = checkPincodeDelivery(a.pincode);
                    setPinCheck((prev) => ({ ...prev, [a.id]: check.message }));
                  }}
                  className="text-[#1D4ED8] dark:text-[#60A5FA] font-medium hover:underline cursor-pointer"
                >
                  Check Serviceability
                </button>
                {!a.isDefault && (
                  <button
                    type="button"
                    onClick={async () => {
                      await saveUserAddress(user.uid, { ...a, isDefault: true }, a.id, addresses);
                      onAddressesChanged(addresses.map((x) => ({ ...x, isDefault: x.id === a.id })));
                      onNotify('Default address updated.', 'success');
                    }}
                    className="text-[#475569] dark:text-[#94A3B8] hover:underline cursor-pointer"
                  >
                    Set Default
                  </button>
                )}
              </div>
              {pinCheck[a.id] && <p className="text-[11px] text-emerald-700 dark:text-emerald-400">{pinCheck[a.id]}</p>}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- 3. MY REVIEWS ---------------- */
export function ReviewsSection({
  reviews,
  products,
  onReviewsChanged,
  onNotify,
}: {
  reviews: ReviewRecord[];
  products: Product[];
  onReviewsChanged: (next: ReviewRecord[]) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editTitle, setEditTitle] = useState('');
  const [editComment, setEditComment] = useState('');

  if (reviews.length === 0) {
    return (
      <div className="p-10 text-center rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] text-xs text-[#64748B]">
        <Star className="w-7 h-7 mx-auto mb-2 text-[#94A3B8]" />
        You have not posted any product reviews yet. Rate your purchased items from the Catalog.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {reviews.map((rev) => {
        const prod = products.find((p) => p.id === rev.productId);
        const isEditing = editingId === rev.id;
        return (
          <article key={rev.id} className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-2.5 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  {prod?.name || `Product ${rev.productId}`}
                </p>
                <div className="flex items-center gap-2 text-[#64748B] mt-0.5">
                  <span className="inline-flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="w-3 h-3 fill-current" />
                    ))}
                  </span>
                  {rev.verifiedPurchase && <span className="text-emerald-700 font-medium">· Verified Purchase</span>}
                  <span>· {rev.approved === false ? 'Pending Approval' : 'Published'}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(isEditing ? null : rev.id);
                    setEditRating(rev.rating);
                    setEditTitle(rev.title || '');
                    setEditComment(rev.comment);
                  }}
                  className="text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  {isEditing ? 'Cancel' : 'Edit'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteReviewById(rev.id);
                    onReviewsChanged(reviews.filter((r) => r.id !== rev.id));
                    onNotify('Review deleted.', 'info');
                  }}
                  className="text-rose-600 hover:underline cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>

            {isEditing ? (
              <div className="space-y-2 pt-2">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((st) => (
                    <button key={st} type="button" onClick={() => setEditRating(st)} className="cursor-pointer">
                      <Star className={`w-4 h-4 ${st <= editRating ? 'fill-amber-400 text-amber-400' : 'text-[#94A3B8]'}`} />
                    </button>
                  ))}
                </div>
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Title"
                  className="w-full px-3 py-1.5 rounded bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                />
                <textarea
                  rows={2}
                  value={editComment}
                  onChange={(e) => setEditComment(e.target.value)}
                  className="w-full px-3 py-1.5 rounded bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await updateOwnReview(rev.id, { rating: editRating, title: editTitle, comment: editComment });
                    onReviewsChanged(
                      reviews.map((r) =>
                        r.id === rev.id ? { ...r, rating: editRating, title: editTitle, comment: editComment } : r
                      )
                    );
                    setEditingId(null);
                    onNotify('Review updated.', 'success');
                  }}
                  className="px-3.5 py-1.5 rounded bg-[#1D4ED8] dark:bg-[#2563EB] text-white dark:text-white font-medium cursor-pointer"
                >
                  Save Review
                </button>
              </div>
            ) : (
              <>
                {rev.title && <p className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">{rev.title}</p>}
                <p className="text-[#475569] dark:text-[#CBD5E1] leading-relaxed">{rev.comment}</p>
                {rev.adminReply && (
                  <p className="text-[11px] text-[#1D4ED8] dark:text-[#60A5FA] pl-2.5 border-l-2 border-[#1D4ED8]">
                    <strong>DEVITEX:</strong> {rev.adminReply}
                  </p>
                )}
              </>
            )}
          </article>
        );
      })}
    </div>
  );
}

/* ---------------- 4. NOTIFICATIONS + COMMUNICATION PREFERENCES ---------------- */
export function NotificationsSection({
  user,
  profile,
  notifications,
  onProfileSaved,
  onNotify,
}: {
  user: User;
  profile: UserProfile | null;
  notifications: AppNotification[];
  onProfileSaved: (p: UserProfile) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [prefs, setPrefs] = useState<CommunicationPreferences>(
    profile?.communicationPrefs || DEFAULT_COMMUNICATION_PREFS
  );
  const [saving, setSaving] = useState(false);

  const togglePref = async (key: keyof CommunicationPreferences) => {
    const nextPrefs = { ...prefs, [key]: !prefs[key] };
    setPrefs(nextPrefs);
    setSaving(true);
    try {
      const updated: UserProfile = {
        ...(profile || { userId: user.uid, displayName: user.displayName || 'Customer' }),
        communicationPrefs: nextPrefs,
      };
      await saveFullUserProfile(updated);
      onProfileSaved(updated);
      onNotify('Communication preference updated.', 'success');
    } catch {
      onNotify('Could not update preferences.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#1D4ED8]" />
            Notifications Center ({notifications.filter((n) => !n.read).length} unread)
          </h3>
          {notifications.some((n) => !n.read) && (
            <button
              type="button"
              onClick={async () => {
                await markAllNotificationsRead(user.uid, notifications);
                onNotify('All notifications marked read.', 'info');
              }}
              className="text-xs text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
            >
              Mark all read
            </button>
          )}
        </div>
        {notifications.length === 0 ? (
          <p className="text-xs text-[#64748B] py-6 text-center">No order, offer, or security notifications yet.</p>
        ) : (
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`p-3 rounded-lg border text-xs ${
                  n.read
                    ? 'border-[#E2E8F0] dark:border-[#1E293B]'
                    : 'border-[#E2E8F0] dark:border-[#334155] bg-[#F1F5F9]/50 dark:bg-[#1E293B]/30'
                }`}
              >
                <div className="flex justify-between items-start gap-2">
                  <span className="font-semibold">{n.title}</span>
                  {n.read ? (
                    <span className="text-[10px] text-[#94A3B8] shrink-0">Read</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(user.uid, n.id)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[10px] font-medium text-[#1D4ED8] dark:text-[#60A5FA] shrink-0 cursor-pointer"
                      aria-label="Mark as read"
                    >
                      <Check className="w-3 h-3" />
                      Mark as read
                    </button>
                  )}
                </div>
                <p className="text-[#475569] dark:text-[#CBD5E1] mt-1">{n.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-5 text-xs">
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Essential Order & Security Alerts</h3>
          <p className="text-[#64748B]">Kept separate from marketing preferences so you never miss critical updates.</p>
          <label className="flex items-center justify-between p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] cursor-pointer">
            <span>Order, Payment, Shipping & Refund Updates</span>
            <input type="checkbox" disabled={saving} checked={prefs.orderUpdates} onChange={() => togglePref('orderUpdates')} className="accent-[#1D4ED8]" />
          </label>
        </div>

        <div className="space-y-2 pt-3 border-t border-[#F1F5F9] dark:border-[#1E293B]">
          <h3 className="text-sm font-semibold">Marketing & Offer Preferences</h3>
          {([
            { key: 'emailMarketing', label: 'Email Marketing & Festive Newsletters' },
            { key: 'smsOffers', label: 'SMS Coupon Offers' },
            { key: 'whatsappOffers', label: 'WhatsApp Offers (with permission)' },
            { key: 'promoNotifications', label: 'Promotional Website Notifications' },
            { key: 'newArrivals', label: 'New Arrivals & Back-in-Stock Alerts' },
          ] as { key: keyof CommunicationPreferences; label: string }[]).map((item) => (
            <label key={item.key} className="flex items-center justify-between p-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] cursor-pointer">
              <span>{item.label}</span>
              <input type="checkbox" disabled={saving} checked={prefs[item.key]} onChange={() => togglePref(item.key)} className="accent-[#1D4ED8]" />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- 5. SECURITY & SESSIONS ---------------- */
export function SecuritySection({
  user,
  profile,
  sessions,
  onSessionsChanged,
  onProfileSaved,
  onNotify,
}: {
  user: User;
  profile: UserProfile | null;
  sessions: UserSessionRecord[];
  onSessionsChanged: (s: UserSessionRecord[]) => void;
  onProfileSaved: (p: UserProfile) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [busyPw, setBusyPw] = useState(false);

  const hasGoogle = user.providerData.some((p) => p.providerId === 'google.com');
  const hasPassword = user.providerData.some((p) => p.providerId === 'password');
  const strength = evaluatePasswordStrength(newPw);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!strength.valid) {
      onNotify('New password needs 8+ chars with uppercase, lowercase, and a number.', 'error');
      return;
    }
    if (newPw !== confirmPw) {
      onNotify('Passwords do not match.', 'error');
      return;
    }
    if (curPw && curPw === newPw) {
      onNotify('Choose a new password different from your previous password.', 'error');
      return;
    }
    setBusyPw(true);
    try {
      if (hasPassword && user.email && curPw) {
        const cred = EmailAuthProvider.credential(user.email, curPw);
        await reauthenticateWithCredential(user, cred);
      }
      await updatePassword(user, newPw);
      setCurPw('');
      setNewPw('');
      setConfirmPw('');
      onNotify('Password updated successfully!', 'success');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      onNotify(getFriendlyAuthError(code), 'error');
    } finally {
      setBusyPw(false);
    }
  };

  const handleLinkGoogle = async () => {
    try {
      await linkWithPopup(user, googleProvider);
      onNotify('Google account linked securely to your DEVITEX account!', 'success');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      onNotify(getFriendlyAuthError(code), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Change Password */}
        <form onSubmit={handleChangePassword} className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-3 text-xs">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#1D4ED8]" />
            Change Password
          </h3>
          {!hasPassword ? (
            <p className="text-[#64748B] leading-relaxed">
              Your account currently signs in via Google OAuth (or Phone OTP). You never need to share your Google password with DEVITEX.
            </p>
          ) : (
            <>
              <input type="password" value={curPw} onChange={(e) => setCurPw(e.target.value)} placeholder="Current Password" className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]" />
              <input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="New Password (8+ chars, A-Z, a-z, 0-9)" className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]" />
              <input type="password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} placeholder="Confirm New Password" className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]" />
              {newPw && <p className="text-[11px] text-[#64748B]">Strength: <strong>{strength.label}</strong></p>}
              <button type="submit" disabled={busyPw} className="px-4 py-2 rounded-full bg-[#1D4ED8] dark:bg-[#2563EB] text-white dark:text-white font-medium cursor-pointer">
                {busyPw ? 'Updating…' : 'Update Password'}
              </button>
            </>
          )}
        </form>

        {/* Connected Accounts & 2FA */}
        <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-4 text-xs">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#1D4ED8]" />
            Security, Linking & Privacy
          </h3>
          <div className="flex items-center justify-between p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B]">
            <span>Google Account Login</span>
            {hasGoogle ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" /> Linked
              </span>
            ) : (
              <button type="button" onClick={handleLinkGoogle} className="text-[#1D4ED8] font-medium underline cursor-pointer">
                Link Google
              </button>
            )}
          </div>
          <label className="flex items-center justify-between p-3 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] cursor-pointer">
            <span>Two-Factor Authentication (OTP Preference)</span>
            <input
              type="checkbox"
              checked={Boolean(profile?.twoFactorEnabled)}
              onChange={async (e) => {
                const updated: UserProfile = {
                  ...(profile || { userId: user.uid, displayName: user.displayName || 'Customer' }),
                  twoFactorEnabled: e.target.checked,
                };
                await saveFullUserProfile(updated);
                onProfileSaved(updated);
                onNotify(`2FA preference ${e.target.checked ? 'enabled' : 'disabled'}.`, 'info');
              }}
              className="accent-[#1D4ED8]"
            />
          </label>
          <label className="flex items-center justify-between p-3 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] cursor-pointer">
            <span>Show my first name on public product reviews</span>
            <input
              type="checkbox"
              checked={profile?.privacyShowReviews !== false}
              onChange={async (e) => {
                const updated: UserProfile = {
                  ...(profile || { userId: user.uid, displayName: user.displayName || 'Customer' }),
                  privacyShowReviews: e.target.checked,
                };
                await saveFullUserProfile(updated);
                onProfileSaved(updated);
              }}
              className="accent-[#1D4ED8]"
            />
          </label>
        </div>
      </div>

      {/* Login Activity & Active Sessions */}
      <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#1D4ED8]" />
            Login Activity & Active Sessions
          </h3>
          {sessions.some((s) => s.active) && (
            <button
              type="button"
              onClick={async () => {
                await deactivateAllUserSessions(user.uid, sessions);
                onSessionsChanged(sessions.map((s) => ({ ...s, active: false })));
                onNotify('All tracked sessions marked signed out.', 'info');
              }}
              className="text-rose-600 font-medium hover:underline cursor-pointer"
            >
              Logout from All Devices
            </button>
          )}
        </div>
        <p className="text-[#64748B]">
          Last login: <strong>{profile?.lastLoginDevice || 'Current Browser'}</strong>{' '}
          {profile?.lastLoginAt ? `· ${new Date(profile.lastLoginAt).toLocaleString('en-IN')}` : ''}
        </p>
        <div className="divide-y divide-[#F1F5F9] dark:divide-[#1E293B] max-h-52 overflow-y-auto">
          {sessions.length === 0 ? (
            <p className="py-4 text-[#64748B]">Session activity will appear after your next sign-in.</p>
          ) : (
            sessions.map((s) => (
              <div key={s.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">{s.device}</p>
                  <p className="text-[#64748B] uppercase text-[10px]">
                    {s.method} · {new Date(s.createdAt).toLocaleString('en-IN')}
                  </p>
                </div>
                <span className={`font-medium ${s.active ? 'text-emerald-700' : 'text-[#94A3B8]'}`}>
                  {s.active ? 'Active' : 'Revoked'}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Account Deactivation & Deletion Request */}
      <div className="p-5 rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50/40 dark:bg-rose-950/20 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4" />
            Deactivate or Delete Account
          </h3>
          <p className="text-[#475569] dark:text-[#94A3B8]">
            {profile?.deleteRequested
              ? 'Deletion request already submitted and awaiting admin processing.'
              : 'You can temporarily deactivate your account or request permanent anonymization.'}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={async () => {
              await requestAccountDeactivationOrDelete(user.uid, 'deactivate');
              if (profile) onProfileSaved({ ...profile, status: 'deactivated' });
              onNotify('Account marked deactivated. Sign back in anytime to reactivate.', 'info');
            }}
            className="px-3.5 py-2 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-medium cursor-pointer"
          >
            Deactivate Account
          </button>
          <button
            type="button"
            disabled={Boolean(profile?.deleteRequested)}
            onClick={async () => {
              await requestAccountDeactivationOrDelete(user.uid, 'delete_request');
              if (profile) onProfileSaved({ ...profile, deleteRequested: true });
              onNotify('Account deletion request sent to admin.', 'info');
            }}
            className="px-3.5 py-2 rounded-lg bg-rose-700 hover:bg-rose-800 disabled:bg-[#CBD5E1] text-white font-medium cursor-pointer"
          >
            {profile?.deleteRequested ? 'Deletion Requested' : 'Request Deletion'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 6. HELP & SUPPORT TICKETS ---------------- */
export function SupportSection({
  user,
  tickets,
  settings,
  onTicketsChanged,
  onOpenInfoPage,
  onNotify,
}: {
  user: User;
  tickets: SupportTicket[];
  settings: StoreSettings;
  onTicketsChanged: (next: SupportTicket[]) => void;
  onOpenInfoPage: (page: InfoPageId) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<SupportTicket['category']>('order');
  const [orderNumber, setOrderNumber] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const id = await createSupportTicket({
        userId: user.uid,
        userName: user.displayName || 'Customer',
        userEmail: user.email || '',
        subject,
        category,
        orderNumber,
        message,
      });
      const created: SupportTicket = {
        id,
        userId: user.uid,
        userName: user.displayName || 'Customer',
        userEmail: user.email || '',
        subject,
        category,
        orderNumber,
        message,
        status: 'open',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      onTicketsChanged([created, ...tickets]);
      setSubject('');
      setOrderNumber('');
      setMessage('');
      onNotify('Support ticket submitted! Our showroom team will reply shortly.', 'success');
    } catch {
      onNotify('Could not submit support ticket.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const waHref = `https://wa.me/${(settings.whatsappNumber || SUPPORT_WHATSAPP_NUMBER).replace(/\D/g, '')}?text=${encodeURIComponent(
    'Hi DEVITEX Support, I need help with my account/order.'
  )}`;

  return (
    <div className="space-y-6">
      {/* Direct Phone & WhatsApp Support Strip */}
      <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#334155]/70 bg-[#F1F5F9]/40 dark:bg-[#1E293B]/20 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-[#1D4ED8] dark:bg-[#2563EB] text-white dark:text-white shrink-0">
            <Phone className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
              Help &amp; Support Helpline (Mon–Sun, 9:30 AM – 9:00 PM)
            </p>
            <a
              href={`tel:+91${SUPPORT_PHONE_RAW}`}
              className="font-mono-num text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#1E40AF] dark:hover:text-[#60A5FA]"
            >
              {SUPPORT_PHONE_DISPLAY}
            </a>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <a
            href={`tel:+91${SUPPORT_PHONE_RAW}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] dark:bg-[#2563EB] hover:bg-[#1E40AF] dark:hover:bg-[#3B82F6] text-white dark:text-white font-medium transition-colors"
          >
            <Phone className="w-3.5 h-3.5" />
            Call {SUPPORT_PHONE_RAW}
          </a>
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            WhatsApp Support
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleCreate} className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-3 text-xs">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <LifeBuoy className="w-4 h-4 text-[#1D4ED8]" />
            Raise Support Ticket
          </h3>
          <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject (e.g. Sizing exchange question)" className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]" />
          <div className="grid grid-cols-2 gap-2">
            <PremiumSelect<SupportTicket['category']>
              value={category}
              onChange={(val) => setCategory(val)}
              ariaLabel="Support category"
              fullWidth
              options={[
                { value: 'order', label: 'Order Issue' },
                { value: 'payment', label: 'Payment / Refund' },
                { value: 'return', label: 'Return / Exchange' },
                { value: 'product', label: 'Product Info' },
                { value: 'account', label: 'Account & Login' },
                { value: 'other', label: 'Other' },
              ]}
            />
            <input value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} placeholder="Order # (optional)" className="px-3 py-2 font-mono-num rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]" />
          </div>
          <textarea required minLength={5} rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Describe how we can help…" className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]" />
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-full bg-[#1D4ED8] dark:bg-[#2563EB] text-white dark:text-white font-medium cursor-pointer">
              {saving ? 'Submitting…' : 'Submit Ticket'}
            </button>
            <a href={waHref} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-400 font-medium">
              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Help
            </a>
            <button type="button" onClick={() => onOpenInfoPage('faq')} className="inline-flex items-center gap-1 px-3 py-2 text-[#475569] dark:text-[#CBD5E1] hover:underline cursor-pointer">
              <HelpCircle className="w-3.5 h-3.5" /> FAQ
            </button>
          </div>
        </form>

      <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-3 text-xs">
        <h3 className="text-sm font-semibold">My Support Tickets ({tickets.length})</h3>
        {tickets.length === 0 ? (
          <p className="text-[#64748B] py-8 text-center">No support tickets raised yet.</p>
        ) : (
          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {tickets.map((tk) => (
              <div key={tk.id} className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{tk.subject}</span>
                  <span className={`uppercase text-[10px] font-semibold ${tk.status === 'resolved' ? 'text-emerald-700' : 'text-[#1D4ED8]'}`}>
                    {tk.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-[#475569] dark:text-[#CBD5E1]">{tk.message}</p>
                {tk.adminReply && (
                  <p className="text-[#1D4ED8] dark:text-[#60A5FA] pl-2.5 border-l-2 border-[#1D4ED8]">
                    <strong>Support Reply:</strong> {tk.adminReply}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      </div>
    </div>
  );
}
