import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import {
  Wifi,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Copy,
  Check,
  ShieldCheck,
  Sparkles,
  Zap,
  RotateCw,
  Building2,
  CreditCard as CreditCardIcon,
} from 'lucide-react';
import { Card, Account, UserProfile } from '../types';

export interface CardVisualizerProps {
  card: Card;
  linkedAccount?: Account;
  userProfile?: UserProfile;
  forceReveal?: boolean;
  onUpdateCardControls?: (cardId: string, controls: Partial<Card['controls']>) => void;
  onSelectCard?: (card: Card) => void;
  className?: string;
  interactive?: boolean;
  compact?: boolean;
  showActionBar?: boolean;
  badgeText?: string;
}

// Authentic Bank Lookalike Presets Configuration
export const REAL_BANK_LOOKALIKES = {
  'jpmorgan-reserve': {
    name: 'J.P. Morgan Reserve Palladium',
    bankTitle: 'J.P. MORGAN',
    bankSub: 'PRIVATE BANK',
    material: 'Brushed Palladium Alloy',
    finish: 'linear-gradient(135deg, #18191c 0%, #282a30 35%, #1b1c20 70%, #2c2e36 100%)',
    border: '1px solid rgba(255, 255, 255, 0.18)',
    accentColor: '#cbd5e1',
    textColor: '#f1f5f9',
    foilColor: '#e2e8f0',
    chipType: 'silver',
    network: 'Visa',
    tierBadge: 'VISA INFINITE',
    pattern: 'guilloche-contour',
  },
  'amex-centurion': {
    name: 'American Express Centurion',
    bankTitle: 'AMERICAN EXPRESS',
    bankSub: 'CENTURION RESERVE',
    material: 'Anodized Matte Titanium',
    finish: 'linear-gradient(145deg, #09090b 0%, #18181b 40%, #0d0d0f 75%, #1f1f23 100%)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    accentColor: '#d4d4d8',
    textColor: '#fafafa',
    foilColor: '#d4d4d8',
    chipType: 'matte-black',
    network: 'Amex',
    tierBadge: 'CENTURION',
    pattern: 'centurion-gladiator',
  },
  'chase-sapphire': {
    name: 'Chase Sapphire Reserve',
    bankTitle: 'CHASE',
    bankSub: 'SAPPHIRE RESERVE',
    material: 'Embedded Sapphire Metal',
    finish: 'linear-gradient(135deg, #051937 0%, #003666 45%, #005691 80%, #0c2044 100%)',
    border: '1px solid rgba(56, 189, 248, 0.35)',
    accentColor: '#38bdf8',
    textColor: '#ffffff',
    foilColor: '#e0f2fe',
    chipType: 'gold',
    network: 'Visa',
    tierBadge: 'VISA INFINITE',
    pattern: 'geometric-facets',
  },
  'citi-prestige': {
    name: 'Citi Prestige Sonic Wave',
    bankTitle: 'citi',
    bankSub: 'WORLD ELITE',
    material: 'Brushed Steel Core',
    finish: 'linear-gradient(140deg, #0b1320 0%, #16243b 45%, #0d1b2a 80%, #1e3a5f 100%)',
    border: '1px solid rgba(14, 165, 233, 0.3)',
    accentColor: '#0ea5e9',
    textColor: '#f8fafc',
    foilColor: '#bae6fd',
    chipType: 'gold',
    network: 'Mastercard',
    tierBadge: 'WORLD ELITE',
    pattern: 'sonic-waves',
  },
  'goldman-private': {
    name: 'Goldman Sachs Private Wealth',
    bankTitle: 'Goldman Sachs',
    bankSub: 'PRIVATE WEALTH MANAGEMENT',
    material: '24K Mirror Gold Bullion',
    finish: 'linear-gradient(135deg, #78350f 0%, #d97706 35%, #fbbf24 65%, #92400e 100%)',
    border: '1px solid rgba(254, 240, 138, 0.45)',
    accentColor: '#fef08a',
    textColor: '#1c1917',
    foilColor: '#451a03',
    chipType: 'gold',
    network: 'Mastercard',
    tierBadge: 'PRIVATE WEALTH',
    pattern: 'isometric-bullion',
  },
  'barclays-obsidian': {
    name: 'Barclays Obsidian Carbon',
    bankTitle: 'BARCLAYS',
    bankSub: 'PRIVATE BANK',
    material: 'Twill Carbon Fiber',
    finish: 'linear-gradient(135deg, #0c0a09 0%, #1c1917 50%, #292524 100%)',
    border: '1px solid rgba(255, 255, 255, 0.16)',
    accentColor: '#a1a1aa',
    textColor: '#f4f4f5',
    foilColor: '#e4e4e7',
    chipType: 'matte-black',
    network: 'Mastercard',
    tierBadge: 'WORLD ELITE DEBIT',
    pattern: 'carbon-weave',
  },
  'emerald-sovereign': {
    name: 'First Pacific Sovereign Treasury',
    bankTitle: 'FIRST PACIFIC',
    bankSub: 'SOVEREIGN COMMERCIAL',
    material: 'Frosted Emerald Alloy',
    finish: 'linear-gradient(135deg, #022c22 0%, #064e3b 40%, #065f46 75%, #022c22 100%)',
    border: '1px solid rgba(52, 211, 153, 0.35)',
    accentColor: '#34d399',
    textColor: '#ecfdf5',
    foilColor: '#a7f3d0',
    chipType: 'gold',
    network: 'Visa',
    tierBadge: 'COMMERCIAL SIGNATURE',
    pattern: 'guilloche-contour',
  },
};

