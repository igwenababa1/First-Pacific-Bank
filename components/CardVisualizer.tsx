import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from 'motion/react';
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
import { SovereignPhysicalCard, PhysicalCardTheme } from './SovereignPhysicalCard';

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
  'sovereign-obsidian': {
    name: 'First Pacific Premium Matte Obsidian',
    bankTitle: 'FIRST PACIFIC',
    bankSub: 'PREMIUM RESERVE',
    material: 'Matte Anodized Obsidian',
    theme: 'obsidian-matte' as PhysicalCardTheme,
    finish: 'linear-gradient(145deg, #060608 0%, #0d0e11 55%, #070709 100%)',
    border: '1px solid rgba(255, 255, 255, 0.14)',
    accentColor: '#e2b659',
    textColor: '#ffffff',
    foilColor: '#e2b659',
    chipType: 'gold',
    network: 'Mastercard',
    tierBadge: 'DEBIT CARD',
    pattern: 'diagonal-capsules',
  },
  'jpmorgan-reserve': {
    name: 'J.P. Morgan Reserve Palladium',
    bankTitle: 'J.P. MORGAN',
    bankSub: 'PRIVATE BANK',
    material: 'Brushed Palladium Alloy',
    theme: 'titanium-frosted' as PhysicalCardTheme,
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
    theme: 'obsidian-matte' as PhysicalCardTheme,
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
    theme: 'sapphire-matte' as PhysicalCardTheme,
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
    theme: 'sapphire-matte' as PhysicalCardTheme,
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
    theme: 'obsidian-gold' as PhysicalCardTheme,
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
    theme: 'obsidian-matte' as PhysicalCardTheme,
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
    theme: 'emerald-matte' as PhysicalCardTheme,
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
  const isFrozen = !!card.controls?.isFrozen;
  const prefersReducedMotion = useReducedMotion();
  const [isFlipped, setIsFlipped] = useState(isFrozen);
  const [revealed, setRevealed] = useState(forceReveal);
  const [copied, setCopied] = useState(false);
  const [tapEffect, setTapEffect] = useState(false);

  const cardRef = useRef<HTMLDivElement>(null);
  const prevLockStateRef = useRef<{ id: string; isFrozen: boolean }>({ id: card.id, isFrozen });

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

  const flipSpring = useSpring(isFrozen ? 180 : 0, { damping: 24, stiffness: 165, mass: 0.9 });
  useEffect(() => {
    if (prefersReducedMotion) {
      flipSpring.jump(isFlipped ? 180 : 0);
    } else {
      flipSpring.set(isFlipped ? 180 : 0);
    }
  }, [isFlipped, flipSpring, prefersReducedMotion]);

  // Trigger smooth 3D flip whenever lock/freeze status toggles
  useEffect(() => {
    if (prevLockStateRef.current.id !== card.id) {
      prevLockStateRef.current = { id: card.id, isFrozen };
      setIsFlipped(isFrozen);
      return;
    }
    if (prevLockStateRef.current.isFrozen !== isFrozen) {
      prevLockStateRef.current = { id: card.id, isFrozen };
      setIsFlipped(isFrozen);
    }
  }, [card.id, isFrozen]);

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
    const newFrozen = !card.controls?.isFrozen;
    playChime(newFrozen ? 'flip' : 'toggle');
    setIsFlipped(newFrozen);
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
  const designKey = (card.design || 'sovereign-obsidian') as keyof typeof REAL_BANK_LOOKALIKES;
  const preset = REAL_BANK_LOOKALIKES[designKey] || REAL_BANK_LOOKALIKES['sovereign-obsidian'];

  // Card details
  const cardholder = (card.cardholderName || userProfile?.name || 'ZIGODE ZAMANI').toUpperCase();
  const rawNumber = card.fullNumber || `2006 5463 1113 ${card.lastFour || '0990'}`;
  const spacedFullNumber = rawNumber.replace(/\s+/g, '').replace(/(.{4})/g, '$1  ').trim();
  const displayNumber = revealed ? spacedFullNumber : `••••  ••••  ••••  ${card.lastFour || '0990'}`;
  const network = card.network || preset.network || 'Mastercard';
  const cardCurrency = linkedAccount?.currency || 'USD';
  const cardTypeLabel = card.cardType === 'CREDIT' ? 'CREDIT CARD' : 'DEBIT CARD';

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
          className="absolute -inset-4 rounded-[2.5rem] pointer-events-none filter blur-2xl -z-10 transition-opacity duration-500"
          style={{
            opacity: useTransform(smoothHover, [0, 1], [0.12, 0.42]),
            background: `radial-gradient(circle at 50% 50%, ${preset.accentColor} 0%, transparent 70%)`,
          }}
        />

        {/* 3D Rotating Container */}
        <motion.div
          data-keep-dark="true"
          className="relative w-full aspect-[1.586/1] rounded-[20px]"
          style={{
            transformStyle: 'preserve-3d',
            rotateX: interactive ? currentRotateX : 0,
            rotateY: interactive ? currentRotateY : flipSpring,
          }}
        >
          {/* FRONT SIDE */}
          <div
            className="absolute inset-0 w-full h-full"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transformStyle: 'preserve-3d',
            }}
          >
            <SovereignPhysicalCard
              side="front"
              currency={cardCurrency}
              tierWordmark="premium"
              cardTypeLabel={cardTypeLabel}
              cardholderName={cardholder}
              cardNumberFormatted={displayNumber}
              issueDate="07/15"
              expiryDate={card.expiryDate || '07/29'}
              lastFour={card.lastFour || '0990'}
              network={network}
              isFrozen={isFrozen}
              theme={preset.theme || 'obsidian-matte'}
              numberActionSlot={
                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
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
              }
            />

            {/* Specular Holographic Reflection Glare */}
            <motion.div
              className="absolute inset-0 pointer-events-none z-20 mix-blend-overlay rounded-[20px]"
              style={{
                background: useTransform(
                  [glareX, glareY, smoothHover],
                  ([gx, gy, h]) =>
                    `radial-gradient(circle 340px at ${gx}% ${gy}%, rgba(255,255,255,${0.45 * Number(h)}) 0%, rgba(255,255,255,${0.12 * Number(h)}) 40%, transparent 75%)`
                ),
              }}
            />

            {/* Tap Simulation Ripple */}
            {tapEffect && (
              <div className="absolute inset-0 z-30 pointer-events-none flex items-center justify-center">
                <div className="w-44 h-44 rounded-full border-4 border-emerald-400 animate-ping opacity-75" />
                <span className="absolute bg-emerald-500 text-slate-950 text-xs font-black px-3 py-1 rounded-full shadow-xl">
                  POS TAP ACCEPTED
                </span>
              </div>
            )}
          </div>

          {/* REVERSE SIDE */}
          <div
            className="absolute inset-0 w-full h-full"
            style={{
              transform: 'rotateY(180deg)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transformStyle: 'preserve-3d',
            }}
          >
            <SovereignPhysicalCard
              side="back"
              currency={cardCurrency}
              cardholderName={cardholder}
              cardNumberFormatted={displayNumber}
              cvc={card.cvc || '381'}
              showCvc={revealed}
              lastFour={card.lastFour || '0990'}
              network={network}
              isFrozen={isFrozen}
              theme={preset.theme || 'obsidian-matte'}
              onToggleFreeze={handleToggleFreeze}
            />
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
              className={`p-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0 ${
                isFrozen
                  ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-500/25'
                  : 'bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200'
              }`}
              title={isFrozen ? 'Unlock Card' : 'Lock Card'}
            >
              {isFrozen ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              <span className="text-[10px] uppercase font-black">
                {isFrozen ? 'Unlock' : 'Lock'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
export default CardVisualizer;
