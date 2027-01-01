import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  Smartphone,
  Laptop,
  LogOut,
  RefreshCw,
  Copy,
  Check,
  KeyRound,
  Gauge,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { authFetch } from '../services/authSession';

interface DeviceSessionItem {
  jti: string;
  userId: string;
  email: string;
  role: string;
  deviceLabel: string;
  userAgent: string;
  ipAddress: string;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  revoked: boolean;
  current: boolean;
}

interface DailyLimitData {
  currency: string;
  limitMinor: number;
  usedMinor: number;
  remainingMinor: number;
  limitUsd: number;
  usedUsd: number;
  remainingUsd: number;
}

interface MfaStatusData {
  emailMfaEnabled: boolean;
  totpEnabled: boolean;
  totpEnrolledAt: string | null;
  recoveryCodesRemaining: number;
}

interface TotpSetupPayload {
  secret: string;
  otpauthUri: string;
  qrDataUrl: string;
  encryptedAtRest: boolean;
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

function formatRelativeDate(iso: string): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return iso;
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(ts).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const CustomerSecurityControlsCard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [sessions, setSessions] = useState<DeviceSessionItem[]>([]);
  const [dailyLimit, setDailyLimit] = useState<DailyLimitData | null>(null);
  const [mfaStatus, setMfaStatus] = useState<MfaStatusData | null>(null);

