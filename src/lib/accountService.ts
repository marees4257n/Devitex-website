import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  AccountStatus,
  GiftCardRecord,
  ReviewRecord,
  SupportTicket,
  UserAddress,
  UserProfile,
  UserSessionRecord,
} from '../types';
import { DEFAULT_COMMUNICATION_PREFS, getDeviceLabel } from '../utils/account';
import { db, handleFirestoreError, OperationType } from './firebase';

function toIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function mapUserProfile(docId: string, d: Record<string, unknown>): UserProfile {
  const prefsRaw = (d.communicationPrefs || {}) as Record<string, unknown>;
  return {
    userId: String(d.userId || docId),
    email: typeof d.email === 'string' ? d.email : '',
    firstName: typeof d.firstName === 'string' ? d.firstName : '',
    lastName: typeof d.lastName === 'string' ? d.lastName : '',
    displayName: String(d.displayName || 'Customer'),
    phone: typeof d.phone === 'string' ? d.phone : '',
    altEmail: typeof d.altEmail === 'string' ? d.altEmail : '',
    primaryContact: d.primaryContact === 'phone' ? 'phone' : 'email',
    dob: typeof d.dob === 'string' ? d.dob : '',
    gender:
      d.gender === 'female' ||
      d.gender === 'male' ||
      d.gender === 'other' ||
      d.gender === 'prefer_not_to_say'
        ? d.gender
        : '',
    photoUrl: typeof d.photoUrl === 'string' ? d.photoUrl : '',
    address: typeof d.address === 'string' ? d.address : '',
    city: typeof d.city === 'string' ? d.city : '',
    state: typeof d.state === 'string' ? d.state : '',
    pincode: typeof d.pincode === 'string' ? d.pincode : '',
    language: d.language === 'ta' ? 'ta' : 'en',
    currency: 'INR',
    notificationsEnabled: Boolean(d.notificationsEnabled),
    communicationPrefs: {
      emailMarketing: Boolean(prefsRaw.emailMarketing ?? DEFAULT_COMMUNICATION_PREFS.emailMarketing),
      smsOffers: Boolean(prefsRaw.smsOffers ?? DEFAULT_COMMUNICATION_PREFS.smsOffers),
      whatsappOffers: Boolean(prefsRaw.whatsappOffers ?? DEFAULT_COMMUNICATION_PREFS.whatsappOffers),
      orderUpdates: prefsRaw.orderUpdates !== false,
      promoNotifications: prefsRaw.promoNotifications !== false,
      newArrivals: prefsRaw.newArrivals !== false,
    },
    twoFactorEnabled: Boolean(d.twoFactorEnabled),
    privacyShowReviews: d.privacyShowReviews !== false,
    loyaltyPoints: typeof d.loyaltyPoints === 'number' ? d.loyaltyPoints : 0,
    referralCode: typeof d.referralCode === 'string' ? d.referralCode : '',
    status: d.status === 'blocked' || d.status === 'deactivated' ? d.status : 'active',
    verifiedByAdmin: Boolean(d.verifiedByAdmin),
    deleteRequested: Boolean(d.deleteRequested),
    lastLoginAt: d.lastLoginAt ? toIso(d.lastLoginAt) : '',
    lastLoginDevice: typeof d.lastLoginDevice === 'string' ? d.lastLoginDevice : '',
    createdAt: d.createdAt ? toIso(d.createdAt) : '',
    updatedAt: d.updatedAt ? toIso(d.updatedAt) : '',
  };
}

function safeHttps(url?: string): string {
  const clean = (url || '').trim();
  if (clean.startsWith('https://') && clean.length <= 500) return clean;
  return '';
}

