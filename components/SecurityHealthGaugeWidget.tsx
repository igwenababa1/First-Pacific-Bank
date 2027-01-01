import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
    ShieldCheck, 
    Smartphone, 
    KeyRound, 
    CheckCircle2, 
    X, 
    Trash2, 
    Plus,
    Lock
} from 'lucide-react';
import { triggerSuccessHaptic, triggerHaptic } from '../utils/haptics';
import { ContextTooltip } from './ContextTooltip';

interface TrustedDevice {
    id: string;
    name: string;
    type: 'mobile' | 'desktop' | 'tablet';
    location: string;
    lastActive: string;
    isCurrentDevice?: boolean;
}

const DEFAULT_DEVICES: TrustedDevice[] = [
    {
        id: 'dev_1',
        name: 'iPhone 15 Pro Max (Primary Enclave)',
        type: 'mobile',
        location: 'New York, NY',
        lastActive: 'Active Session',
        isCurrentDevice: true
    },
    {
        id: 'dev_2',
        name: 'MacBook Pro M3 Max (Workstation)',
        type: 'desktop',
        location: 'New York, NY',
        lastActive: '2 hours ago',
        isCurrentDevice: false
    }
];

export const SecurityHealthGaugeWidget: React.FC = () => {
    const [mfaEnabled, setMfaEnabled] = useState<boolean>(() => {
        const saved = localStorage.getItem('mfa_enabled');
        return saved !== null ? JSON.parse(saved) : true;
    });

    const [devices, setDevices] = useState<TrustedDevice[]>(() => {
        const saved = localStorage.getItem('trusted_devices');
        return saved !== null ? JSON.parse(saved) : DEFAULT_DEVICES;
    });

    const [verificationLevel, setVerificationLevel] = useState<number>(() => {
        const saved = localStorage.getItem('account_verification_level');
        return saved !== null ? parseInt(saved, 10) : 3;
    });

    const [isManageDevicesModalOpen, setIsManageDevicesModalOpen] = useState(false);
    const [isVerificationModalOpen, setIsVerificationModalOpen] = useState(false);
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    useEffect(() => {
        localStorage.setItem('mfa_enabled', JSON.stringify(mfaEnabled));
    }, [mfaEnabled]);

    useEffect(() => {
        localStorage.setItem('trusted_devices', JSON.stringify(devices));
    }, [devices]);

    useEffect(() => {
        localStorage.setItem('account_verification_level', verificationLevel.toString());
    }, [verificationLevel]);

    const showToast = (msg: string) => {
        setToastMessage(msg);
        setTimeout(() => setToastMessage(null), 3000);
    };

    const mfaScore = mfaEnabled ? 35 : 0;

    let deviceScore = 35;
    if (devices.length === 0) deviceScore = 10;
    else if (devices.length > 2 && devices.length <= 4) deviceScore = 25;
    else if (devices.length > 4) deviceScore = 15;

    let verificationScore = 30;
    if (verificationLevel === 2) verificationScore = 20;
    else if (verificationLevel === 1) verificationScore = 10;

    const totalScore = mfaScore + deviceScore + verificationScore;

    let statusText = 'Optimal Enclave Posture';
    let statusColorClass = 'text-emerald-400';

    if (totalScore < 50) {
        statusText = 'Action Required';
        statusColorClass = 'text-rose-400';
    } else if (totalScore < 85) {
        statusText = 'Standard Posture';
        statusColorClass = 'text-amber-300';
    }

    const toggleMfa = () => {
        const nextState = !mfaEnabled;
        setMfaEnabled(nextState);
        triggerSuccessHaptic();
        showToast(nextState ? 'Hardware Multi-Factor Authentication Activated' : 'Hardware Multi-Factor Authentication Paused');
    };

    const removeDevice = (id: string) => {
        setDevices(prev => prev.filter(d => d.id !== id));
        triggerHaptic(15);
        showToast('Hardware enclave revoked from trusted registry.');
    };

    const addDevice = () => {
        const newDev: TrustedDevice = {
            id: `dev_${Date.now()}`,
            name: 'iPad Pro M4 (Hardware Key)',
            type: 'tablet',
            location: 'New York, NY',
            lastActive: 'Just attested'
        };
        setDevices(prev => [...prev, newDev]);
        triggerSuccessHaptic();
        showToast('New hardware enclave attested');
    };

    const radius = 58;
    const strokeWidth = 10;
    const circumference = Math.PI * radius;
    const strokeDashoffset = circumference - (totalScore / 100) * circumference;

    return (
        <div className="bank-widget-card bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-7 shadow-widget relative overflow-hidden flex flex-col justify-between text-slate-900 dark:text-white" id="security-health-gauge-widget">
            {/* Header */}
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800 mb-4">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/30 rounded-xl text-emerald-600 dark:text-emerald-400">
                        <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                        <ContextTooltip
                            title="Zero-Trust Identity & Security Posture"
                            category="SECURITY"
                            formula="Attestation = 2FA (35pts) + Enclave Fleet (35pts) + KYC Tier (30pts)"
                            content="Continuous zero-trust security assessment evaluating multi-factor authentication, cryptographic passkeys, and verified hardware enclave attestations."
                            side="bottom"
                            align="start"
                        >
                            <h3 className="text-base font-semibold text-slate-900 dark:text-white cursor-help hover:text-amber-600 dark:hover:text-amber-300 transition-colors font-serif">
                                Cryptographic & Fiduciary Security Posture
                            </h3>
                        </ContextTooltip>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">FIPS 140-2 Level 3 Hardware Enclave & Identity Attestation</p>
                    </div>
                </div>

                <div className="flex items-center gap-2 text-xs font-medium">
                    <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span className={statusColorClass}>{statusText}</span>
                    <span className="text-slate-400 dark:text-slate-500">·</span>
                    <span className="font-mono tabular-nums text-slate-900 dark:text-white font-semibold">{totalScore}/100</span>
                </div>
            </div>

            {/* Gauge + Metrics Grid */}
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                {/* Gauge Center Visual */}
                <div className="lg:col-span-4 relative flex flex-col items-center justify-center py-2 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800/80">
                    <svg className="w-48 h-28 text-slate-200 dark:text-slate-800" viewBox="0 0 140 80">
                        <defs>
                            <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="#D4AF37" />
                                <stop offset="50%" stopColor="#10B981" />
                                <stop offset="100%" stopColor="#34D399" />
                            </linearGradient>
                        </defs>

                        <path
                            d="M 12 70 A 58 58 0 0 1 128 70"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={strokeWidth}
                            strokeLinecap="round"
                        />

                        <path
                            d="M 12 70 A 58 58 0 0 1 128 70"
                            fill="none"
                            stroke="url(#scoreGradient)"
                            strokeWidth={strokeWidth}
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={strokeDashoffset}
                            style={{ transition: 'stroke-dashoffset 0.8s ease-out' }}
                        />
                    </svg>

                    <div className="absolute top-11 flex flex-col items-center text-center">
                        <span className="text-3xl font-bold font-mono tabular-nums tracking-tight text-slate-900 dark:text-white">
                            {totalScore}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                            Attestation Index
                        </span>
                    </div>
                </div>

                {/* Metrics Breakdown Grid */}
                <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    {/* 1. MFA Metric */}
                    <div 
                        onClick={toggleMfa}
                        className="p-4 bg-slate-50 dark:bg-slate-900/75 hover:bg-slate-100 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800/90 hover:border-slate-300 dark:hover:border-slate-700 rounded-2xl cursor-pointer transition-colors group"
                    >
                        <div className="flex items-center justify-between mb-2">
                            <KeyRound className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                            <span className={`text-xs font-semibold font-mono tabular-nums ${mfaEnabled ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                {mfaEnabled ? '+35 pts' : '0 pts'}
                            </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">Hardware MFA & Passkey</p>
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-200 dark:border-slate-800/80 text-xs">
                            <span className="text-slate-500 dark:text-slate-400">{mfaEnabled ? 'Enforced' : 'Suspended'}</span>
                            <span className="font-medium text-amber-600 dark:text-amber-300 group-hover:underline">Configure</span>
                        </div>
                    </div>

                    {/* 2. Trusted Devices Metric */}
                    <div 
                        onClick={() => setIsManageDevicesModalOpen(true)}
                        className="p-4 bg-slate-50 dark:bg-slate-900/75 hover:bg-slate-100 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800/90 hover:border-slate-300 dark:hover:border-slate-700 rounded-2xl cursor-pointer transition-colors group"
                    >
                        <div className="flex items-center justify-between mb-2">
                            <Smartphone className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                            <span className="text-xs font-semibold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                                +{deviceScore} pts
                            </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">Authorized Enclaves</p>
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-200 dark:border-slate-800/80 text-xs">
                            <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">{devices.length} Registered</span>
                            <span className="font-medium text-emerald-600 dark:text-emerald-400 group-hover:underline">Inspect</span>
                        </div>
                    </div>

                    {/* 3. Account Verification Metric */}
                    <div 
                        onClick={() => setIsVerificationModalOpen(true)}
                        className="p-4 bg-slate-50 dark:bg-slate-900/75 hover:bg-slate-100 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800/90 hover:border-slate-300 dark:hover:border-slate-700 rounded-2xl cursor-pointer transition-colors group"
                    >
                        <div className="flex items-center justify-between mb-2">
                            <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                            <span className="text-xs font-semibold font-mono tabular-nums text-sky-600 dark:text-sky-400">
                                +{verificationScore} pts
                            </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">Fiduciary Clearance</p>
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-200 dark:border-slate-800/80 text-xs">
                            <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">Tier-{verificationLevel} Active</span>
                            <span className="font-medium text-sky-600 dark:text-sky-400 group-hover:underline">Review</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Quick Toast Notification */}
            <AnimatePresence>
                {toastMessage && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute bottom-4 right-6 bg-white dark:bg-slate-900 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-xs font-medium px-4 py-2.5 rounded-xl shadow-xl z-20 flex items-center gap-2"
                    >
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>{toastMessage}</span>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Manage Trusted Devices Modal */}
            <AnimatePresence>
                {isManageDevicesModalOpen && (
                    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[200] flex items-center justify-center p-4">
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.96 }}
                            className="bg-[#070b13] border border-slate-800 w-full max-w-md rounded-3xl p-6 text-left shadow-2xl relative text-white"
                        >
                            <button 
                                onClick={() => setIsManageDevicesModalOpen(false)}
                                className="absolute top-5 right-5 text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>

                            <div className="flex items-center gap-3 mb-5">
                                <div className="p-2.5 bg-emerald-950/60 border border-emerald-500/30 text-emerald-400 rounded-xl">
                                    <Smartphone className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-white font-serif">Authorized Hardware Enclaves</h3>
                                    <p className="text-xs text-slate-400">Devices permitted for cryptographic signing</p>
                                </div>
                            </div>

                            <div className="space-y-2.5 mb-6">
                                {devices.map(device => (
                                    <div key={device.id} className="p-3.5 bg-slate-900/90 border border-slate-800 rounded-2xl flex items-center justify-between">
                                        <div>
                                            <p className="text-xs font-semibold text-white flex items-center gap-2">
                                                <span>{device.name}</span>
                                                {device.isCurrentDevice && (
                                                    <span className="text-[10px] font-mono text-emerald-400">· Current</span>
                                                )}
                                            </p>
                                            <p className="text-[11px] text-slate-400 mt-0.5">
                                                {device.location} · {device.lastActive}
                                            </p>
                                        </div>

                                        {!device.isCurrentDevice && (
                                            <button 
                                                onClick={() => removeDevice(device.id)}
                                                className="p-2 text-rose-400 hover:bg-rose-950/50 rounded-xl transition-colors cursor-pointer"
                                                title="Revoke Enclave"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>

                            <div className="flex gap-2.5">
                                <button
                                    onClick={addDevice}
                                    className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                    <Plus className="w-4 h-4" />
                                    <span>Register Hardware Key</span>
                                </button>
                                <button
                                    onClick={() => setIsManageDevicesModalOpen(false)}
                                    className="px-4 py-3 bg-slate-800 text-slate-200 font-semibold text-xs rounded-xl hover:bg-slate-700 cursor-pointer"
                                >
                                    Close
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Account Verification Modal */}
            <AnimatePresence>
                {isVerificationModalOpen && (
                    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[200] flex items-center justify-center p-4">
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.96 }}
                            className="bg-[#070b13] border border-slate-800 w-full max-w-md rounded-3xl p-6 text-left shadow-2xl relative text-white"
                        >
                            <button 
                                onClick={() => setIsVerificationModalOpen(false)}
                                className="absolute top-5 right-5 text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>

                            <div className="flex items-center gap-3 mb-5">
                                <div className="p-2.5 bg-sky-950/60 border border-sky-500/30 text-sky-400 rounded-xl">
                                    <ShieldCheck className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-white font-serif">Fiduciary Clearance Tier</h3>
                                    <p className="text-xs text-slate-400">Regulatory KYC & Wire Settlement Standing</p>
                                </div>
                            </div>

                            <div className="space-y-3 mb-6">
                                {[
                                    { level: 3, title: 'Tier 3: Sovereign Institutional', desc: 'Uncapped Fedwire & SWIFT RTGS settlement, hardware enclave signing.', pts: 30 },
                                    { level: 2, title: 'Tier 2: Private Client Verified', desc: 'Standard wire limits ($250,000/day), biometric attestation enabled.', pts: 20 },
                                    { level: 1, title: 'Tier 1: Associate Verification', desc: 'Domestic ACH & book transfers ($25,000/day).', pts: 10 },
                                ].map(item => (
                                    <div 
                                        key={item.level}
                                        onClick={() => {
                                            setVerificationLevel(item.level);
                                            triggerSuccessHaptic();
                                            showToast(`Fiduciary clearance set to Tier ${item.level}`);
                                        }}
                                        className={`p-4 border rounded-2xl cursor-pointer transition-colors ${
                                            verificationLevel === item.level
                                                ? 'bg-emerald-950/30 border-emerald-500/50 text-white'
                                                : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-semibold text-white">{item.title}</span>
                                            <span className="text-xs font-mono tabular-nums font-semibold text-emerald-400">
                                                +{item.pts} pts
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">{item.desc}</p>
                                    </div>
                                ))}
                            </div>

                            <button
                                onClick={() => setIsVerificationModalOpen(false)}
                                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                            >
                                Confirm Clearance Standing
                            </button>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};
