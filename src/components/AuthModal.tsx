import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PremiumSelect } from './PremiumSelect';
import { SILK_EASE, SPRING_CRISP, SPRING_SOFT } from './MotionPrimitives';
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  RecaptchaVerifier,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  updateProfile,
  type ConfirmationResult,
} from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { recordUserLoginSession, saveFullUserProfile } from '../lib/accountService';
import { fetchUserProfile } from '../lib/storeService';
import type { InfoPageId } from '../types';
import {
  DEFAULT_COMMUNICATION_PREFS,
  evaluatePasswordStrength,
  getFriendlyAuthError,
  getLockoutRemainingSeconds,
  MAX_LOGIN_ATTEMPTS,
  recordFailedLogin,
  validateEmail,
  validateIndianPhone,
  type LoginThrottleState,
} from '../utils/account';

export type AuthMode = 'login' | 'register' | 'otp' | 'forgot';

interface AuthModalProps {
  open: boolean;
  initialMode?: AuthMode;
  onClose: () => void;
  onSuccess: (message: string) => void;
  onOpenInfoPage: (page: InfoPageId) => void;
}

const THROTTLE_KEY = 'devitex_auth_throttle_v1';
let persistencePromise: Promise<void> | null = null;
function ensureLocalPersistence(): Promise<void> {
  if (!persistencePromise) {
    persistencePromise = setPersistence(auth, browserLocalPersistence).catch(() => {});
  }
  return persistencePromise;
}

function loadThrottle(): LoginThrottleState {
  try {
    const raw = localStorage.getItem(THROTTLE_KEY);
    if (!raw) return { attempts: 0, lockedUntil: 0 };
    return JSON.parse(raw) as LoginThrottleState;
  } catch {
    return { attempts: 0, lockedUntil: 0 };
  }
}

