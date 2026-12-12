import React, { useState, useEffect } from 'react';
import { 
    ShieldAlert, 
    Lock, 
    Unlock, 
    Key, 
    AlertTriangle, 
    CheckCircle2, 
    XCircle, 
    Terminal, 
    Cpu, 
    Radio, 
    PhoneCall,
    ExternalLink,
    RefreshCw,
    ShieldOff
} from 'lucide-react';
import { UserProfile } from '../types';
import { db } from '../services/database';
import { triggerHaptic } from '../utils/haptics';

interface GlobalEmergencyLockScreenProps {
    user?: UserProfile | null;
    lockDetails?: {
        isLocked: boolean;
        lockedAt?: string;
        lockedBy?: string;
        reason?: string;
        incidentId?: string;
        overrideCode?: string;
    };
    onUnlock: () => void;
}

export const GlobalEmergencyLockScreen: React.FC<GlobalEmergencyLockScreenProps> = ({
    user,
    lockDetails,
    onUnlock
}) => {
    const [overrideCode, setOverrideCode] = useState('');
    const [isVerifying, setIsVerifying] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [elapsedTime, setElapsedTime] = useState('00:00:00');
    const [showDirectAdminBypass, setShowDirectAdminBypass] = useState(false);

    const incidentId = lockDetails?.incidentId || 'SEC-LOCK-88902';
    const lockReason = lockDetails?.reason || 'Institutional Capital Protection & Threat Mitigation Protocol';
    const lockedTime = lockDetails?.lockedAt ? new Date(lockDetails.lockedAt) : new Date();

    // Elapsed timer calculation
    useEffect(() => {
        const updateTimer = () => {
            const now = new Date().getTime();
            const start = lockedTime.getTime();
            const diff = Math.max(0, now - start);
            
            const hours = Math.floor(diff / (1000 * 60 * 60));
            const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const secs = Math.floor((diff % (1000 * 60)) / 1000);
            
            setElapsedTime(
                `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
            );
        };

        updateTimer();
        const interval = setInterval(updateTimer, 1000);
        return () => clearInterval(interval);
    }, [lockedTime]);

    // Check if user is super admin to offer 1-click override
    useEffect(() => {
        if (user?.role === 'super_admin' || user?.role === 'admin') {
            setShowDirectAdminBypass(true);
        }
    }, [user]);

    const handleVerifyOverride = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        if (!overrideCode.trim()) {
            setError('Please enter an Admin Override Key or Code.');
            triggerHaptic(20);
            return;
        }

        setIsVerifying(true);
        setError(null);
        triggerHaptic(10);

        try {
            const isValid = await db.verifyAdminOverride(overrideCode);
            if (isValid) {
                setSuccessMessage('Admin Override Key Verified. Disengaging Global Emergency Lockdown...');
                triggerHaptic([10, 50, 10]);

                // Globally disengage emergency lock
                await db.setEmergencyLock(false, {
                    lockedBy: user?.name || 'Administrator Override',
                    reason: 'Admin Master Override Executed'
                });

                try {
                    const { socket } = await import('../services/socket');
                    socket.emit('admin:emergency_override_unlock', {
                        overrideCode,
                        unlockedBy: user?.email || 'admin@firstpacific.com'
                    });
                } catch (err) {
                    console.warn('[Override] Socket emission error:', err);
                }

                setTimeout(() => {
                    onUnlock();
                }, 1200);
            } else {
                setError('Invalid Admin Override Key. Verification rejected by Sovereign Enclave.');
                triggerHaptic([50, 100, 50]);
            }
        } catch (err: any) {
            setError(err.message || 'Verification failed. Please contact System Operations.');
        } finally {
            setIsVerifying(false);
        }
    };

    const handleAdminDirectDisengage = async () => {
        setIsVerifying(true);
        setError(null);
        triggerHaptic([10, 50, 10]);

        try {
            await db.setEmergencyLock(false, {
                lockedBy: user?.name || user?.email || 'Super Admin Console',
                reason: 'Direct Admin Console Override'
            });

            try {
                const { socket } = await import('../services/socket');
                socket.emit('admin:toggle_emergency_lock', {
                    isEnabled: false,
                    lockedBy: user?.name || 'Super Admin',
                    reason: 'Disengaged by Super Admin'
                });
            } catch (err) {
                console.warn('[Direct Override] Socket error:', err);
            }

            setSuccessMessage('Global Emergency Lock disengaged by Administrator.');
            setTimeout(() => {
                onUnlock();
            }, 1000);
        } catch (err: any) {
            setError(err.message || 'Direct disengage failed.');
        } finally {
            setIsVerifying(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/95 backdrop-blur-2xl p-4 sm:p-6 overflow-y-auto">
            {/* Ambient Background Glow */}
            <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-rose-600/15 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 w-[32rem] h-64 bg-amber-600/10 rounded-full blur-3xl pointer-events-none"></div>

            <div className="relative w-full max-w-2xl bg-slate-900 border border-rose-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-rose-950/50 text-center z-10 my-auto">
                {/* Hazard Top Strip */}
                <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-rose-600 via-amber-500 to-rose-600 rounded-t-3xl animate-pulse"></div>

                {/* Emergency Badge & Beacon */}
                <div className="flex items-center justify-center gap-2 mb-4">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.25em] bg-rose-500/15 text-rose-400 border border-rose-500/30">
                        <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
                        CRITICAL PROTOCOL 00-LOCK
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-slate-800 text-slate-300 border border-white/10">
                        <Radio className="w-3 h-3 text-rose-400 animate-pulse" />
                        ID: {incidentId}
                    </span>
                </div>

                {/* Main Icon */}
                <div className="mx-auto w-20 h-20 bg-rose-500/10 border-2 border-rose-500/40 rounded-2xl flex items-center justify-center mb-5 shadow-[0_0_30px_rgba(244,63,94,0.25)] relative">
                    <ShieldAlert className="w-10 h-10 text-rose-500 animate-bounce" />
                    <div className="absolute -bottom-1 -right-1 bg-amber-500 rounded-full p-1 border-2 border-slate-900">
                        <Lock className="w-3.5 h-3.5 text-slate-950" />
                    </div>
                </div>

                {/* Headline */}
                <h1 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight mb-2">
                    Global Emergency Lock Active
                </h1>
                <p className="text-sm font-bold text-rose-400 uppercase tracking-widest mb-4">
                    All Outgoing Transactions Frozen &bull; Session Locked
                </p>

                {/* Directive Explanation */}
                <div className="bg-slate-950/80 border border-white/10 rounded-2xl p-4 sm:p-5 text-left mb-6 space-y-3">
                    <div className="flex items-start gap-3">
                        <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                        <div className="text-xs text-slate-300 leading-relaxed">
                            <p className="font-semibold text-white mb-1">
                                Institutional Security Directive Enacted:
                            </p>
                            <p className="text-slate-400">
                                {lockReason}
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-white/5 font-mono text-[11px]">
                        <div className="bg-slate-900/60 p-2 rounded-lg border border-white/5">
                            <span className="text-slate-500 block text-[9px] uppercase font-sans">Outgoing Rails</span>
                            <span className="text-rose-400 font-bold">SUSPENDED</span>
                        </div>
                        <div className="bg-slate-900/60 p-2 rounded-lg border border-white/5">
                            <span className="text-slate-500 block text-[9px] uppercase font-sans">Ledger State</span>
                            <span className="text-emerald-400 font-bold">SECURED</span>
                        </div>
                        <div className="bg-slate-900/60 p-2 rounded-lg border border-white/5">
                            <span className="text-slate-500 block text-[9px] uppercase font-sans">Lock Duration</span>
                            <span className="text-amber-400 font-bold">{elapsedTime}</span>
                        </div>
                    </div>
                </div>

                {/* Feedback Alerts */}
                {error && (
                    <div className="mb-5 bg-rose-500/10 border border-rose-500/30 rounded-xl p-3.5 flex items-center gap-3 text-left">
                        <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                        <p className="text-xs text-rose-300 font-medium">{error}</p>
                    </div>
                )}

                {successMessage && (
                    <div className="mb-5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3.5 flex items-center gap-3 text-left">
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                        <p className="text-xs text-emerald-300 font-medium">{successMessage}</p>
                    </div>
                )}

                {/* Admin Override Section */}
                <div className="bg-slate-950 border border-rose-500/20 rounded-2xl p-5 text-left space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-white">
                            <Key className="w-4 h-4 text-amber-400" />
                            <span>Administrator Override Gateway</span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-400">RESTRICTED ACCESS</span>
                    </div>

                    <p className="text-[11px] text-slate-400 leading-normal">
                        To disengage this lockdown or resume session operations, authorized compliance officers and administrators must provide the master override credentials.
                    </p>

                    <form onSubmit={handleVerifyOverride} className="space-y-3">
                        <div className="relative">
                            <input 
                                type="password"
                                value={overrideCode}
                                onChange={(e) => setOverrideCode(e.target.value)}
                                placeholder="Enter Admin Override Key (e.g. SOVEREIGN-990-OVERRIDE)"
                                disabled={isVerifying || !!successMessage}
                                className="w-full bg-slate-900 border border-white/10 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 text-white rounded-xl px-4 py-3 text-xs font-mono placeholder:text-slate-500 outline-none transition-all"
                            />
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2">
                            <button
                                type="submit"
                                disabled={isVerifying || !!successMessage}
                                className="flex-1 py-3 px-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-amber-500/20 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {isVerifying ? (
                                    <>
                                        <RefreshCw className="w-4 h-4 animate-spin" />
                                        <span>Verifying Credentials...</span>
                                    </>
                                ) : (
                                    <>
                                        <Unlock className="w-4 h-4" />
                                        <span>Execute Admin Override</span>
                                    </>
                                )}
                            </button>

                            {showDirectAdminBypass && (
                                <button
                                    type="button"
                                    onClick={handleAdminDirectDisengage}
                                    disabled={isVerifying || !!successMessage}
                                    className="py-3 px-4 bg-rose-600 hover:bg-rose-500 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-rose-950/30 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    <ShieldOff className="w-4 h-4" />
                                    <span>SuperAdmin Disengage</span>
                                </button>
                            )}
                        </div>
                    </form>
                </div>

                {/* Footer Help */}
                <div className="mt-6 pt-4 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500">
                    <span>First Pacific Sovereign Enclave &bull; 256-bit Hardware Security</span>
                    <span className="font-mono text-slate-400">Node Status: Isolated</span>
                </div>
            </div>
        </div>
    );
};
