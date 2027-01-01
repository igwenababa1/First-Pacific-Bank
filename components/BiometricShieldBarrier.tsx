import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ShieldCheck } from 'lucide-react';
import { BiometricVerification } from './BiometricVerification';

interface BiometricShieldBarrierProps {
  children: React.ReactNode;
  moduleName?: string;
  moduleDescription?: string;
  onBypass?: () => void;
  required?: boolean;
  className?: string;
  compact?: boolean;
  forceChallenge?: boolean;
}

export const BiometricShieldBarrier: React.FC<BiometricShieldBarrierProps> = ({
  children,
  moduleName = 'Security & Enclave Console',
  moduleDescription = 'Server-verified Security PIN or master password required to unlock sensitive vault controls.',
  onBypass,
  required = true,
  className = '',
  compact = false,
  forceChallenge = false,
}) => {
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    if (forceChallenge) return false;
    return !required;
  });

  if (isUnlocked) {
    return <>{children}</>;
  }

  return (
    <div className={`w-full flex items-center justify-center ${className || 'min-h-[75vh] p-4 sm:p-6'}`} id="biometric-shield-barrier">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className={`w-full ${compact ? 'max-w-md p-6 sm:p-8 rounded-3xl' : 'max-w-lg p-6 sm:p-10 rounded-[2.5rem]'} bg-slate-900 dark:bg-slate-950 border border-slate-700/60 dark:border-emerald-500/20 shadow-2xl text-center text-white relative overflow-hidden`}
      >
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-black uppercase tracking-widest mb-6">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Zero-Trust Server Enclave Protected</span>
        </div>

        <BiometricVerification
          title={moduleName}
          description={moduleDescription}
          mode="embedded"
          requireLiveChallenge={forceChallenge}
          allowPinFallback={true}
          onSuccess={() => {
            setIsUnlocked(true);
          }}
          onFailure={(err) => {
            console.warn('[SecurityShieldBarrier] Authorization rejected:', err);
          }}
          onCancel={onBypass}
        />

        <div className="mt-8 pt-4 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono text-slate-400">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Server Credential Challenge Active</span>
          </div>
          <span className="text-slate-400">Salted Scrypt · Zero-Trust</span>
        </div>
      </motion.div>
    </div>
  );
};
