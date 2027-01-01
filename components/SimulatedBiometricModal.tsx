import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
    Fingerprint, 
    ScanFace, 
    ShieldCheck, 
    CheckCircle2, 
    Lock, 
    Cpu, 
    Zap, 
    RefreshCw, 
    X, 
    Activity, 
    Sparkles,
    KeyRound,
    Check,
    Volume2,
    VolumeX
} from 'lucide-react';
import { Haptics } from '../utils/haptics';
import { VerificationLevel, UserProfile } from '../types';

interface SimulatedBiometricModalProps {
    isOpen: boolean;
    onClose: () => void;
    onVerified: (level: VerificationLevel) => void;
    userProfile?: UserProfile;
    initialMethod?: 'face' | 'fingerprint';
}

type ScanStage = 'ready' | 'scanning' | 'analyzing' | 'attesting' | 'verified' | 'error';

export const SimulatedBiometricModal: React.FC<SimulatedBiometricModalProps> = ({
    isOpen,
    onClose,
    onVerified,
    userProfile,
    initialMethod = 'face'
}) => {
    const [method, setMethod] = useState<'face' | 'fingerprint'>(initialMethod);
    const [stage, setStage] = useState<ScanStage>('ready');
    const [progress, setProgress] = useState(0);
    const [telemetryLogs, setTelemetryLogs] = useState<string[]>([]);
    const [isSoundEnabled, setIsSoundEnabled] = useState(true);
    const [verificationHash, setVerificationHash] = useState('');
    const [isHolding, setIsHolding] = useState(false);

    const scanIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const audioCtxRef = useRef<AudioContext | null>(null);

    // Initialize random attestation certificate hash
    useEffect(() => {
        if (isOpen) {
            const randomBytes = Array.from({ length: 8 }, () => 
                Math.floor(Math.random() * 256).toString(16).padStart(2, '0')
            ).join('');
            setVerificationHash(`0x${randomBytes.toUpperCase()}-FPB-TIER1`);
            setStage('ready');
            setProgress(0);
            setTelemetryLogs([
                `[00.00] Hardware Enclave: Ready (FIPS 140-3 Level 4)`,
                `[00.01] Secure Element: ARM TrustZone / Apple Enclave Connected`,
                `[00.02] Identity Subject: ${userProfile?.name || 'Authorized Account Holder'}`
            ]);
        }
    }, [isOpen, userProfile]);

    // Cleanup audio context on unmount
    useEffect(() => {
        return () => {
            if (scanIntervalRef.current) clearInterval(scanIntervalRef.current);
            if (audioCtxRef.current) {
                try {
                    audioCtxRef.current.close();
                } catch {
                    // Ignore audio close error
                }
            }
        };
    }, []);

    // Synthetic tone generator for high-end biometric feedback
    const playBiometricTone = (freq = 520, duration = 0.08, type: OscillatorType = 'sine') => {
        if (!isSoundEnabled || typeof window === 'undefined') return;
        try {
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            if (!AudioContextClass) return;
            if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
                audioCtxRef.current = new AudioContextClass();
            }
            if (audioCtxRef.current.state === 'suspended') {
                audioCtxRef.current.resume();
            }
            const ctx = audioCtxRef.current;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = type;
            osc.frequency.setValueAtTime(freq, ctx.currentTime);
            gain.gain.setValueAtTime(0.04, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start();
            osc.stop(ctx.currentTime + duration);
        } catch {
            // Browser audio policies
        }
    };

    const addLog = (msg: string) => {
        const timestamp = (performance.now() / 1000).toFixed(2);
        setTelemetryLogs(prev => [...prev.slice(-6), `[${timestamp}s] ${msg}`]);
    };

    // Trigger full biometric verification scan sequence
    const startScanSequence = () => {
        if (stage === 'scanning' || stage === 'analyzing' || stage === 'attesting' || stage === 'verified') return;

        setStage('scanning');
        setProgress(0);
        Haptics.tap();
        playBiometricTone(440, 0.12, 'sine');
        addLog(`Initiating ${method === 'face' ? '3D TrueDepth Face Vector' : 'Ultrasonic Dermal Ridge'} scan...`);

        let currentProgress = 0;
        if (scanIntervalRef.current) clearInterval(scanIntervalRef.current);

        scanIntervalRef.current = setInterval(() => {
            currentProgress += 2.5;

            if (currentProgress < 35) {
                // Initial scan phase
                setProgress(Math.floor(currentProgress));
                if (Math.floor(currentProgress) % 10 === 0) {
                    playBiometricTone(440 + currentProgress * 4, 0.05, 'sine');
                    Haptics.selection();
                }
            } else if (currentProgress < 75) {
                // Analyzing phase
                setStage('analyzing');
                setProgress(Math.floor(currentProgress));
                if (Math.floor(currentProgress) === 40) {
                    addLog('Contour depth points matched: 30,000 IR points verified');
                    playBiometricTone(620, 0.08, 'triangle');
                }
                if (Math.floor(currentProgress) === 60) {
                    addLog('Sub-dermal micro-pulse liveness check: CONFIRMED');
                    playBiometricTone(740, 0.08, 'sine');
                    Haptics.medium();
                }
            } else if (currentProgress < 100) {
                // Cryptographic attestation phase
                setStage('attesting');
                setProgress(Math.floor(currentProgress));
                if (Math.floor(currentProgress) === 80) {
                    addLog('Generating Zero-Knowledge Enclave Attestation proof...');
                    playBiometricTone(880, 0.09, 'sine');
                }
            } else {
                // Completed
                setProgress(100);
                if (scanIntervalRef.current) {
                    clearInterval(scanIntervalRef.current);
                    scanIntervalRef.current = null;
                }
                setStage('verified');
                addLog('✓ Identity Verified: Tier-1 Institutional Clearance Granted');
                Haptics.success();

                // High-fidelity success chord
                playBiometricTone(523.25, 0.15, 'sine'); // C5
                setTimeout(() => playBiometricTone(659.25, 0.18, 'sine'), 100); // E5
                setTimeout(() => playBiometricTone(783.99, 0.25, 'sine'), 220); // G5
                setTimeout(() => playBiometricTone(1046.50, 0.35, 'sine'), 360); // C6
            }
        }, 60);
    };

    const handleConfirmVerification = () => {
        Haptics.medium();
        onVerified(VerificationLevel.LEVEL_3);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div 
                id="simulated-biometric-overlay"
                className="fixed inset-0 z-[999] flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-slate-950/85 backdrop-blur-xl animate-fade-in"
                role="dialog"
                aria-modal="true"
                aria-labelledby="biometric-modal-title"
            >
                {/* Background Ambient Glow */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                    <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-gradient-to-b from-primary/20 via-emerald-500/10 to-transparent rounded-full blur-3xl opacity-70" />
                    <div className="absolute -bottom-40 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-gradient-to-t from-emerald-500/15 to-transparent rounded-full blur-3xl opacity-50" />
                </div>

                <motion.div 
                    initial={{ opacity: 0, scale: 0.94, y: 16 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.94, y: 16 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className="relative w-full max-w-lg bg-slate-900 border border-slate-700/80 rounded-3xl shadow-[0_25px_70px_rgba(0,0,0,0.8)] overflow-hidden text-slate-100 flex flex-col"
                >
                    {/* Top Institutional Header Bar */}
                    <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/90 backdrop-blur-sm">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500/20 to-primary/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-inner">
                                <ShieldCheck className="w-5 h-5" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 id="biometric-modal-title" className="text-base font-black tracking-tight text-white">
                                        Biometric Identity Verification
                                    </h3>
                                    <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                        Tier-1 Enclave
                                    </span>
                                </div>
                                <p className="text-[11px] text-slate-400">
                                    Hardware-backed cryptographic zero-knowledge authentication
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => {
                                    Haptics.tap();
                                    setIsSoundEnabled(!isSoundEnabled);
                                }}
                                title={isSoundEnabled ? "Mute audio feedback" : "Enable audio feedback"}
                                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                            >
                                {isSoundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    Haptics.tap();
                                    onClose();
                                }}
                                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                                aria-label="Close modal"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Method Selector Tabs */}
                    <div className="p-4 border-b border-slate-800 bg-slate-950/40 flex gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                if (stage !== 'scanning' && stage !== 'analyzing' && stage !== 'attesting') {
                                    Haptics.selection();
                                    setMethod('face');
                                    setStage('ready');
                                    setProgress(0);
                                }
                            }}
                            className={`flex-1 py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                                method === 'face'
                                    ? 'bg-slate-800 text-white border border-slate-600 shadow-md ring-1 ring-white/10'
                                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                            }`}
                        >
                            <ScanFace className="w-4 h-4 text-primary" />
                            <span>Face ID (3D Mesh)</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                if (stage !== 'scanning' && stage !== 'analyzing' && stage !== 'attesting') {
                                    Haptics.selection();
                                    setMethod('fingerprint');
                                    setStage('ready');
                                    setProgress(0);
                                }
                            }}
                            className={`flex-1 py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                                method === 'fingerprint'
                                    ? 'bg-slate-800 text-white border border-slate-600 shadow-md ring-1 ring-white/10'
                                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                            }`}
                        >
                            <Fingerprint className="w-4 h-4 text-emerald-400" />
                            <span>Ultrasonic Print</span>
                        </button>
                    </div>

                    {/* Main Scanner Center Stage */}
                    <div className="p-6 flex flex-col items-center justify-center relative min-h-[300px]">
                        {/* Status Beacon Badge */}
                        <div className="mb-4 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800/90 border border-slate-700 text-xs font-mono">
                            <span className="relative flex h-2 w-2">
                                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                                    stage === 'verified' ? 'bg-emerald-400' : stage === 'ready' ? 'bg-primary' : 'bg-amber-400'
                                }`} />
                                <span className={`relative inline-flex rounded-full h-2 w-2 ${
                                    stage === 'verified' ? 'bg-emerald-500' : stage === 'ready' ? 'bg-primary' : 'bg-amber-500'
                                }`} />
                            </span>
                            <span className="font-bold tracking-wider uppercase text-[10px] text-slate-300">
                                {stage === 'ready' && 'Ready for Enrollment / Verification'}
                                {stage === 'scanning' && 'Acquiring Optical Biometric Depth...'}
                                {stage === 'analyzing' && 'Analyzing Dermal Landmark Minutiae...'}
                                {stage === 'attesting' && 'Cryptographic Enclave Attestation...'}
                                {stage === 'verified' && 'Verification Complete • Authorized'}
                            </span>
                        </div>

                        {/* Scanner Viewfinder Box */}
                        <div className="relative w-48 h-48 sm:w-52 sm:h-52 rounded-3xl bg-slate-950 border-2 border-slate-700/80 shadow-2xl flex items-center justify-center overflow-hidden group">
                            {/* HUD Corner Accents */}
                            <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-emerald-400 rounded-tl-sm pointer-events-none" />
                            <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-emerald-400 rounded-tr-sm pointer-events-none" />
                            <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-emerald-400 rounded-bl-sm pointer-events-none" />
                            <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-emerald-400 rounded-br-sm pointer-events-none" />

                            {/* Circular Depth Rings */}
                            <div className={`absolute inset-4 rounded-full border border-slate-800 ${
                                stage === 'scanning' || stage === 'analyzing' ? 'animate-ping duration-1000 opacity-20 border-emerald-400' : ''
                            }`} />
                            <div className="absolute inset-8 rounded-full border border-dashed border-slate-800/80" />

                            {/* Laser Scanning Bar */}
                            {(stage === 'scanning' || stage === 'analyzing' || stage === 'attesting') && (
                                <div 
                                    className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_15px_rgba(52,211,153,0.9)] z-20 pointer-events-none animate-[bounce_2s_infinite]" 
                                    style={{
                                        top: `${(progress % 100)}%`,
                                        transition: 'top 0.08s linear'
                                    }}
                                />
                            )}

                            {/* Scanning Mesh Grid Overlay */}
                            <div className="absolute inset-0 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:16px_16px] opacity-20 pointer-events-none" />

                            {/* Visual Glyph Center */}
                            <div className="relative z-10 flex flex-col items-center justify-center">
                                {stage === 'verified' ? (
                                    <div className="w-24 h-24 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center text-emerald-400 shadow-[0_0_35px_rgba(52,211,153,0.4)] animate-scale-up">
                                        <CheckCircle2 className="w-14 h-14 animate-pulse" />
                                    </div>
                                ) : method === 'face' ? (
                                    <div className="relative">
                                        <ScanFace className={`w-24 h-24 transition-all duration-300 ${
                                            stage === 'scanning' 
                                                ? 'text-primary scale-105 filter drop-shadow-[0_0_12px_rgba(56,189,248,0.6)]' 
                                                : stage === 'analyzing' || stage === 'attesting'
                                                    ? 'text-emerald-400 scale-105 filter drop-shadow-[0_0_14px_rgba(52,211,153,0.6)]'
                                                    : 'text-slate-400'
                                        }`} />
                                        {/* Precision facial landmarks */}
                                        {(stage === 'scanning' || stage === 'analyzing') && (
                                            <>
                                                <span className="absolute top-8 left-6 w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" />
                                                <span className="absolute top-8 right-6 w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" />
                                                <span className="absolute bottom-6 left-1/2 -translate-x-1/2 w-2 h-1 bg-emerald-400 rounded-full animate-pulse" />
                                            </>
                                        )}
                                    </div>
                                ) : (
                                    <div className="relative">
                                        <Fingerprint className={`w-24 h-24 transition-all duration-300 ${
                                            stage === 'scanning' 
                                                ? 'text-emerald-400 scale-105 filter drop-shadow-[0_0_12px_rgba(52,211,153,0.6)]' 
                                                : stage === 'analyzing' || stage === 'attesting'
                                                    ? 'text-primary scale-105 filter drop-shadow-[0_0_14px_rgba(56,189,248,0.6)]'
                                                    : 'text-slate-400'
                                        }`} />
                                    </div>
                                )}
                            </div>

                            {/* Progress Ring Overlay */}
                            {stage !== 'ready' && stage !== 'verified' && (
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                    <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                                        <circle
                                            cx="50"
                                            cy="50"
                                            r="46"
                                            className="text-slate-800"
                                            strokeWidth="3"
                                            stroke="currentColor"
                                            fill="transparent"
                                        />
                                        <circle
                                            cx="50"
                                            cy="50"
                                            r="46"
                                            className="text-emerald-400 transition-all duration-100 ease-linear"
                                            strokeWidth="3"
                                            strokeDasharray={289}
                                            strokeDashoffset={289 - (289 * progress) / 100}
                                            strokeLinecap="round"
                                            stroke="currentColor"
                                            fill="transparent"
                                        />
                                    </svg>
                                </div>
                            )}
                        </div>

                        {/* Progress Bar and Indicator */}
                        <div className="w-full max-w-xs mt-5">
                            <div className="flex justify-between items-center text-xs font-mono mb-1.5 text-slate-300">
                                <span className="flex items-center gap-1">
                                    <Cpu className="w-3.5 h-3.5 text-slate-400" />
                                    <span>{stage === 'verified' ? 'Attestation Confirmed' : 'Sensor Sampling'}</span>
                                </span>
                                <span className="font-bold text-emerald-400">{progress}%</span>
                            </div>
                            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-700">
                                <div 
                                    className="h-full bg-gradient-to-r from-primary via-emerald-400 to-emerald-300 rounded-full transition-all duration-100 ease-out shadow-[0_0_10px_rgba(52,211,153,0.5)]"
                                    style={{ width: `${progress}%` }}
                                />
                            </div>
                        </div>

                        {/* Subject Information Pill */}
                        <div className="mt-4 flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-300 text-xs">
                            <KeyRound className="w-3.5 h-3.5 text-primary" />
                            <span>Subject: <strong>{userProfile?.name || 'Verified Executive'}</strong></span>
                            <span className="text-slate-600">•</span>
                            <span className="font-mono text-[10px] text-slate-400">ID: {(userProfile as any)?.bankAccountNumber || (userProfile as any)?.accountNumber || 'FPB-8921'}</span>
                        </div>
                    </div>

                    {/* Real-time Monospace Telemetry Tray */}
                    <div className="mx-6 p-3 bg-slate-950 rounded-2xl border border-slate-800/90 font-mono text-[11px] text-slate-300 space-y-1">
                        <div className="flex items-center justify-between text-slate-400 border-b border-slate-900 pb-1.5 mb-1.5">
                            <span className="flex items-center gap-1 font-bold tracking-wider text-[10px] uppercase text-slate-300">
                                <Activity className="w-3 h-3 text-emerald-400" />
                                Hardware Enclave Stream
                            </span>
                            <span className="text-[10px] text-slate-400">ECDSA-P256</span>
                        </div>
                        <div className="h-16 overflow-y-auto space-y-1 select-all pr-1 scrollbar-thin">
                            {telemetryLogs.map((log, i) => (
                                <p key={i} className={log.includes('✓') ? 'text-emerald-400 font-bold' : 'text-slate-300'}>
                                    {log}
                                </p>
                            ))}
                        </div>
                    </div>

                    {/* Attestation Certificate Details on Success */}
                    {stage === 'verified' && (
                        <div className="m-6 p-4 rounded-2xl bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-900 border border-emerald-500/40 animate-fade-in shadow-lg">
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                    <Sparkles className="w-4 h-4 text-emerald-400" />
                                    <span className="text-xs font-black uppercase tracking-wider text-emerald-300">
                                        Certificate of Sovereign Biometric Identity
                                    </span>
                                </div>
                                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                    LEVEL 3 APPROVED
                                </span>
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono text-slate-300 mt-2">
                                <div>
                                    <p className="text-slate-500 text-[9px] uppercase">Attestation Hash</p>
                                    <p className="truncate text-emerald-300 font-bold">{verificationHash}</p>
                                </div>
                                <div>
                                    <p className="text-slate-500 text-[9px] uppercase">Verification Standard</p>
                                    <p className="text-slate-200">NIST SP 800-63B / FARS</p>
                                </div>
                                <div>
                                    <p className="text-slate-500 text-[9px] uppercase">Timestamp</p>
                                    <p className="text-slate-200">{new Date().toLocaleTimeString()} EST</p>
                                </div>
                                <div>
                                    <p className="text-slate-500 text-[9px] uppercase">Clearance Level</p>
                                    <p className="text-emerald-400 font-bold">Tier-1 Institutional</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Action Footer */}
                    <div className="p-5 border-t border-slate-800 bg-slate-950/70 flex flex-col sm:flex-row items-center gap-3">
                        {stage === 'verified' ? (
                            <button
                                type="button"
                                id="biometric-confirm-apply-btn"
                                onClick={handleConfirmVerification}
                                className="w-full py-3.5 px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm tracking-wide shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center gap-2 active:scale-98"
                            >
                                <Check className="w-4 h-4 stroke-[3]" />
                                <span>Apply Tier-1 Verified Identity Status</span>
                            </button>
                        ) : stage === 'ready' ? (
                            <>
                                <button
                                    type="button"
                                    onClick={() => onClose()}
                                    className="w-full sm:w-1/3 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    id="biometric-trigger-start-btn"
                                    onClick={startScanSequence}
                                    className="w-full sm:w-2/3 py-3 px-6 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-xs tracking-wide shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 active:scale-98"
                                >
                                    {method === 'face' ? <ScanFace className="w-4 h-4" /> : <Fingerprint className="w-4 h-4" />}
                                    <span>Authenticate with {method === 'face' ? 'Face ID' : 'Fingerprint'}</span>
                                </button>
                            </>
                        ) : (
                            <div className="w-full py-3 px-4 rounded-xl bg-slate-800/80 text-center text-xs font-mono text-slate-400 flex items-center justify-center gap-2">
                                <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                                <span>Scanning in progress. Please hold still...</span>
                            </div>
                        )}
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};
