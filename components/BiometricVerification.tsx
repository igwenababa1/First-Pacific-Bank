import React, { useState, useCallback } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  RefreshCw,
  KeyRound,
  Lock,
} from 'lucide-react';
import { Haptics } from '../utils/haptics';
import { verifyServerPinOrPassword } from '../services/authSession';

export interface BiometricVerificationProps {
  title?: string;
  description?: string;
  onSuccess: (authPayload?: { method: string; timestamp: string; token: string }) => void;
  onFailure?: (error: string) => void;
  onCancel?: () => void;
  allowPinFallback?: boolean;
  pinRequiredLength?: number;
  mode?: 'modal' | 'embedded' | 'card';
  requireLiveChallenge?: boolean;
  className?: string;
}

export const BiometricVerification: React.FC<BiometricVerificationProps> = ({
  title = 'Cryptographic Security Verification',
  description = 'Enter your Security PIN or account password to verify authorization with the server.',
  onSuccess,
  onFailure,
  onCancel,
  pinRequiredLength = 4,
  mode = 'embedded',
  className = '',
}) => {
  const [authState, setAuthState] = useState<'pin' | 'verifying' | 'success' | 'failed'>('pin');
  const [modeType, setModeType] = useState<'pin' | 'password'>('pin');
  const [pin, setPin] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [attemptCount, setAttemptCount] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const playChime = useCallback((type: 'success' | 'fail' | 'tick') => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      if (type === 'success') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, ctx.currentTime);
        osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.12);
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.28);
      } else if (type === 'fail') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, ctx.currentTime);
        gain.gain.setValueAtTime(0.07, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.2);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(720, ctx.currentTime);
        gain.gain.setValueAtTime(0.02, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.04);
      }
    } catch {
      // Ignore audio errors
    }
  }, []);

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (modeType === 'pin' && pin.trim().length < pinRequiredLength) {
      setErrorMessage(`Please enter at least ${pinRequiredLength} digits for Security PIN.`);
      playChime('fail');
      return;
    }
    if (modeType === 'password' && !password.trim()) {
      setErrorMessage('Please enter your account password.');
      playChime('fail');
      return;
    }

    setAuthState('verifying');
    await Haptics.auth();

    const res = await verifyServerPinOrPassword(
      modeType === 'pin' ? { pin: pin.trim() } : { password: password.trim() }
    );

    if (res.success) {
      playChime('success');
      await Haptics.success();
      setAuthState('success');
      const token = 'verified_' + Date.now().toString(16);
      setTimeout(() => {
        onSuccess({
          method: modeType === 'pin' ? 'Server_Verified_PIN' : 'Server_Verified_Password',
          timestamp: new Date().toISOString(),
          token,
        });
      }, 450);
    } else {
      const nextAttempts = attemptCount + 1;
      setAttemptCount(nextAttempts);
      playChime('fail');
      await Haptics.error();
      setAuthState('failed');
      const reason = res.message || 'Invalid credential. Server rejected authorization.';
      setErrorMessage(reason);
      setPin('');
      setPassword('');
      if (onFailure) onFailure(reason);
    }
  };

  const content = (
    <div
      className={`relative w-full rounded-3xl p-6 sm:p-8 flex flex-col items-center text-center transition-all duration-300 ${
        authState === 'failed'
          ? 'bg-rose-950/30 border border-rose-500/40'
          : authState === 'success'
          ? 'bg-emerald-950/30 border border-emerald-500/40'
          : 'bg-slate-900/95 border border-slate-700/60 dark:border-white/10'
      } shadow-2xl backdrop-blur-xl ${className}`}
    >
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full mb-5 text-[10px] font-black uppercase tracking-widest border border-white/10 bg-white/5 text-slate-200">
        {authState === 'success' ? (
          <span className="text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Verified Server Clearance
          </span>
        ) : authState === 'failed' ? (
          <span className="text-rose-400 flex items-center gap-1.5">
            <XCircle className="w-3.5 h-3.5" />
            Verification Rejected (Attempt {attemptCount})
          </span>
        ) : (
          <span className="text-slate-300 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Zero-Trust Server Verification
          </span>
        )}
      </div>

      <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight uppercase mb-2">
        {title}
      </h3>
      <p className="text-xs text-slate-300 max-w-sm leading-relaxed mb-6">
        {description}
      </p>

      {authState === 'success' ? (
        <div className="py-4 flex flex-col items-center space-y-2">
          <CheckCircle2 className="w-12 h-12 text-emerald-400" />
          <p className="text-xs text-emerald-400 font-black uppercase tracking-wider">
            Authorization Confirmed
          </p>
        </div>
      ) : (
        <form onSubmit={handleVerifySubmit} className="w-full max-w-xs space-y-4">
          <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setModeType('pin');
                setErrorMessage(null);
                setAuthState('pin');
              }}
              className={`flex-1 py-2 text-[11px] font-black uppercase tracking-wider rounded-lg transition-colors ${
                modeType === 'pin' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              Security PIN
            </button>
            <button
              type="button"
              onClick={() => {
                setModeType('password');
                setErrorMessage(null);
                setAuthState('pin');
              }}
              className={`flex-1 py-2 text-[11px] font-black uppercase tracking-wider rounded-lg transition-colors ${
                modeType === 'password' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              Password
            </button>
          </div>

          {modeType === 'pin' ? (
            <div className="text-left space-y-1.5">
              <label className="text-[10px] font-mono uppercase tracking-widest text-slate-400 block font-bold flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                <span>Enter Security PIN</span>
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={8}
                autoFocus
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value.replace(/\D/g, ''));
                  playChime('tick');
                }}
                placeholder="••••"
                className="w-full text-center text-2xl tracking-[0.4em] font-mono font-black py-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-amber-400"
              />
            </div>
          ) : (
            <div className="text-left space-y-1.5">
              <label className="text-[10px] font-mono uppercase tracking-widest text-slate-400 block font-bold flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>Enter Account Password</span>
              </label>
              <input
                type="password"
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Account password"
                autoComplete="current-password"
                className="w-full text-center text-sm font-mono py-3.5 px-4 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-amber-400"
              />
            </div>
          )}

          {errorMessage && (
            <p className="text-xs text-rose-400 font-bold">{errorMessage}</p>
          )}

          <div className="flex gap-2">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 transition-colors"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={authState === 'verifying' || (modeType === 'pin' ? pin.length < pinRequiredLength : !password.trim())}
              className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black text-xs uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-1.5"
            >
              {authState === 'verifying' ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <span>Authorize</span>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );

  if (mode === 'modal') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
        <div className="max-w-md w-full">{content}</div>
      </div>
    );
  }

  return content;
};
