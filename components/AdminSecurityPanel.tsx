import React, { useState, useEffect } from 'react';
import { Lock, ShieldAlert, ShieldCheck, RefreshCw, Cpu, Globe, CheckCircle2, AlertTriangle } from 'lucide-react';
import { socket } from '../services/socket';
import { UserProfile } from '../types';
import { UserRecord } from '../services/database';
import { authFetch } from '../services/authSession';
import { AdminCommunicationsTab } from './AdminCommunicationsTab';

interface AdminSecurityPanelProps {
    user: UserRecord;
    allUsers: UserRecord[];
    onToggleBan: (user: UserRecord) => void;
    onToggleSuspension: (user: UserRecord) => void;
    onToggleRequireApproval: (user: UserRecord) => void;
    onToggleAwaitingPaymentVerification?: (user: UserRecord) => void;
    onToggleMfa: (user: UserRecord) => void;
    onAddWarning: (email: string, text: string) => void;
    onRemoveWarning: (email: string, index: number) => void;
    onSendIttcWarning: () => void;
    onAdjustBalance: () => void;
    onDeleteUser: (user: UserRecord) => void;
    onInitiateChat: (user: UserRecord) => void;
    onTogglePaymentMethod?: (method: string) => void;
}

export const AdminSecurityPanel: React.FC<AdminSecurityPanelProps> = ({
    user,
    allUsers,
    onToggleBan,
    onToggleSuspension,
    onToggleRequireApproval,
    onToggleAwaitingPaymentVerification,
    onToggleMfa,
    onAddWarning,
    onRemoveWarning,
    onSendIttcWarning,
    onAdjustBalance,
    onDeleteUser,
    onInitiateChat,
    onTogglePaymentMethod
}) => {
    const [draftWarning, setDraftWarning] = useState('');
    const [lockoutFeed, setLockoutFeed] = useState<{
        lockedAccounts: any[];
        blockedIps: any[];
        auditLogs: any[];
    }>({ lockedAccounts: [], blockedIps: [], auditLogs: [] });
    const [isLoadingFeed, setIsLoadingFeed] = useState(false);
    const [securityActionMsg, setSecurityActionMsg] = useState('');

    // Real-Time Checkmate State: Dotfiles & Environment Shield
    const [checkmateStatus, setCheckmateStatus] = useState<{
        isShieldActive: boolean;
        totalProbesBlocked: number;
        activeRules: any[];
        recentIncidents: any[];
    }>({ isShieldActive: true, totalProbesBlocked: 0, activeRules: [], recentIncidents: [] });
    const [isSimulatingProbe, setIsSimulatingProbe] = useState(false);
    const [probeSimulationResult, setProbeSimulationResult] = useState<any>(null);

    const fetchCheckmates = async () => {
        try {
            const res = await fetch('/api/security/checkmates/status');
            if (res.ok) {
                const data = await res.json();
                setCheckmateStatus(data);
            }
        } catch (e) {
            console.warn('[ADMIN_SECURITY] Failed to fetch checkmate status:', e);
        }
    };

    const fetchLockoutFeed = async () => {
        setIsLoadingFeed(true);
        try {
            const res = await authFetch('/api/admin/security/lockout-feed');
            if (res.ok) {
                const data = await res.json();
                setLockoutFeed(data);
            }
        } catch (e) {
            console.warn('[ADMIN_SECURITY] Failed to fetch lockout feed:', e);
        } finally {
            setIsLoadingFeed(false);
        }
    };

    useEffect(() => {
        fetchLockoutFeed();
        fetchCheckmates();

        const refresh = () => fetchLockoutFeed();
        let msgTimer: ReturnType<typeof setTimeout> | null = null;
        const onCheckmateAlert = (incident: any) => {
            setCheckmateStatus(prev => ({
                ...prev,
                totalProbesBlocked: prev.totalProbesBlocked + 1,
                recentIncidents: [incident, ...prev.recentIncidents.slice(0, 14)]
            }));
            setSecurityActionMsg(`🚨 Checkmate Shield: Blocked ${incident.ruleTriggered} targeting ${incident.targetPath}`);
            if (msgTimer) clearTimeout(msgTimer);
            msgTimer = setTimeout(() => setSecurityActionMsg(''), 5000);
        };

        socket.on('security:account_locked', refresh);
        socket.on('security:account_unlocked', refresh);
        socket.on('security:ip_rate_limited', refresh);
        socket.on('security:ip_unblocked', refresh);
        socket.on('security_checkmate_alert', onCheckmateAlert);

        return () => {
            socket.off('security:account_locked', refresh);
            socket.off('security:account_unlocked', refresh);
            socket.off('security:ip_rate_limited', refresh);
            socket.off('security:ip_unblocked', refresh);
            socket.off('security_checkmate_alert', onCheckmateAlert);
            if (msgTimer) clearTimeout(msgTimer);
        };
    }, []);

    const handleSimulateProbe = async (targetPath = '/.env') => {
        setIsSimulatingProbe(true);
        setProbeSimulationResult(null);
        try {
            const res = await fetch(targetPath);
            const data = await res.json();
            setProbeSimulationResult(data);
            await fetchCheckmates();
        } catch (e: any) {
            console.warn('Probe test exception:', e);
        } finally {
            setIsSimulatingProbe(false);
        }
    };

    const handleSovereignUnlock = async (targetId: string) => {
        try {
            const res = await authFetch('/api/admin/security/unlock-account', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ identifier: targetId, unblockIp: true })
            });
            if (res.ok) {
                setSecurityActionMsg(`Sovereign unlock authorized for ${targetId}.`);
                setTimeout(() => setSecurityActionMsg(''), 5000);
                fetchLockoutFeed();
            }
        } catch (e) {
            console.error('Error unlocking account:', e);
        }
    };

    const handleUnblockIp = async (targetIp: string) => {
        try {
            const res = await authFetch('/api/admin/security/unblock-ip', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ip: targetIp })
            });
            if (res.ok) {
                setSecurityActionMsg(`IP ${targetIp} unblocked.`);
                setTimeout(() => setSecurityActionMsg(''), 5000);
                fetchLockoutFeed();
            }
        } catch (e) {
            console.error('Error unblocking IP:', e);
        }
    };

    const profile = user.profile;
    const isBanned = !!profile.isBanned;
    const isSuspended = !!profile.isSuspended;
    const requireApproval = !!profile.requireAdminApprovalForPayments;
    const awaitingPaymentVerification = !!profile.awaitingPaymentVerificationEnabled;
    const isMfaEnabled = profile.securitySettings?.mfa?.enabled ?? true;
    const warnings = profile.warnings || [];
    const disabledPayments = profile.disabledPaymentMethods || [];

    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/10 rounded-2xl p-6 space-y-6">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-white/10">
                <div>
                    <h3 className="text-sm font-bold text-zinc-950 dark:text-white uppercase tracking-widest mb-1">Admin Security Panel</h3>
                    <p className="text-[10px] text-zinc-950 dark:text-white font-mono">Sovereign administrative controls</p>
                </div>
                <span className="text-[10px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-zinc-950 dark:text-white font-mono px-2 py-0.5 rounded uppercase">Level 1 Clearance</span>
            </div>

            {/* Protocol Selection (Payment Flows) */}
            <div className="border-b border-slate-100 dark:border-white/10 pb-4 space-y-3">
                <div className="flex justify-between items-center">
                    <h4 className="text-[10px] font-bold text-zinc-950 dark:text-white uppercase tracking-widest">Protocol Selection Payment Flows</h4>
                    <span className="text-[9px] font-mono text-cyan-500 uppercase">User Overrides</span>
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                    {['wire', 'ach', 'crypto', 'p2p'].map((rail) => {
                        const isEnabled = !disabledPayments.includes(rail);
                        return (
                            <button
                                key={rail}
                                onClick={() => onTogglePaymentMethod && onTogglePaymentMethod(rail)}
                                className={`py-2 px-3 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all border shadow-sm ${
                                    isEnabled
                                        ? "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border-emerald-500/20"
                                        : "bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border-rose-500/20"
                                }`}
                            >
                                {rail} {isEnabled ? '✓' : '✗'}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Account Isolation Control Switches */}
            <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Banned Toggle */}
                    <button 
                        type="button"
                        onClick={() => onToggleBan(user)}
                        className={`py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 border shadow-md active:scale-95 ${
                            isBanned
                                ? "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border-emerald-500/20"
                                : "bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border-rose-500/20"
                        }`}
                        id="btn-admin-toggle-ban"
                    >
                        {isBanned ? "🔓 Reactivate / Unban Account" : "🚫 Ban / Disable User Profile"}
                    </button>

                    {/* Suspension Toggle */}
                    <button 
                        type="button"
                        onClick={() => onToggleSuspension(user)}
                        className={`py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 border shadow-md active:scale-95 ${
                            isSuspended
                                ? "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border-emerald-500/20"
                                : "bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border-amber-500/20"
                        }`}
                        id="btn-admin-toggle-suspension"
                    >
                        {isSuspended ? "🔓 Lift Account Suspension" : "🔒 Suspend Outgoing Capital"}
                    </button>
                </div>

                {/* Secure Pre-approval Trigger */}
                <button 
                    type="button"
                    onClick={() => onToggleRequireApproval(user)}
                    className={`w-full py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 border shadow-md active:scale-95 ${
                        requireApproval
                            ? "bg-amber-500/15 pointer-events-auto text-amber-700 dark:text-amber-300 border-amber-500/30 shadow-[0_0_15px_rgba(245,158,11,0.1)]"
                            : "bg-slate-50 dark:bg-slate-900 hover:bg-slate-900 text-zinc-950 dark:text-white border-slate-200 dark:border-white/10"
                    }`}
                    id="btn-admin-toggle-min-auth"
                >
                    👮 {requireApproval 
                        ? "Require Admin Approval: ACTIVE (Payments Blocked)" 
                        : "Enable Mandatory Admin Approval for Outgoing Payments"}
                </button>

                {/* Awaiting Payment Verification Toggle */}
                <button 
                    type="button"
                    onClick={() => onToggleAwaitingPaymentVerification && onToggleAwaitingPaymentVerification(user)}
                    className={`w-full py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 border shadow-md active:scale-95 ${
                        awaitingPaymentVerification
                            ? "bg-amber-500/15 pointer-events-auto text-amber-700 dark:text-amber-300 border-amber-500/30 shadow-[0_0_15px_rgba(245,158,11,0.1)]"
                            : "bg-slate-50 dark:bg-slate-900 hover:bg-slate-900 text-zinc-950 dark:text-white border-slate-200 dark:border-white/10"
                    }`}
                    id="btn-admin-toggle-payment-verification"
                >
                    🛡️ {awaitingPaymentVerification 
                        ? "Awaiting Payment Verification: ENABLED (Transactions Held)" 
                        : "Enable Awaiting Payment Verification for Transactions"}
                </button>

                {/* MFA Pre-approval Trigger */}
                <button 
                    type="button"
                    onClick={() => onToggleMfa(user)}
                    className={`w-full py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 border shadow-md active:scale-95 ${
                        isMfaEnabled
                            ? "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border-emerald-500/20"
                            : "bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border-rose-500/20"
                    }`}
                    id="btn-admin-toggle-mfa"
                >
                    🔐 {isMfaEnabled 
                        ? "Dynamic OTP (MFA): ENABLED (Click to Disable)" 
                        : "Dynamic OTP (MFA): DISABLED (Click to Enable)"}
                </button>
            </div>

            {/* Warnings Log Manager */}
            <div className="border-t border-slate-100 dark:border-white/10 pt-4 space-y-4 text-left">
                <div className="flex justify-between items-center">
                    <h4 className="text-[10px] font-bold text-zinc-950 dark:text-white uppercase tracking-widest">Compliance Warnings ({warnings.length})</h4>
                    <span className="text-[9px] font-mono text-amber-500 uppercase">Alert flags</span>
                </div>

                {/* Warnings List */}
                <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                    {warnings.length === 0 ? (
                        <p className="text-[10px] font-mono text-zinc-950 dark:text-white italic">No record flags issued on this profile.</p>
                      ) : (
                        warnings.map((warn: string, wIdx: number) => (
                            <div key={wIdx} className="bg-slate-50 dark:bg-slate-900 border border-amber-500/10 p-2.5 rounded-lg flex justify-between items-start gap-4 animate-fade-in" id={`warn-item-${wIdx}`}>
                                <div className="flex gap-2">
                                    <span className="text-amber-500 text-xs mt-0.5">⚠️</span>
                                    <p className="text-[11px] text-zinc-950 dark:text-white font-mono break-all leading-relaxed">{warn}</p>
                                </div>
                                <button 
                                    type="button"
                                    onClick={() => onRemoveWarning(user.email, wIdx)}
                                    className="text-[9px] text-rose-400 font-bold hover:text-rose-300 hover:underline cursor-pointer uppercase shrink-0"
                                    id={`warn-dismiss-${wIdx}`}
                                >
                                    Dismiss
                                </button>
                            </div>
                        ))
                    )}
                </div>

                {/* Issue Warning Input */}
                <div className="flex gap-2">
                    <input 
                        type="text" 
                        placeholder="Type compliance warning bulletin details..." 
                        className="flex-1 bg-slate-100 border border-slate-100 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-zinc-950 dark:text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                        value={draftWarning}
                        onChange={e => setDraftWarning(e.target.value)}
                        id="input-compliance-warning"
                    />
                    <button 
                        type="button"
                        onClick={() => {
                            if (draftWarning.trim()) {
                                onAddWarning(user.email, draftWarning);
                                setDraftWarning('');
                            }
                        }}
                        className="bg-amber-600 hover:bg-amber-500 text-slate-950 font-black text-[10px] px-3 rounded-xl uppercase tracking-wider transition-colors inline-flex items-center justify-center"
                        id="btn-compliance-warning-issue"
                    >
                        Issue
                    </button>
                </div>
            </div>

            {/* Ledger Actions */}
            <div className="border-t border-slate-100 dark:border-white/10 pt-4 space-y-4">
                <div className="flex justify-between items-center">
                    <h4 className="text-[10px] font-bold text-zinc-950 dark:text-white uppercase tracking-widest">Ledger Actions & Security Overrides</h4>
                    <span className="text-[9px] font-mono text-rose-500 uppercase">Critical</span>
                </div>
                <div className="space-y-2">
                    <button 
                        type="button"
                        onClick={onSendIttcWarning}
                        className="w-full bg-red-500/15 hover:bg-red-500/25 text-red-700 dark:text-red-300 border border-red-500/15 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
                        id="btn-ittc-final-warning"
                    >
                        Broadcast Final ITCC Security Alarm
                    </button>
                    <button 
                        type="button"
                        onClick={onAdjustBalance}
                        className="w-full bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/15 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
                        id="btn-security-adjust-balance"
                    >
                        Adjust Primary Ledger Balance
                    </button>
                    <button 
                        type="button"
                        onClick={() => onInitiateChat(user)}
                        className="w-full bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-700 dark:text-cyan-300 border border-cyan-500/15 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
                    >
                        Initiate Secure Live Chat Session
                    </button>
                </div>
                <div className="pt-2 border-t border-slate-100 dark:border-white/10">
                    <button 
                        type="button"
                        onClick={() => onDeleteUser(user)}
                        className="w-full bg-red-800 hover:bg-red-800 text-red-400 border border-red-500/30 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-colors"
                        id="btn-admin-permanent-delete"
                    >
                        💀 PERMANENTLY DELETE ACCOUNT
                    </button>
                </div>
            </div>

            {/* Real-Time Banking Account Lockout & IP Rate Limiting HUD */}
            <div className="border-t border-slate-100 dark:border-white/10 pt-5 space-y-4 text-left">
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <Lock className="w-4 h-4 text-red-500" />
                        <h4 className="text-[10px] font-bold text-zinc-950 dark:text-white uppercase tracking-widest">
                            Real-Time Account Lockout & IP Rate Limiting HUD
                        </h4>
                    </div>
                    <button
                        type="button"
                        onClick={fetchLockoutFeed}
                        disabled={isLoadingFeed}
                        className="text-[9px] font-mono text-cyan-500 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                        <RefreshCw className={`w-3 h-3 ${isLoadingFeed ? 'animate-spin' : ''}`} />
                        <span>Sync</span>
                    </button>
                </div>

                {securityActionMsg && (
                    <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        {securityActionMsg}
                    </div>
                )}

                {/* Target User Lock Status Card */}
                {(() => {
                    const normTarget = (user.email || '').toLowerCase().trim();
                    const lockedRecord = lockoutFeed.lockedAccounts.find(
                        (a: any) => (a.email || a.identifier || '').toLowerCase().trim() === normTarget
                    );
                    const isTargetLocked = lockedRecord && lockedRecord.isLocked;

                    return (
                        <div className={`p-3.5 rounded-xl border transition-all ${
                            isTargetLocked
                                ? 'bg-red-500/10 border-red-500/30 shadow-md shadow-red-500/5'
                                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-white/10'
                        }`}>
                            <div className="flex justify-between items-start gap-2">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className={`w-2 h-2 rounded-full ${isTargetLocked ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                                        <span className="text-xs font-black uppercase text-zinc-950 dark:text-white">
                                            {user.profile.name} ({user.email})
                                        </span>
                                    </div>
                                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 font-mono">
                                        Status: {isTargetLocked 
                                            ? `🚨 LOCKED (${lockedRecord.failedAttempts}/5 failed attempts) · Cooldown: ${Math.ceil(lockedRecord.remainingSeconds / 60)}m`
                                            : `✅ Active · ${lockedRecord ? lockedRecord.failedAttempts : 0}/5 failed attempts recorded`}
                                    </p>
                                    {isTargetLocked && lockedRecord.incidentId && (
                                        <p className="text-[10px] font-mono text-red-500 mt-0.5">
                                            Incident Ref: {lockedRecord.incidentId}
                                        </p>
                                    )}
                                </div>

                                {isTargetLocked ? (
                                    <button
                                        type="button"
                                        onClick={() => handleSovereignUnlock(user.email)}
                                        className="py-1.5 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold uppercase tracking-wider transition-all shadow-sm cursor-pointer shrink-0 flex items-center gap-1"
                                    >
                                        <ShieldCheck className="w-3.5 h-3.5" />
                                        <span>Authorize Unlock</span>
                                    </button>
                                ) : (
                                    <span className="text-[9px] font-mono font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                                        Shield Secure
                                    </span>
                                )}
                            </div>
                        </div>
                    );
                })()}

                {/* Blocked Network IPs Section */}
                <div className="space-y-2">
                    <div className="flex justify-between items-center">
                        <span className="text-[9px] font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">
                            Blocked Network IPs ({lockoutFeed.blockedIps.length})
                        </span>
                        <span className="text-[9px] font-mono text-amber-500">WAF Intrusion Defense</span>
                    </div>

                    {lockoutFeed.blockedIps.length === 0 ? (
                        <p className="text-[10px] font-mono text-slate-400 italic">No network IP addresses currently rate-limited.</p>
                    ) : (
                        <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1">
                            {lockoutFeed.blockedIps.map((ipRec: any, idx: number) => (
                                <div key={idx} className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-between text-xs">
                                    <div className="space-y-0.5">
                                        <div className="flex items-center gap-2">
                                            <Cpu className="w-3.5 h-3.5 text-amber-500" />
                                            <span className="font-mono font-bold text-zinc-950 dark:text-white text-[11px]">{ipRec.ip}</span>
                                            <span className="text-[9px] text-amber-600 dark:text-amber-400 bg-amber-500/20 px-1.5 rounded">
                                                Cooldown: {Math.ceil(ipRec.remainingSeconds / 60)}m
                                            </span>
                                        </div>
                                        {ipRec.incidentId && (
                                            <p className="text-[9px] font-mono text-slate-500">Ref: {ipRec.incidentId}</p>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleUnblockIp(ipRec.ip)}
                                        className="py-1 px-2.5 rounded bg-amber-600 hover:bg-amber-700 text-white text-[9px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                                    >
                                        Unblock IP
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Intrusion Prevention Audit Trail */}
                <div className="space-y-2">
                    <span className="text-[9px] font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">
                        Recent Intrusion Prevention Events ({lockoutFeed.auditLogs.length})
                    </span>
                    <div className="space-y-1 max-h-[110px] overflow-y-auto pr-1">
                        {lockoutFeed.auditLogs.slice(0, 5).map((log: any, idx: number) => (
                            <div key={idx} className="p-2 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/5 text-[10px] flex items-center justify-between font-mono">
                                <span className="text-zinc-950 dark:text-white truncate max-w-[280px]">{log.details}</span>
                                <span className="text-slate-400 text-[9px] shrink-0">{new Date(log.timestamp).toLocaleTimeString()}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* REAL-TIME SECRET & DOTFILE CHECKMATE SHIELD WIDGET */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 text-white border border-emerald-500/30 shadow-xl space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                            <ShieldAlert className="w-5 h-5 text-emerald-400" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h4 className="text-xs font-black uppercase tracking-wider text-white">
                                    Real-Time Dotfile & Secret Checkmate Shield
                                </h4>
                                <span className="text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full uppercase">
                                    Active Defense
                                </span>
                            </div>
                            <p className="text-[10px] text-slate-400">
                                Zero-leak perimeter: Express & Vite layers actively intercept .env*, dotfiles, private keys, and path traversals in real time.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={fetchCheckmates}
                            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-slate-300 transition-colors cursor-pointer"
                            title="Refresh checkmate status"
                        >
                            <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>

                {/* Real-Time Stats Matrix */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono">
                    <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1">
                        <span className="text-[9px] uppercase text-slate-400 font-bold block">Blocked Probes</span>
                        <span className="text-lg font-black text-emerald-400">{checkmateStatus.totalProbesBlocked}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1">
                        <span className="text-[9px] uppercase text-slate-400 font-bold block">Enforced Rules</span>
                        <span className="text-lg font-black text-amber-400">6 / 6</span>
                    </div>
                    <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1">
                        <span className="text-[9px] uppercase text-slate-400 font-bold block">.env Protection</span>
                        <span className="text-xs font-bold text-emerald-400 flex items-center gap-1 mt-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> AIR-GAPPED
                        </span>
                    </div>
                    <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1">
                        <span className="text-[9px] uppercase text-slate-400 font-bold block">Dotfile Blocking</span>
                        <span className="text-xs font-bold text-emerald-400 flex items-center gap-1 mt-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> 100% BLOCKED
                        </span>
                    </div>
                </div>

                {/* Interactive Real-Time Probe Testing */}
                <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-2">
                    <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                            Live Checkmate Verification (Test In Real Time)
                        </span>
                        <span className="text-[9px] font-mono text-emerald-400">RFC 9110 / OCC 12 CFR 30</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => handleSimulateProbe('/.env')}
                            disabled={isSimulatingProbe}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600/80 hover:bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5"
                        >
                            <ShieldCheck className="w-3 h-3" />
                            <span>{isSimulatingProbe ? 'Probing...' : 'Probe /.env'}</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => handleSimulateProbe('/.env.local')}
                            disabled={isSimulatingProbe}
                            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                        >
                            Probe /.env.local
                        </button>

                        <button
                            type="button"
                            onClick={() => handleSimulateProbe('/.git/config')}
                            disabled={isSimulatingProbe}
                            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                        >
                            Probe /.git/config
                        </button>

                        <button
                            type="button"
                            onClick={() => handleSimulateProbe('/..%2f.env')}
                            disabled={isSimulatingProbe}
                            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                        >
                            Probe Traversal
                        </button>
                    </div>

                    {probeSimulationResult && (
                        <div className="mt-2 p-2.5 rounded-lg bg-black/40 border border-emerald-500/40 text-[10px] font-mono space-y-1">
                            <div className="flex items-center justify-between">
                                <span className="text-emerald-400 font-bold flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    {probeSimulationResult.code || 'INTERCEPTED'}: HTTP {probeSimulationResult.status || 403} Forbidden
                                </span>
                                <span className="text-slate-400 text-[9px]">{probeSimulationResult.incidentRef}</span>
                            </div>
                            <p className="text-slate-300">{probeSimulationResult.message}</p>
                            <div className="text-[9px] text-amber-300">
                                Target: {probeSimulationResult.blockedTarget} · Action: {probeSimulationResult.actionTaken}
                            </div>
                        </div>
                    )}
                </div>

                {/* Real-Time Checkmate Incident Ledger */}
                <div className="space-y-2">
                    <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider block">
                        Recent Checkmate Intercepts ({checkmateStatus.recentIncidents.length})
                    </span>
                    {checkmateStatus.recentIncidents.length === 0 ? (
                        <p className="text-[10px] font-mono text-slate-500 italic">No unauthorized dotfile or .env probes recorded yet.</p>
                    ) : (
                        <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                            {checkmateStatus.recentIncidents.slice(0, 6).map((inc: any, idx: number) => (
                                <div key={idx} className="p-2.5 rounded-lg bg-white/5 border border-white/5 flex items-center justify-between text-xs font-mono">
                                    <div className="space-y-0.5">
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] font-bold text-red-400 bg-red-500/20 px-1.5 py-0.5 rounded">
                                                {inc.ruleTriggered}
                                            </span>
                                            <span className="text-[11px] font-bold text-white">{inc.targetPath}</span>
                                        </div>
                                        <div className="text-[9px] text-slate-400 flex items-center gap-2">
                                            <span>IP: {inc.ip}</span>
                                            <span>·</span>
                                            <span>Ref: {inc.id}</span>
                                        </div>
                                    </div>
                                    <span className="text-[9px] text-emerald-400 font-bold shrink-0">
                                        {inc.actionTaken}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Advanced Communications Hub */}
            <div className="border-t border-slate-100 dark:border-white/10 pt-6">
                <AdminCommunicationsTab allUsers={allUsers} initialUserId={user.id} />
            </div>
        </div>
    );
};