  const [totpSetup, setTotpSetup] = useState<TotpSetupPayload | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [showDisableForm, setShowDisableForm] = useState(false);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [copiedKey, setCopiedKey] = useState<'secret' | 'codes' | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [sessRes, limitRes, mfaRes] = await Promise.all([
        authFetch('/api/security/sessions'),
        authFetch('/api/security/daily-limit'),
        authFetch('/api/security/mfa/status'),
      ]);
      const [sessJson, limitJson, mfaJson] = await Promise.all([
        sessRes.json().catch(() => null),
        limitRes.json().catch(() => null),
        mfaRes.json().catch(() => null),
      ]);
      if (sessRes.ok && sessJson?.success && Array.isArray(sessJson.sessions)) {
        setSessions(sessJson.sessions);
      }
      if (limitRes.ok && limitJson?.success) {
        setDailyLimit(limitJson);
      }
      if (mfaRes.ok && mfaJson?.success) {
        setMfaStatus(mfaJson);
      }
    } catch {
      setFeedback({ kind: 'error', text: 'Unable to load live security controls.' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAll(false);
  }, [loadAll]);

  const handleCopy = async (text: string, key: 'secret' | 'codes') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setFeedback({ kind: 'error', text: 'Clipboard access blocked. Please copy manually.' });
    }
  };

  const handleRevokeSession = async (jti: string) => {
    setBusyAction(`revoke-${jti}`);
    setFeedback(null);
    try {
      const res = await authFetch(`/api/security/sessions/${encodeURIComponent(jti)}`, {
        method: 'DELETE',
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        setFeedback({ kind: 'error', text: json?.message || 'Could not sign out that device.' });
        return;
      }
      setFeedback({ kind: 'success', text: 'Device session signed out.' });
      await loadAll(true);
    } catch {
      setFeedback({ kind: 'error', text: 'Network error while signing out device.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRevokeOthers = async () => {
    setBusyAction('revoke-others');
    setFeedback(null);
    try {
      const res = await authFetch('/api/security/sessions/revoke-others', {
        method: 'POST',
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        setFeedback({ kind: 'error', text: json?.message || 'Could not sign out other devices.' });
        return;
      }
      setFeedback({
        kind: 'success',
        text: json?.message || `Signed out ${json?.revokedCount || 0} other device(s).`,
      });
      await loadAll(true);
    } catch {
      setFeedback({ kind: 'error', text: 'Network error while signing out other devices.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleStartTotpSetup = async () => {
    setBusyAction('totp-setup');
    setFeedback(null);
    setRecoveryCodes(null);
    try {
      const res = await authFetch('/api/security/mfa/totp/setup', { method: 'POST' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success || !json?.qrDataUrl) {
        setFeedback({ kind: 'error', text: json?.message || 'Unable to start authenticator setup.' });
        return;
      }
      setTotpSetup({
        secret: json.secret,
        otpauthUri: json.otpauthUri,
        qrDataUrl: json.qrDataUrl,
        encryptedAtRest: Boolean(json.encryptedAtRest),
      });
      setTotpCode('');
    } catch {
      setFeedback({ kind: 'error', text: 'Network error while initializing authenticator.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleVerifyTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = totpCode.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(cleaned)) {
      setFeedback({ kind: 'error', text: 'Enter the 6-digit code from your authenticator app.' });
      return;
    }
    setBusyAction('totp-verify');
    setFeedback(null);
    try {
      const res = await authFetch('/api/security/mfa/totp/verify', {
        method: 'POST',
        body: JSON.stringify({ code: cleaned }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        setFeedback({ kind: 'error', text: json?.message || 'Verification code rejected.' });
        return;
      }
      setTotpSetup(null);
      setTotpCode('');
      setRecoveryCodes(Array.isArray(json.recoveryCodes) ? json.recoveryCodes : []);
      setFeedback({
        kind: 'success',
        text: 'Authenticator app enabled. Store your one-time recovery codes safely.',
      });
      await loadAll(true);
    } catch {
      setFeedback({ kind: 'error', text: 'Network error while verifying authenticator code.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleDisableTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = disableCode.trim();
    if (!cleaned) {
      setFeedback({ kind: 'error', text: 'Enter your 6-digit code or an unused recovery code.' });
      return;
    }
    setBusyAction('totp-disable');
    setFeedback(null);
    try {
      const res = await authFetch('/api/security/mfa/totp/disable', {
        method: 'POST',
        body: JSON.stringify({ code: cleaned }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        setFeedback({ kind: 'error', text: json?.message || 'Unable to disable authenticator app.' });
        return;
      }
      setDisableCode('');
      setShowDisableForm(false);
      setRecoveryCodes(null);
      setFeedback({ kind: 'success', text: 'Authenticator app disabled.' });
      await loadAll(true);
    } catch {
      setFeedback({ kind: 'error', text: 'Network error while disabling authenticator.' });
    } finally {
      setBusyAction(null);
    }
  };

  const usedPct =
    dailyLimit && dailyLimit.limitMinor > 0
      ? Math.min(100, Math.round((dailyLimit.usedMinor / dailyLimit.limitMinor) * 100))
      : 0;
  const otherSessionCount = sessions.filter((s) => !s.current).length;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl shadow-sm overflow-hidden">
      <div className="p-6 border-b border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>Banking Protections, Devices & Authenticator</span>
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Manage daily withdrawal protection, active signed-in devices, and authenticator app verification.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAll(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors self-start sm:self-auto whitespace-nowrap disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`mx-6 mt-5 p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            feedback.kind === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-300'
          }`}
        >
          {feedback.kind === 'success' ? (
            <Check className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
          Loading active account protections...
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-white/10">
          {/* 1. Daily Withdrawal Limit */}
          <section className="p-6 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gauge className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Daily Withdrawal Limit
                </h4>
              </div>
              {dailyLimit && (
                <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  {formatUsd(dailyLimit.usedUsd)} used of {formatUsd(dailyLimit.limitUsd)}
                </span>
              )}
            </div>
            {dailyLimit ? (
              <>
                <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      usedPct >= 90
                        ? 'bg-rose-500'
                        : usedPct >= 65
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                    }`}
                    style={{ width: `${usedPct}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                  <span>
                    Remaining today:{' '}
                    <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                      {formatUsd(dailyLimit.remainingUsd)}
                    </strong>
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-500">
                    Tracked in {dailyLimit.currency} integer cents ({dailyLimit.remainingMinor.toLocaleString()}¢ left)
                  </span>
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily limit status is unavailable until your session is active.
              </p>
            )}
          </section>

          {/* 2. Authenticator App (RFC 6238 TOTP) MFA */}
          <section className="p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Authenticator App Verification (TOTP)
                  </h4>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  {mfaStatus?.totpEnabled
                    ? `Enabled${mfaStatus.totpEnrolledAt ? ` since ${formatRelativeDate(mfaStatus.totpEnrolledAt)}` : ''}. ${mfaStatus.recoveryCodesRemaining} unused recovery code(s) remaining.`
                    : 'Add an extra 6-digit verification code from any standard authenticator app for sign-in protection.'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {!mfaStatus?.totpEnabled && !totpSetup && (
                  <button
                    type="button"
                    onClick={() => void handleStartTotpSetup()}
                    disabled={busyAction === 'totp-setup'}
                    className="px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 transition-opacity whitespace-nowrap disabled:opacity-60"
                  >
                    {busyAction === 'totp-setup' ? 'Preparing...' : 'Set Up Authenticator'}
                  </button>
                )}
                {mfaStatus?.totpEnabled && !showDisableForm && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowDisableForm(true);
                      setDisableCode('');
                    }}
                    className="px-3.5 py-2 rounded-lg border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs font-bold hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors whitespace-nowrap"
                  >
                    Disable
                  </button>
                )}
              </div>
            </div>

            {mfaStatus && (
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                <span>
                  Email OTP:{' '}
                  <strong className={mfaStatus.emailMfaEnabled ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-300'}>
                    {mfaStatus.emailMfaEnabled ? 'Active' : 'Off'}
                  </strong>
                </span>
                <span>
                  Authenticator App:{' '}
                  <strong className={mfaStatus.totpEnabled ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-300'}>
                    {mfaStatus.totpEnabled ? 'Active' : 'Not configured'}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  Secret encrypted at rest
                </span>
              </div>
            )}

            {totpSetup && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 grid grid-cols-1 md:grid-cols-[auto_1fr] gap-5 items-center">
                <div className="bg-white p-2 rounded-xl border border-slate-200 w-fit mx-auto md:mx-0">
                  <img
                    src={totpSetup.qrDataUrl}
                    alt="Authenticator QR code"
                    className="w-40 h-40 object-contain"
                  />
                </div>
                <div className="space-y-3 min-w-0">
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    Scan this QR code with your authenticator app, or enter the setup key manually, then enter the 6-digit code below.
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 min-w-0 truncate px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs font-mono text-slate-900 dark:text-slate-100">
                      {totpSetup.secret}
                    </code>
                    <button
                      type="button"
                      onClick={() => void handleCopy(totpSetup.secret, 'secret')}
                      className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      {copiedKey === 'secret' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'secret' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <form onSubmit={handleVerifyTotp} className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="123456"
                      className="w-36 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-white/15 text-sm font-mono tracking-widest text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                    <button
                      type="submit"
                      disabled={busyAction === 'totp-verify'}
                      className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-colors disabled:opacity-60 whitespace-nowrap"
                    >
                      {busyAction === 'totp-verify' ? 'Verifying...' : 'Confirm & Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTotpSetup(null);
                        setTotpCode('');
                      }}
                      className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    >
                      Cancel
                    </button>
                  </form>
                </div>
              </div>
            )}

            {recoveryCodes && recoveryCodes.length > 0 && (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h5 className="text-xs font-bold text-amber-900 dark:text-amber-200">
                      Save your one-time recovery codes
                    </h5>
                    <p className="text-[11px] text-amber-800/90 dark:text-amber-300/90">
                      Each code works once and is stored securely as a one-way hash. They will not be shown again.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy(recoveryCodes.join('\n'), 'codes')}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-500/40 text-xs font-bold text-amber-900 dark:text-amber-200 inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
                  >
                    {copiedKey === 'codes' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'codes' ? 'Copied All' : 'Copy Codes'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {recoveryCodes.map((code) => (
                    <div
                      key={code}
                      className="px-2.5 py-1.5 rounded-md bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-500/30 text-center font-mono text-xs text-slate-900 dark:text-white"
                    >
                      {code}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {showDisableForm && mfaStatus?.totpEnabled && (
              <form
                onSubmit={handleDisableTotp}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 flex flex-wrap items-center gap-2"
              >
                <input
                  type="text"
                  value={disableCode}
                  onChange={(e) => setDisableCode(e.target.value)}
                  placeholder="6-digit code or recovery code"
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-white/15 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                />
                <button
                  type="submit"
                  disabled={busyAction === 'totp-disable'}
                  className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 disabled:opacity-60 whitespace-nowrap"
                >
                  {busyAction === 'totp-disable' ? 'Disabling...' : 'Confirm Disable'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowDisableForm(false)}
                  className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400"
                >
                  Cancel
                </button>
              </form>
            )}
          </section>

          {/* 3. Active Devices & Sessions */}
          <section className="p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Laptop className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Active Devices & Sessions ({sessions.length})
                </h4>
              </div>
              {otherSessionCount > 0 && (
                <button
                  type="button"
                  onClick={() => void handleRevokeOthers()}
                  disabled={busyAction === 'revoke-others'}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors self-start sm:self-auto whitespace-nowrap disabled:opacity-60"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>
                    {busyAction === 'revoke-others'
                      ? 'Signing out...'
                      : `Sign out ${otherSessionCount} other device${otherSessionCount === 1 ? '' : 's'}`}
                  </span>
                </button>
              )}
            </div>

            {sessions.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No active device sessions found.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-white/5 border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden">
                {sessions.map((s) => {
                  const isMobile = /iphone|android|ipad|mobile/i.test(s.deviceLabel || s.userAgent || '');
                  return (
                    <div
                      key={s.jti}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                          {isMobile ? (
                            <Smartphone className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                          ) : (
                            <Laptop className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {s.deviceLabel || 'Unknown device'}
                            {s.current && (
                              <span className="ml-2 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                Current session
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                            IP {s.ipAddress || 'unknown'} · Last active {formatRelativeDate(s.lastSeenAt)}
                          </div>
                        </div>
                      </div>
                      {!s.current && (
                        <button
                          type="button"
                          onClick={() => void handleRevokeSession(s.jti)}
                          disabled={busyAction === `revoke-${s.jti}`}
                          className="self-start sm:self-auto px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-500/30 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors whitespace-nowrap disabled:opacity-60"
                        >
                          {busyAction === `revoke-${s.jti}` ? 'Signing out...' : 'Sign out'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
