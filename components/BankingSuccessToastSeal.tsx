import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface BankingSuccessToastSealProps {
  variant?: 'funds_sent' | 'qr_settled' | 'wire_dispatched';
  size?: 'md' | 'lg';
}

/**
 * Architectural multi-stage banking clearing seal animation:
 * Stage 1 (0-240ms): Calibrated orbital reticle locks in + metallic core pops
 * Stage 2 (120-480ms): Dual clearing ripples expand + emerald arc traces clockwise
 * Stage 3 (260-600ms): Precision vector checkmark draws + meridian glint ticks flare
 */
export const BankingSuccessToastSeal: React.FC<BankingSuccessToastSealProps> = ({
  variant = 'funds_sent',
  size = 'md',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const dim = size === 'lg' ? 56 : 48;

  const accentHex =
    variant === 'wire_dispatched'
      ? '#96B3CA'
      : variant === 'qr_settled'
        ? '#10B981'
        : '#10B981';

  const secondaryHex = '#96B3CA';

  if (prefersReducedMotion) {
    return (
      <div
        className="relative flex items-center justify-center rounded-2xl bg-[#252729] border border-[#96B3CA]/40 shadow-md flex-shrink-0"
        style={{ width: dim, height: dim }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 56 56" className="w-full h-full p-1">
          <circle
            cx="28"
            cy="28"
            r="22"
            fill="none"
            stroke={secondaryHex}
            strokeWidth="1.25"
            strokeDasharray="2.5 3.5"
            opacity="0.55"
          />
          <circle
            cx="28"
            cy="28"
            r="18"
            fill="none"
            stroke={accentHex}
            strokeWidth="2"
          />
          <path
            d="M20 28.5 L25.5 34 L36.5 22.5"
            fill="none"
            stroke="#F0F0F0"
            strokeWidth="2.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    );
  }

  return (
    <div
      className="relative flex items-center justify-center flex-shrink-0 select-none"
      style={{ width: dim, height: dim }}
      aria-hidden="true"
    >
      {/* Stage 2a: Primary Clearing Shockwave Ripple */}
      <motion.span
        initial={{ scale: 0.65, opacity: 0.7 }}
        animate={{ scale: 1.95, opacity: 0 }}
        transition={{ duration: 0.9, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-0 rounded-2xl pointer-events-none"
        style={{
          border: `1.5px solid ${accentHex}`,
        }}
      />

      {/* Stage 2b: Secondary Platinum Perimeter Wave */}
      <motion.span
        initial={{ scale: 0.75, opacity: 0.5 }}
        animate={{ scale: 2.25, opacity: 0 }}
        transition={{ duration: 1.1, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-0 rounded-2xl pointer-events-none"
        style={{
          border: `1px solid ${secondaryHex}`,
        }}
      />

      {/* Ambient Vault Glow behind Seal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{ opacity: [0, 0.85, 0.45], scale: [0.7, 1.12, 1] }}
        transition={{ duration: 0.9, ease: 'easeOut' }}
        className="absolute inset-1 rounded-2xl blur-md pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${accentHex}55 0%, transparent 72%)`,
        }}
      />

      {/* Core Metallic Banking Crest Container */}
      <motion.div
        initial={{ scale: 0.6, opacity: 0, rotate: -10 }}
        animate={{ scale: [0.6, 1.07, 1], opacity: 1, rotate: 0 }}
        transition={{
          duration: 0.48,
          times: [0, 0.65, 1],
          ease: [0.22, 1, 0.36, 1],
        }}
        className="relative w-full h-full rounded-2xl bg-gradient-to-br from-[#2e3134] via-[#252729] to-[#1a1c1d] border border-[#96B3CA]/35 shadow-[0_8px_20px_-4px_rgba(37,39,41,0.55),inset_0_1px_0_rgba(240,240,240,0.18)] flex items-center justify-center overflow-hidden"
      >
        {/* Inner brushed specular sheen */}
        <motion.div
          initial={{ x: '-130%', opacity: 0 }}
          animate={{ x: '150%', opacity: [0, 0.65, 0] }}
          transition={{ duration: 0.75, delay: 0.32, ease: 'easeInOut' }}
          className="absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none"
        />

        <svg viewBox="0 0 56 56" className="w-full h-full p-0.5 relative z-10">
          <defs>
            <linearGradient id="fpbSealEmerald" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#96B3CA" />
              <stop offset="55%" stopColor="#34D399" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
          </defs>

          {/* Outer Rotating Guilloché Reticle Ring */}
          <motion.circle
            cx="28"
            cy="28"
            r="22.5"
            fill="none"
            stroke="#96B3CA"
            strokeWidth="1.15"
            strokeDasharray="2 3.5"
            strokeLinecap="round"
            initial={{ opacity: 0, rotate: -95 }}
            animate={{ opacity: 0.65, rotate: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: '28px 28px' }}
          />

          {/* Track Ring */}
          <circle
            cx="28"
            cy="28"
            r="17.5"
            fill="none"
            stroke="rgba(150, 179, 202, 0.16)"
            strokeWidth="2.1"
          />

          {/* Stage 2: Animated Settlement Completion Arc (circumference ~ 110) */}
          <motion.circle
            cx="28"
            cy="28"
            r="17.5"
            fill="none"
            stroke="url(#fpbSealEmerald)"
            strokeWidth="2.25"
            strokeLinecap="round"
            strokeDasharray="110"
            initial={{ strokeDashoffset: 110, opacity: 0.4 }}
            animate={{ strokeDashoffset: 0, opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.12, ease: [0.33, 1, 0.68, 1] }}
            style={{ transform: 'rotate(-90deg)', transformOrigin: '28px 28px' }}
          />

          {/* Stage 3: Precision Vector Checkmark Stroke Draw */}
          <motion.path
            d="M19.8 28.4 L25.3 33.9 L36.6 22.1"
            fill="none"
            stroke="#F0F0F0"
            strokeWidth="2.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="32"
            initial={{ strokeDashoffset: 32, opacity: 0 }}
            animate={{ strokeDashoffset: 0, opacity: 1 }}
            transition={{ duration: 0.34, delay: 0.34, ease: [0.22, 1, 0.36, 1] }}
          />

          {/* Subtle Meridian Spark Ticks */}
          {[
            { x1: 28, y1: 3, x2: 28, y2: 6 },
            { x1: 28, y1: 50, x2: 28, y2: 53 },
            { x1: 3, y1: 28, x2: 6, y2: 28 },
            { x1: 50, y1: 28, x2: 53, y2: 28 },
          ].map((line, i) => (
            <motion.line
              key={i}
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke="#CDD1F6"
              strokeWidth="1.4"
              strokeLinecap="round"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: [0, 0.95, 0.25], scale: [0.5, 1.15, 1] }}
              transition={{ duration: 0.55, delay: 0.42 + i * 0.03 }}
              style={{ transformOrigin: '28px 28px' }}
            />
          ))}
        </svg>
      </motion.div>
    </div>
  );
};
