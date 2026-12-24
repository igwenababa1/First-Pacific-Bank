import React, { useState, useEffect } from 'react';
import { 
    XIcon, 
    BellIcon, 
    CheckCircleIcon, 
    ShieldCheckIcon, 
    SparklesIcon,
    ArrowPathIcon
} from './Icons';
import { AlertTriangle, TrendingDown, Volume2, Info } from 'lucide-react';

export interface StakingAprAlertConfig {
    enabled: boolean;
    thresholdApr: number;
    notifyOnBreach: boolean;
    soundEnabled: boolean;
    lastTriggered?: string;
}

interface StakingAprAlertModalProps {
    isOpen: boolean;
    onClose: () => void;
    currentVaultApr: number;
    onSimulateRateChange?: (newRate: number) => void;
    onTriggerNotification?: (title: string, message: string) => void;
    onSaveConfig?: (config: StakingAprAlertConfig) => void;
}

const STORAGE_KEY = 'fpb_staking_apr_alert_config';

export const StakingAprAlertModal: React.FC<StakingAprAlertModalProps> = ({
    isOpen,
    onClose,
    currentVaultApr,
    onSimulateRateChange,
    onTriggerNotification,
    onSaveConfig
}) => {
    const [config, setConfig] = useState<StakingAprAlertConfig>(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) return JSON.parse(saved);
        } catch {
            // fallback
        }
        return {
            enabled: true,
            thresholdApr: 11.0,
            notifyOnBreach: true,
            soundEnabled: true
        };
    });

    const [tempThreshold, setTempThreshold] = useState<number>(config.thresholdApr);
    const [isEnabled, setIsEnabled] = useState<boolean>(config.enabled);
    const [savedNotice, setSavedNotice] = useState<boolean>(false);
    const [testFired, setTestFired] = useState<boolean>(false);

    useEffect(() => {
        setTempThreshold(config.thresholdApr);
        setIsEnabled(config.enabled);
    }, [config, isOpen]);

    if (!isOpen) return null;

    const isBreached = isEnabled && currentVaultApr < tempThreshold;
    const aprDelta = currentVaultApr - tempThreshold;

    const handleSave = () => {
        const newConfig: StakingAprAlertConfig = {
            ...config,
            enabled: isEnabled,
            thresholdApr: tempThreshold,
            lastTriggered: isBreached ? new Date().toISOString() : config.lastTriggered
        };
        setConfig(newConfig);
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(newConfig));
        } catch (e) {
            console.error('Failed to persist alert config', e);
        }

        if (onSaveConfig) {
            onSaveConfig(newConfig);
        }

        setSavedNotice(true);
        setTimeout(() => {
            setSavedNotice(false);
            onClose();
        }, 1200);
    };

    const handleTestAlertTrigger = () => {
        setTestFired(true);
        const testDipRate = Math.max(1, tempThreshold - 0.5);
        if (onSimulateRateChange) {
            onSimulateRateChange(testDipRate);
        }

        if (onTriggerNotification) {
            onTriggerNotification(
                'Staking APR Alert Triggered',
                `Vault variable rate dropped to ${testDipRate.toFixed(1)}% APR, falling below your configured threshold of ${tempThreshold.toFixed(1)}%! Immediate yield hedge recommended.`
            );
        }

        setTimeout(() => setTestFired(false), 3000);
    };

    const handleResetRate = () => {
        if (onSimulateRateChange) {
            onSimulateRateChange(12.0);
        }
        if (onTriggerNotification) {
            onTriggerNotification(
                'Staking APR Restored',
                'Vault variable rate returned to standard benchmark of 12.0% APR. Threshold alert cleared.'
            );
        }
    };

    const PRESET_THRESHOLDS = [9.5, 10.5, 11.0, 11.5, 12.0];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-md animate-fade-in">
            <div className="bg-slate-900 border border-slate-700 w-full max-w-xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                {/* Modal Header */}
                <div className="p-6 sm:p-8 bg-gradient-to-r from-slate-900 via-indigo-950/60 to-slate-900 border-b border-slate-700/80 flex justify-between items-start">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-gradient-to-tr from-amber-500/20 to-indigo-500/20 border border-amber-500/30 rounded-2xl text-amber-400">
                            <BellIcon className="w-7 h-7" />
                        </div>
                        <div>
                            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 bg-amber-500/10 border border-amber-500/30 rounded-full mb-1">
                                <SparklesIcon className="w-3 h-3 text-amber-400" />
                                <span className="text-[9px] font-black text-amber-300 uppercase tracking-widest">
                                    Yield Rate Guardian
                                </span>
                            </div>
                            <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight">
                                Staking APR Threshold Alert
                            </h3>
                            <p className="text-xs text-slate-400 font-mono mt-0.5">
                                Set a custom minimum APR trigger. Receive instant notifications if the vault rate drops below target.
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2.5 text-slate-400 hover:text-white rounded-xl bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
                        title="Close Modal"
                    >
                        <XIcon className="w-5 h-5" />
                    </button>
                </div>

                {/* Modal Body */}
                <div className="p-6 sm:p-8 space-y-6 overflow-y-auto custom-scrollbar flex-1">
                    {/* Live Rate vs Threshold Comparison Bar */}
                    <div className="grid grid-cols-2 gap-4 bg-slate-950 p-4 rounded-2xl border border-slate-800">
                        <div>
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">
                                Current Vault Rate
                            </span>
                            <div className="flex items-baseline gap-2 mt-1">
                                <span className="text-2xl font-black font-mono text-indigo-400">
                                    {currentVaultApr.toFixed(1)}%
                                </span>
                                <span className="text-[10px] text-slate-400 font-mono uppercase">APR Variable</span>
                            </div>
                        </div>
                        <div>
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">
                                Target Trigger Floor
                            </span>
                            <div className="flex items-baseline gap-2 mt-1">
                                <span className="text-2xl font-black font-mono text-amber-400">
                                    {tempThreshold.toFixed(1)}%
                                </span>
                                <span className="text-[10px] text-slate-400 font-mono uppercase">Min Required</span>
                            </div>
                        </div>
                    </div>

                    {/* Condition Status Banner */}
                    <div className={`p-4 rounded-2xl border flex items-center gap-3 transition-all ${
                        !isEnabled 
                            ? 'bg-slate-800/40 border-slate-700 text-slate-400'
                            : isBreached 
                            ? 'bg-rose-950/40 border-rose-500/50 text-rose-300'
                            : 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                    }`}>
                        {!isEnabled ? (
                            <>
                                <Info className="w-5 h-5 text-slate-400 shrink-0" />
                                <div className="text-xs font-mono">
                                    <strong className="text-slate-300 uppercase">Alert Monitor Disabled:</strong> Toggle on below to activate automated rate monitoring.
                                </div>
                            </>
                        ) : isBreached ? (
                            <>
                                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 animate-bounce" />
                                <div className="text-xs font-mono">
                                    <strong className="text-rose-400 uppercase">Trigger Threshold Breached:</strong> Current vault rate ({currentVaultApr.toFixed(1)}%) is {Math.abs(aprDelta).toFixed(1)}% below your target floor of {tempThreshold.toFixed(1)}%!
                                </div>
                            </>
                        ) : (
                            <>
                                <CheckCircleIcon className="w-5 h-5 text-emerald-400 shrink-0" />
                                <div className="text-xs font-mono">
                                    <strong className="text-emerald-400 uppercase">Vault Rate Protected:</strong> Current rate is +{aprDelta.toFixed(1)}% above your minimum trigger threshold.
                                </div>
                            </>
                        )}
                    </div>

                    {/* Enable Toggle Switch */}
                    <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-2xl border border-slate-700/60">
                        <div className="flex items-center gap-3">
                            <ShieldCheckIcon className="w-5 h-5 text-indigo-400" />
                            <div>
                                <span className="text-sm font-black text-white uppercase block">
                                    Continuous APR Rate Sentry
                                </span>
                                <span className="text-[11px] text-slate-400 font-mono">
                                    Actively poll smart vault rate updates and trigger alerts
                                </span>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsEnabled(!isEnabled)}
                            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                isEnabled ? 'bg-indigo-600' : 'bg-slate-700'
                            }`}
                        >
                            <span
                                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                    isEnabled ? 'translate-x-5' : 'translate-x-0'
                                }`}
                            />
                        </button>
                    </div>

                    {/* Threshold Setting Controls */}
                    <div className="space-y-4 p-5 bg-slate-800/60 rounded-2xl border border-slate-700/80">
                        <div className="flex justify-between items-center">
                            <label className="text-xs font-black text-slate-300 uppercase tracking-wider">
                                Minimum APR Threshold Trigger
                            </label>
                            <span className="text-lg font-black font-mono text-amber-400 bg-amber-500/10 px-3 py-1 rounded-xl border border-amber-500/20">
                                {tempThreshold.toFixed(1)}% APR
                            </span>
                        </div>

                        {/* Slider */}
                        <input
                            type="range"
                            min="5.0"
                            max="18.0"
                            step="0.1"
                            value={tempThreshold}
                            onChange={(e) => setTempThreshold(parseFloat(e.target.value))}
                            disabled={!isEnabled}
                            className="w-full accent-amber-400 h-2 bg-slate-900 rounded-lg cursor-pointer disabled:opacity-40"
                        />

                        {/* Preset Buttons */}
                        <div className="flex flex-wrap gap-2 pt-1">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest self-center mr-1">
                                Quick Presets:
                            </span>
                            {PRESET_THRESHOLDS.map(preset => (
                                <button
                                    key={preset}
                                    type="button"
                                    onClick={() => setTempThreshold(preset)}
                                    disabled={!isEnabled}
                                    className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                                        Math.abs(tempThreshold - preset) < 0.05
                                            ? 'bg-amber-500 text-slate-950 shadow-md font-black'
                                            : 'bg-slate-900 text-slate-300 hover:bg-slate-700 border border-slate-700'
                                    } disabled:opacity-40 cursor-pointer`}
                                >
                                    {preset.toFixed(1)}%
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Simulation & Test Suite */}
                    <div className="p-4 bg-indigo-950/30 border border-indigo-500/20 rounded-2xl space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                                <SparklesIcon className="w-4 h-4 text-indigo-400" />
                                Rate Trigger Testing Environment
                            </span>
                            {currentVaultApr !== 12.0 && (
                                <button
                                    onClick={handleResetRate}
                                    className="text-[10px] font-mono text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                                >
                                    <ArrowPathIcon className="w-3 h-3" />
                                    Reset to 12.0%
                                </button>
                            )}
                        </div>
                        <p className="text-[11px] text-slate-400 font-mono leading-relaxed">
                            Simulate an epoch market fluctuation to test your threshold trigger and verify that the system notification triggers immediately.
                        </p>
                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={handleTestAlertTrigger}
                                disabled={testFired}
                                className="flex-1 py-2.5 px-4 bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/40 text-indigo-200 text-xs font-black uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                            >
                                <TrendingDown className="w-4 h-4 text-amber-400" />
                                {testFired ? 'Triggering Notification...' : `Simulate Dip Below ${tempThreshold.toFixed(1)}% & Test Alert`}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Footer Controls */}
                <div className="p-6 bg-slate-950 border-t border-slate-800 flex justify-between items-center">
                    <button
                        onClick={onClose}
                        className="px-5 py-3 text-slate-400 hover:text-white text-xs font-black uppercase tracking-wider transition-colors cursor-pointer"
                    >
                        Cancel
                    </button>

                    <button
                        onClick={handleSave}
                        className="px-8 py-3.5 bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-400 hover:to-indigo-500 text-white font-black text-xs uppercase tracking-[0.15em] rounded-2xl shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                    >
                        {savedNotice ? (
                            <>
                                <CheckCircleIcon className="w-4 h-4 text-emerald-300" />
                                Trigger Saved!
                            </>
                        ) : (
                            <>
                                <BellIcon className="w-4 h-4 text-amber-200" />
                                Save Alert Trigger ({tempThreshold.toFixed(1)}%)
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};
