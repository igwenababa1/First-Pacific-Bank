
import React, { useState } from 'react';
import { VerificationLevel } from '../types';
import { DocumentCheckIcon, CameraIcon, IdentificationIcon } from './Icons';
import { ShieldCheck, CheckCircle2 } from 'lucide-react';
import { KYCForm } from './KYCForm';

interface VerificationCenterProps {
  currentLevel: VerificationLevel;
  onClose: (finalLevel: VerificationLevel) => void;
  userEmail?: string;
}

export const VerificationCenter: React.FC<VerificationCenterProps> = ({ currentLevel, onClose, userEmail }) => {
    const [showKYCFlow, setShowKYCFlow] = useState(false);
    const [verificationGoal, setVerificationGoal] = useState<VerificationLevel | null>(null);

    const handleStartVerification = (level: VerificationLevel) => {
        setVerificationGoal(level);
        setShowKYCFlow(true);
    };

    const handleKYCClose = (completed: boolean) => {
        setShowKYCFlow(false);
        if (completed && verificationGoal) {
            onClose(verificationGoal);
        }
    };
    
    return (
        <>
            {showKYCFlow && verificationGoal && (
                <KYCForm
                    userEmail={userEmail}
                    onComplete={() => handleKYCClose(true)}
                    onCancel={() => handleKYCClose(false)}
                />
            )}
            <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-8 w-full max-w-md relative flex flex-col max-h-[90vh] overflow-y-auto text-slate-900 dark:text-white">
                    <div className="text-center mb-6">
                        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 mb-4">
                            <ShieldCheck className="w-8 h-8" />
                        </div>
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Identity Verification</h2>
                        <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
                            Your current status is: <span className="font-bold text-primary">{currentLevel}</span>
                        </p>
                    </div>

                    <div className="space-y-4">
                        <div className={`p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 ${currentLevel !== VerificationLevel.UNVERIFIED ? 'opacity-75' : ''}`}>
                            <div className="flex items-center space-x-4">
                                <IdentificationIcon className="w-8 h-8 text-primary flex-shrink-0" />
                                <div>
                                    <h4 className="font-bold text-slate-900 dark:text-white">Level 1: Basic Information</h4>
                                    <p className="text-xs text-slate-600 dark:text-slate-300">Verify your SSN for basic account features.</p>
                                </div>
                            </div>
                            {currentLevel !== VerificationLevel.UNVERIFIED && (
                                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold mt-2 flex items-center justify-center gap-1.5">
                                    <CheckCircle2 className="w-4 h-4" />
                                    <span>COMPLETED</span>
                                </p>
                            )}
                        </div>

                        <div className={`p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 ${currentLevel === VerificationLevel.LEVEL_2 || currentLevel === VerificationLevel.LEVEL_3 ? 'opacity-75' : ''}`}>
                             <div className="flex items-center space-x-4">
                                <DocumentCheckIcon className="w-8 h-8 text-primary flex-shrink-0" />
                                <div>
                                    <h4 className="font-bold text-slate-900 dark:text-white">Level 2: Comprehensive KYC</h4>
                                    <p className="text-xs text-slate-600 dark:text-slate-300">Provide identification and proof of address.</p>
                                </div>
                            </div>
                            {currentLevel === VerificationLevel.UNVERIFIED && (
                                <button onClick={() => handleStartVerification(VerificationLevel.LEVEL_2)} className="w-full mt-3 py-2 text-sm font-semibold text-white bg-primary rounded-lg shadow-md cursor-pointer">
                                    Start Comprehensive KYC
                                </button>
                            )}
                            {(currentLevel === VerificationLevel.LEVEL_2 || currentLevel === VerificationLevel.LEVEL_3) && (
                                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold mt-2 flex items-center justify-center gap-1.5">
                                    <CheckCircle2 className="w-4 h-4" />
                                    <span>COMPLETED</span>
                                </p>
                            )}
                        </div>

                         <div className={`p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 ${currentLevel === VerificationLevel.LEVEL_3 ? 'opacity-75' : ''}`}>
                             <div className="flex items-center space-x-4">
                                <CameraIcon className="w-8 h-8 text-primary flex-shrink-0" />
                                <div>
                                    <h4 className="font-bold text-slate-900 dark:text-white">Level 3: Liveness Check</h4>
                                    <p className="text-xs text-slate-600 dark:text-slate-300">Complete a liveness check to unlock all features.</p>
                                </div>
                            </div>
                             {currentLevel !== VerificationLevel.LEVEL_3 && (
                                <button onClick={() => handleStartVerification(VerificationLevel.LEVEL_3)} className="w-full mt-3 py-2 text-sm font-semibold text-white bg-primary rounded-lg shadow-md cursor-pointer disabled:opacity-50" disabled={currentLevel === VerificationLevel.UNVERIFIED}>
                                    Start Level 3 Verification
                                </button>
                            )}
                            {currentLevel === VerificationLevel.LEVEL_3 && (
                                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold mt-2 flex items-center justify-center gap-1.5">
                                    <CheckCircle2 className="w-4 h-4" />
                                    <span>COMPLETED</span>
                                </p>
                            )}
                        </div>
                    </div>
                    
                    <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 text-right">
                        <button onClick={() => onClose(currentLevel)} className="px-6 py-2 text-sm font-bold text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer transition-colors">
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
};