export function AuthModal({
  open,
  initialMode = 'login',
  onClose,
  onSuccess,
  onOpenInfoPage,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);

  // Brute force throttle
  const [throttle, setThrottle] = useState<LoginThrottleState>(loadThrottle);
  const [lockSeconds, setLockSeconds] = useState(0);

  // Registration fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [fullName, setFullName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [showRegPw, setShowRegPw] = useState(false);
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState<'female' | 'male' | 'other' | 'prefer_not_to_say' | ''>('');
  const [avatarPreview, setAvatarPreview] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);

  // OTP Login fields
  const [otpPhone, setOtpPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpTimer, setOtpTimer] = useState(0);
  const confirmRef = useRef<ConfirmationResult | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  // Forgot password fields
  const [forgotEmail, setForgotEmail] = useState('');

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setErrorMsg('');
      setInfoMsg('');
    }
  }, [open, initialMode]);

  useEffect(() => {
    const update = () => setLockSeconds(getLockoutRemainingSeconds(throttle));
    update();
    if (getLockoutRemainingSeconds(throttle) <= 0) return;
    const t = window.setInterval(update, 1000);
    return () => window.clearInterval(t);
  }, [throttle]);

  useEffect(() => {
    if (otpTimer <= 0) return;
    const t = window.setInterval(() => setOtpTimer((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(t);
  }, [otpTimer]);

  const strength = evaluatePasswordStrength(regPassword);

  const persistThrottle = (next: LoginThrottleState) => {
    setThrottle(next);
    try {
      localStorage.setItem(THROTTLE_KEY, JSON.stringify(next));
    } catch {}
  };

  const rejectIfBanned = async (uid: string): Promise<boolean> => {
    const prof = await fetchUserProfile(uid).catch(() => null);
    if (prof?.status === 'blocked') {
      await signOut(auth).catch(() => {});
      setErrorMsg('This account has been banned by DEVITEX Admin. Contact +91 6382655865 for support.');
      return true;
    }
    return false;
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setBusy(true);
    try {
      void ensureLocalPersistence();
      const res = await signInWithPopup(auth, googleProvider);
      const u = res.user;
      persistThrottle({ attempts: 0, lockedUntil: 0 });
      // Route straight to customer storefront immediately without waiting on Firestore round-trips
      onSuccess('Signed in with Google account.');
      onClose();
      void (async () => {
        if (await rejectIfBanned(u.uid)) return;
        const parts = (u.displayName || '').trim().split(/\s+/);
        await Promise.all([
          saveFullUserProfile({
            userId: u.uid,
            email: u.email || '',
            firstName: parts[0] || '',
            lastName: parts.slice(1).join(' '),
            displayName: u.displayName || u.email?.split('@')[0] || 'Customer',
            photoUrl: u.photoURL?.startsWith('https://') ? u.photoURL : '',
            communicationPrefs: DEFAULT_COMMUNICATION_PREFS,
          }).catch(() => {}),
          recordUserLoginSession(u.uid, 'google').catch(() => {}),
        ]);
      })();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      setErrorMsg(getFriendlyAuthError(code));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    const rem = getLockoutRemainingSeconds(throttle);
    if (rem > 0) {
      setErrorMsg(`Too many failed attempts. Please wait ${rem}s before retrying.`);
      return;
    }
    if (!validateEmail(loginEmail)) {
      setErrorMsg('Please enter a valid registered email address.');
      return;
    }
    setBusy(true);
    try {
      void ensureLocalPersistence();
      const cred = await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
      persistThrottle({ attempts: 0, lockedUntil: 0 });
      if (!cred.user.emailVerified) {
        onSuccess('Signed in. Verification reminder shown in your account.');
      } else {
        onSuccess('Welcome back to DEVITEX!');
      }
      onClose();
      void (async () => {
        if (await rejectIfBanned(cred.user.uid)) return;
        await recordUserLoginSession(cred.user.uid, 'password').catch(() => {});
      })();
    } catch (err: unknown) {
      const next = recordFailedLogin(throttle);
      persistThrottle(next);
      const code = (err as { code?: string })?.code || '';
      const attemptsLeft = Math.max(0, MAX_LOGIN_ATTEMPTS - next.attempts);
      const base = getFriendlyAuthError(code);
      setErrorMsg(
        attemptsLeft > 0
          ? `${base} (${attemptsLeft} attempt${attemptsLeft === 1 ? '' : 's'} remaining)`
          : `${base} Account temporarily locked for 60s.`
      );
    } finally {
      setBusy(false);
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 2 * 1024 * 1024) {
      setErrorMsg('Choose a JPG/PNG image under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setAvatarPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    const combinedName = (fullName.trim() || `${firstName.trim()} ${lastName.trim()}`).trim();
    if (!combinedName) {
      setErrorMsg('Please enter your Full Name.');
      return;
    }
    if (!validateEmail(regEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    const phoneCheck = validateIndianPhone(regPhone);
    if (!phoneCheck.valid) {
      setErrorMsg('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!strength.valid) {
      setErrorMsg('Password must be 8+ characters with uppercase, lowercase, and a number.');
      return;
    }
    if (regPassword !== regConfirm) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (!acceptedTerms || !acceptedPrivacy) {
      setErrorMsg('Please accept both Terms & Conditions and Privacy Policy.');
      return;
    }

    setBusy(true);
    try {
      void ensureLocalPersistence();
      const cred = await createUserWithEmailAndPassword(auth, regEmail.trim(), regPassword);
      if (avatarPreview) {
        try {
          localStorage.setItem(`devitex_avatar_${cred.user.uid}`, avatarPreview);
        } catch {}
      }
      onSuccess('Account created! Check your email to verify your address.');
      onClose();
      void (async () => {
        await updateProfile(cred.user, { displayName: combinedName }).catch(() => {});
        await Promise.all([
          sendEmailVerification(cred.user).catch(() => {}),
          saveFullUserProfile({
            userId: cred.user.uid,
            email: regEmail.trim(),
            firstName: firstName.trim() || combinedName.split(' ')[0] || '',
            lastName: lastName.trim() || combinedName.split(' ').slice(1).join(' '),
            displayName: combinedName,
            phone: phoneCheck.normalized,
            dob,
            gender,
            primaryContact: 'email',
            communicationPrefs: DEFAULT_COMMUNICATION_PREFS,
          }).catch(() => {}),
          recordUserLoginSession(cred.user.uid, 'password').catch(() => {}),
        ]);
      })();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      setErrorMsg(getFriendlyAuthError(code));
    } finally {
      setBusy(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    const check = validateIndianPhone(otpPhone);
    if (!check.valid) {
      setErrorMsg('Enter a valid 10-digit Indian mobile number (e.g. 9876543210).');
      return;
    }
    setBusy(true);
    try {
      await setPersistence(auth, browserLocalPersistence);
      if (!recaptchaRef.current) {
        recaptchaRef.current = new RecaptchaVerifier(auth, 'devitex-recaptcha-container', {
          size: 'invisible',
        });
      }
      const confirmation = await signInWithPhoneNumber(auth, check.normalized, recaptchaRef.current);
      confirmRef.current = confirmation;
      setOtpSent(true);
      setOtpTimer(60);
      setInfoMsg(`OTP sent to ${check.normalized}. Expires in 60 seconds.`);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      setErrorMsg(getFriendlyAuthError(code));
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (otpCode.trim().length !== 6) {
      setErrorMsg('Enter the 6-digit OTP code.');
      return;
    }
    if (!confirmRef.current) {
      setErrorMsg('Please request a new OTP first.');
      return;
    }
    setBusy(true);
    try {
      void ensureLocalPersistence();
      const cred = await confirmRef.current.confirm(otpCode.trim());
      onSuccess('Mobile OTP verified! Signed in successfully.');
      onClose();
      void (async () => {
        if (await rejectIfBanned(cred.user.uid)) return;
        await Promise.all([
          saveFullUserProfile({
            userId: cred.user.uid,
            displayName: cred.user.displayName || 'Customer',
            phone: cred.user.phoneNumber || otpPhone,
            primaryContact: 'phone',
            communicationPrefs: DEFAULT_COMMUNICATION_PREFS,
          }).catch(() => {}),
          recordUserLoginSession(cred.user.uid, 'otp').catch(() => {}),
        ]);
      })();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      setErrorMsg(getFriendlyAuthError(code));
    } finally {
      setBusy(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    if (!validateEmail(forgotEmail)) {
      setErrorMsg('Enter your registered email address to receive a password reset link.');
      return;
    }
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, forgotEmail.trim());
      setInfoMsg(
        'Secure password reset link sent! For security, the link expires shortly. Choose a strong password you have not used before.'
      );
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      setErrorMsg(getFriendlyAuthError(code));
    } finally {
      setBusy(false);
    }
  };

  const strengthColor =
    strength.score >= 4
      ? 'bg-emerald-600'
      : strength.score === 3
      ? 'bg-[#6E1020] dark:bg-[#9E2438]'
      : strength.score === 2
      ? 'bg-amber-500'
      : 'bg-rose-500';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="auth-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: SILK_EASE }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020617]/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <motion.div
            key="auth-panel"
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 14 }}
            transition={SPRING_SOFT}
            onClick={(e) => e.stopPropagation()}
            className="no-scrollbar w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] shadow-2xl"
          >
        <div className="sticky top-0 z-10 px-6 py-4 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src="/assets/aistudio/df_logo_rb_5025c004.png" alt="DEVITEX" className="w-7 h-7 object-contain" />
            <h2 id="auth-modal-title" className="font-display text-2xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              {mode === 'login'
                ? 'Customer Sign In'
                : mode === 'register'
                ? 'Create Account'
                : mode === 'otp'
                ? 'Mobile OTP Login'
                : 'Reset Password'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="p-2 rounded-full text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Mode tabs */}
          <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#F1F5F9] dark:bg-[#020617] text-[11px] font-medium">
            {([
              { id: 'login', label: 'Sign In' },
              { id: 'register', label: 'Register' },
              { id: 'otp', label: 'OTP Login' },
              { id: 'forgot', label: 'Forgot' },
            ] as { id: AuthMode; label: string }[]).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id);
                  setErrorMsg('');
                  setInfoMsg('');
                }}
                className={`relative py-2 rounded-md transition-colors cursor-pointer ${
                  mode === tab.id
                    ? 'text-[#6E1020] dark:text-[#DFB15B]'
                    : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                }`}
              >
                {mode === tab.id && (
                  <motion.span
                    layoutId="authModeActivePill"
                    transition={SPRING_CRISP}
                    className="absolute inset-0 rounded-md bg-white dark:bg-[#1E293B] shadow-sm"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Primary Google Sign-In */}
          {(mode === 'login' || mode === 'register') && (
            <div className="space-y-3">
              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleSignIn}
                className="w-full py-2.5 px-4 rounded-full border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#020617] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <span className="w-5 h-5 rounded-full bg-[#6E1020] dark:bg-[#9E2438] text-white dark:text-white text-xs font-bold flex items-center justify-center">
                  G
                </span>
                Continue with Google
              </button>
              <p className="text-[11px] text-[#64748B] text-center flex items-center justify-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Uses secure Google OAuth — we never ask for or store your Google password.
              </p>
              <div className="flex items-center gap-3 text-[11px] text-[#94A3B8]">
                <div className="flex-1 h-px bg-[#E2E8F0] dark:bg-[#1E293B]" />
                <span>or use email</span>
                <div className="flex-1 h-px bg-[#E2E8F0] dark:bg-[#1E293B]" />
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {/* SIGN IN */}
          {mode === 'login' && (
            <form onSubmit={handleEmailLogin} className="space-y-3.5 text-sm">
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-[#334155] dark:text-[#CBD5E1]">Email Address</span>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                  />
                </div>
              </label>

              <label className="block space-y-1 text-xs">
                <span className="font-medium text-[#334155] dark:text-[#CBD5E1]">Password</span>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    type={showLoginPw ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-9 pr-10 py-2.5 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                  />
                  <button
                    type="button"
                    aria-label={showLoginPw ? 'Hide password' : 'Show password'}
                    onClick={() => setShowLoginPw((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#334155] cursor-pointer"
                  >
                    {showLoginPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#475569] dark:text-[#94A3B8]">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Stays signed in until logout
                </span>
                <button
                  type="button"
                  onClick={() => setMode('forgot')}
                  className="text-[#6E1020] dark:text-[#DFB15B] font-medium hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                disabled={busy || lockSeconds > 0}
                className="w-full py-2.5 rounded-lg bg-[#6E1020] dark:bg-[#9E2438] hover:bg-[#520B17] dark:hover:bg-[#B83349] disabled:bg-[#E2E8F0] text-white dark:text-white text-sm font-medium cursor-pointer"
              >
                {lockSeconds > 0 ? `Locked (${lockSeconds}s)` : busy ? 'Signing in…' : 'Sign In'}
              </button>

              <p className="text-[11px] text-[#64748B] text-center">
                Want to log in with your mobile number?{' '}
                <button type="button" onClick={() => setMode('otp')} className="text-[#6E1020] dark:text-[#DFB15B] underline cursor-pointer">
                  Use Mobile OTP Login
                </button>
              </p>
            </form>
          )}

          {/* CREATE ACCOUNT */}
          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  required
                  value={firstName}
                  onChange={(e) => {
                    setFirstName(e.target.value);
                    setFullName(`${e.target.value} ${lastName}`.trim());
                  }}
                  placeholder="First Name *"
                  className="px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                />
                <input
                  value={lastName}
                  onChange={(e) => {
                    setLastName(e.target.value);
                    setFullName(`${firstName} ${e.target.value}`.trim());
                  }}
                  placeholder="Last Name"
                  className="px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                />
              </div>

              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name *"
                className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  required
                  type="tel"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="Mobile Number (+91) *"
                  className="px-3 py-2 font-mono-num text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                />
                <input
                  required
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="Email Address *"
                  className="px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="relative">
                  <input
                    required
                    type={showRegPw ? 'text' : 'password'}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Password *"
                    className="w-full pl-3 pr-9 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                  />
                  <button
                    type="button"
                    aria-label="Toggle password visibility"
                    onClick={() => setShowRegPw((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] cursor-pointer"
                  >
                    {showRegPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <input
                  required
                  type={showRegPw ? 'text' : 'password'}
                  value={regConfirm}
                  onChange={(e) => setRegConfirm(e.target.value)}
                  placeholder="Confirm Password *"
                  className="px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                />
              </div>

              {regPassword && (
                <div className="space-y-1">
                  <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] dark:bg-[#1E293B] overflow-hidden">
                    <div
                      className={`h-full transition-all ${strengthColor}`}
                      style={{ width: `${Math.max(15, (strength.score / 4) * 100)}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-[#64748B]">
                    Strength: <strong>{strength.label}</strong> · Needs 8+ chars, uppercase, lowercase & number.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <label className="space-y-1">
                  <span className="text-[#64748B]">Date of Birth (Optional)</span>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#64748B]">Gender (Optional)</span>
                  <PremiumSelect
                    value={gender}
                    onChange={(val) => setGender(val as typeof gender)}
                    ariaLabel="Gender"
                    fullWidth
                    size="sm"
                    options={[
                      { value: '', label: 'Prefer not to say' },
                      { value: 'female', label: 'Female' },
                      { value: 'male', label: 'Male' },
                      { value: 'other', label: 'Other' },
                    ]}
                  />
                </label>
              </div>

              <label className="flex items-center gap-3 p-2.5 rounded-lg border border-dashed border-[#CBD5E1] dark:border-[#334155] cursor-pointer">
                {avatarPreview ? (
                  <img src={avatarPreview} alt="Preview" className="w-9 h-9 rounded-full object-cover" />
                ) : (
                  <Upload className="w-4 h-4 text-[#94A3B8]" />
                )}
                <span className="text-[#475569] dark:text-[#94A3B8]">
                  {avatarPreview ? 'Change profile photo (optional)' : 'Upload profile photo (optional)'}
                </span>
                <input type="file" accept="image/*" onChange={handleAvatarUpload} className="sr-only" />
              </label>

              <div className="space-y-1.5 pt-1">
                <label className="flex items-center gap-2 text-[#475569] dark:text-[#94A3B8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="accent-[#6E1020]"
                  />
                  <span>
                    I agree to the{' '}
                    <button type="button" onClick={() => onOpenInfoPage('terms')} className="text-[#6E1020] underline cursor-pointer">
                      Terms & Conditions
                    </button>
                  </span>
                </label>
                <label className="flex items-center gap-2 text-[#475569] dark:text-[#94A3B8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedPrivacy}
                    onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                    className="accent-[#6E1020]"
                  />
                  <span>
                    I accept the{' '}
                    <button type="button" onClick={() => onOpenInfoPage('privacy')} className="text-[#6E1020] underline cursor-pointer">
                      Privacy Policy
                    </button>
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-full bg-[#6E1020] dark:bg-[#9E2438] hover:bg-[#520B17] dark:hover:bg-[#B83349] disabled:bg-[#E2E8F0] text-white dark:text-white text-sm font-medium cursor-pointer"
              >
                {busy ? 'Creating Account…' : 'Create Account'}
              </button>
            </form>
          )}

          {/* MOBILE OTP LOGIN */}
          {mode === 'otp' && (
            <div className="space-y-4 text-xs">
              <div id="devitex-recaptcha-container" />
              {!otpSent ? (
                <form onSubmit={handleSendOtp} className="space-y-3">
                  <p className="text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                    Receive a 6-digit SMS verification code on your Indian mobile number via Firebase Phone Authentication.
                  </p>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      required
                      type="tel"
                      value={otpPhone}
                      onChange={(e) => setOtpPhone(e.target.value)}
                      placeholder="10-digit Mobile Number (e.g. 9876543210)"
                      className="w-full pl-9 pr-3 py-2.5 font-mono-num text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 rounded-full bg-[#6E1020] dark:bg-[#9E2438] hover:bg-[#520B17] dark:hover:bg-[#B83349] text-white dark:text-white text-sm font-medium cursor-pointer"
                  >
                    {busy ? 'Sending OTP…' : 'Send Mobile OTP'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-3">
                  <input
                    required
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 6-digit OTP"
                    className="w-full px-3 py-2.5 text-center tracking-[0.4em] font-mono-num text-lg rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                  />
                  <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                    <span>{otpTimer > 0 ? `Resend available in ${otpTimer}s` : 'OTP expired or not received?'}</span>
                    <button
                      type="button"
                      disabled={otpTimer > 0 || busy}
                      onClick={(e) => handleSendOtp(e as unknown as React.FormEvent)}
                      className="text-[#6E1020] dark:text-[#DFB15B] font-medium disabled:opacity-40 cursor-pointer"
                    >
                      Resend OTP
                    </button>
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 rounded-full bg-[#6E1020] dark:bg-[#9E2438] hover:bg-[#520B17] dark:hover:bg-[#B83349] text-white dark:text-white text-sm font-medium cursor-pointer"
                  >
                    {busy ? 'Verifying…' : 'Verify OTP & Sign In'}
                  </button>
                </form>
              )}
              <p className="text-[11px] text-[#64748B]">
                Note: SMS OTP requires the Phone sign-in provider to be enabled in your Firebase Console.
              </p>
            </div>
          )}

          {/* FORGOT PASSWORD */}
          {mode === 'forgot' && (
            <form onSubmit={handleForgotSubmit} className="space-y-3.5 text-xs">
              <div className="flex items-start gap-2.5 text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                <KeyRound className="w-4 h-4 text-[#6E1020] shrink-0 mt-0.5" />
                <p>
                  Enter your registered email address. We will send a secure, time-limited password reset link directly from Firebase Authentication.
                </p>
              </div>
              <input
                required
                type="email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="Registered Email Address"
                className="w-full px-3 py-2.5 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-full bg-[#6E1020] dark:bg-[#9E2438] hover:bg-[#520B17] dark:hover:bg-[#B83349] text-white dark:text-white text-sm font-medium cursor-pointer"
              >
                {busy ? 'Sending Reset Link…' : 'Send Reset Link'}
              </button>
              <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] text-[11px] text-[#64748B] space-y-1">
                <p className="font-semibold text-[#334155] dark:text-[#CBD5E1]">Password Security Rules</p>
                <p>• Minimum 8 characters with uppercase, lowercase, and numbers.</p>
                <p>• Reset links expire automatically for account safety.</p>
                <p>• Avoid reusing previous passwords; revoke old sessions under Security Settings.</p>
              </div>
            </form>
          )}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
