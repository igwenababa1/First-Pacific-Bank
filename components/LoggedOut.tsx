import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { UserProfile } from '../types';
import {
  PremiumReservedBankLogo,
  SpinnerIcon,
  ShieldCheckIcon,
  LockClosedIcon,
  ArrowRightIcon,
  EyeIcon,
  EyeSlashIcon,
} from './Icons';
import {
  FullViewportBannerBackdrop,
  useAllBannerSlides,
  usePrefersReducedMotion,
} from './BannerBackdropEngine';
import { loginWithServer, verifyServerMfa, resendServerMfa } from '../services/authSession';
import { useTheme } from '../contexts/ThemeContext';

interface LoggedOutProps {
  user: UserProfile;
  onLogin: () => void;
  onSwitchUser: () => void;
}

export const LoggedOut: React.FC<LoggedOutProps> = ({
  user,
  onLogin,
  onSwitchUser,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [error, setError] = useState('');
  const [isReauthenticating, setIsReauthenticating] = useState(false);
  const { slides, markFailedUrl } = useAllBannerSlides();
  const { isDark } = useTheme();
  const prefersReducedMotion = usePrefersReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion || slides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [prefersReducedMotion, slides.length]);

  const handleResumeSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmed = password.trim();
    if (!trimmed) {
      setError('Enter your password to unlock your vault.');
      return;
    }

    setIsReauthenticating(true);
    try {
      const res = await loginWithServer({
        identifier: user.email,
        password: trimmed,
      });

      if (res.success && res.mfaRequired && res.mfaToken) {
        setMfaToken(res.mfaToken);
        setMaskedEmail(res.maskedEmail || user.email);
        setIsReauthenticating(false);
        return;
      }

      if (res.success && res.token) {
        setPassword('');
        onLogin();
        return;
      }

      setError(res.message || 'Invalid password. Session remains sealed.');
    } catch {
      setError('Unable to reach verification server.');
    } finally {
      setIsReauthenticating(false);
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaToken || !mfaCode.trim()) return;
    setError('');
    setIsReauthenticating(true);
    try {
      const res = await verifyServerMfa(mfaToken, mfaCode.trim());
      if (res.success && res.token) {
        setMfaToken(null);
        setMfaCode('');
        setPassword('');
        onLogin();
        return;
      }
      setError(res.message || 'Invalid verification code.');
    } catch {
      setError('MFA service unreachable.');
    } finally {
      setIsReauthenticating(false);
    }
  };

  const initials = (user.name || 'FP')
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 overflow-hidden">
      <FullViewportBannerBackdrop
        slides={slides}
        activeIndex={activeIndex}
        isAutoPlay={true}
        motionMode="auto"
        cycleDurationMs={6500}
        prefersReducedMotion={prefersReducedMotion}
        onImageError={markFailedUrl}
        isDark={isDark}
      />

      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-6">
          <div className={`inline-flex items-center justify-center p-3.5 rounded-2xl backdrop-blur-xl border shadow-xl ${
            isDark ? 'bg-slate-900/80 border-white/15' : 'bg-white/95 border-slate-200'
          }`}>
            <PremiumReservedBankLogo className={`w-10 h-10 ${isDark ? 'text-[#D4AF37]' : 'text-slate-900'}`} />
          </div>
          <div className={`mt-3 flex items-center justify-center gap-2 text-xs font-mono ${
            isDark ? 'text-slate-300' : 'text-slate-700'
          }`}>
            <span>FIRST PACIFIC BANK</span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">SESSION SEALED</span>
          </div>
          <h1 className={`text-2xl font-bold mt-1 tracking-tight ${
            isDark ? 'text-white drop-shadow' : 'text-slate-950'
          }`}>
            Private Vault Locked
          </h1>
        </div>

        <div className="bg-white/95 dark:bg-slate-950/90 backdrop-blur-2xl border border-slate-200/80 dark:border-white/10 rounded-3xl shadow-[0_25px_70px_rgba(0,0,0,0.6)] p-8 text-center relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-sky-500 via-primary to-emerald-500" />

          <div className="relative w-20 h-20 mx-auto mb-4">
            {user.profilePictureUrl ? (
              <img
                src={user.profilePictureUrl}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="w-20 h-20 rounded-2xl mx-auto shadow-md border border-slate-200 dark:border-white/15 object-cover"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/15 flex items-center justify-center text-xl font-bold text-slate-900 dark:text-white">
                {initials}
              </div>
            )}
            <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center shadow">
              <LockClosedIcon className="w-3.5 h-3.5" />
            </span>
          </div>

          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {user.name}
          </h2>
          <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
            {user.email}
          </p>

          {mfaToken ? (
            <form onSubmit={handleMfaSubmit} className="mt-6 space-y-4 text-left">
              <p className="text-xs text-slate-600 dark:text-slate-300 text-center">
                Enter the 6-digit security code dispatched to <span className="font-mono font-bold">{maskedEmail}</span>
              </p>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                autoFocus
                className="w-full text-center text-xl tracking-[0.4em] font-mono font-bold py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white outline-none focus:border-primary"
              />
              {error && (
                <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 text-center">{error}</p>
              )}
              <button
                type="submit"
                disabled={isReauthenticating || mfaCode.length < 6}
                className="w-full py-3.5 px-4 text-white bg-primary hover:bg-primary-600 rounded-xl font-semibold text-sm shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isReauthenticating ? <SpinnerIcon className="w-4 h-4 animate-spin" /> : null}
                <span>Verify & Unlock Vault</span>
              </button>
              <button
                type="button"
                onClick={() => resendServerMfa(mfaToken)}
                className="w-full text-xs font-semibold text-primary hover:underline text-center"
              >
                Resend Verification Code
              </button>
            </form>
          ) : (
            <form onSubmit={handleResumeSession} className="mt-6 space-y-4 text-left">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5">
                  Verify Password to Resume
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onKeyUp={(e) => setCapsLockOn(e.getModifierState('CapsLock'))}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="Enter account password"
                    autoComplete="current-password"
                    className="w-full py-3 px-4 pr-10 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/15 text-sm text-slate-900 dark:text-white outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                  >
                    {showPassword ? <EyeSlashIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
                  </button>
                </div>
                {capsLockOn && (
                  <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 mt-1">
                    Caps Lock is active
                  </p>
                )}
              </div>

              {error && (
                <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 text-center">{error}</p>
              )}

              <button
                type="submit"
                disabled={isReauthenticating || !password.trim()}
                className="w-full py-3.5 px-4 text-white bg-primary hover:bg-primary-600 rounded-xl font-semibold text-sm shadow-lg shadow-primary/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isReauthenticating ? (
                  <>
                    <SpinnerIcon className="w-4 h-4 animate-spin" />
                    <span>Verifying Encrypted Credentials...</span>
                  </>
                ) : (
                  <>
                    <span>Unlock &amp; Resume Session</span>
                    <ArrowRightIcon className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          <div className="mt-5 pt-4 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <ShieldCheckIcon className="w-4 h-4 text-emerald-500" />
              TLS 1.3 Enclave
            </span>
            <button
              type="button"
              onClick={onSwitchUser}
              className="font-semibold text-primary hover:underline cursor-pointer"
            >
              Switch Client Account
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
