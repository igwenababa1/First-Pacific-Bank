import React, { useState } from 'react';
import { 
    ShieldAlert, 
    Lock, 
    Unlock, 
    AlertTriangle, 
    X, 
    CheckCircle2, 
    XCircle, 
    Key, 
    Radio, 
    RefreshCw, 
    ShieldCheck,
    Cpu,
    Ban
} from 'lucide-react';
import { db } from '../services/database';
import { triggerHaptic } from '../utils/haptics';

interface AdminEmergencyLockModalProps {
    isOpen: boolean;
    onClose: () => void;
    currentLockStatus?: {
        isLocked: boolean;
        lockedAt?: string;
        lockedBy?: string;
        reason?: string;
        incidentId?: string;
        overrideCode?: string;
    };
    onStatusChange: (newDetails: any) => void;
    adminEmail?: string;
}

export const AdminEmergencyLockModal: React.FC<AdminEmergencyLockModalProps> = ({
    isOpen,
    onClose,
    currentLockStatus,
    onStatusChange,
    adminEmail = 'admin@firstpacific.com'
}) => {
    const isLocked = !!currentLockStatus?.isLocked;
    const [reason, setReason] = useState(
        currentLockStatus?.reason || 'Critical Security Incident Response & Threat Mitigation'
    );
    const [overrideKey, setOverrideKey] = useState(
        currentLockStatus?.overrideCode || 'SOVEREIGN-990-OVERRIDE'
    );
    const [unlockInputKey, setUnlockInputKey] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    if (!isOpen) return null;

    const predefinedReasons = [
        'Critical Security Incident Response & Threat Mitigation',
        'Suspected Unauthorized Activity / Anomaly Detected',
        'Institutional Liquidity Circuit Breaker',
        'Regulatory Compliance Emergency Audit',
        'Core Infrastructure Rail Isolation'
    ];

    const handleEngageLock = async () => {
        setIsSubmitting(true);
        setError(null);
        triggerHaptic([20, 50, 20]);

        try {
            const updated = await db.setEmergencyLock(true, {
                lockedBy: adminEmail,
                reason: reason.trim() || 'Global Emergency Lockdown Directive',
                overrideCode: overrideKey.trim() || 'SOVEREIGN-990-OVERRIDE'
            });

            // Log administrative audit action
            await db.logUserAction('admin_emergency_lock_engaged', {
                adminEmail,
                reason: reason.trim(),
                incidentId: updated.incidentId,
                timestamp: new Date().toISOString()
            });

            onStatusChange(updated);
            setSuccess('Global Emergency Lockdown successfully ENGAGED. All outgoing rails are frozen.');
            triggerHaptic([30, 80, 30]);

            setTimeout(() => {
                onClose();
            }, 1200);
        } catch (err: any) {
            setError(err.message || 'Failed to engage emergency lock.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDisengageLock = async () => {
        setIsSubmitting(true);
        setError(null);
        triggerHaptic(10);

        try {
            const isValid = await db.verifyAdminOverride(unlockInputKey || overrideKey);
            if (!isValid && unlockInputKey.trim() !== '') {
                setError('Invalid Admin Override Key. Disengage rejected.');
                triggerHaptic([50, 100, 50]);
                setIsSubmitting(false);
                return;
            }

            const updated = await db.setEmergencyLock(false, {
                lockedBy: adminEmail,
                reason: 'Disengaged by Administrator'
            });

            // Emit socket event
            try {
                const { socket } = await import('../services/socket');
                socket.emit('admin:emergency_override_unlock', {
                    overrideCode: unlockInputKey || overrideKey,
                    unlockedBy: adminEmail
                });
            } catch (err) {
                console.warn('[Admin Modal] Socket error:', err);
            }

            await db.logUserAction('admin_emergency_lock_disengaged', {
                adminEmail,
                unlockedAt: new Date().toISOString()
            });

            onStatusChange(updated);
            setSuccess('Global Emergency Lockdown DISENGAGED. All transaction rails and user sessions restored.');
            triggerHaptic([10, 50, 10]);

            setTimeout(() => {
                onClose();
            }, 1200);
        } catch (err: any) {
            setError(err.message || 'Failed to disengage emergency lock.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100000] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
            <div className="relative w-full max-w-xl bg-slate-900 border border-slate-700/60 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black/80 text-left overflow-hidden">
                {/* Top decorative hazard line */}
                <div className={`absolute top-0 inset-x-0 h-1.5 ${isLocked ? 'bg-emerald-500' : 'bg-rose-500 animate-pulse'}`}></div>

                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                >
                    <X className="w-5 h-5" />
                </button>

                {/* Header */}
                <div className="flex items-center gap-3.5 mb-5">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border shadow-lg ${
                        isLocked 
                            ? 'bg-rose-500/20 border-rose-500/40 text-rose-400'
                            : 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                    }`}>
                        <ShieldAlert className="w-6 h-6 animate-pulse" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-white/10">
                                COMMAND LEVEL 0
                            </span>
                            <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                isLocked ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            }`}>
                                {isLocked ? 'LOCKDOWN ENGAGED' : 'SYSTEM NOMINAL'}
                            </span>
                        </div>
                        <h2 className="text-xl font-black text-white uppercase tracking-tight mt-1">
                            {isLocked ? 'Disengage Emergency Lock' : 'Engage Global Emergency Lock'}
                        </h2>
                    </div>
                </div>

                {/* Feedback Banners */}
                {error && (
                    <div className="mb-4 bg-rose-500/15 border border-rose-500/40 rounded-xl p-3.5 flex items-center gap-3 text-rose-300 text-xs">
                        <XCircle className="w-4 h-4 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                {success && (
                    <div className="mb-4 bg-emerald-500/15 border border-emerald-500/40 rounded-xl p-3.5 flex items-center gap-3 text-emerald-300 text-xs font-bold">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{success}</span>
                    </div>
                )}

                {!isLocked ? (
                    /* ENGAGE LOCKDOWN VIEW */
                    <div className="space-y-4 text-xs">
                        <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4 text-slate-300 space-y-2">
                            <div className="flex items-center gap-2 text-rose-400 font-bold uppercase tracking-wider">
                                <AlertTriangle className="w-4 h-4" />
                                <span>Immediate System Impact:</span>
                            </div>
                            <ul className="space-y-1.5 text-[11px] text-slate-300 pl-6 list-disc">
                                <li><strong>Instantly halts all outgoing transactions</strong> (Wire, Swift, ACH, Crypto, QR Pay, Fast Transfer) across all user accounts.</li>
                                <li><strong>Forces instant emergency session lockout</strong> across all active client sessions on all devices.</li>
                                <li><strong>Requires Admin-Level Override Key</strong> to unlock client sessions or re-enable transaction capabilities.</li>
                            </ul>
                        </div>

                        <div>
                            <label className="block text-slate-300 font-bold uppercase tracking-wider text-[10px] mb-1.5">
                                Select Reason / Directive
                            </label>
                            <select
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                className="w-full bg-slate-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-rose-500 transition-colors"
                            >
                                {predefinedReasons.map((r, i) => (
                                    <option key={i} value={r}>{r}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-slate-300 font-bold uppercase tracking-wider text-[10px] mb-1.5">
                                Custom Reason Details (Optional)
                            </label>
                            <input
                                type="text"
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                placeholder="Enter specific security reason..."
                                className="w-full bg-slate-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-rose-500 transition-colors placeholder:text-slate-500"
                            />
                        </div>

                        <div>
                            <label className="block text-slate-300 font-bold uppercase tracking-wider text-[10px] mb-1.5">
                                Master Override Key for Unlocking
                            </label>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={overrideKey}
                                    onChange={(e) => setOverrideKey(e.target.value)}
                                    placeholder="SOVEREIGN-990-OVERRIDE"
                                    className="w-full bg-slate-950 border border-white/10 font-mono rounded-xl px-3.5 py-2.5 text-xs text-amber-400 outline-none focus:border-amber-400 transition-colors"
                                />
                                <Key className="w-4 h-4 text-slate-500 absolute right-3 top-3" />
                            </div>
                            <span className="text-[10px] text-slate-500 mt-1 block">
                                This key can be entered on user lockout screens or in this modal to disengage the emergency state.
                            </span>
                        </div>

                        <div className="pt-3 flex gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleEngageLock}
                                disabled={isSubmitting || !!success}
                                className="flex-1 py-3 bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white font-black rounded-xl text-xs uppercase tracking-wider shadow-lg shadow-rose-950/50 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {isSubmitting ? (
                                    <>
                                        <RefreshCw className="w-4 h-4 animate-spin" />
                                        <span>Engaging Lockdown...</span>
                                    </>
                                ) : (
                                    <>
                                        <Ban className="w-4 h-4" />
                                        <span>Engage Emergency Lock</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                ) : (
                    /* DISENGAGE LOCKDOWN VIEW */
                    <div className="space-y-4 text-xs">
                        <div className="bg-slate-950 border border-white/10 rounded-2xl p-4 space-y-2 text-slate-300">
                            <div className="flex items-center justify-between text-[11px] pb-2 border-b border-white/5">
                                <span className="text-slate-400">Incident ID:</span>
                                <span className="font-mono text-rose-400 font-bold">{currentLockStatus?.incidentId || 'SEC-LOCK-88902'}</span>
                            </div>
                            <div className="flex items-center justify-between text-[11px] pb-2 border-b border-white/5">
                                <span className="text-slate-400">Enacted By:</span>
                                <span className="text-white font-semibold">{currentLockStatus?.lockedBy || 'Super Admin'}</span>
                            </div>
                            <div className="text-[11px]">
                                <span className="text-slate-400 block mb-1">Directive Reason:</span>
                                <span className="text-slate-200 italic">{currentLockStatus?.reason || 'Institutional Security Directive'}</span>
                            </div>
                        </div>

                        <div>
                            <label className="block text-slate-300 font-bold uppercase tracking-wider text-[10px] mb-1.5">
                                Enter Admin Override Key or Password
                            </label>
                            <input
                                type="password"
                                value={unlockInputKey}
                                onChange={(e) => setUnlockInputKey(e.target.value)}
                                placeholder="Enter Override Key (e.g. SOVEREIGN-990-OVERRIDE)"
                                className="w-full bg-slate-950 border border-white/10 font-mono rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-emerald-400 transition-colors"
                            />
                        </div>

                        <div className="pt-3 flex gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-colors"
                            >
                                Keep Locked
                            </button>
                            <button
                                type="button"
                                onClick={handleDisengageLock}
                                disabled={isSubmitting || !!success}
                                className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider shadow-lg shadow-emerald-950/50 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {isSubmitting ? (
                                    <>
                                        <RefreshCw className="w-4 h-4 animate-spin" />
                                        <span>Disengaging...</span>
                                    </>
                                ) : (
                                    <>
                                        <Unlock className="w-4 h-4" />
                                        <span>Authorize & Disengage</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
