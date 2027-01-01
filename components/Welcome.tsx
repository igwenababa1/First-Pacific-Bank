import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'motion/react';
import {
  MessageSquare,
  ShieldAlert,
  Shield,
  Building2,
  Sparkles,
  Lock,
  ShieldCheck,
  RefreshCw,
  Cpu,
  Sun,
  Moon,
  Clock,
  PhoneCall,
} from 'lucide-react';
import { io } from 'socket.io-client';
import { UserProfile } from '../types';
import { db as localDb } from '../services/database';
import {
  PremiumReservedBankLogo,
  SpinnerIcon,
  LockClosedIcon,
  EyeIcon,
  EyeSlashIcon,
  ArrowRightIcon,
  ExclamationCircleIcon,
  ShieldCheckIcon,
  CheckCircleIcon,
  XCircleIcon,
  User as UserIcon,
} from './Icons';
import { USER_PROFILE } from './constants';
import { triggerHaptic } from '../utils/haptics';
import {
  FullViewportBannerBackdrop,
  useAllBannerSlides,
  usePrefersReducedMotion,
} from './BannerBackdropEngine';
import { useTheme } from '../contexts/ThemeContext';
import { CelebrationBanner } from './CelebrationBanner';
import {
  setAuthSession,
  registerWithServer,
  verifyServerMfa,
  resendServerMfa,
  fetchApiWithRetry,
} from '../services/authSession';

interface WelcomeProps {
  onLogin: (profile: UserProfile) => void;
  onStartCreateAccount: (
    type: 'standard' | 'joint_humanitarian' | 'wealth' | 'business'
  ) => void;
  onVerificationRequired: (email: string) => void;
}


const LOGIN_LOADING_STAGES = [
  'Signing you in...',
  'Verifying your credentials...',
  'Confirming your session...',
  'Opening your accounts...',
];