export const CardVisualizer: React.FC<CardVisualizerProps> = ({
  card,
  linkedAccount,
  userProfile,
  forceReveal = false,
  onUpdateCardControls,
  onSelectCard,
  className = '',
  interactive = true,
  compact = false,
  showActionBar = true,
  badgeText,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [revealed, setRevealed] = useState(forceReveal);
  const [copied, setCopied] = useState(false);
  const [tapEffect, setTapEffect] = useState(false);

  const cardRef = useRef<HTMLDivElement>(null);

  // Sync forced reveal
  useEffect(() => {
    if (forceReveal !== undefined) setRevealed(forceReveal);
  }, [forceReveal]);

  // Spring Physics for silky 3D mouse tracking & metallic specular glare
  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);
  const isHovered = useMotionValue(0);

  const springConfig = { damping: 24, stiffness: 280, mass: 0.35 };
  const smoothMouseX = useSpring(mouseX, springConfig);
  const smoothMouseY = useSpring(mouseY, springConfig);
  const smoothHover = useSpring(isHovered, { damping: 20, stiffness: 200 });

  const tiltRotateX = useTransform(smoothMouseY, [0, 1], [11, -11]);
  const tiltRotateY = useTransform(smoothMouseX, [0, 1], [-13, 13]);

  const flipSpring = useSpring(0, { damping: 26, stiffness: 200 });
  useEffect(() => {
    flipSpring.set(isFlipped ? 180 : 0);
  }, [isFlipped, flipSpring]);

  const currentRotateX = useTransform([tiltRotateX, flipSpring], ([rx, f]) => {
    return Number(f) > 90 ? -Number(rx) : Number(rx);
  });
  const currentRotateY = useTransform([tiltRotateY, flipSpring], ([ry, f]) => {
    return Number(f) + Number(ry);
  });

  const glareX = useTransform(smoothMouseX, [0, 1], [5, 95]);
  const glareY = useTransform(smoothMouseY, [0, 1], [5, 95]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactive || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    mouseX.set(Math.max(0, Math.min(1, nx)));
    mouseY.set(Math.max(0, Math.min(1, ny)));
    isHovered.set(1);
  }, [interactive, mouseX, mouseY, isHovered]);

  const handleMouseEnter = () => interactive && isHovered.set(1);
  const handleMouseLeave = () => {
    if (!interactive) return;
    mouseX.set(0.5);
    mouseY.set(0.5);
    isHovered.set(0);
  };

  // Audio Feedback using Web Audio API
  const playChime = useCallback((type: 'flip' | 'toggle' | 'tap') => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      if (type === 'flip') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(640, ctx.currentTime + 0.12);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.2);
      } else if (type === 'tap') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, ctx.currentTime);
        osc.frequency.setValueAtTime(880, ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.35);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(330, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.07, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.15);
      }
    } catch (_) {}
  }, []);

  const handleFlipCard = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    playChime('flip');
    setIsFlipped(prev => !prev);
  };

  const handleToggleFreeze = (e: React.MouseEvent) => {
    e.stopPropagation();
    playChime('toggle');
    const newFrozen = !card.controls?.isFrozen;
    if (onUpdateCardControls) {
      onUpdateCardControls(card.id, { isFrozen: newFrozen });
    }
  };

  const handleCopyNumber = (e: React.MouseEvent) => {
    e.stopPropagation();
    const numToCopy = card.fullNumber?.replace(/\s/g, '') || `400012345678${card.lastFour}`;
    navigator.clipboard?.writeText(numToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSimulateTap = (e: React.MouseEvent) => {
    e.stopPropagation();
    playChime('tap');
    setTapEffect(true);
    setTimeout(() => setTapEffect(false), 1200);
  };

  // Determine Lookalike Preset
  const designKey = (card.design || 'jpmorgan-reserve') as keyof typeof REAL_BANK_LOOKALIKES;
  const preset = REAL_BANK_LOOKALIKES[designKey] || REAL_BANK_LOOKALIKES['jpmorgan-reserve'];

  // Card details
  const cardholder = (card.cardholderName || userProfile?.name || 'FIRST PACIFIC CLIENT').toUpperCase();
  const rawNumber = card.fullNumber || `4000 8820 9410 ${card.lastFour}`;
  const displayNumber = revealed ? rawNumber : `•••• •••• •••• ${card.lastFour}`;
  const isFrozen = !!card.controls?.isFrozen;
  const network = card.network || preset.network || 'Visa';
  const effectiveTierBadge = badgeText || card.tierBadge || preset.tierBadge;
  const isGoldCard = preset.chipType === 'gold' && designKey === 'goldman-private';

  return (
    <div className={`flex flex-col items-center w-full select-none ${className}`}>
      {/* 3D Perspective Card Canvas */}
      <div
        className={`perspective-2000 w-full relative z-10 cursor-pointer ${
          compact ? 'max-w-[340px]' : 'max-w-[430px]'
        }`}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onClick={() => {
          if (onSelectCard) onSelectCard(card);
          else handleFlipCard();
        }}
        ref={cardRef}
      >
        {/* Ambient Multi-Layer Underglow Aura */}
        <motion.div
          className="absolute -inset-4 rounded-[2.8rem] pointer-events-none filter blur-2xl -z-10 transition-opacity duration-500"
          style={{
            opacity: useTransform(smoothHover, [0, 1], [0.15, 0.55]),
            background: `radial-gradient(circle at 50% 50%, ${preset.accentColor} 0%, transparent 70%)`,
          }}
        />

        {/* 3D Rotating Container */}
        <motion.div
          className={`relative w-full aspect-[1.586/1] rounded-[1.75rem] sm:rounded-[2.2rem] shadow-[0_24px_50px_-10px_rgba(0,0,0,0.85)] transition-shadow duration-300 ${
            isFrozen ? 'ring-2 ring-rose-500/50' : ''
          }`}
          style={{
            transformStyle: 'preserve-3d',
            rotateX: interactive ? currentRotateX : 0,
            rotateY: interactive ? currentRotateY : (isFlipped ? 180 : 0),
          }}
        >
          {/* ======================================================== */}
          {/* FRONT SIDE (Photorealistic Real Bank Lookalike)          */}
          {/* ======================================================== */}
          <div
            className={`absolute inset-0 w-full h-full rounded-[1.75rem] sm:rounded-[2.2rem] overflow-hidden p-5 sm:p-6 flex flex-col justify-between transition-all duration-300 ${
              isFrozen ? 'grayscale-[0.6] brightness-90' : ''
            }`}
            style={{
              background: preset.finish,
              border: preset.border,
              boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.22), 0 20px 40px -15px rgba(0,0,0,0.7)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transformStyle: 'preserve-3d',
            }}
          >
            {/* Background Texture & Bank Guilloche Watermark */}
            <div className="absolute inset-0 pointer-events-none opacity-20 z-0">
              {preset.pattern === 'guilloche-contour' && (
                <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
                  <path d="M 0,20 Q 100,60 200,20 T 400,20 T 600,20" fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.3" />
                  <path d="M 0,50 Q 100,100 200,50 T 400,50 T 600,50" fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.25" />
                  <path d="M 0,90 Q 100,140 200,90 T 400,90 T 600,90" fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.2" />
                  <path d="M 0,130 Q 100,180 200,130 T 400,130 T 600,130" fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.15" />
                  <path d="M 0,170 Q 100,220 200,170 T 400,170 T 600,170" fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.1" />
                </svg>
              )}
              {preset.pattern === 'centurion-gladiator' && (
                <div className="absolute right-4 top-1/2 -translate-y-1/2 w-48 h-48 rounded-full border border-white/10 flex items-center justify-center opacity-30">
                  <div className="w-36 h-36 rounded-full border border-white/15 flex items-center justify-center">
                    <span className="text-[40px] font-serif font-black tracking-widest text-white/20 select-none">AMEX</span>
                  </div>
                </div>
              )}
              {preset.pattern === 'geometric-facets' && (
                <div className="absolute inset-0 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] bg-[size:16px_16px] opacity-25" />
              )}
              {preset.pattern === 'carbon-weave' && (
                <div className="absolute inset-0 opacity-30 bg-[linear-gradient(45deg,#000_25%,transparent_25%),linear-gradient(-45deg,#000_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#000_75%),linear-gradient(-45deg,transparent_75%,#000_75%)] bg-[size:8px_8px]" />
              )}
              {preset.pattern === 'isometric-bullion' && (
                <div className="absolute inset-0 opacity-25 bg-[radial-gradient(#fbbf24_1.5px,transparent_1.5px)] bg-[size:14px_14px]" />
              )}
              {preset.pattern === 'sonic-waves' && (
                <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="70" cy="110" r="40" fill="none" stroke="#0ea5e9" strokeWidth="0.75" opacity="0.3" />
                  <circle cx="70" cy="110" r="75" fill="none" stroke="#0ea5e9" strokeWidth="0.75" opacity="0.25" />
                  <circle cx="70" cy="110" r="115" fill="none" stroke="#0ea5e9" strokeWidth="0.75" opacity="0.2" />
                  <circle cx="70" cy="110" r="160" fill="none" stroke="#0ea5e9" strokeWidth="0.75" opacity="0.15" />
                </svg>
              )}
            </div>

            {/* Specular Holographic Reflection Glare (Dynamic Mouse Angle) */}
            <motion.div
              className="absolute inset-0 pointer-events-none z-10 mix-blend-overlay rounded-[1.75rem] sm:rounded-[2.2rem]"
              style={{
                background: useTransform(
                  [glareX, glareY, smoothHover],
                  ([gx, gy, h]) =>
                    `radial-gradient(circle 350px at ${gx}% ${gy}%, rgba(255,255,255,${0.65 * Number(h)}) 0%, rgba(255,255,255,${0.15 * Number(h)}) 40%, transparent 75%)`
                ),
              }}
            />

            {/* Tap Simulation Ripple */}
            {tapEffect && (
              <div className="absolute inset-0 z-30 pointer-events-none flex items-center justify-center">
                <div className="w-48 h-48 rounded-full border-4 border-emerald-400 animate-ping opacity-75" />
                <span className="absolute bg-emerald-500 text-slate-950 text-xs font-black px-3 py-1 rounded-full shadow-xl">
                  POS TAP ACCEPTED
                </span>
              </div>
            )}

            {/* ======================================================== */}
            {/* ABSOLUTE-POSITIONED HARDWARE DETAILS                     */}
            {/* ======================================================== */}

            {/* 1. Bank Brand Header */}
            <div className="relative z-20 flex justify-between items-start" style={{ transform: 'translateZ(18px)' }}>
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center font-black text-xs shadow-md border ${
                    isGoldCard
                      ? 'bg-amber-950 text-amber-300 border-amber-400/40'
                      : 'bg-white/10 text-white border-white/20'
                  }`}
                >
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h3
                    className="text-xs sm:text-sm font-black tracking-[0.16em] uppercase leading-none drop-shadow"
                    style={{ color: preset.textColor }}
                  >
                    {card.bankName || preset.bankTitle}
                  </h3>
                  <p
                    className="text-[7px] sm:text-[8px] font-bold uppercase tracking-[0.28em] mt-0.5 opacity-80"
                    style={{ color: preset.accentColor }}
                  >
                    {preset.bankSub}
                  </p>
                </div>
              </div>

              {/* Contactless Arc Icon + Tier Badge */}
              <div className="flex flex-col items-end gap-1">
                <div className="flex items-center gap-1.5" style={{ color: preset.textColor }}>
                  <Wifi className="w-4 h-4 rotate-90 opacity-90 drop-shadow" />
                  <span className="text-[7.5px] font-mono font-bold tracking-widest uppercase opacity-75">
                    {card.cardType || 'DEBIT'}
                  </span>
                </div>
                {effectiveTierBadge && (
                  <span
                    className={`text-[6.5px] sm:text-[7px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border shadow-sm ${
                      isGoldCard
                        ? 'bg-amber-950/80 text-amber-200 border-amber-400/40'
                        : 'bg-black/40 text-white/90 border-white/20'
                    }`}
                  >
                    {effectiveTierBadge}
                  </span>
                )}
              </div>
            </div>

            {/* 2. EMV Chip (Photorealistic ISO 8-Pin Contact Grid) */}
            <div
              className="relative z-20 mt-3 sm:mt-4 flex items-center justify-between"
              style={{ transform: 'translateZ(26px)' }}
            >
              {/* EMV Chip SVG */}
              <div className="relative group/chip">
                <svg
                  className="w-11 h-8 sm:w-12 sm:h-9 filter drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]"
                  viewBox="0 0 54 40"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Outer Chip Body */}
                  <rect
                    x="1"
                    y="1"
                    width="52"
                    height="38"
                    rx="6"
                    fill={
                      preset.chipType === 'gold'
                        ? 'url(#emv-gold-grad)'
                        : preset.chipType === 'matte-black'
                        ? 'url(#emv-black-grad)'
                        : 'url(#emv-silver-grad)'
                    }
                    stroke={
                      preset.chipType === 'gold'
                        ? '#ca8a04'
                        : preset.chipType === 'matte-black'
                        ? '#3f3f46'
                        : '#94a3b8'
                    }
                    strokeWidth="1"
                  />
                  {/* Circuit Isolation Lines (ISO Standard 8-pin layout) */}
                  <path d="M 1,14 L 18,14 M 36,14 L 53,14" stroke="#000000" strokeWidth="0.8" opacity="0.45" />
                  <path d="M 1,26 L 18,26 M 36,26 L 53,26" stroke="#000000" strokeWidth="0.8" opacity="0.45" />
                  <path d="M 18,1 L 18,39 M 36,1 L 36,39" stroke="#000000" strokeWidth="0.8" opacity="0.45" />
                  <rect
                    x="18"
                    y="14"
                    width="18"
                    height="12"
                    rx="2"
                    fill="none"
                    stroke="#000000"
                    strokeWidth="0.8"
                    opacity="0.5"
                  />
                  {/* Subtle bevel inner border */}
                  <rect x="2" y="2" width="50" height="36" rx="5" fill="none" stroke="#ffffff" strokeWidth="0.6" opacity="0.35" />

                  {/* Gradients */}
                  <defs>
                    <linearGradient id="emv-gold-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#fef08a" />
                      <stop offset="35%" stopColor="#eab308" />
                      <stop offset="70%" stopColor="#ca8a04" />
                      <stop offset="100%" stopColor="#854d0e" />
                    </linearGradient>
                    <linearGradient id="emv-silver-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#ffffff" />
                      <stop offset="30%" stopColor="#e2e8f0" />
                      <stop offset="70%" stopColor="#94a3b8" />
                      <stop offset="100%" stopColor="#64748b" />
                    </linearGradient>
                    <linearGradient id="emv-black-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#3f3f46" />
                      <stop offset="45%" stopColor="#18181b" />
                      <stop offset="100%" stopColor="#09090b" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>

              {/* 3. Security Hologram (Optical Variable Device) */}
              <div
                className="relative overflow-hidden w-10 h-7 sm:w-11 sm:h-8 rounded-lg border border-white/30 shadow-md group/holo"
                style={{
                  background:
                    'linear-gradient(135deg, rgba(236,72,153,0.4) 0%, rgba(59,130,246,0.4) 30%, rgba(34,197,94,0.4) 60%, rgba(234,179,8,0.4) 100%)',
                }}
              >
                {/* Iridescent shimmer overlay */}
                <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/40 to-transparent animate-pulse pointer-events-none" />
                <div className="absolute inset-0 flex flex-col items-center justify-center p-0.5 text-center">
                  <ShieldCheck className="w-3.5 h-3.5 text-white/90 drop-shadow" />
                  <span className="text-[5px] font-black uppercase tracking-tighter text-white drop-shadow">
                    AUTHENTIC
                  </span>
                </div>
              </div>
            </div>

            {/* 4. Embossed Laser-Etched Card Number */}
            <div className="relative z-20 mt-auto pt-2" style={{ transform: 'translateZ(24px)' }}>
              <div className="flex items-center justify-between mb-2">
                <p
                  className="font-mono text-base sm:text-lg font-black tracking-[0.2em] drop-shadow-lg select-text"
                  style={{
                    color: preset.textColor,
                    textShadow: isGoldCard
                      ? '0 1px 2px rgba(255,255,255,0.6), 0 2px 4px rgba(0,0,0,0.5)'
                      : '0 -1px 0 rgba(255,255,255,0.35), 0 2px 5px rgba(0,0,0,0.9)',
                  }}
                >
                  {displayNumber}
                </p>

                {/* Quick Number Reveal & Copy */}
                <div className="flex items-center gap-1.5" onClick={e => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => setRevealed(!revealed)}
                    className="p-1 rounded-md bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-all cursor-pointer"
                    title={revealed ? 'Hide details' : 'Reveal details'}
                  >
                    {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyNumber}
                    className="p-1 rounded-md bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-all cursor-pointer"
                    title="Copy full card number"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* 5. Cardholder Name, Expiry & Network Emblem */}
              <div className="flex justify-between items-end">
                <div>
                  <p
                    className="text-[6.5px] font-black uppercase tracking-[0.25em] mb-0.5 opacity-70"
                    style={{ color: preset.accentColor }}
                  >
                    Cardholder Name
                  </p>
                  <p
                    className="font-bold text-[11px] sm:text-xs tracking-[0.14em] uppercase drop-shadow truncate max-w-[190px]"
                    style={{ color: preset.textColor }}
                  >
                    {cardholder}
                  </p>
                </div>

                <div className="flex flex-col items-center mr-2">
                  <p
                    className="text-[6.5px] font-black uppercase tracking-[0.25em] mb-0.5 opacity-70"
                    style={{ color: preset.accentColor }}
                  >
                    Valid Thru
                  </p>
                  <p
                    className="font-mono font-bold text-[10px] sm:text-[11px] tracking-wider drop-shadow"
                    style={{ color: preset.textColor }}
                  >
                    {card.expiryDate || '12/29'}
                  </p>
                </div>

                {/* Network Emblem */}
                <div className="flex items-center shrink-0">
                  {network === 'Visa' && (
                    <div className="flex items-center bg-white px-2.5 py-1 rounded-md shadow-md border border-slate-200">
                      <span className="font-sans font-black text-xs sm:text-sm tracking-tight italic text-[#1A1F71]">
                        VISA
                      </span>
                    </div>
                  )}
                  {network === 'Mastercard' && (
                    <div className="flex items-center gap-0.5 bg-white px-2 py-1 rounded-md shadow-md border border-slate-200">
                      <div className="w-3.5 h-3.5 rounded-full bg-[#EB001B]" />
                      <div className="w-3.5 h-3.5 rounded-full bg-[#F79E1B] -ml-2 opacity-90" />
                    </div>
                  )}
                  {network === 'Amex' && (
                    <div className="bg-[#016fd0] text-white px-2 py-1 rounded-md text-[9px] font-black tracking-widest shadow-md">
                      AMEX
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* FROZEN OVERLAY */}
            {isFrozen && (
              <div className="absolute inset-0 z-40 bg-slate-950/80 backdrop-blur-sm rounded-[1.75rem] sm:rounded-[2.2rem] flex flex-col items-center justify-center p-4 text-center">
                <div className="w-10 h-10 rounded-full bg-rose-500/20 border border-rose-500/50 flex items-center justify-center mb-2">
                  <Lock className="w-5 h-5 text-rose-400" />
                </div>
                <span className="text-xs font-black uppercase tracking-widest text-rose-300">CARD FROZEN</span>
                <p className="text-[9px] text-slate-400 mt-1 max-w-[200px]">
                  All point-of-sale transactions and online charges are locked.
                </p>
                <button
                  type="button"
                  onClick={handleToggleFreeze}
                  className="mt-3 px-3 py-1 bg-white text-slate-950 text-[10px] font-black rounded-lg uppercase tracking-wider hover:bg-slate-200 cursor-pointer shadow-lg"
                >
                  Unfreeze Card
                </button>
              </div>
            )}
          </div>

          {/* ======================================================== */}
          {/* REVERSE SIDE (Magnetic Stripe, CVV, Signature Panel)      */}
          {/* ======================================================== */}
          <div
            className="absolute inset-0 w-full h-full rounded-[1.75rem] sm:rounded-[2.2rem] overflow-hidden flex flex-col justify-between shadow-2xl border"
            style={{
              transform: 'rotateY(180deg)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              backgroundColor: '#0a0a0c',
              border: '1px solid #27272a',
              transformStyle: 'preserve-3d',
            }}
          >
            {/* Magnetic Stripe */}
            <div
              className="w-full h-10 sm:h-11 bg-gradient-to-r from-zinc-950 via-zinc-900 to-black mt-5 sm:mt-6 border-y border-zinc-800 shadow-inner"
              style={{ transform: 'translateZ(10px)' }}
            />

            {/* CVV & Signature Panel Container */}
            <div className="px-5 sm:px-7 mt-2 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                {/* Security Signature Strip with slanted lines */}
                <div
                  className="flex-grow h-7 bg-slate-100 rounded flex items-center px-3 overflow-hidden shadow-inner relative"
                  style={{
                    backgroundImage: 'repeating-linear-gradient(45deg, #e2e8f0, #e2e8f0 6px, #f8fafc 6px, #f8fafc 12px)',
                  }}
                >
                  <span className="text-[9px] font-serif italic text-slate-600 select-none opacity-80">
                    {cardholder}
                  </span>
                </div>

                {/* 3-Digit CVC Box */}
                <div className="w-12 h-7 bg-white rounded border border-slate-300 flex items-center justify-center shadow-inner">
                  <span className="font-mono text-xs font-black text-slate-950 tracking-wider">
                    {revealed ? card.cvc || '381' : '•••'}
                  </span>
                </div>
              </div>

              {/* Holographic Seal on Back */}
              <div className="flex justify-between items-center text-[7px] text-zinc-500 font-mono tracking-widest mt-1">
                <span>SECURITY CODE (CVC)</span>
                <span>NOT VALID UNLESS SIGNED</span>
              </div>
            </div>

            {/* Bank Legal Terms & Concierge Contact */}
            <div className="px-5 sm:px-7 pb-4 text-[6.5px] text-zinc-400 leading-tight">
              <p className="mb-1">
                This card is issued by First Pacific Sovereign Bank pursuant to license by {network} International.
                Use of this card constitutes acceptance of the Client Card Agreement.
              </p>
              <div className="flex justify-between items-center text-zinc-300 font-mono font-bold text-[7px] pt-1 border-t border-zinc-800">
                <span>24/7 CONCIERGE: +1 (800) 555-SOVR</span>
                <span>CIRRUS · PLUS · NYCE</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ======================================================== */}
      {/* REAL-TIME CARD ACTION & CONTROL BAR                      */}
      {/* ======================================================== */}
      {showActionBar && (
        <div className="w-full max-w-[430px] mt-4 flex items-center justify-between gap-2 px-1">
          {/* Card Balance / Credit Limit Badge */}
          <div className="flex items-center gap-2">
            <div className="flex flex-col">
              <span className="text-[8.5px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                {card.cardType === 'CREDIT' ? 'Available Credit' : 'Card Balance'}
              </span>
              <span className="text-sm font-black text-slate-900 dark:text-white font-mono">
                ${(card.cardType === 'CREDIT'
                  ? (card.creditDetails?.creditLimit || 75000) - (card.creditDetails?.currentBalance || 3420.5)
                  : (linkedAccount?.balance ?? card.balance ?? 14500)
                ).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1.5">
            {/* Flip Button */}
            <button
              type="button"
              onClick={handleFlipCard}
              className="p-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer flex items-center gap-1 shadow-sm"
              title="Flip Card"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-[10px] uppercase font-black">Flip</span>
            </button>

            {/* Tap to Pay Simulation */}
            <button
              type="button"
              onClick={handleSimulateTap}
              className="p-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer flex items-center gap-1 shadow-sm"
              title="Simulate Contactless POS Tap"
            >
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span className="hidden sm:inline text-[10px] uppercase font-black">Tap</span>
            </button>

            {/* Quick Freeze Toggle */}
            <button
              type="button"
              onClick={handleToggleFreeze}
              className={`p-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 shadow-sm ${
                isFrozen
                  ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/25'
                  : 'bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200'
              }`}
              title={isFrozen ? 'Unfreeze Card' : 'Freeze Card'}
            >
              {isFrozen ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline text-[10px] uppercase font-black">
                {isFrozen ? 'Frozen' : 'Lock'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
export default CardVisualizer;