export async function saveFullUserProfile(profile: UserProfile): Promise<void> {
  const ref = doc(db, 'users', profile.userId);
  try {
    const existing = await getDoc(ref);
    const refCode =
      profile.referralCode ||
      `DVX${profile.userId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase()}`;
    const fullName =
      profile.displayName?.trim() ||
      `${profile.firstName || ''} ${profile.lastName || ''}`.trim() ||
      'Customer';
    const base = {
      userId: profile.userId,
      email: (profile.email || '').slice(0, 180),
      firstName: (profile.firstName || '').slice(0, 60),
      lastName: (profile.lastName || '').slice(0, 60),
      displayName: fullName.slice(0, 100),
      phone: (profile.phone || '').slice(0, 24),
      altEmail: (profile.altEmail || '').slice(0, 180),
      primaryContact: profile.primaryContact === 'phone' ? 'phone' : 'email',
      dob: (profile.dob || '').slice(0, 20),
      gender: profile.gender || '',
      photoUrl: safeHttps(profile.photoUrl),
      address: (profile.address || '').slice(0, 300),
      city: (profile.city || '').slice(0, 80),
      state: (profile.state || '').slice(0, 80),
      pincode: (profile.pincode || '').slice(0, 12),
      language: profile.language || 'en',
      currency: profile.currency || 'INR',
      notificationsEnabled: Boolean(profile.notificationsEnabled),
      communicationPrefs: {
        emailMarketing: Boolean(profile.communicationPrefs?.emailMarketing),
        smsOffers: Boolean(profile.communicationPrefs?.smsOffers),
        whatsappOffers: Boolean(profile.communicationPrefs?.whatsappOffers),
        orderUpdates: profile.communicationPrefs?.orderUpdates !== false,
        promoNotifications: profile.communicationPrefs?.promoNotifications !== false,
        newArrivals: profile.communicationPrefs?.newArrivals !== false,
      },
      twoFactorEnabled: Boolean(profile.twoFactorEnabled),
      privacyShowReviews: profile.privacyShowReviews !== false,
      referralCode: refCode.slice(0, 24),
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(ref, {
        email: base.email,
        firstName: base.firstName,
        lastName: base.lastName,
        displayName: base.displayName,
        phone: base.phone,
        altEmail: base.altEmail,
        primaryContact: base.primaryContact,
        dob: base.dob,
        gender: base.gender,
        photoUrl: base.photoUrl,
        address: base.address,
        city: base.city,
        state: base.state,
        pincode: base.pincode,
        language: base.language,
        currency: base.currency,
        notificationsEnabled: base.notificationsEnabled,
        communicationPrefs: base.communicationPrefs,
        twoFactorEnabled: base.twoFactorEnabled,
        privacyShowReviews: base.privacyShowReviews,
        referralCode: base.referralCode,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...base,
        loyaltyPoints: 0,
        status: 'active',
        verifiedByAdmin: false,
        deleteRequested: false,
        lastLoginAt: serverTimestamp(),
        lastLoginDevice: getDeviceLabel(typeof navigator !== 'undefined' ? navigator.userAgent : ''),
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${profile.userId}`);
  }
}

export async function recordUserLoginSession(
  userId: string,
  method: 'google' | 'password' | 'otp'
): Promise<string | null> {
  try {
    const device = getDeviceLabel(typeof navigator !== 'undefined' ? navigator.userAgent : '');
    const userRef = doc(db, 'users', userId);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      await updateDoc(userRef, {
        lastLoginAt: serverTimestamp(),
        lastLoginDevice: device.slice(0, 120),
        updatedAt: serverTimestamp(),
      });
    }
    const res = await addDoc(collection(db, `users/${userId}/sessions`), {
      device: device.slice(0, 120),
      method,
      active: true,
      suspicious: false,
      lastSeenAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    });
    return res.id;
  } catch (error) {
    console.warn('Could not record login session:', error);
    return null;
  }
}

export async function fetchUserSessions(userId: string): Promise<UserSessionRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, `users/${userId}/sessions`), limit(20)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          device: String(data.device || 'Device'),
          method: (data.method === 'google' || data.method === 'otp' ? data.method : 'password') as UserSessionRecord['method'],
          active: data.active !== false,
          suspicious: Boolean(data.suspicious),
          lastSeenAt: toIso(data.lastSeenAt),
          createdAt: toIso(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    console.warn('Could not load sessions:', error);
    return [];
  }
}

export async function deactivateAllUserSessions(userId: string, sessions: UserSessionRecord[]): Promise<void> {
  try {
    for (const s of sessions) {
      if (s.active) {
        await updateDoc(doc(db, `users/${userId}/sessions`, s.id), {
          active: false,
          lastSeenAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${userId}/sessions`);
  }
}

export async function requestAccountDeactivationOrDelete(
  userId: string,
  action: 'deactivate' | 'delete_request'
): Promise<void> {
  const ref = doc(db, 'users', userId);
  try {
    if (action === 'deactivate') {
      await updateDoc(ref, { status: 'deactivated', updatedAt: serverTimestamp() });
    } else {
      await updateDoc(ref, { deleteRequested: true, updatedAt: serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
  }
}

export function subscribeUserProfile(
  userId: string,
  cb: (profile: UserProfile | null) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'users', userId),
    (snap) => {
      if (!snap.exists()) {
        cb(null);
        return;
      }
      cb(mapUserProfile(snap.id, snap.data() as Record<string, unknown>));
    },
    (error) => {
      console.warn('User profile listener error:', error);
    }
  );
}

export async function adminUpdateCustomerAccount(
  userId: string,
  updates: Partial<{
    displayName: string;
    firstName: string;
    lastName: string;
    phone: string;
    altEmail: string;
    dob: string;
    gender: 'female' | 'male' | 'other' | 'prefer_not_to_say' | '';
    address: string;
    city: string;
    state: string;
    pincode: string;
    status: AccountStatus;
    verifiedByAdmin: boolean;
    deleteRequested: boolean;
  }>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', userId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
  }
}

export async function adminAnonymizeCustomer(userId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', userId), {
      displayName: 'Deleted Customer',
      firstName: '',
      lastName: '',
      email: '',
      altEmail: '',
      phone: '',
      dob: '',
      gender: '',
      photoUrl: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
      status: 'deactivated',
      deleteRequested: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
  }
}

/* ---------------- Saved Addresses ---------------- */
export async function fetchUserAddresses(userId: string): Promise<UserAddress[]> {
  try {
    const snap = await getDocs(query(collection(db, `users/${userId}/addresses`), limit(20)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        fullName: String(data.fullName || ''),
        phone: String(data.phone || ''),
        altPhone: typeof data.altPhone === 'string' ? data.altPhone : '',
        houseNo: String(data.houseNo || ''),
        street: String(data.street || ''),
        area: typeof data.area === 'string' ? data.area : '',
        city: String(data.city || ''),
        state: String(data.state || 'Tamil Nadu'),
        country: String(data.country || 'India'),
        pincode: String(data.pincode || ''),
        landmark: typeof data.landmark === 'string' ? data.landmark : '',
        label: data.label === 'office' || data.label === 'other' ? data.label : 'home',
        isDefault: Boolean(data.isDefault),
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    });
  } catch (error) {
    console.warn('Could not load addresses:', error);
    return [];
  }
}

export async function saveUserAddress(
  userId: string,
  addr: Omit<UserAddress, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
  allAddresses?: UserAddress[]
): Promise<string> {
  try {
    if (addr.isDefault && allAddresses) {
      for (const item of allAddresses) {
        if (item.isDefault && item.id !== existingId) {
          await updateDoc(doc(db, `users/${userId}/addresses`, item.id), {
            isDefault: false,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
    const payload = {
      fullName: addr.fullName.trim().slice(0, 100),
      phone: addr.phone.trim().slice(0, 24),
      altPhone: (addr.altPhone || '').trim().slice(0, 24),
      houseNo: addr.houseNo.trim().slice(0, 80),
      street: addr.street.trim().slice(0, 160),
      area: (addr.area || '').trim().slice(0, 100),
      city: addr.city.trim().slice(0, 80),
      state: addr.state.trim().slice(0, 80),
      country: (addr.country || 'India').trim().slice(0, 60),
      pincode: addr.pincode.trim().slice(0, 12),
      landmark: (addr.landmark || '').trim().slice(0, 120),
      label: addr.label,
      isDefault: Boolean(addr.isDefault),
      updatedAt: serverTimestamp(),
    };
    if (existingId) {
      await updateDoc(doc(db, `users/${userId}/addresses`, existingId), payload);
      return existingId;
    }
    const res = await addDoc(collection(db, `users/${userId}/addresses`), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    return res.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${userId}/addresses`);
  }
}

export async function deleteUserAddress(userId: string, addressId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, `users/${userId}/addresses`, addressId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${userId}/addresses/${addressId}`);
  }
}

/* ---------------- User Reviews History ---------------- */
export async function fetchUserReviews(userId: string): Promise<ReviewRecord[]> {
  try {
    const q = query(collection(db, 'reviews'), where('userId', '==', userId), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          productId: String(data.productId),
          userId: String(data.userId),
          userName: String(data.userName || 'Customer'),
          rating: Number(data.rating || 5),
          title: typeof data.title === 'string' ? data.title : '',
          comment: String(data.comment || ''),
          verifiedPurchase: Boolean(data.verifiedPurchase),
          adminReply: typeof data.adminReply === 'string' ? data.adminReply : '',
          approved: data.approved !== false,
          createdAt: toIso(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    console.warn('Could not load user reviews:', error);
    return [];
  }
}

export async function updateOwnReview(
  reviewId: string,
  updates: { rating: number; title?: string; comment: string }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      rating: Math.max(1, Math.min(5, Math.round(updates.rating))),
      title: (updates.title || '').slice(0, 120),
      comment: updates.comment.trim().slice(0, 800),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

export async function deleteReviewById(reviewId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reviews/${reviewId}`);
  }
}

/* ---------------- Gift Cards (Admin-issued, Owner Read) ---------------- */
export async function fetchUserGiftCards(userId: string): Promise<GiftCardRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, `users/${userId}/giftCards`), limit(20)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        code: String(data.code || d.id),
        balance: Number(data.balance || 0),
        initialAmount: Number(data.initialAmount || 0),
        expiresAt: typeof data.expiresAt === 'string' ? data.expiresAt : '',
        active: Boolean(data.active),
      };
    });
  } catch (error) {
    console.warn('Could not load gift cards:', error);
    return [];
  }
}

/* ---------------- Support Tickets ---------------- */
function mapTicket(id: string, data: Record<string, unknown>): SupportTicket {
  return {
    id,
    userId: String(data.userId || ''),
    userName: String(data.userName || 'Customer'),
    userEmail: typeof data.userEmail === 'string' ? data.userEmail : '',
    subject: String(data.subject || ''),
    category: (['order', 'payment', 'return', 'product', 'account', 'other'].includes(String(data.category))
      ? data.category
      : 'other') as SupportTicket['category'],
    orderNumber: typeof data.orderNumber === 'string' ? data.orderNumber : '',
    message: String(data.message || ''),
    status: (['open', 'in_progress', 'resolved'].includes(String(data.status))
      ? data.status
      : 'open') as SupportTicket['status'],
    adminReply: typeof data.adminReply === 'string' ? data.adminReply : '',
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export async function createSupportTicket(
  ticket: Omit<SupportTicket, 'id' | 'status' | 'adminReply' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  try {
    const res = await addDoc(collection(db, 'supportTickets'), {
      userId: ticket.userId,
      userName: ticket.userName.slice(0, 100),
      userEmail: (ticket.userEmail || '').slice(0, 180),
      subject: ticket.subject.trim().slice(0, 140),
      category: ticket.category,
      orderNumber: (ticket.orderNumber || '').trim().slice(0, 40),
      message: ticket.message.trim().slice(0, 1200),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return res.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'supportTickets');
  }
}

export async function fetchUserSupportTickets(userId: string): Promise<SupportTicket[]> {
  try {
    const q = query(collection(db, 'supportTickets'), where('userId', '==', userId), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapTicket(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    console.warn('Could not load support tickets:', error);
    return [];
  }
}

export async function fetchAllSupportTicketsForAdmin(): Promise<SupportTicket[]> {
  try {
    const q = query(collection(db, 'supportTickets'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapTicket(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'supportTickets');
  }
}

export async function updateSupportTicketForAdmin(
  ticketId: string,
  updates: { status: SupportTicket['status']; adminReply: string }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'supportTickets', ticketId), {
      status: updates.status,
      adminReply: updates.adminReply.trim().slice(0, 600),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `supportTickets/${ticketId}`);
  }
}