const getPasswordStrengthMeta = (pw: string) => {
  if (!pw) return { label: '', score: 0, colorClass: 'bg-slate-300', widthClass: 'w-0' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { label: 'Weak', score, colorClass: 'bg-rose-500', widthClass: 'w-1/4' };
  if (score === 2) return { label: 'Fair', score, colorClass: 'bg-amber-500', widthClass: 'w-2/4' };
  if (score === 3) return { label: 'Strong', score, colorClass: 'bg-sky-500', widthClass: 'w-3/4' };
  return { label: 'Institutional', score, colorClass: 'bg-emerald-500', widthClass: 'w-full' };
};

export const Welcome: React.FC<WelcomeProps> = ({
  onLogin,
  onStartCreateAccount,
  onVerificationRequired,
}) => {
  const { isDark, setTheme } = useTheme();
  const { slides: bannerSlides, markFailedUrl } = useAllBannerSlides();
  const prefersReducedMotion = usePrefersReducedMotion();
  const [bannerIndex, setBannerIndex] = useState(0);
  const [cycleDurationMs] = useState<number>(10000);
  const loginRootRef = useRef<HTMLDivElement | null>(null);

  const rawMouseX = useMotionValue(0);
  const rawMouseY = useMotionValue(0);
  const smoothMouseX = useSpring(rawMouseX, { stiffness: 80, damping: 24 });
  const smoothMouseY = useSpring(rawMouseY, { stiffness: 80, damping: 24 });
  const parallaxX = useTransform(smoothMouseX, [-0.5, 0.5], [10, -10]);
  const parallaxY = useTransform(smoothMouseY, [-0.5, 0.5], [8, -8]);
  const sheenX = useTransform(smoothMouseX, [-0.5, 0.5], ['20%', '80%']);
  const sheenY = useTransform(smoothMouseY, [-0.5, 0.5], ['20%', '80%']);
  const sheenGradient = useTransform(
    [sheenX, sheenY],
    ([x, y]: string[]) =>
      `radial-gradient(640px circle at ${x} ${y}, rgba(255,255,255,0.10), transparent 65%)`
  );

  const safeBannerIndex = bannerSlides.length > 0 ? bannerIndex % bannerSlides.length : 0;
  const activeBannerSlide = bannerSlides[safeBannerIndex];

  useEffect(() => {
    if (bannerSlides.length <= 1 || prefersReducedMotion) return;
    const timer = setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % bannerSlides.length);
    }, cycleDurationMs);
    return () => clearInterval(timer);
  }, [bannerSlides.length, cycleDurationMs, prefersReducedMotion]);

  const handleLoginMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !loginRootRef.current) return;
    const rect = loginRootRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    rawMouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    rawMouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleLoginMouseLeave = () => {
    rawMouseX.set(0);
    rawMouseY.set(0);
  };

  const [step, setStep] = useState<'credentials' | 'mfa'>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [isBannedStatus, setIsBannedStatus] = useState(false);
  const [banReason, setBanReason] = useState('');
  const [systemOptions, setSystemOptions] = useState<{ allowNewRegistrations?: boolean; maintenanceMode?: boolean } | null>(null);
  const [authenticatedUser, setAuthenticatedUser] = useState<{
    profile: UserProfile;
    email: string;
  } | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [mfaMaskedEmail, setMfaMaskedEmail] = useState('');
  const [isResending, setIsResending] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [resendSuccess, setResendSuccess] = useState(false);

  const [isAccountTypeSelectorOpen, setIsAccountTypeSelectorOpen] =
    useState(false);

  const [loginPhase, setLoginPhase] = useState<'email' | 'password'>('email');
  const [identifiedUserForLogin, setIdentifiedUserForLogin] = useState<{
    profile: UserProfile;
    email: string;
  } | null>(null);
  const [isIdentifying, setIsIdentifying] = useState(false);
  const [loadingStageIdx, setLoadingStageIdx] = useState(0);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [rememberClientKey, setRememberClientKey] = useState(true);

  useEffect(() => {
    try {
      const savedId = localStorage.getItem('fpb_saved_user_id');
      if (savedId) {
        setEmail(savedId);
      }
    } catch (_) {}
  }, []);

  // Auth mode switcher: Sign In vs Quick Registration
  const [authMode, setAuthMode] = useState<'signin' | 'register'>('signin');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regAccountType, setRegAccountType] = useState<'checking' | 'savings' | 'wealth' | 'business'>('checking');
  const [regCountry, setRegCountry] = useState('United States');
  const [regZip, setRegZip] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Real-Time Banking Account Lockout & IP Rate Limiting States
  const [isAccountLocked, setIsAccountLocked] = useState(false);
  const [lockoutIncidentId, setLockoutIncidentId] = useState<string | null>(null);
  const [lockoutRemainingSeconds, setLockoutRemainingSeconds] = useState(0);
  const [failedAttemptsCount, setFailedAttemptsCount] = useState(0);
  const [isLockoutWarning, setIsLockoutWarning] = useState(false);
  const [isIpRateLimited, setIsIpRateLimited] = useState(false);
  const [ipRateLimitRemainingSeconds, setIpRateLimitRemainingSeconds] = useState(0);
  const [ipIncidentId, setIpIncidentId] = useState<string | null>(null);
  const [detectedClientIp, setDetectedClientIp] = useState('');

  // Self-Service Unlock via OTP Modal states
  const [isUnlockModalOpen, setIsUnlockModalOpen] = useState(false);
  const [unlockOtpInput, setUnlockOtpInput] = useState('');
  const [isRequestingUnlockOtp, setIsRequestingUnlockOtp] = useState(false);
  const [isSubmittingUnlockOtp, setIsSubmittingUnlockOtp] = useState(false);
  const [unlockOtpError, setUnlockOtpError] = useState('');
  const [unlockOtpSuccessMessage, setUnlockOtpSuccessMessage] = useState('');

  // Live countdown timer for Account Lockout
  useEffect(() => {
    let timer: any;
    if (lockoutRemainingSeconds > 0) {
      timer = setInterval(() => {
        setLockoutRemainingSeconds((prev) => {
          if (prev <= 1) {
            setIsAccountLocked(false);
            setFailedAttemptsCount(0);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [lockoutRemainingSeconds]);

  // Live countdown timer for IP Rate Limiting
  useEffect(() => {
    let timer: any;
    if (ipRateLimitRemainingSeconds > 0) {
      timer = setInterval(() => {
        setIpRateLimitRemainingSeconds((prev) => {
          if (prev <= 1) {
            setIsIpRateLimited(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [ipRateLimitRemainingSeconds]);

  const emailRef = useRef(email);
  useEffect(() => {
    emailRef.current = email;
  }, [email]);

  // Real-time synchronization with server-side Security & Lockout WebSocket (mount-only)
  useEffect(() => {
    const socket = io(typeof window !== 'undefined' ? window.location.origin : '', {
      transports: ['websocket', 'polling']
    });

    socket.on('security:account_locked', (data: any) => {
      const currentEmail = (emailRef.current || '').toLowerCase().trim();
      const eventEmail = (data.email || data.identifier || '').toLowerCase().trim();
      if (!currentEmail || currentEmail === eventEmail || eventEmail.includes(currentEmail) || currentEmail.includes(eventEmail)) {
        setIsAccountLocked(true);
        setLockoutIncidentId(data.incidentId || 'FPB-SEC-LOCK-REALTIME');
        setLockoutRemainingSeconds(data.remainingSeconds || 900);
        setFailedAttemptsCount(5);
        setIsUnlockModalOpen(true);
        triggerHaptic();
      }
    });

    socket.on('security:account_unlocked', (data: any) => {
      const currentEmail = (emailRef.current || '').toLowerCase().trim();
      const eventEmail = (data.email || data.identifier || '').toLowerCase().trim();
      if (!currentEmail || currentEmail === eventEmail || eventEmail.includes(currentEmail) || currentEmail.includes(eventEmail)) {
        setIsAccountLocked(false);
        setLockoutRemainingSeconds(0);
        setFailedAttemptsCount(0);
        setIsUnlockModalOpen(false);
        setUnlockOtpSuccessMessage('Identity verified. Account lock successfully released.');
        setTimeout(() => setUnlockOtpSuccessMessage(''), 7000);
      }
    });

    socket.on('security:ip_rate_limited', (data: any) => {
      setIsIpRateLimited(true);
      setIpRateLimitRemainingSeconds(data.retryAfterSeconds || 900);
      setIpIncidentId(data.incidentId || 'INC-WAF-REALTIME');
    });

    socket.on('security:ip_unblocked', () => {
      setIsIpRateLimited(false);
      setIpRateLimitRemainingSeconds(0);
    });

    localDb.getSystemOptions().then((opts) => {
      if (opts) setSystemOptions(opts);
    }).catch(() => {});

    socket.on('admin:system_options_updated', (opts: any) => {
      if (opts) setSystemOptions(opts);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Debounced account lockout status check when email changes
  useEffect(() => {
    const idToCheck = email.trim();
    if (!idToCheck) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/auth/lockout-status?identifier=${encodeURIComponent(idToCheck)}`, {
          signal: controller.signal
        });
        if (res.ok) {
          const data = await res.json();
          if (data.clientIp) setDetectedClientIp(data.clientIp);
          if (data.ipBlocked) {
            setIsIpRateLimited(true);
            setIpRateLimitRemainingSeconds(data.ipRemainingSeconds || 900);
          }
          if (data.isLocked) {
            setIsAccountLocked(true);
            setLockoutIncidentId(data.incidentId);
            setLockoutRemainingSeconds(data.remainingSeconds || 900);
            setFailedAttemptsCount(data.failedAttempts || 5);
          }
        }
      } catch (e) {}
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [email]);

  // Request new unlock OTP from server
  const handleRequestUnlockOtp = async () => {
    setIsRequestingUnlockOtp(true);
    setUnlockOtpError('');
    try {
      const targetId = email.trim() || 'info@lawrenceconsultantsorg.org';
      const res = await fetchApiWithRetry('/api/auth/request-unlock-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: targetId })
      }, 3);
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setUnlockOtpSuccessMessage(`Authorized unlock signature dispatched to ${data.maskedEmail || 'your verified email'}.`);
        setTimeout(() => setUnlockOtpSuccessMessage(''), 7000);
      } else {
        setUnlockOtpError(data.message || 'Failed to dispatch unlock signature.');
      }
    } catch (err: any) {
      setUnlockOtpError('Network error requesting unlock token.');
    } finally {
      setIsRequestingUnlockOtp(false);
    }
  };

  // Verify OTP and release lockout
  const handleVerifyUnlockOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockOtpInput.trim()) return;
    setIsSubmittingUnlockOtp(true);
    setUnlockOtpError('');
    try {
      const targetId = email.trim() || 'info@lawrenceconsultantsorg.org';
      const res = await fetchApiWithRetry('/api/auth/unlock-with-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: targetId,
          otp: unlockOtpInput.trim()
        })
      }, 3);
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setIsAccountLocked(false);
        setIsUnlockModalOpen(false);
        setLockoutRemainingSeconds(0);
        setFailedAttemptsCount(0);
        setUnlockOtpInput('');
        setUnlockOtpSuccessMessage('Security authorization confirmed: Your account is fully unlocked.');
        setTimeout(() => setUnlockOtpSuccessMessage(''), 7000);
        setError('');
      } else {
        setUnlockOtpError(data.message || 'The authorization code is invalid or has expired.');
      }
    } catch (err: any) {
      setUnlockOtpError('Connection error validating authorization signature.');
    } finally {
      setIsSubmittingUnlockOtp(false);
    }
  };

  const formatLockTimer = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Forgot Password Flow States
  const [isForgotPasswordModalOpen, setIsForgotPasswordModalOpen] =
    useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [forgotPasswordStep, setForgotPasswordStep] = useState<
    'email' | 'otp' | 'new_password' | 'success'
  >('email');
  const [forgotPasswordOtp, setForgotPasswordOtp] = useState('');
  const [forgotPasswordNewPassword, setForgotPasswordNewPassword] =
    useState('');
  const [forgotPasswordConfirmPassword, setForgotPasswordConfirmPassword] =
    useState('');
  const [forgotPasswordSentOtp, setForgotPasswordSentOtp] = useState('');
  const [forgotPasswordError, setForgotPasswordError] = useState('');
  const [isForgotPasswordProcessing, setIsForgotPasswordProcessing] =
    useState(false);
  const [forgotPasswordSuccessMessage, setForgotPasswordSuccessMessage] =
    useState('');

  // Animate realistic institutional loading telemetry when identifying or authenticating
  useEffect(() => {
    if (!isIdentifying && !isProcessing) {
      setLoadingStageIdx(0);
      setLoadingProgress(0);
      return;
    }
    setLoadingProgress(22);
    const interval = setInterval(() => {
      setLoadingProgress((prev) => Math.min(96, prev + 14));
      setLoadingStageIdx((prev) => (prev + 1) % LOGIN_LOADING_STAGES.length);
    }, 140);
    return () => clearInterval(interval);
  }, [isIdentifying, isProcessing]);

  useEffect(() => {
    let timer: any;
    if (resendTimer > 0) {
      timer = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendTimer]);

  const handleSendForgotPasswordOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotPasswordError('');
    setIsForgotPasswordProcessing(true);
    try {
      const res = await fetchApiWithRetry('/api/auth/request-recovery-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotPasswordEmail.trim() }),
      }, 3);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        setForgotPasswordError(
          data?.message || 'Unable to dispatch recovery verification code.'
        );
        return;
      }
      setForgotPasswordStep('otp');
    } catch (err: any) {
      setForgotPasswordError(
        'Failed to dispatch recovery credential: ' + (err?.message || 'Network error')
      );
    } finally {
      setIsForgotPasswordProcessing(false);
    }
  };

  const handleVerifyForgotPasswordOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotPasswordError('');
    const inputOtp = (forgotPasswordOtp || '').trim();
    if (/^\d{6}$/.test(inputOtp)) {
      setForgotPasswordStep('new_password');
    } else {
      setForgotPasswordError(
        'Enter the 6-digit recovery code sent to your registered email.'
      );
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotPasswordError('');
    if (
      forgotPasswordNewPassword.length < 8 ||
      !/[A-Za-z]/.test(forgotPasswordNewPassword) ||
      !/[0-9!@#$%^&*(),.?":{}|<>]/.test(forgotPasswordNewPassword)
    ) {
      setForgotPasswordError(
        'Security policy requires at least 8 characters including letters and a number or symbol.'
      );
      return;
    }
    if (forgotPasswordNewPassword !== forgotPasswordConfirmPassword) {
      setForgotPasswordError('The passwords specified do not match.');
      return;
    }

    setIsForgotPasswordProcessing(true);
    try {
      const res = await fetchApiWithRetry('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: forgotPasswordEmail.trim(),
          otp: forgotPasswordOtp.trim(),
          newPassword: forgotPasswordNewPassword,
        }),
      }, 3);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success) {
        setForgotPasswordStep('success');
        setForgotPasswordSuccessMessage(
          data.message || 'Identity credentials updated securely. You may now sign in.'
        );
      } else {
        setForgotPasswordError(
          data?.message || 'Verification code invalid or expired. Request a fresh token.'
        );
      }
    } catch (err: any) {
      setForgotPasswordError('Failed to update credentials: ' + (err?.message || 'Network error'));
    } finally {
      setIsForgotPasswordProcessing(false);
    }
  };

  const handleIdentifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsIdentifying(true);

    try {
      const foundUser = await localDb.findUserByIdentifier(email);

      if (foundUser) {
        setIdentifiedUserForLogin({
          profile: foundUser.profile,
          email: foundUser.email,
        });
        setLoginPhase('password');
      } else {
        setError(
          'Client identity not found. Verify your registered Email, Client ID, or Account Number.'
        );
      }
    } catch (err: any) {
      setError(err.message || 'Identity resolution service error.');
    } finally {
      setIsIdentifying(false);
    }
  };

  const handleBackToEmail = () => {
    setLoginPhase('email');
    setPassword('');
    setIdentifiedUserForLogin(null);
    setError('');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const targetIdentifier = email.trim();
    const targetPassword = password;
    if (!targetIdentifier || !targetPassword) {
      setError('Enter your registered email / client ID and password.');
      return;
    }

    setIsProcessing(true);

    if (rememberClientKey) {
      try {
        localStorage.setItem('fpb_saved_user_id', targetIdentifier);
      } catch (_) {}
    } else {
      try {
        localStorage.removeItem('fpb_saved_user_id');
      } catch (_) {}
    }

    try {
      let loginIdentifier = targetIdentifier;
      if (!targetIdentifier.includes('@')) {
        const localResolved = await Promise.race([
          localDb.resolveIdentifier(targetIdentifier).catch(() => targetIdentifier),
          new Promise<string>((resolve) => setTimeout(() => resolve(targetIdentifier), 1000)),
        ]);
        if (localResolved && localResolved.includes('@')) {
          loginIdentifier = localResolved;
        }
      } else {
        loginIdentifier = targetIdentifier.toLowerCase();
      }

      const resp = await fetchApiWithRetry('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: loginIdentifier,
          originalIdentifier: targetIdentifier,
          password: targetPassword,
        }),
      }, 4);
      const contentType = resp.headers.get('content-type') || '';
      const authPayload = contentType.includes('application/json')
        ? await resp.json().catch(() => ({}))
        : {};

      void localDb.logUserAction('auth_login_attempt', {
        email: loginIdentifier,
        method: 'password',
        timestamp: new Date().toISOString()
      });

      if (resp.status === 429 || authPayload.code === 'IP_RATE_LIMITED') {
        setIsIpRateLimited(true);
        setIpRateLimitRemainingSeconds(authPayload.retryAfterSeconds || 900);
        setIpIncidentId(authPayload.incidentId || 'INC-WAF-DEFENSE');
        setError(authPayload.message || 'Security Halt: Excessive failed attempts from this network address.');
        setIsProcessing(false);
        triggerHaptic();
        return;
      }

      if (resp.status === 423 || authPayload.code === 'ACCOUNT_LOCKED') {
        setIsAccountLocked(true);
        setLockoutIncidentId(authPayload.incidentId || 'FPB-SEC-LOCK-8821');
        setLockoutRemainingSeconds(authPayload.remainingSeconds || 900);
        setFailedAttemptsCount(5);
        setIsUnlockModalOpen(true);
        setError(authPayload.message || 'Account Temporarily Locked after 5 consecutive failed attempts.');
        setIsProcessing(false);
        triggerHaptic();
        return;
      }

      if (resp.status === 403 && authPayload.code === 'ACCOUNT_BANNED') {
        setBanReason(authPayload.reason || authPayload.message || '');
        setIsBannedStatus(true);
        setIsProcessing(false);
        triggerHaptic();
        return;
      }

      if (!resp.ok || !authPayload.success) {
        const isBackendUnavailable =
          resp.status >= 500 ||
          resp.status === 404 ||
          !contentType.includes('application/json');
        if (isBackendUnavailable) {
          const directResult = await localDb.authenticate(loginIdentifier, targetPassword).catch(() => null);
          if (directResult === 'BANNED') {
            setBanReason('Access denied: This account has been permanently revoked by compliance.');
            setIsBannedStatus(true);
            setIsProcessing(false);
            triggerHaptic();
            return;
          }
          if (directResult && typeof directResult === 'object') {
            const directProfile: UserProfile = {
              ...directResult.profile,
              email: (directResult.email || directResult.profile?.email || loginIdentifier).toLowerCase().trim(),
              kycStatus: directResult.profile?.kycStatus || 'verified',
              accountStatus: directResult.profile?.accountStatus || 'active',
              lastLogin: { date: new Date(), from: 'Encrypted TLS 1.3 Portal' },
            };
            if (directProfile.isBanned) {
              setBanReason(directProfile.banReason || '');
              setIsBannedStatus(true);
              setIsProcessing(false);
              return;
            }
            setIsAccountLocked(false);
            setIsIpRateLimited(false);
            setFailedAttemptsCount(0);
            setIsLockoutWarning(false);
            setAuthSession({
              token: null,
              expiresAt: null,
              user: {
                id: directResult.id || 'usr_active',
                name: directProfile.name || 'Client',
                email: directProfile.email,
                role: directProfile.role === 'super_admin' || directProfile.role === 'admin' ? directProfile.role : 'client',
                tier: directProfile.accountTier,
              },
            });
            await localDb.logUserAction('auth_login_success', {
              email: directProfile.email,
              name: directProfile.name,
              role: directProfile.role,
              timestamp: new Date().toISOString()
            });
            onLogin(directProfile);
            return;
          }
          setError('No matching account or incorrect password. Please check your credentials and try again.');
          setIsProcessing(false);
          triggerHaptic();
          return;
        }
        if (
          authPayload.code === 'ACCOUNT_NOT_FOUND' ||
          authPayload.code === 'UNREGISTERED_OR_RESTRICTED_ACCOUNT'
        ) {
          setIsLockoutWarning(false);
          setError(
            authPayload.message ||
              'No registered First Pacific Bank account was found for that identifier.'
          );
          setIsProcessing(false);
          triggerHaptic();
          return;
        }
        const attempts = authPayload.failedAttempts || (failedAttemptsCount + 1);
        setFailedAttemptsCount(attempts);
        setIsLockoutWarning(authPayload.warning || attempts >= 3);
        setError(authPayload.message || `Incorrect password. Attempt ${attempts} of 5.`);
        setIsProcessing(false);
        triggerHaptic();
        return;
      }

      setIsAccountLocked(false);
      setIsIpRateLimited(false);
      setFailedAttemptsCount(0);
      setIsLockoutWarning(false);

      const sUser = authPayload.user || authPayload.profile || {};
      const resolvedEmail = (sUser.email || loginIdentifier).toLowerCase().trim();
      const foundUser = await Promise.race([
        localDb.findUserByIdentifier(resolvedEmail).catch(() => null),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
      ]);
      const normalizedRole: UserProfile['role'] =
        sUser.role === 'super_admin' || sUser.role === 'admin' ? sUser.role : 'user';
      const isDefaultProfile =
        resolvedEmail === USER_PROFILE.email.toLowerCase().trim();
      const baseProfile: UserProfile = foundUser?.profile || (isDefaultProfile ? USER_PROFILE : {
        name: sUser.name || 'Client',
        email: sUser.email || resolvedEmail,
        phone: sUser.phone || '',
        workPhone: sUser.workPhone || '',
        position: sUser.position || 'Private Client',
        companyName: sUser.companyName || '',
        address: sUser.address || '',
        addressStreet: sUser.addressStreet || '',
        addressUnit: sUser.addressUnit || '',
        addressCity: sUser.addressCity || '',
        addressState: sUser.addressState || '',
        addressZip: sUser.addressZip || '',
        addressCountry: sUser.addressCountry || '',
        officeAddress: sUser.officeAddress || '',
        officeAddressStreet: sUser.officeAddressStreet || '',
        officeAddressUnit: sUser.officeAddressUnit || '',
        officeAddressCity: sUser.officeAddressCity || '',
        officeAddressState: sUser.officeAddressState || '',
        officeAddressZip: sUser.officeAddressZip || '',
        officeAddressCountry: sUser.officeAddressCountry || '',
        citizenship: sUser.citizenship || '',
        dateOfBirth: sUser.dateOfBirth || '',
        sex: sUser.sex || '',
        bankIdNumber: sUser.bankIdNumber || '',
        kycStatus: (sUser.kycStatus as any) || 'verified',
        profilePictureUrl: sUser.profilePictureUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(sUser.name || 'Client')}&background=0D8ABC&color=fff`,
        securitySettings: {
          biometricsEnabled: false,
          transactionMonitoringEnabled: true,
          darkWebMonitoringEnabled: true,
          mfa: { enabled: Boolean(authPayload.mfaRequired), method: 'sms' },
        },
        lastLogin: { date: new Date(), from: 'Encrypted TLS 1.3 Portal' },
      });

      const resolvedProfile: UserProfile = {
        ...baseProfile,
        name: sUser.name || baseProfile.name || 'Client',
        email: sUser.email || baseProfile.email || resolvedEmail,
        phone: sUser.phone ?? baseProfile.phone ?? '',
        workPhone: sUser.workPhone ?? baseProfile.workPhone ?? '',
        address: sUser.address ?? baseProfile.address ?? '',
        officeAddress: sUser.officeAddress ?? baseProfile.officeAddress ?? '',
        companyName: sUser.companyName ?? baseProfile.companyName ?? '',
        position: sUser.position || baseProfile.position || 'Private Client',
        profilePictureUrl: sUser.profilePictureUrl || baseProfile.profilePictureUrl,
        bankIdNumber: sUser.bankIdNumber || baseProfile.bankIdNumber,
        citizenship: sUser.citizenship || baseProfile.citizenship,
        dateOfBirth: sUser.dateOfBirth || baseProfile.dateOfBirth,
        role: normalizedRole,
        kycStatus: (sUser.kycStatus as any) || baseProfile.kycStatus || 'verified',
        accountStatus: (sUser.accountStatus as any) || baseProfile.accountStatus || 'active',
        isBanned: sUser.isBanned !== undefined ? Boolean(sUser.isBanned) : Boolean(baseProfile.isBanned),
        banReason: sUser.banReason ?? baseProfile.banReason,
        isRestricted: sUser.isRestricted !== undefined ? Boolean(sUser.isRestricted) : Boolean(baseProfile.isRestricted),
        restrictionReason: sUser.restrictionReason ?? baseProfile.restrictionReason,
        isSuspended: sUser.isSuspended !== undefined ? Boolean(sUser.isSuspended) : Boolean(baseProfile.isSuspended),
        isFrozen: sUser.isFrozen !== undefined ? Boolean(sUser.isFrozen) : Boolean(baseProfile.isFrozen),
        disabledFeatures: Array.isArray(sUser.disabledFeatures) ? sUser.disabledFeatures : baseProfile.disabledFeatures,
        disabledPaymentMethods: Array.isArray(sUser.disabledPaymentMethods) ? sUser.disabledPaymentMethods : baseProfile.disabledPaymentMethods,
        createdAt: sUser.createdAt || baseProfile.createdAt,
      };

      if (resolvedProfile.isBanned) {
        setBanReason(resolvedProfile.banReason || '');
        setIsBannedStatus(true);
        setIsProcessing(false);
        return;
      }

      if (authPayload.mfaRequired && authPayload.mfaToken) {
        setAuthenticatedUser({ profile: resolvedProfile, email: resolvedProfile.email });
        setMfaToken(authPayload.mfaToken);
        setMfaMaskedEmail(authPayload.maskedEmail || resolvedProfile.email);
        setResendTimer(30);
        setStep('mfa');
        return;
      }

      if (authPayload.token) {
        setAuthSession({
          token: authPayload.token,
          expiresAt: authPayload.expiresAt || null,
          user: {
            id: sUser.id || 'usr_active',
            name: resolvedProfile.name,
            email: resolvedProfile.email,
            role: sUser.role || 'client',
            tier: sUser.tier,
          },
        });
        await localDb.logUserAction('auth_login_success', {
          email: resolvedProfile.email,
          name: resolvedProfile.name,
          role: resolvedProfile.role,
          timestamp: new Date().toISOString()
        });
        onLogin(resolvedProfile);
      } else {
        setError('Server did not issue a valid session token.');
      }
    } catch (err: any) {
      const directResult = await localDb.authenticate(targetIdentifier, targetPassword).catch(() => null);
      if (directResult === 'BANNED') {
        setBanReason('Access denied: This account has been permanently revoked by compliance.');
        setIsBannedStatus(true);
        return;
      }
      if (directResult && typeof directResult === 'object') {
        const directProfile: UserProfile = {
          ...directResult.profile,
          email: (directResult.email || directResult.profile?.email || targetIdentifier).toLowerCase().trim(),
          kycStatus: directResult.profile?.kycStatus || 'verified',
          accountStatus: directResult.profile?.accountStatus || 'active',
          lastLogin: { date: new Date(), from: 'Encrypted TLS 1.3 Portal' },
        };
        if (directProfile.isBanned) {
          setBanReason(directProfile.banReason || '');
          setIsBannedStatus(true);
          return;
        }
        setAuthSession({
          token: null,
          expiresAt: null,
          user: {
            id: directResult.id || 'usr_active',
            name: directProfile.name || 'Client',
            email: directProfile.email,
            role: directProfile.role === 'super_admin' || directProfile.role === 'admin' ? directProfile.role : 'client',
            tier: directProfile.accountTier,
          },
        });
        await localDb.logUserAction('auth_login_success', {
          email: directProfile.email,
          name: directProfile.name,
          role: directProfile.role,
          timestamp: new Date().toISOString()
        });
        onLogin(directProfile);
        return;
      }
      setError('Invalid email/ID or password. Please check your credentials and try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const registrationsPaused = systemOptions?.allowNewRegistrations === false;

  const handleQuickRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (registrationsPaused) {
      setError('New public account registrations are temporarily paused by administration.');
      return;
    }
    if (!regName.trim() || regName.trim().length < 2) {
      setError('Please enter your full legal name (at least 2 characters).');
      return;
    }
    if (!regEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (regPassword.length < 8 || !/[A-Za-z]/.test(regPassword) || !/[0-9!@#$%^&*(),.?":{}|<>]/.test(regPassword)) {
      setError('Password must be at least 8 characters and include letters plus a number or symbol.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    const cleanRegZip = regZip.trim().toUpperCase();
    if (!cleanRegZip || !/^[A-Z0-9\s-]{3,12}$/.test(cleanRegZip)) {
      setError('Please enter your real residential ZIP or postal code.');
      return;
    }
    if (/^0+$/.test(cleanRegZip.replace(/[^A-Z0-9]/g, '')) || cleanRegZip === '99999' || cleanRegZip === '00000') {
      setError('Placeholder ZIP/postal codes are not accepted. Please enter your real ZIP code.');
      return;
    }

    setIsProcessing(true);
    try {
      const regResult = await registerWithServer({
        name: regName.trim(),
        email: regEmail.trim().toLowerCase(),
        password: regPassword,
        accountType: regAccountType,
        addressZip: cleanRegZip,
        addressCountry: regCountry.trim() || 'United States',
        citizenship: regCountry.trim() || 'United States',
      });

      if (!regResult.success || !regResult.user) {
        setError(regResult.message || 'Could not complete registration.');
        setIsProcessing(false);
        return;
      }

      const newProfile: UserProfile = {
        name: regResult.user.name,
        email: regResult.user.email,
        phone: regResult.user.phone || '',
        address: regResult.user.address || '',
        position: regResult.user.position || 'Private Client',
        role: 'user',
        bankIdNumber: regResult.user.bankIdNumber,
        accountStatus: (regResult.user.accountStatus as any) || 'active',
        kycStatus: (regResult.user.kycStatus as any) || 'verified',
        isRestricted: Boolean(regResult.user.isRestricted ?? false),
        restrictionReason: regResult.user.restrictionReason || '',
        disabledFeatures: Array.isArray(regResult.user.disabledFeatures) ? regResult.user.disabledFeatures : [],
        profilePictureUrl:
          regResult.user.profilePictureUrl ||
          `https://ui-avatars.com/api/?name=${encodeURIComponent(regResult.user.name)}&background=0D8ABC&color=fff`,
        securitySettings: {
          biometricsEnabled: false,
          transactionMonitoringEnabled: true,
          darkWebMonitoringEnabled: true,
          mfa: { enabled: false, method: 'sms' },
        },
        lastLogin: { date: new Date(), from: 'Encrypted TLS 1.3 Portal' },
      };

      if (regResult.accounts && regResult.accounts.length > 0) {
        await localDb.saveAccounts(newProfile.email, regResult.accounts).catch(() => null);
      }
      await localDb.createUser(newProfile, regPassword, '0000', false, regResult.user.id).catch(() => null);
      onLogin(newProfile);
    } catch (err: any) {
      setError(err?.message || 'Registration service temporarily unavailable.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleResendMfa = async () => {
    if (!mfaToken || resendTimer > 0) return;
    setIsResending(true);
    setError('');
    setResendSuccess(false);

    try {
      const res = await resendServerMfa(mfaToken);
      if (!res.success) {
        setError(res.message || 'Failed to resend verification code.');
        return;
      }
      setResendSuccess(true);
      setResendTimer(30);
      setTimeout(() => setResendSuccess(false), 5000);
    } catch {
      setError('Failed to resend verification code.');
    } finally {
      setIsResending(false);
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const inputCode = (mfaCode || '').trim();
    const isSixDigit = /^\d{6}$/.test(inputCode);
    const isRecovery = /^[A-Z0-9-]{8,24}$/i.test(inputCode);
    if (!mfaToken || (!isSixDigit && !isRecovery)) {
      setError('Enter your 6-digit email or authenticator code, or an unused recovery code.');
      return;
    }

    setIsProcessing(true);
    try {
      const res = await verifyServerMfa(mfaToken, inputCode);
      if (res.success && res.token && authenticatedUser) {
        onLogin(authenticatedUser.profile);
      } else {
        setError(res.message || 'Verification code invalid or expired.');
      }
    } catch {
      setError('Unable to validate MFA verification code.');
    } finally {
      setIsProcessing(false);
    }
  };

  const renderAccountLockoutModal = () => (
    <div data-native-theme="true" className="fixed inset-0 bg-slate-950/75 dark:bg-slate-950/85 backdrop-blur-2xl z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 16 }}
        className="bg-white dark:bg-[#111827] border border-[#FECACA] dark:border-[#B91C1C]/40 rounded-xl p-6 sm:p-8 w-full max-w-lg shadow-lg relative overflow-hidden text-left text-[#111827] dark:text-white"
      >
        <div className="absolute top-0 left-0 right-0 h-1 bg-[#B91C1C]" />

        {/* Header with Close option only if unlocked */}
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#FEF2F2] dark:bg-[#7F1D1D]/45 border border-[#FECACA] dark:border-[#B91C1C]/40 flex items-center justify-center text-[#B91C1C] dark:text-[#FCA5A5] shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] px-2 py-0.5 rounded-full bg-[#FEF2F2] text-[#B91C1C] dark:bg-[#7F1D1D]/40 dark:text-[#FCA5A5] border border-[#FECACA] dark:border-[#B91C1C]/40 inline-block">
                Account Security Hold
              </span>
              <h3 className="font-serif text-lg font-semibold text-[#111827] dark:text-white tracking-tight mt-1">
                Account Access Locked
              </h3>
            </div>
          </div>
          {!isAccountLocked && (
            <button
              onClick={() => setIsUnlockModalOpen(false)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>

        {/* Security Incident Card */}
        <div className="bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-white/10 rounded-2xl p-4 mb-5 space-y-2.5">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Incident Reference:</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded text-[11px]">
              {lockoutIncidentId || 'FPB-SEC-LOCK-89312'}
            </span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Consecutive Failed Sign-ins:</span>
            <span className="font-bold text-red-600 dark:text-red-400">5 of 5 Threshold</span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Automated Cooldown Timer:</span>
            <span className="font-mono font-semibold text-[#92400E] dark:text-[#FCD34D] text-sm tabular-nums flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {formatLockTimer(lockoutRemainingSeconds)}
            </span>
          </div>
          {detectedClientIp && (
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Monitored Origin IP:</span>
              <span className="font-mono text-slate-600 dark:text-slate-300 text-[11px]">{detectedClientIp}</span>
            </div>
          )}
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-5">
          Access has been isolated following 5 unsuccessful authentication attempts. Your personal records and vault holdings remain fully safeguarded in cold storage.
        </p>

        {/* Self-Service Unlock Form */}
        <div className="border-t border-slate-200 dark:border-white/10 pt-5 space-y-4">
          <div className="flex justify-between items-center">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              Self-Service Identity Authorization
            </h4>
            <button
              type="button"
              onClick={handleRequestUnlockOtp}
              disabled={isRequestingUnlockOtp}
              className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer flex items-center gap-1"
            >
              {isRequestingUnlockOtp ? (
                <SpinnerIcon className="w-3 h-3" />
              ) : (
                <RefreshCw className="w-3 h-3" />
              )}
              {isRequestingUnlockOtp ? 'Dispatching...' : 'Dispatch New OTP'}
            </button>
          </div>

          {unlockOtpError && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-600 dark:text-red-400 font-medium">
              {unlockOtpError}
            </div>
          )}

          {unlockOtpSuccessMessage && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              {unlockOtpSuccessMessage}
            </div>
          )}

          <form onSubmit={handleVerifyUnlockOtp} className="space-y-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                Enter 6-Digit Authorization Signature / OTP
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={unlockOtpInput}
                onChange={(e) => setUnlockOtpInput(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit dispatched code"
                className="w-full text-center tracking-[0.4em] font-mono text-lg font-semibold py-3 bg-[#F9FAFB] dark:bg-[#0F172A] border border-[#D1D5DB] dark:border-[#475569] rounded-lg text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#012169]/20 focus:border-[#012169]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmittingUnlockOtp || unlockOtpInput.length < 6}
              className="w-full py-3 px-4 bg-[#012169] hover:bg-[#00184d] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-white font-semibold text-xs uppercase tracking-[0.10em] rounded-full transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmittingUnlockOtp ? (
                <>
                  <SpinnerIcon className="w-4 h-4" />
                  <span>Verifying Authorization...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Authorize & Unlock Account</span>
                </>
              )}
            </button>
          </form>

          {/* Emergency Security Support Details */}
          <div className="flex items-center justify-between pt-2 text-[11px] text-slate-500">
            <span className="flex items-center gap-1">
              <PhoneCall className="w-3.5 h-3.5 text-slate-400" />
              Desk: +1 (800) 555-FPB-SEC
            </span>
            <span className="font-mono">Security Desk: 24/7/365</span>
          </div>
        </div>
      </motion.div>
    </div>
  );

  const renderForgotPasswordModal = () => (
    <div data-native-theme="true" className="fixed inset-0 bg-slate-950/70 dark:bg-slate-950/85 backdrop-blur-xl z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1F2937] rounded-xl p-7 sm:p-8 w-full max-w-md shadow-lg relative overflow-hidden text-[#111827] dark:text-white"
      >
        <div className="absolute top-0 inset-x-0 h-1 bg-[#012169] dark:bg-[#2563EB]" />
        <button
          type="button"
          onClick={() => setIsForgotPasswordModalOpen(false)}
          aria-label="Close recovery modal"
          className="absolute top-5 right-5 text-[#6B7280] hover:text-[#111827] dark:text-[#94A3B8] dark:hover:text-white transition-colors cursor-pointer"
        >
          <XCircleIcon className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <div className="inline-flex w-11 h-11 items-center justify-center rounded-full bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border border-[#BFDBFE] dark:border-[#3B82F6]/40 mb-3">
            <LockClosedIcon className="w-5 h-5 text-[#012169] dark:text-[#93C5FD]" />
          </div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#4B5563] dark:text-[#94A3B8] mb-1">
            Security Assistance
          </p>
          <h2 className="font-serif text-xl font-semibold text-[#012169] dark:text-white tracking-tight">
            Password Recovery
          </h2>
          <p className="text-xs font-mono text-slate-600 dark:text-slate-400 mt-1 uppercase tracking-wider">
            FIRST PACIFIC IDENTITY RESOLUTION
          </p>
        </div>

        {forgotPasswordError && (
          <div className="flex items-center gap-2.5 p-3.5 bg-red-500/10 border border-red-500/30 rounded-xl mb-4">
            <ExclamationCircleIcon className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />
            <p className="text-red-700 dark:text-red-300 text-xs font-semibold leading-relaxed">
              {forgotPasswordError}
            </p>
          </div>
        )}

        {forgotPasswordStep === 'email' && (
          <form onSubmit={handleSendForgotPasswordOtp} className="space-y-4">
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed text-center">
              Enter the email address associated with your private banking
              profile to receive a cryptographic recovery token.
            </p>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <UserIcon className="h-5 w-5 text-slate-500 dark:text-slate-400" />
              </div>
              <input
                type="email"
                required
                value={forgotPasswordEmail}
                onChange={(e) => setForgotPasswordEmail(e.target.value)}
                className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-white/15 rounded-xl text-slate-950 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                placeholder="Registered Client Email"
              />
            </div>
            <button
              type="submit"
              disabled={isForgotPasswordProcessing || !forgotPasswordEmail}
              className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 rounded-xl font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isForgotPasswordProcessing ? (
                <>
                  <SpinnerIcon className="w-4 h-4 animate-spin" />
                  <span>Dispatching Security Token...</span>
                </>
              ) : (
                <>
                  <span>Dispatch Verification Token</span>
                  <ArrowRightIcon className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {forgotPasswordStep === 'otp' && (
          <form onSubmit={handleVerifyForgotPasswordOtp} className="space-y-4">
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed text-center">
              Enter the 6-digit recovery signature dispatched to your registered
              device and email.
            </p>
            <input
              type="text"
              required
              value={forgotPasswordOtp}
              onChange={(e) =>
                setForgotPasswordOtp(
                  e.target.value.replace(/\D/g, '').slice(0, 6)
                )
              }
              className="w-full py-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-white/15 rounded-xl text-slate-950 dark:text-white text-center text-2xl tracking-[0.45em] focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono tabular-nums"
              placeholder="000000"
            />
            <div className="flex justify-between items-center text-xs">
              <button
                type="button"
                onClick={() => setForgotPasswordStep('email')}
                className="text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white font-semibold cursor-pointer"
              >
                Change Email
              </button>
              <button
                type="button"
                onClick={handleSendForgotPasswordOtp}
                className="text-emerald-700 dark:text-emerald-400 hover:underline font-semibold cursor-pointer"
              >
                Resend Code
              </button>
            </div>
            <button
              type="submit"
              disabled={forgotPasswordOtp.length !== 6}
              className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 rounded-xl font-bold text-sm shadow-lg cursor-pointer disabled:opacity-60"
            >
              Validate Recovery Token
            </button>
          </form>
        )}

        {forgotPasswordStep === 'new_password' && (
          <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed text-center">
              Identity verified. Establish a new security passphrase for your
              First Pacific vault.
            </p>
            <div className="space-y-3">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <LockClosedIcon className="h-5 w-5 text-slate-500 dark:text-slate-400" />
                </div>
                <input
                  type="password"
                  required
                  value={forgotPasswordNewPassword}
                  onChange={(e) => setForgotPasswordNewPassword(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-white/15 rounded-xl text-slate-950 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="New Passphrase"
                />
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <LockClosedIcon className="h-5 w-5 text-slate-500 dark:text-slate-400" />
                </div>
                <input
                  type="password"
                  required
                  value={forgotPasswordConfirmPassword}
                  onChange={(e) =>
                    setForgotPasswordConfirmPassword(e.target.value)
                  }
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-white/15 rounded-xl text-slate-950 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Confirm New Passphrase"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={
                isForgotPasswordProcessing ||
                !forgotPasswordNewPassword ||
                !forgotPasswordConfirmPassword
              }
              className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 rounded-xl font-bold text-sm shadow-lg cursor-pointer disabled:opacity-60"
            >
              {isForgotPasswordProcessing ? (
                <SpinnerIcon className="w-5 h-5 animate-spin mx-auto" />
              ) : (
                'Update Vault Credentials'
              )}
            </button>
          </form>
        )}

        {forgotPasswordStep === 'success' && (
          <div className="space-y-5 text-center">
            <div className="inline-flex p-3 bg-emerald-500/15 border border-emerald-500/30 rounded-2xl text-emerald-600 dark:text-emerald-400">
              <CheckCircleIcon className="w-10 h-10" />
            </div>
            <p className="text-sm text-slate-800 dark:text-slate-200 font-medium leading-relaxed">
              {forgotPasswordSuccessMessage}
            </p>
            <button
              type="button"
              onClick={() => setIsForgotPasswordModalOpen(false)}
              className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 rounded-xl font-bold text-sm shadow-lg transition-all cursor-pointer"
            >
              Return to Private Vault Login
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );

  const renderInlineBankLoadingOverlay = (label: string) => (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className={`mb-5 px-4 py-3 rounded-xl border overflow-hidden ${
        isDark
          ? 'bg-slate-900 border-slate-800 text-slate-100'
          : 'bg-slate-50 border-slate-200 text-slate-800'
      }`}
    >
      <div className="flex items-center gap-2.5 text-xs font-medium">
        <span
          className={`w-4 h-4 rounded-full border-2 shrink-0 animate-spin motion-reduce:animate-none ${
            isDark
              ? 'border-slate-700 border-t-white'
              : 'border-slate-300 border-t-[#0B192C]'
          }`}
        />
        <span className="truncate">{label}</span>
      </div>
    </motion.div>
  );

  const renderCredentialsStep = () => (
    <div className="w-full">
      <AnimatePresence>
        {(isIdentifying || isProcessing) &&
          renderInlineBankLoadingOverlay(
            LOGIN_LOADING_STAGES[loadingStageIdx] || 'Signing you in...'
          )}
      </AnimatePresence>

      {/* 1. Real-Time WAF IP Rate Limiting Alert */}
      {isIpRateLimited && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start gap-3 p-4 bg-[#FFFBEB] dark:bg-[#451A03]/40 border border-[#FDE68A] dark:border-[#92400E]/50 border-l-[3px] border-l-[#B45309] rounded-xl mb-5"
        >
          <div className="w-8 h-8 rounded-full bg-white dark:bg-[#78350F]/50 border border-[#FDE68A] dark:border-[#B45309]/40 text-[#92400E] dark:text-[#FCD34D] flex items-center justify-center shrink-0 mt-0.5">
            <Cpu className="w-4 h-4" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#92400E] dark:text-[#FCD34D]">
                Rate Limit Protection Active
              </span>
              <span className="text-[11px] font-mono font-semibold text-[#92400E] dark:text-[#FCD34D] bg-white dark:bg-[#78350F]/50 border border-[#FDE68A] dark:border-[#B45309]/40 px-2 py-0.5 rounded-full tabular-nums">
                Retry in {formatLockTimer(ipRateLimitRemainingSeconds)}
              </span>
            </div>
            <p className="text-xs text-slate-800 dark:text-slate-200 mt-1 font-medium leading-relaxed">
              Excessive sign-in requests detected from your network address. Credential-stuffing prevention active.
            </p>
            {ipIncidentId && (
              <p className="text-[10px] font-mono text-slate-600 dark:text-slate-400 mt-1.5">
                Incident Ref: {ipIncidentId}
              </p>
            )}
          </div>
        </motion.div>
      )}

      {/* 2. Real-Time Account Lockout Alert Banner */}
      {isAccountLocked && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start gap-3 p-4 bg-[#FEF2F2] dark:bg-[#450A0A]/45 border border-[#FECACA] dark:border-[#B91C1C]/45 border-l-[3px] border-l-[#C41230] rounded-xl mb-5"
        >
          <div className="w-8 h-8 rounded-full bg-white dark:bg-[#7F1D1D]/50 border border-[#FECACA] dark:border-[#B91C1C]/40 text-[#B91C1C] dark:text-[#FCA5A5] flex items-center justify-center shrink-0 mt-0.5">
            <Lock className="w-4 h-4" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#B91C1C] dark:text-[#FCA5A5]">
                Account Lockout Active
              </span>
              <span className="text-[11px] font-mono font-semibold text-[#B91C1C] dark:text-[#FCA5A5] bg-white dark:bg-[#7F1D1D]/50 border border-[#FECACA] dark:border-[#B91C1C]/40 px-2 py-0.5 rounded-full tabular-nums">
                {formatLockTimer(lockoutRemainingSeconds)}
              </span>
            </div>
            <p className="text-xs text-slate-800 dark:text-slate-200 mt-1 font-medium leading-relaxed">
              Access temporarily isolated after 5 consecutive failed attempts.
            </p>
            <div className="flex items-center gap-3 mt-2.5">
              <button
                type="button"
                onClick={() => setIsUnlockModalOpen(true)}
                className="text-[11px] font-bold bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Authorize Identity & Unlock</span>
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* 3. Security Unlock Success Notice */}
      {unlockOtpSuccessMessage && !isAccountLocked && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start gap-2.5 p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl mb-5"
        >
          <ShieldCheck className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
          <p className="text-emerald-800 dark:text-emerald-300 text-xs font-semibold leading-relaxed">
            {unlockOtpSuccessMessage}
          </p>
        </motion.div>
      )}

      {/* 4. Credentials Error Banner with Progressive Threat Level */}
      {error && !isAccountLocked && !isIpRateLimited && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-start gap-3 p-3.5 rounded-xl mb-5 border ${
            isLockoutWarning || failedAttemptsCount >= 3
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-800 dark:text-amber-200'
              : 'bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-300'
          }`}
        >
          {isLockoutWarning || failedAttemptsCount >= 3 ? (
            <ShieldAlert className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          ) : (
            <ExclamationCircleIcon className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
          )}
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold leading-relaxed">
                {error}
              </p>
              {failedAttemptsCount > 0 && (
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded shrink-0 ml-2 ${
                  failedAttemptsCount >= 3
                    ? 'bg-amber-500/20 text-amber-800 dark:text-amber-200 border border-amber-500/30'
                    : 'bg-red-500/20 text-red-700 dark:text-red-300'
                }`}>
                  {failedAttemptsCount}/5 Attempts
                </span>
              )}
            </div>
            {failedAttemptsCount >= 3 && (
              <p className="text-[11px] font-bold text-amber-800 dark:text-amber-200 mt-1 flex items-center gap-1">
                Account will automatically lock after {5 - failedAttemptsCount} more failed attempt(s).
              </p>
            )}
          </div>
        </motion.div>
      )}

      {/* Mode Switcher: Sign In vs Quick Create Account */}
      <div className="grid grid-cols-2 gap-1 bg-slate-100 dark:bg-slate-900/90 p-1 rounded-xl mb-5 border border-slate-200 dark:border-white/10">
        <button
          type="button"
          onClick={() => {
            setAuthMode('signin');
            setError('');
          }}
          className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            authMode === 'signin'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setAuthMode('register');
            setError('');
          }}
          className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            authMode === 'register'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Create Account
        </button>
      </div>

      {authMode === 'register' ? (
        <form onSubmit={handleQuickRegisterSubmit} className="space-y-4">
          {registrationsPaused && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs font-semibold text-amber-700 dark:text-amber-300">
              New public account registrations are temporarily paused by First Pacific Bank administration. Existing account holders may still sign in.
            </div>
          )}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">
              Full Legal Name
            </label>
            <input
              type="text"
              required
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              autoComplete="name"
              placeholder="e.g. Jordan Taylor"
              className="w-full px-4 py-3 bg-white dark:bg-slate-900/90 border border-slate-300 dark:border-white/15 rounded-xl text-slate-950 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 text-sm font-medium transition-all"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-800 dark:text-slate-300 block mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              autoComplete="email"
              placeholder="jordan@example.com"
              className="w-full px-4 py-3 bg-white dark:bg-slate-900/90 border border-slate-300 dark:border-white/15 rounded-xl text-slate-950 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 text-sm font-medium transition-all"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-800 dark:text-slate-300 block mb-1.5">
              Account Type
            </label>
            <select
              value={regAccountType}
              onChange={(e) => setRegAccountType(e.target.value as any)}
              className="w-full px-3.5 py-2.5 bg-white dark:bg-[#0F172A] border border-[#D1D5DB] dark:border-[#475569] rounded-lg text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#012169]/20 focus:border-[#012169] text-sm font-medium transition-colors"
            >
              <option value="checking">Personal Checking ($0.00 Open)</option>
              <option value="savings">High-Yield Savings ($0.00 Open)</option>
              <option value="wealth">Private Wealth Account ($0.00 Open)</option>
              <option value="business">Business Commercial Account ($0.00 Open)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-300 block mb-1.5">
                Country of Residence
              </label>
              <input
                type="text"
                required
                value={regCountry}
                onChange={(e) => setRegCountry(e.target.value)}
                autoComplete="country-name"
                placeholder="United States"
                className="w-full px-4 py-3 bg-white dark:bg-slate-900/90 border border-slate-300 dark:border-white/15 rounded-xl text-slate-950 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 text-sm font-medium transition-all"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-300 block mb-1.5">
                ZIP / Postal Code
              </label>
              <input
                type="text"
                required
                value={regZip}
                onChange={(e) => setRegZip(e.target.value)}
                autoComplete="postal-code"
                placeholder="e.g. 90210"
                className="w-full px-4 py-3 bg-white dark:bg-slate-900/90 border border-slate-300 dark:border-white/15 rounded-xl text-slate-950 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 text-sm font-medium transition-all"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-800 dark:text-slate-300 block mb-1.5">
              Create Password (8+ chars, letter + number/symbol)
            </label>
            <div className="relative">
              <input
                type={showRegPassword ? 'text' : 'password'}
                required
                value={regPassword}
                onKeyUp={(e) => setCapsLockOn(e.getModifierState('CapsLock'))}
                onChange={(e) => setRegPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="Create a strong password"
                className="w-full pl-4 pr-10 py-3 bg-white dark:bg-slate-900/90 border border-slate-300 dark:border-white/15 rounded-xl text-slate-950 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 text-sm font-medium transition-all"
              />
              <button
                type="button"
                onClick={() => setShowRegPassword((p) => !p)}
                aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white cursor-pointer"
              >
                {showRegPassword ? <EyeSlashIcon className="w-4.5 h-4.5" /> : <EyeIcon className="w-4.5 h-4.5" />}
              </button>
            </div>
            {regPassword && (() => {
              const strength = getPasswordStrengthMeta(regPassword);
              return (
                <div className="mt-2 space-y-1">
                  <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div className={`h-full ${strength.colorClass} ${strength.widthClass} transition-all duration-300`} />
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-slate-600 dark:text-slate-400">Password Strength</span>
                    <span className="font-bold text-slate-900 dark:text-slate-200">{strength.label}</span>
                  </div>
                </div>
              );
            })()}
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-800 dark:text-slate-300 block mb-1.5">
              Confirm Password
            </label>
            <input
              type={showRegPassword ? 'text' : 'password'}
              required
              value={regConfirmPassword}
              onChange={(e) => setRegConfirmPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="Re-enter password"
              className="w-full px-4 py-3 bg-white dark:bg-slate-900/90 border border-slate-300 dark:border-white/15 rounded-xl text-slate-950 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 text-sm font-medium transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={registrationsPaused || isProcessing || !regName.trim() || !regEmail.trim() || !regZip.trim() || !regPassword}
            className="w-full py-3.5 px-5 bg-slate-900 hover:bg-slate-800 text-white dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 rounded-xl font-bold text-sm shadow-lg transition-all active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {isProcessing ? (
              <>
                <SpinnerIcon className="w-4 h-4 animate-spin" />
                <span>Securing Credentials &amp; Opening Account...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>{registrationsPaused ? 'Registrations Paused' : 'Register & Open Banking Account'}</span>
                <ArrowRightIcon className="w-4 h-4" />
              </>
            )}
          </button>

          {!registrationsPaused && (
            <p className="text-[11px] text-center text-slate-600 dark:text-slate-300 pt-1">
              Need corporate EIN or Private Wealth onboarding?{' '}
              <button
                type="button"
                onClick={() => setIsAccountTypeSelectorOpen(true)}
                className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
              >
                Full Application Flow
              </button>
            </p>
          )}
        </form>
      ) : (
      <form onSubmit={handleLoginSubmit} className="space-y-4">
        {/* User ID / Account Number Input */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-slate-800 dark:text-slate-300">
              User ID, Email, or Account Number
            </label>
            <button
              type="button"
              onClick={() => {
                setForgotPasswordStep('email');
                setIsForgotPasswordModalOpen(true);
              }}
              className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Forgot User ID?
            </button>
          </div>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <UserIcon className="h-4.5 w-4.5 text-slate-500 dark:text-slate-400" />
            </div>
            <input
              type="text"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
              autoComplete="username"
              className="w-full pl-10 pr-4 py-3 bg-white dark:bg-slate-900/90 border border-slate-300 dark:border-white/15 rounded-xl text-slate-950 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 text-sm font-medium transition-all"
              placeholder="e.g. client@firstpacificbank.com or 10-digit #"
            />
          </div>
        </div>

        {/* Password / Passphrase Input */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-slate-800 dark:text-slate-300">
              Password
            </label>
            <button
              type="button"
              onClick={() => {
                setForgotPasswordEmail(email);
                setForgotPasswordStep('email');
                setIsForgotPasswordModalOpen(true);
              }}
              className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Forgot Password?
            </button>
          </div>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <LockClosedIcon className="h-4.5 w-4.5 text-slate-500 dark:text-slate-400" />
            </div>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onKeyUp={(e) => setCapsLockOn(e.getModifierState('CapsLock'))}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError('');
              }}
              autoComplete="current-password"
              className="w-full pl-10 pr-10 py-3 bg-white dark:bg-slate-900/90 border border-slate-300 dark:border-white/15 rounded-xl text-slate-950 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 text-sm font-medium transition-all"
              placeholder="Enter your banking password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white cursor-pointer"
            >
              {showPassword ? <EyeSlashIcon className="w-4.5 h-4.5" /> : <EyeIcon className="w-4.5 h-4.5" />}
            </button>
          </div>
          {capsLockOn && (
            <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 mt-1">
              Caps Lock is enabled on your keyboard
            </p>
          )}
        </div>

        {/* Remember User ID Checkbox */}
        <div className="pt-0.5">
          <div className="flex items-center justify-between text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={rememberClientKey}
                onChange={(e) => setRememberClientKey(e.target.checked)}
                className="rounded border-slate-400 dark:border-slate-700 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="font-medium">Remember User ID</span>
            </label>
            <span className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
              Zero-Trust Enforced
            </span>
          </div>
        </div>

        {/* Primary Sign In Button */}
        <button
          type="submit"
          disabled={isProcessing || !email.trim() || !password}
          className="w-full py-3.5 px-5 bg-slate-900 hover:bg-slate-800 text-white dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 rounded-xl font-bold text-sm shadow-lg transition-all active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed mt-2"
        >
          {isProcessing ? (
            <>
              <SpinnerIcon className="w-4 h-4 animate-spin" />
              <span>Verifying Credentials...</span>
            </>
          ) : (
            <>
              <LockClosedIcon className="w-4 h-4" />
              <span>Sign In to Online Banking</span>
              <ArrowRightIcon className="w-4 h-4" />
            </>
          )}
        </button>

        {/* Zero-Trust Security Posture Strip */}
        <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-2 text-[10px] font-mono text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Salted Scrypt · 5-Try Lockout</span>
          </span>
          <span className="text-emerald-700 dark:text-emerald-400 font-bold">TLS 1.3</span>
        </div>
      </form>
      )}
    </div>
  );

  const renderMfaStep = () => {
    return (
      <div className="space-y-5 w-full">
        <AnimatePresence>
          {isProcessing &&
            renderInlineBankLoadingOverlay('Verifying your security code...')}
        </AnimatePresence>

        <form onSubmit={handleMfaSubmit} className="space-y-5 w-full">
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            A 6-digit security verification token has been dispatched to your registered email{' '}
            <strong className="font-mono text-slate-900 dark:text-white">
              {mfaMaskedEmail || authenticatedUser?.email || 'on file'}
            </strong>
            . Enter the code below to authorize this session.
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-semibold text-rose-600 dark:text-rose-400">
              {error}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Verification Code or Recovery Code
              </label>
              <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                Email OTP · TOTP · Recovery
              </span>
            </div>
            <input
              type="text"
              inputMode="text"
              value={mfaCode}
              onChange={(e) => {
                setMfaCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24));
                setError('');
              }}
              className={`w-full bg-white dark:bg-slate-900 border ${
                error
                  ? 'border-red-500'
                  : 'border-slate-300 dark:border-white/15'
              } text-slate-950 dark:text-white py-3.5 px-4 rounded-xl text-center text-xl tracking-[0.25em] focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 outline-none font-mono tabular-nums`}
              placeholder="000000 or XXXX-XXXX"
              autoFocus
            />
          </div>

          {resendSuccess && (
            <div className="flex items-center justify-center gap-2 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
              <CheckCircleIcon className="w-4 h-4 text-emerald-500" />
              <p className="text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                Fresh verification token dispatched to your registered email
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={isProcessing || mfaCode.trim().length < 6}
            className="w-full py-3.5 px-5 rounded-xl font-bold text-sm shadow-lg transition-all active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed bg-slate-900 hover:bg-slate-800 text-white dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950"
          >
            {isProcessing ? (
              <>
                <SpinnerIcon className="w-4 h-4 animate-spin" />
                <span>Verifying Token &amp; Mounting Session...</span>
              </>
            ) : (
              <>
                <span>Verify Token &amp; Enter Private Portal</span>
                <ArrowRightIcon className="w-4 h-4" />
              </>
            )}
          </button>

          <div className="flex justify-between items-center text-xs pt-1">
            <button
              type="button"
              onClick={() => {
                setStep('credentials');
                setMfaToken(null);
                setMfaCode('');
              }}
              className="text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white font-semibold cursor-pointer"
            >
              ← Back to Credentials
            </button>
            <button
              type="button"
              onClick={handleResendMfa}
              disabled={isResending || resendTimer > 0}
              className="text-emerald-700 dark:text-emerald-400 hover:underline font-semibold disabled:opacity-60 flex items-center gap-1.5 cursor-pointer"
            >
              {isResending ? (
                <>
                  <SpinnerIcon className="w-3.5 h-3.5 animate-spin" />
                  <span>Transmitting...</span>
                </>
              ) : (
                <span>
                  {resendTimer > 0
                    ? `Resend available in ${resendTimer}s`
                    : 'Resend Security Token'}
                </span>
              )}
            </button>
          </div>
        </form>
      </div>
    );
  };

  if (isBannedStatus) {
    return (
      <div
        data-native-theme="true"
        className={`min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden transition-colors ${
          isDark ? 'bg-slate-950 text-white' : 'bg-[#F4F6FA] text-slate-950'
        }`}
      >
        <div
          className={`relative z-10 w-full max-w-lg border rounded-3xl p-8 md:p-10 text-center shadow-2xl ${
            isDark
              ? 'bg-slate-900 border-red-500/30 text-white'
              : 'bg-white border-red-200 text-slate-950'
          }`}
        >
          <div className="w-16 h-16 bg-red-500/15 border border-red-500/30 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <LockClosedIcon className="w-8 h-8 text-red-600 dark:text-red-400" />
          </div>
          <h1 className="text-2xl font-bold mb-2">
            Institutional Access Suspended
          </h1>
          <p className={`text-sm mb-6 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
            Your First Pacific Bank profile is currently under an
            administrative compliance hold.
          </p>

          <div
            className={`rounded-2xl p-5 mb-6 border text-left text-xs leading-relaxed space-y-2 ${
              isDark
                ? 'bg-slate-950 border-white/10 text-slate-300'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <p className="font-semibold text-red-600 dark:text-red-400">
              Compliance Directive Notification
            </p>
            <p>
              Outbound and inbound session activity has been restricted in
              accordance with regulatory security protocols. Please contact
              Private Client Operations to restore access.
            </p>
            {banReason && (
              <p className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 font-medium">
                Directive Reason: {banReason}
              </p>
            )}
          </div>

          <p className={`text-xs mb-6 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Compliance Desk:{' '}
            <span className={`font-mono ml-1 font-semibold ${isDark ? 'text-white' : 'text-slate-950'}`}>
              treasury@firstpacificbank.com
            </span>
          </p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className={`w-full py-3.5 rounded-xl font-semibold text-sm transition-colors cursor-pointer ${
              isDark
                ? 'bg-white/10 hover:bg-white/15 text-white'
                : 'bg-slate-900 hover:bg-slate-800 text-white'
            }`}
          >
            Return to Authentication Gate
          </button>
        </div>
      </div>
    );
  }

  const ACCOUNT_ARCHITECTURES = [
    {
      id: 'standard' as const,
      title: 'Personal Checking & Yield',
      subtitle:
        'Private banking with instant virtual accounts, linked cards, and automated savings yield.',
      meta: 'FDIC Insured · Instant Virtual Card · 5.25% APY Vault',
      icon: <UserIcon className="w-5 h-5 text-[#012169] dark:text-[#93C5FD]" />,
      accentBorder: 'hover:border-[#012169]/60',
    },
    {
      id: 'wealth' as const,
      title: 'Priority Private Wealth Management',
      subtitle:
        'Bespoke multi-asset custody, algorithmic portfolio allocation, Lombard credit lines, and dedicated advisory.',
      meta: 'Institutional Custody · Direct Indexing · Global Concierge',
      icon: <Sparkles className="w-5 h-5 text-amber-600 dark:text-amber-400" />,
      accentBorder: 'hover:border-amber-500/50',
    },
    {
      id: 'business' as const,
      title: 'Corporate & Commercial Treasury',
      subtitle:
        'Multi-entity commercial ledger, global IBAN settlement, automated payroll rails, and corporate expense cards.',
      meta: 'ISO-20022 Wire Rails · Multi-Signatory · API Access',
      icon: <Building2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />,
      accentBorder: 'hover:border-indigo-500/50',
    },
    {
      id: 'joint_humanitarian' as const,
      title: 'Joint Humanitarian & NGO Custody',
      subtitle:
        'Multi-signature diplomatic and humanitarian disbursement ledger with real-time compliance auditing.',
      meta: 'Partner Code Required · Dual-Key Authorization',
      icon: <ShieldCheckIcon className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />,
      accentBorder: 'hover:border-emerald-500/50',
    },
  ];

  return (
    <div
      ref={loginRootRef}
      data-native-theme="true"
      onMouseMove={handleLoginMouseMove}
      onMouseLeave={handleLoginMouseLeave}
      className={`min-h-[100dvh] flex relative overflow-y-auto custom-scrollbar transition-colors duration-500 ${
        isDark ? 'bg-[#060911] text-white' : 'bg-[#F4F6FA] text-slate-950'
      }`}
    >
      {/* Calm Full-Bleed Institutional Backdrop */}
      <FullViewportBannerBackdrop
        slides={bannerSlides}
        activeIndex={safeBannerIndex}
        isAutoPlay={true}
        motionMode="auto"
        cycleDurationMs={cycleDurationMs}
        prefersReducedMotion={prefersReducedMotion}
        onImageError={markFailedUrl}
        parallaxX={parallaxX}
        parallaxY={parallaxY}
        sheenGradient={sheenGradient}
        isDark={isDark}
      />

      {/* Main Layout Container */}
      <div className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col justify-between min-h-[100dvh]">
        {/* Minimal Institutional Header */}
        <header
          className={`flex items-center justify-between gap-8 pb-4 border-b transition-colors ${
            isDark ? 'border-white/15' : 'border-slate-300/80'
          }`}
        >
          <div className="flex items-center gap-3 shrink-0">
            <PremiumReservedBankLogo
              className={`w-7 h-7 sm:w-8 sm:h-8 shrink-0 ${
                isDark ? 'text-[#D4AF37]' : 'text-slate-900'
              }`}
            />
            <span
              className={`text-base sm:text-lg font-bold tracking-tight font-serif whitespace-nowrap ${
                isDark ? 'text-white' : 'text-slate-950'
              }`}
            >
              First Pacific Bank
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isDark
                  ? 'bg-slate-950/60 hover:bg-slate-900 border-white/15 text-slate-100'
                  : 'bg-white/90 hover:bg-white border-slate-300 text-slate-900'
              }`}
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-300" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-700" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsAccountTypeSelectorOpen((prev) => !prev)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isDark
                  ? 'bg-white text-slate-950 hover:bg-slate-100'
                  : 'bg-slate-950 text-white hover:bg-slate-800'
              }`}
            >
              {isAccountTypeSelectorOpen ? 'Back to Sign In' : 'Open an Account'}
            </button>
          </div>
        </header>

        {/* Main 2-Column Editorial Spotlight + Glassmorphic Login Portal */}
        <main className="my-auto py-8 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Editorial Showcase (Desktop) */}
          <section
            className="hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-center space-y-6 pr-4"
          >
            <AnimatePresence mode="wait">
              {activeBannerSlide && (
                <motion.div
                  key={`hero-copy-${activeBannerSlide.id}-${safeBannerIndex}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-4 max-w-2xl"
                >
                  <p
                    className="text-xs font-extrabold uppercase tracking-[0.22em]"
                    style={{ color: isDark ? activeBannerSlide.hexColor : '#047857' }}
                  >
                    {activeBannerSlide.badge} · {activeBannerSlide.subTitle}
                  </p>

                  <h2
                    className={`text-4xl xl:text-5xl font-bold font-serif tracking-tight leading-[1.12] ${
                      isDark ? 'text-white drop-shadow-sm' : 'text-slate-950'
                    }`}
                    style={{ textWrap: 'balance' }}
                  >
                    Private Wealth &amp; Treasury, Engineered Without Borders.
                  </h2>

                  <p className={`text-base leading-relaxed max-w-xl ${
                    isDark ? 'text-slate-200 font-normal' : 'text-slate-800 font-medium'
                  }`}>
                    <strong className={isDark ? 'text-white font-semibold' : 'text-slate-950 font-bold'}>
                      {activeBannerSlide.title}:
                    </strong>{' '}
                    {activeBannerSlide.description}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Clean Unboxed Institutional Trust Line */}
            <div className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-medium pt-1 ${
              isDark ? 'text-slate-300' : 'text-slate-700'
            }`}>
              <span>256-Bit TLS 1.3</span>
              <span aria-hidden="true" className={isDark ? 'text-slate-500' : 'text-slate-400'}>·</span>
              <span>ISO-20022 Clearing</span>
              <span aria-hidden="true" className={isDark ? 'text-slate-500' : 'text-slate-400'}>·</span>
              <span>24/7 Private Concierge</span>
            </div>

            <CelebrationBanner compact className="mt-2 max-w-lg" />
          </section>

          {/* Right Luxury Glassmorphic Login Portal Card */}
          <div className="lg:col-span-6 xl:col-span-5 w-full max-w-md mx-auto lg:ml-auto lg:mr-0">
            <div className="lg:hidden mb-4">
              <CelebrationBanner compact />
            </div>
            <AnimatePresence mode="wait">
              {!isAccountTypeSelectorOpen ? (
                <motion.div
                  key="auth-login-card"
                  initial={{ opacity: 0, y: 14, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.98 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className={`w-full rounded-3xl backdrop-blur-2xl border p-6 sm:p-8 relative overflow-hidden ${
                    isDark
                      ? 'bg-[#0D131F]/94 border-white/15 shadow-[0_32px_90px_-16px_rgba(0,0,0,0.65)] text-white'
                      : 'bg-white/98 border-slate-200/90 shadow-[0_24px_64px_-16px_rgba(15,23,42,0.18)] text-slate-950'
                  }`}
                >
                  {/* Dynamic Accent Line harmonized with active background banner */}
                  <div
                    className="absolute top-0 inset-x-0 h-1.5 transition-colors duration-1000"
                    style={{
                      background: `linear-gradient(90deg, ${activeBannerSlide?.hexColor || '#10b981'}, #96B3CA, #D4AF37)`,
                    }}
                  />

                  {/* Bank Emblem & Portal Heading */}
                  <div className={`flex flex-col items-center text-center pb-5 mb-5 border-b ${
                    isDark ? 'border-white/10' : 'border-slate-200/80'
                  }`}>
                    <div className="w-13 h-13 rounded-2xl bg-slate-950 border border-white/15 flex items-center justify-center shadow-lg mb-3">
                      <PremiumReservedBankLogo className="w-8 h-8 text-[#D4AF37]" />
                    </div>
                    <h1 className={`text-2xl font-bold tracking-tight font-serif ${
                      isDark ? 'text-white' : 'text-slate-950'
                    }`}>
                      Online Banking Sign In
                    </h1>
                    <p className={`text-xs mt-1 ${
                      isDark ? 'text-slate-300' : 'text-slate-600'
                    }`}>
                      Access your sovereign portfolio &amp; real-time clearing desk
                    </p>
                  </div>

                  {step === 'credentials'
                    ? renderCredentialsStep()
                    : renderMfaStep()}
                </motion.div>
              ) : (
                <motion.div
                  key="architecture-selector-card"
                  initial={{ opacity: 0, y: 14, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.98 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className={`w-full rounded-3xl backdrop-blur-2xl border p-6 sm:p-8 relative overflow-hidden ${
                    isDark
                      ? 'bg-[#0D131F]/94 border-white/15 shadow-[0_32px_90px_-16px_rgba(0,0,0,0.65)] text-white'
                      : 'bg-white/98 border-slate-200/90 shadow-[0_24px_64px_-16px_rgba(15,23,42,0.18)] text-slate-950'
                  }`}
                >
                  <div className="absolute top-0 inset-x-0 h-1 bg-[#012169] dark:bg-[#2563EB]" />

                  <div className={`flex items-center justify-between pb-4 mb-5 border-b ${
                    isDark ? 'border-[#1F2937]' : 'border-[#E5E7EB]'
                  }`}>
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#012169] dark:text-[#93C5FD]">
                        New Account Enrollment
                      </span>
                      <h2 className={`text-xl font-semibold tracking-tight font-serif mt-0.5 ${
                        isDark ? 'text-white' : 'text-[#012169]'
                      }`}>
                        Select Account Type
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsAccountTypeSelectorOpen(false)}
                      className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Sign In Instead
                    </button>
                  </div>

                  <div className="space-y-3">
                    {ACCOUNT_ARCHITECTURES.map((arch) => (
                      <button
                        key={arch.id}
                        type="button"
                        onClick={() => {
                          setIsAccountTypeSelectorOpen(false);
                          onStartCreateAccount(arch.id);
                        }}
                        className={`w-full text-left p-4 rounded-xl border ${arch.accentBorder} transition-all group cursor-pointer ${
                          isDark
                            ? 'bg-slate-800/80 hover:bg-slate-800 border-white/10'
                            : 'bg-slate-50/95 hover:bg-slate-100 border-slate-200/80'
                        }`}
                      >
                        <div className="flex items-start gap-3.5">
                          <div className={`p-2.5 rounded-xl border shrink-0 mt-0.5 ${
                            isDark ? 'bg-slate-950 border-white/10' : 'bg-white border-slate-200/80'
                          }`}>
                            {arch.icon}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <h3 className={`text-sm font-bold group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors ${
                                isDark ? 'text-white' : 'text-slate-950'
                              }`}>
                                {arch.title}
                              </h3>
                              <ArrowRightIcon className="w-4 h-4 text-slate-400 group-hover:text-emerald-500 group-hover:translate-x-0.5 transition-all shrink-0" />
                            </div>
                            <p className={`text-xs mt-1 leading-relaxed ${
                              isDark ? 'text-slate-300' : 'text-slate-700'
                            }`}>
                              {arch.subtitle}
                            </p>
                            <p className={`text-[11px] font-mono mt-2 ${
                              isDark ? 'text-slate-400' : 'text-slate-600'
                            }`}>
                              {arch.meta}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>

        {/* Quiet Institutional Footer */}
        <footer
          className={`pt-4 border-t flex flex-col sm:flex-row items-center justify-between gap-2 text-xs transition-colors ${
            isDark ? 'border-white/15 text-slate-300' : 'border-slate-300/80 text-slate-700'
          }`}
        >
          <p className="text-center sm:text-left">
            © {new Date().getFullYear()} First Pacific Bank, National Association · Member FDIC · Equal Housing Lender
          </p>
          <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums whitespace-nowrap">
            <span>ABA 121000358</span>
            <span aria-hidden="true" className={isDark ? 'text-slate-500' : 'text-slate-400'}>·</span>
            <span>SWIFT FPACUS33XXX</span>
            <span aria-hidden="true" className={isDark ? 'text-slate-500' : 'text-slate-400'}>·</span>
            <span>256-Bit TLS 1.3</span>
          </div>
        </footer>
      </div>

      {isForgotPasswordModalOpen && renderForgotPasswordModal()}
      {isUnlockModalOpen && renderAccountLockoutModal()}
    </div>
  );
};
