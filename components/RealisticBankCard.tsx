import React, { useState, useRef, useCallback } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import {
  Wifi,
  Eye,
  EyeOff,
  CheckCircle2,
  Lock,
  Sparkles,
  QrCode,
  ShieldCheck,
  CreditCard,
  Copy,
  Check
} from 'lucide-react';
import { Card, UserProfile, Account } from '../types';
import { SovereignPhysicalCard } from './SovereignPhysicalCard';

export type RealisticCardDesign =
  | 'sovereign-obsidian'   // Flagship matte obsidian diagonal capsule card
  | 'platinum-wave'        // Photo 1: Capital One Platinum lookalike (deep navy, wave contours)
  | 'commercial-obsidian'  // Photo 6: Huntington Business Debit lookalike (charcoal, geometric lines, activation sticker)
  | 'vertica-titanium'     // Photo 3: HSBC Vertical Platinum lookalike (vertical portrait card, brushed silver)
  | 'minimalist-debit'     // Photo 7: Capital One Debit lookalike (minimalist navy, spaced DEBIT, QR sticker)
  | 'neo-pastel'           // Photo 4: Modern pastel mockup (soft lavender/mint, front & back flip, hologram)
  | 'cashbuilder-arc'      // Photo 5: PNC CashBuilder lookalike (ocean blue speed arcs, rewards telemetry)
  | 'satoshi-100btc'       // Photo 8: 100 BTC Moon Money lookalike (black & gold foil circuits, Bitcoin medallion)
  | 'btc-champagne-gold';  // Photo 9: BTC Wallet Cards lookalike (brushed champagne gold, laser QR, public key)

export interface RealisticCardPreset {
  id: RealisticCardDesign;
  name: string;
  category: 'Commercial' | 'Private' | 'Treasury';
  description: string;
  isVertical?: boolean;
  network: 'Visa' | 'Mastercard';
  badge: string;
}

export const REALISTIC_CARD_PRESETS: RealisticCardPreset[] = [
  {
    id: 'sovereign-obsidian',
    name: 'First Pacific Premium Matte Obsidian',
    category: 'Commercial',
    description: 'Signature matte obsidian alloy with diagonal tonal capsules, brushed gold 8-pin EMV chip, and champagne premium script.',
    network: 'Mastercard',
    badge: 'Flagship Physical'
  },
  {
    id: 'platinum-wave',
    name: 'First Pacific Platinum Wave',
    category: 'Commercial',
    description: 'Precision topographic contour guilloche on deep midnight navy alloy with contactless wave array.',
    network: 'Visa',
    badge: 'Capital Grade'
  },
  {
    id: 'commercial-obsidian',
    name: 'First Pacific Commercial Business Debit',
    category: 'Commercial',
    description: 'Laser-etched geometric lines on matte charcoal slate with removable activation seal simulation.',
    network: 'Mastercard',
    badge: 'Commercial Debit'
  },
  {
    id: 'vertica-titanium',
    name: 'First Pacific Vertica Frosted Titanium',
    category: 'Private',
    description: 'Portrait vertical orientation in brushed aerospace titanium with embossed dark facet emblem.',
    isVertical: true,
    network: 'Visa',
    badge: 'Private Platinum'
  },
  {
    id: 'minimalist-debit',
    name: 'First Pacific Minimalist Obsidian Debit',
    category: 'Commercial',
    description: 'Ultra-minimalist matte obsidian card with spaced DEBIT typography and instant QR activation.',
    network: 'Mastercard',
    badge: 'Core Minimalist'
  },
  {
    id: 'neo-pastel',
    name: 'First Pacific Private Client Neo-Pastel',
    category: 'Private',
    description: 'Soft iridescent pastel gradients with rainbow security hologram and tactile signature strip.',
    network: 'Mastercard',
    badge: 'Private Client'
  },
  {
    id: 'cashbuilder-arc',
    name: 'First Pacific CashBuilder Commercial',
    category: 'Commercial',
    description: 'Deep ocean blue with sweeping curved dynamics and real-time cash back yield telemetry.',
    network: 'Visa',
    badge: '2.5% CashBuilder'
  },
  {
    id: 'satoshi-100btc',
    name: 'First Pacific Sovereign 100 BTC Reserve',
    category: 'Treasury',
    description: 'Gloss black with 24K gold foil concentric circuit traces and embossed Bitcoin medallion.',
    network: 'Visa',
    badge: 'Cold Vault 100 BTC'
  },
  {
    id: 'btc-champagne-gold',
    name: 'First Pacific Raw Champagne Gold Cold Key',
    category: 'Treasury',
    description: 'Heavy brushed champagne gold card with laser-engraved QR cold key and dot-matrix public address.',
    network: 'Mastercard',
    badge: 'Cold Storage Enclave'
  }
];

interface RealisticBankCardProps {
  design?: RealisticCardDesign;
  card?: Partial<Card>;
  userProfile?: UserProfile;
  account?: Account;
  forceReveal?: boolean;
  onSelectDesign?: (design: RealisticCardDesign) => void;
  className?: string;
  showControls?: boolean;
}

export const RealisticBankCard: React.FC<RealisticBankCardProps> = ({
  design = 'sovereign-obsidian',
  card,
  userProfile,
  account,
  forceReveal = false,
  className = '',
  showControls = true,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [revealNumber, setRevealNumber] = useState(forceReveal);
  const [isStickerRemoved, setIsStickerRemoved] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const cardRef = useRef<HTMLDivElement>(null);

  // Physics tilt
  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);
  const isHovered = useMotionValue(0);

  const springConfig = { damping: 25, stiffness: 260, mass: 0.4 };
  const smoothMouseX = useSpring(mouseX, springConfig);
  const smoothMouseY = useSpring(mouseY, springConfig);
  const smoothHover = useSpring(isHovered, { damping: 20, stiffness: 200 });

  const isVertical = design === 'vertica-titanium';

  const tiltRotateX = useTransform(smoothMouseY, [0, 1], [10, -10]);
  const tiltRotateY = useTransform(smoothMouseX, [0, 1], [-12, 12]);

  const flipSpring = useSpring(isFlipped ? 180 : 0, { damping: 24, stiffness: 180 });

  const currentRotateX = useTransform([tiltRotateX, flipSpring], ([rx, f]) => {
    return Number(f) > 90 ? -Number(rx) : Number(rx);
  });
  const currentRotateY = useTransform([tiltRotateY, flipSpring], ([ry, f]) => {
    return Number(f) + Number(ry);
  });

  const glareX = useTransform(smoothMouseX, [0, 1], [0, 100]);
  const glareY = useTransform(smoothMouseY, [0, 1], [0, 100]);

  const onMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    mouseX.set(Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)));
    mouseY.set(Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)));
    isHovered.set(1);
  }, [mouseX, mouseY, isHovered]);

  const onMouseEnter = useCallback(() => isHovered.set(1), [isHovered]);
  const onMouseLeave = useCallback(() => {
    mouseX.set(0.5);
    mouseY.set(0.5);
    isHovered.set(0);
  }, [mouseX, mouseY, isHovered]);

  const cardholderName = (card?.cardholderName || userProfile?.name || 'PABLO A. BETANCOURT PADILLA').toUpperCase();
  const lastFour = card?.lastFour || '8829';
  const fullNumber = card?.fullNumber || `4000 1234 5678 ${lastFour}`;
  const expiryDate = card?.expiryDate || '12/28';
  const cvc = card?.cvc || '123';
  const signature = card?.cardholderName || userProfile?.name || 'Pablo A. Betancourt Padilla';

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 2500);
  };

  // Render front face according to exact design model
  const renderFrontFace = () => {
    switch (design) {
      case 'sovereign-obsidian':
        return (
          <SovereignPhysicalCard
            currency={account?.currency || 'USD'}
            cardholderName={cardholderName}
            cardNumberFormatted={revealNumber ? fullNumber : `••••  ••••  ••••  ${lastFour}`}
            issueDate="07/15"
            expiryDate={expiryDate}
            cvc={cvc}
            cardTypeLabel={card?.cardType === 'CREDIT' ? 'CREDIT CARD' : 'DEBIT CARD'}
            tierWordmark="premium"
            network={card?.network || 'Mastercard'}
            lastFour={lastFour}
            theme="obsidian-matte"
            side="front"
            className="h-full rounded-none border-0 shadow-none"
          />
        );

      // ================= MODEL 1: CAPITAL ONE PLATINUM LOOKALIKE =================
      case 'platinum-wave':
        return (
          <div
            className="w-full h-full p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden text-white"
            style={{
              background: 'radial-gradient(ellipse at 85% 15%, #142850 0%, #0c1a36 45%, #050b18 100%)',
            }}
          >
            {/* Topographic flowing wave lines contour pattern */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none opacity-45 mix-blend-screen"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 600 380"
              preserveAspectRatio="none"
            >
              <path d="M-50,80 C150,20 250,180 650,40" fill="none" stroke="rgba(120, 180, 255, 0.45)" strokeWidth="1.2" />
              <path d="M-50,110 C160,50 260,210 650,70" fill="none" stroke="rgba(120, 180, 255, 0.4)" strokeWidth="1.2" />
              <path d="M-50,140 C170,80 270,240 650,100" fill="none" stroke="rgba(120, 180, 255, 0.35)" strokeWidth="1.2" />
              <path d="M-50,170 C180,110 280,270 650,130" fill="none" stroke="rgba(120, 180, 255, 0.3)" strokeWidth="1.2" />
              <path d="M-50,200 C190,140 290,300 650,160" fill="none" stroke="rgba(120, 180, 255, 0.25)" strokeWidth="1.2" />
              <path d="M-50,230 C200,170 300,330 650,190" fill="none" stroke="rgba(120, 180, 255, 0.2)" strokeWidth="1.2" />
              <path d="M-50,260 C210,200 310,360 650,220" fill="none" stroke="rgba(120, 180, 255, 0.15)" strokeWidth="1.2" />
              <path d="M-50,290 C220,230 320,390 650,250" fill="none" stroke="rgba(120, 180, 255, 0.1)" strokeWidth="1.2" />
            </svg>

            {/* Top Row: Bank Brand */}
            <div className="flex justify-between items-start relative z-10">
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-extrabold tracking-tight text-white flex items-center gap-1.5">
                  <span className="text-sky-400">First Pacific</span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono tracking-widest text-slate-300 font-bold uppercase">
                  COMMERCIAL
                </span>
              </div>
            </div>

            {/* Middle: EMV Chip + Contactless Wave */}
            <div className="flex items-center gap-3 relative z-10 my-auto">
              {/* EMV Silver Chip */}
              <div className="w-12 h-9 rounded-md bg-gradient-to-br from-slate-200 via-slate-300 to-slate-400 border border-slate-400/80 shadow-md relative overflow-hidden flex items-center justify-center">
                <div className="w-8 h-5 border border-slate-500/50 rounded-sm grid grid-cols-2 gap-0.5 opacity-70">
                  <div className="border-r border-slate-500/40"></div>
                  <div></div>
                </div>
              </div>

              {/* Contactless waves icon */}
              <Wifi className="w-5 h-5 rotate-90 text-slate-300 drop-shadow" />
            </div>

            {/* Spaced "PLATINUM" Designation */}
            <div className="relative z-10 -mt-2">
              <p className="text-[12px] sm:text-[13px] font-sans font-bold tracking-[0.32em] text-slate-100 uppercase">
                PLATINUM
              </p>
            </div>

            {/* Bottom Row: Card Details & Network Logo */}
            <div className="flex justify-between items-end relative z-10 pt-2">
              <div className="space-y-0.5">
                <p className="text-[7.5px] uppercase tracking-widest text-slate-400 font-semibold">
                  MEMBER
                </p>
                <p className="text-xs sm:text-sm font-bold tracking-wider text-white">
                  {cardholderName}
                </p>
              </div>

              {/* Visa Logo in crisp white */}
              <div className="text-right">
                <span className="font-sans italic font-black text-lg sm:text-xl tracking-tighter text-white">
                  VISA
                </span>
              </div>
            </div>
          </div>
        );

      // ================= MODEL 2: HUNTINGTON BUSINESS DEBIT LOOKALIKE =================
      case 'commercial-obsidian':
        return (
          <div
            className="w-full h-full p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden text-white"
            style={{
              background: 'linear-gradient(135deg, #1c1d22 0%, #121316 60%, #0a0a0c 100%)',
            }}
          >
            {/* Geometric laser-etched diagonal hexagonal line work */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none opacity-30"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 600 380"
            >
              <g fill="none" stroke="#64748b" strokeWidth="1.5">
                <polygon points="120,60 180,60 210,110 180,160 120,160 90,110" />
                <polygon points="180,160 240,160 270,210 240,260 180,260 150,210" />
                <polygon points="240,60 300,60 330,110 300,160 240,160 210,110" />
                <path d="M0,110 L600,110" strokeDasharray="4 6" opacity="0.4" />
                <path d="M0,210 L600,210" strokeDasharray="4 6" opacity="0.4" />
              </g>
            </svg>

            {/* Top Row: Huntington-inspired Bank Logo */}
            <div className="flex justify-between items-start relative z-10">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-0.5">
                  <span className="w-1.5 h-4 bg-emerald-500 rounded-sm"></span>
                  <span className="w-1.5 h-5 bg-emerald-400 rounded-sm"></span>
                  <span className="w-1.5 h-4 bg-emerald-500 rounded-sm"></span>
                </div>
                <span className="text-sm font-bold tracking-tight text-white">
                  First Pacific Bank
                </span>
              </div>
            </div>

            {/* Middle: Removable Activation Sticker Simulation & Chip */}
            <div className="flex items-center justify-between relative z-10 my-auto">
              <div className="flex items-center gap-3">
                {/* Chip */}
                <div className="w-12 h-9 rounded-md bg-gradient-to-br from-amber-100 via-amber-200 to-amber-400 border border-amber-500/70 shadow-md relative overflow-hidden flex items-center justify-center">
                  <div className="w-8 h-5 border border-amber-600/60 rounded-sm grid grid-cols-2 gap-0.5 opacity-80">
                    <div className="border-r border-amber-600/60"></div>
                    <div></div>
                  </div>
                </div>

                {/* Vertical "business debit" */}
                <div className="-rotate-90 origin-left text-[9px] uppercase tracking-widest text-slate-400 font-bold leading-none translate-x-2">
                  business debit
                </div>
              </div>

              {/* Removable Activation Sticker */}
              {!isStickerRemoved ? (
                <motion.div
                  onClick={() => setIsStickerRemoved(true)}
                  title="Click to peel activation sticker"
                  className="bg-white/95 text-slate-900 rounded p-2 text-[8px] font-mono shadow-xl border border-slate-300 max-w-[170px] cursor-pointer hover:scale-105 transition-transform"
                >
                  <p className="font-bold text-[8.5px] text-emerald-800">Activate on or after 2026</p>
                  <p className="text-[7.5px] text-slate-700 leading-tight mt-0.5">
                    fpb.com/activate or call 1-888-254-4642
                  </p>
                  <div className="flex items-center justify-between mt-1 pt-1 border-t border-slate-200 text-[6.5px] text-slate-500 uppercase">
                    <span>Peel before ATM</span>
                    <span className="font-bold text-sky-700">CLICK TO PEEL ↗</span>
                  </div>
                </motion.div>
              ) : (
                <div className="text-[8px] font-mono px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span>HARDWARE CHIP ACTIVATED</span>
                </div>
              )}
            </div>

            {/* Bottom Row: Cardholder & Mastercard Interlocking Circles */}
            <div className="flex justify-between items-end relative z-10 pt-2">
              <div>
                <p className="text-xs sm:text-sm font-bold tracking-wider text-white">
                  {cardholderName}
                </p>
                <p className="text-[9px] font-mono text-slate-400 font-semibold tracking-widest mt-0.5">
                  •••• {lastFour}
                </p>
              </div>

              {/* Mastercard red & orange interlocking globes */}
              <div className="flex items-center -space-x-2.5">
                <div className="w-7 h-7 rounded-full bg-[#EB001B] shadow-md"></div>
                <div className="w-7 h-7 rounded-full bg-[#F79E1B] opacity-90 shadow-md"></div>
              </div>
            </div>
          </div>
        );

      // ================= MODEL 3: HSBC VERTICAL TITANIUM LOOKALIKE =================
      case 'vertica-titanium':
        return (
          <div
            className="w-full h-full p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden text-slate-900"
            style={{
              background: `
                radial-gradient(ellipse at 50% 30%, #f1f5f9 0%, #cbd5e1 55%, #94a3b8 100%)
              `,
            }}
          >
            {/* Top Row: HSBC-style geometric emblem & Contactless Wave */}
            <div className="flex justify-between items-start relative z-10">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  {/* Geometric Red Diamond/Facet */}
                  <div className="w-5 h-5 bg-red-600 rotate-45 transform flex items-center justify-center shadow-sm">
                    <div className="w-2.5 h-2.5 bg-white"></div>
                  </div>
                  <span className="text-sm font-black tracking-tight text-slate-950 ml-1">
                    FPB
                  </span>
                </div>
              </div>
              <Wifi className="w-5 h-5 rotate-90 text-slate-700" />
            </div>

            {/* Upper Middle: Platinum Credit Text & EMV Chip */}
            <div className="relative z-10 mt-1 space-y-1">
              <p className="text-xs font-bold text-slate-800 leading-tight">
                Platinum
              </p>
              <p className="text-[10px] text-slate-600 font-semibold uppercase tracking-wider">
                Credit
              </p>
              <div className="w-11 h-8 rounded-md bg-gradient-to-br from-slate-200 via-slate-300 to-slate-400 border border-slate-500/70 shadow-md relative overflow-hidden mt-3">
                <div className="w-7 h-5 border border-slate-600/50 rounded-sm m-auto mt-1 grid grid-cols-2 gap-0.5 opacity-70">
                  <div className="border-r border-slate-600/40"></div>
                  <div></div>
                </div>
              </div>
            </div>

            {/* Center: Large Embossed Frosted Facet Insignia (HSBC Lookalike) */}
            <div className="relative z-10 my-auto flex items-center justify-center py-2">
              <div className="w-28 h-28 relative opacity-90">
                <div className="absolute inset-0 bg-slate-950/80 [clip-path:polygon(0%_0%,100%_0%,50%_50%)]"></div>
                <div className="absolute inset-0 bg-slate-800/80 [clip-path:polygon(100%_0%,100%_100%,50%_50%)]"></div>
                <div className="absolute inset-0 bg-slate-950/80 [clip-path:polygon(100%_100%,0%_100%,50%_50%)]"></div>
                <div className="absolute inset-0 bg-slate-800/80 [clip-path:polygon(0%_100%,0%_0%,50%_50%)]"></div>
              </div>
            </div>

            {/* Bottom Row: Cardholder Name & VISA Logo */}
            <div className="flex justify-between items-end relative z-10 pt-2 border-t border-slate-400/40">
              <div>
                <p className="text-[8px] font-mono text-slate-700 uppercase tracking-widest">
                  VALID THRU {expiryDate}
                </p>
                <p className="text-xs font-bold text-slate-950 uppercase tracking-tight truncate max-w-[140px]">
                  {cardholderName}
                </p>
              </div>
              <span className="font-sans italic font-black text-xl tracking-tighter text-slate-950">
                VISA
              </span>
            </div>
          </div>
        );

      // ================= MODEL 4: CAPITAL ONE MINIMALIST DEBIT (PHOTO 7) =================
      case 'minimalist-debit':
        return (
          <div
            className="w-full h-full p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden text-white"
            style={{
              background: '#0a1020',
            }}
          >
            {/* Top Row: Clean Minimalist First Pacific typography */}
            <div className="flex justify-between items-start relative z-10">
              <span className="text-xs font-black tracking-[0.2em] uppercase text-slate-400">
                FIRST PACIFIC
              </span>

              {/* Removable QR Activation Sticker */}
              {!isStickerRemoved ? (
                <div
                  onClick={() => setIsStickerRemoved(true)}
                  className="bg-white text-slate-950 rounded p-1.5 text-[7px] font-mono shadow-md border border-slate-300 flex items-center gap-1.5 cursor-pointer hover:scale-105 transition-transform"
                >
                  <QrCode className="w-5 h-5 text-slate-900 shrink-0" />
                  <div className="leading-tight">
                    <p className="font-bold">QR CODE ACTIVATE</p>
                    <p className="text-[6px] text-slate-500">Scan to activate</p>
                  </div>
                </div>
              ) : (
                <div className="text-[7.5px] font-mono text-emerald-400 font-bold uppercase tracking-wider">
                  ACTIVE DEBIT
                </div>
              )}
            </div>

            {/* Middle: EMV Chip & Centered Spaced "DEBIT" */}
            <div className="relative z-10 my-auto space-y-2">
              <div className="w-12 h-9 rounded-md bg-gradient-to-br from-slate-200 via-slate-300 to-slate-400 border border-slate-500/70 shadow-md relative overflow-hidden">
                <div className="w-8 h-5 border border-slate-600/50 rounded-sm m-auto mt-1.5 grid grid-cols-2 gap-0.5 opacity-70">
                  <div className="border-r border-slate-600/40"></div>
                  <div></div>
                </div>
              </div>

              <div className="pt-2">
                <p className="text-sm font-sans font-extrabold tracking-[0.45em] text-white uppercase">
                  DEBIT
                </p>
              </div>
            </div>

            {/* Bottom: Card Number & Network */}
            <div className="flex justify-between items-end relative z-10">
              <p className="text-xs font-mono text-slate-300 tracking-wider">
                •••• {lastFour}
              </p>
              <div className="flex items-center -space-x-2">
                <div className="w-6 h-6 rounded-full bg-[#EB001B]"></div>
                <div className="w-6 h-6 rounded-full bg-[#F79E1B] opacity-90"></div>
              </div>
            </div>
          </div>
        );

      // ================= MODEL 5: NEO-PASTEL PRIVATE CLIENT (PHOTO 4) =================
      case 'neo-pastel':
        return (
          <div
            className="w-full h-full p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden text-slate-800"
            style={{
              background: `linear-gradient(135deg, #e0e7ff 0%, #d1fae5 50%, #ede9fe 100%)`,
            }}
          >
            {/* Subtle organic pastel curves */}
            <div className="absolute top-[-30px] right-[-20px] w-48 h-48 rounded-full bg-violet-300/40 blur-2xl pointer-events-none"></div>
            <div className="absolute bottom-[-20px] left-[-20px] w-44 h-44 rounded-full bg-emerald-300/40 blur-2xl pointer-events-none"></div>

            {/* Top Row: Title & Mastercard */}
            <div className="flex justify-between items-start relative z-10">
              <p className="text-[10px] font-mono tracking-widest text-slate-600 font-extrabold uppercase">
                FIRST PACIFIC PRIVATE CLIENT
              </p>
              <div className="flex items-center -space-x-2">
                <div className="w-6 h-6 rounded-full bg-[#EB001B] shadow-sm"></div>
                <div className="w-6 h-6 rounded-full bg-[#F79E1B] opacity-90 shadow-sm"></div>
              </div>
            </div>

            {/* Middle: EMV Chip + Contactless Wave */}
            <div className="flex items-center gap-3 relative z-10 my-auto">
              <div className="w-12 h-9 rounded-md bg-gradient-to-br from-slate-200 via-slate-300 to-slate-400 border border-slate-400 shadow-md"></div>
              <Wifi className="w-5 h-5 rotate-90 text-slate-600" />
            </div>

            {/* Embossed Card Details */}
            <div className="relative z-10 space-y-1">
              <p className="font-mono text-sm sm:text-base tracking-[0.2em] font-bold text-slate-900 drop-shadow-sm">
                {revealNumber ? fullNumber : `4000 2345 6000 ${lastFour}`}
              </p>
              <div className="flex justify-between items-baseline pt-1">
                <div>
                  <p className="text-[7px] uppercase tracking-widest text-slate-500 font-bold">
                    CARDHOLDER
                  </p>
                  <p className="text-xs font-mono font-bold tracking-wider text-slate-900">
                    {cardholderName}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[7px] uppercase tracking-widest text-slate-500 font-bold">
                    EXPIRES
                  </p>
                  <p className="text-xs font-mono font-bold text-slate-900">{expiryDate}</p>
                </div>
              </div>
            </div>
          </div>
        );

      // ================= MODEL 6: PNC CASHBUILDER LOOKALIKE (PHOTO 5) =================
      case 'cashbuilder-arc':
        return (
          <div
            className="w-full h-full p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden text-white"
            style={{
              background: 'linear-gradient(135deg, #0a2540 0%, #003366 50%, #001f3f 100%)',
            }}
          >
            {/* Dynamic sweeping blue arcs */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none opacity-40"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 600 380"
            >
              <path d="M-100,200 C150,50 350,300 700,50" fill="none" stroke="#0099ff" strokeWidth="3" />
              <path d="M-80,240 C170,90 370,340 700,90" fill="none" stroke="#33bbff" strokeWidth="2" />
              <polygon points="50,150 250,50 200,320" fill="rgba(0,128,255,0.15)" />
            </svg>

            {/* Top Row: PNC-style emblem & CashBuilder branding */}
            <div className="flex justify-between items-start relative z-10">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-orange-500 flex items-center justify-center font-bold text-xs text-white">
                  ▲
                </div>
                <div>
                  <p className="text-xs font-extrabold tracking-tight text-white uppercase leading-none">
                    First Pacific Bank
                  </p>
                  <p className="text-[8px] font-sans font-bold text-orange-400 italic">
                    CashBuilder Commercial
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                  2.5% CASH BACK
                </span>
              </div>
            </div>

            {/* Middle: EMV Chip + Contactless Wave */}
            <div className="flex items-center gap-3 relative z-10 my-auto">
              <div className="w-12 h-9 rounded-md bg-gradient-to-br from-slate-200 via-slate-300 to-slate-400 border border-slate-400 shadow-md"></div>
              <Wifi className="w-5 h-5 rotate-90 text-slate-300" />
            </div>

            {/* Bottom Row */}
            <div className="flex justify-between items-end relative z-10 pt-2">
              <div>
                <p className="text-xs sm:text-sm font-bold tracking-wider text-white">
                  {cardholderName}
                </p>
                <p className="text-[9px] font-mono text-slate-300">
                  •••• {lastFour}
                </p>
              </div>
              <span className="font-sans italic font-black text-xl tracking-tighter text-white">
                VISA
              </span>
            </div>
          </div>
        );

      // ================= MODEL 7: 100 BITCOIN "MOON MONEY" RESERVE (PHOTO 8) =================
      case 'satoshi-100btc':
        return (
          <div
            className="w-full h-full p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden text-[#e6c07b]"
            style={{
              background: '#090a0f',
              border: '2px solid #c99c4c',
              boxShadow: 'inset 0 0 25px rgba(201, 156, 76, 0.25)',
            }}
          >
            {/* Gold Circuit Traces Background */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none opacity-25"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 600 380"
            >
              <g fill="none" stroke="#c99c4c" strokeWidth="1.2">
                <path d="M50,190 L180,190 L220,150 L380,150 L420,190 L550,190" />
                <circle cx="220" cy="150" r="3" fill="#c99c4c" />
                <circle cx="380" cy="150" r="3" fill="#c99c4c" />
                <path d="M100,50 L100,120 L160,180" />
                <path d="M500,50 L500,120 L440,180" />
              </g>
            </svg>

            {/* Top Ribbon */}
            <div className="flex justify-between items-center relative z-10 border-b border-[#c99c4c]/40 pb-1">
              <span className="text-[8px] font-mono uppercase tracking-widest text-[#c99c4c]">B1</span>
              <div className="px-3 py-0.5 rounded border border-[#c99c4c] text-[9px] font-mono font-black tracking-[0.25em] text-[#f2d08a] uppercase bg-black/60">
                ONE HUNDRED BITCOIN
              </div>
              <div className="text-right font-serif leading-none">
                <span className="text-sm font-black text-[#f2d08a]">100</span>
                <span className="text-[7px] font-mono block text-[#c99c4c]">BTC</span>
              </div>
            </div>

            {/* Middle: Gold Chip & Giant Bitcoin Medallion */}
            <div className="flex items-center justify-between relative z-10 my-auto">
              {/* Gold Smart Chip */}
              <div className="w-11 h-8 rounded-md bg-gradient-to-br from-[#dfb76c] via-[#f7dfa5] to-[#aa7d33] border border-[#f2d08a] shadow-lg"></div>

              {/* Center Bitcoin Medallion */}
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 rounded-full border-2 border-[#c99c4c] bg-black/80 flex items-center justify-center shadow-[0_0_20px_rgba(201,156,76,0.3)]">
                  <span className="text-3xl font-black text-[#f2d08a]">₿</span>
                </div>
                <div className="mt-1 px-2.5 py-0.5 rounded-full border border-[#c99c4c] bg-black text-[7px] font-mono font-black tracking-widest text-[#f2d08a] uppercase">
                  MOON MONEY · TREASURY
                </div>
              </div>

              {/* Globe Hologram Badge */}
              <div className="w-8 h-8 rounded-full border border-[#c99c4c]/60 flex items-center justify-center text-[8px] font-mono text-[#c99c4c]">
                🌐
              </div>
            </div>

            {/* Bottom: Signature & Legal Tender Note */}
            <div className="flex justify-between items-end relative z-10 pt-2 border-t border-[#c99c4c]/40">
              <div className="space-y-0.5">
                <p className="font-serif italic text-xs text-[#f2d08a]">Satoshi Nakamoto</p>
                <p className="text-[6.5px] uppercase tracking-wider text-[#c99c4c]">
                  SECRETARY OF THE TREASURY
                </p>
              </div>
              <div className="text-right text-[7px] font-mono text-[#c99c4c]">
                <p>SERIES 2026</p>
                <p className="font-bold text-[#f2d08a]">COLD VAULT ENCLAVE</p>
              </div>
            </div>
          </div>
        );

      // ================= MODEL 8: RAW CHAMPAGNE GOLD BTC WALLET (PHOTO 9) =================
      case 'btc-champagne-gold':
        return (
          <div
            className="w-full h-full p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden text-slate-900"
            style={{
              background: `
                linear-gradient(135deg, #d4af37 0%, #f3e5ab 35%, #c59b27 70%, #e6ca65 100%)
              `,
              boxShadow: 'inset 0 0 15px rgba(0,0,0,0.15)',
            }}
          >
            {/* Top Row: BTC Symbol & Header */}
            <div className="flex justify-between items-center relative z-10">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-slate-950 text-[#f3e5ab] flex items-center justify-center text-sm font-black">
                  ₿
                </div>
                <span className="text-base font-black tracking-wider text-slate-950 uppercase font-mono">
                  BTC WALLET CARDS
                </span>
              </div>
              <span className="text-[8px] font-mono text-slate-800 font-bold">
                FPB COLD KEY
              </span>
            </div>

            {/* Middle: Laser QR Code & Dot-Matrix Public Key */}
            <div className="flex items-center gap-5 relative z-10 my-auto">
              <div className="p-2 bg-white rounded-lg border border-slate-900/40 shadow-sm shrink-0">
                <QrCode className="w-16 h-16 text-slate-950" />
              </div>

              <div className="space-y-1 text-left min-w-0">
                <p className="text-[8px] font-mono uppercase tracking-widest text-slate-800 font-bold">
                  Public Key Address
                </p>
                <p className="font-mono text-[9px] sm:text-[10px] font-bold text-slate-950 break-all leading-tight select-all bg-white/40 p-1.5 rounded border border-slate-900/20">
                  1479Qwe6L6ccCkeDF8mrXYWjdfsei8PM7Y
                </p>
              </div>
            </div>

            {/* Bottom Row */}
            <div className="flex justify-between items-end relative z-10 pt-2 border-t border-slate-900/20">
              <p className="text-[8px] font-mono text-slate-800 font-bold uppercase tracking-wider">
                ZERO INTERNET ACCESS · HARDWARE AIR-GAPPED
              </p>
              <div className="w-8 h-8 rounded-full bg-slate-950 text-[#f3e5ab] flex items-center justify-center font-black text-sm">
                ₿
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  // Render back face (magnetic stripe, signature strip, CVV, hologram)
  const renderBackFace = () => {
    if (design === 'sovereign-obsidian') {
      return (
        <SovereignPhysicalCard
          currency={account?.currency || 'USD'}
          cardholderName={cardholderName}
          cardNumberFormatted={revealNumber ? fullNumber : `••••  ••••  ••••  ${lastFour}`}
          issueDate="07/15"
          expiryDate={expiryDate}
          cvc={cvc}
          cardTypeLabel={card?.cardType === 'CREDIT' ? 'CREDIT CARD' : 'DEBIT CARD'}
          tierWordmark="premium"
          network={card?.network || 'Mastercard'}
          lastFour={lastFour}
          showCvc={true}
          theme="obsidian-matte"
          side="back"
          className="h-full rounded-none border-0 shadow-none"
        />
      );
    }
    return (
      <div className="w-full h-full bg-[#121316] text-white p-6 flex flex-col justify-between relative overflow-hidden">
        {/* Magnetic Stripe */}
        <div className="absolute top-6 left-0 right-0 h-11 bg-black shadow-inner"></div>

        {/* Space above signature */}
        <div className="pt-12"></div>

        {/* Signature Strip & CVV Box */}
        <div className="flex items-center gap-3 relative z-10">
          <div className="flex-1 h-9 bg-white text-slate-900 font-serif italic text-xs flex items-center px-3 rounded-sm shadow-inner tracking-wider">
            {signature}
          </div>
          <div className="w-14 h-9 bg-slate-200 text-slate-950 font-mono font-black text-xs flex items-center justify-center rounded-sm shadow-inner">
            {cvc}
          </div>
        </div>

        {/* Hologram Foil & Terms */}
        <div className="flex justify-between items-end relative z-10 pt-3">
          <div className="space-y-1 max-w-[260px]">
            <p className="text-[6.5px] font-sans text-slate-400 leading-tight">
              Authorized signature required. This card is property of First Pacific Bank. Use of this card is subject to the cardholder agreement.
            </p>
            <p className="text-[7px] font-mono text-slate-500">
              Customer Concierge: 1-888-254-4642 · International: +1 415-555-0199
            </p>
          </div>

          {/* Rainbow Hologram Foil Badge */}
          <div className="w-10 h-7 rounded border border-white/20 shadow-md bg-gradient-to-tr from-cyan-400 via-fuchsia-400 to-amber-300 opacity-90"></div>
        </div>
      </div>
    );
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* 3D Physical Card Stage */}
      <div
        className="perspective-[2000px] w-full flex justify-center py-2"
        onMouseMove={onMouseMove}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        ref={cardRef}
      >
        <motion.div
          style={{
            transformStyle: 'preserve-3d',
            rotateX: currentRotateX,
            rotateY: currentRotateY,
          }}
          className={`relative rounded-2xl shadow-2xl transition-shadow cursor-pointer select-none ${
            isVertical
              ? 'w-full max-w-[300px] aspect-[1/1.586]'
              : 'w-full max-w-[420px] aspect-[1.586/1]'
          }`}
          onClick={() => setIsFlipped((prev) => !prev)}
        >
          {/* FRONT */}
          <div
            className="absolute inset-0 w-full h-full rounded-2xl overflow-hidden shadow-2xl border border-white/10"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
          >
            {renderFrontFace()}

            {/* Dynamic Specular Glare */}
            <motion.div
              className="absolute inset-0 pointer-events-none z-20 mix-blend-overlay"
              style={{
                background: useTransform(
                  [glareX, glareY, smoothHover],
                  ([gx, gy, h]) =>
                    `radial-gradient(circle 350px at ${gx}% ${gy}%, rgba(255,255,255,${0.6 * Number(h)}) 0%, transparent 70%)`
                ),
              }}
            />
          </div>

          {/* BACK */}
          <div
            className="absolute inset-0 w-full h-full rounded-2xl overflow-hidden shadow-2xl border border-white/10"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
            }}
          >
            {renderBackFace()}
          </div>
        </motion.div>
      </div>

      {/* Quick Action Buttons for this card */}
      {showControls && (
        <div className="flex items-center justify-center gap-2 flex-wrap text-xs">
          <button
            type="button"
            onClick={() => setIsFlipped((prev) => !prev)}
            className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 font-bold transition-all border border-slate-200 dark:border-white/10 cursor-pointer"
          >
            {isFlipped ? 'Show Front' : 'Flip to Back (CVV)'}
          </button>

          <button
            type="button"
            onClick={() => setRevealNumber((prev) => !prev)}
            className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 font-bold transition-all border border-slate-200 dark:border-white/10 flex items-center gap-1 cursor-pointer"
          >
            {revealNumber ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{revealNumber ? 'Hide Details' : 'Reveal Numbers'}</span>
          </button>

          <button
            type="button"
            onClick={() => copyToClipboard(fullNumber.replace(/\s+/g, ''), 'number')}
            className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 font-bold transition-all border border-slate-200 dark:border-white/10 flex items-center gap-1 cursor-pointer"
          >
            {copiedField === 'number' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedField === 'number' ? 'Copied' : 'Copy Card #'}</span>
          </button>

          {(design === 'commercial-obsidian' || design === 'minimalist-debit') && !isStickerRemoved && (
            <button
              type="button"
              onClick={() => setIsStickerRemoved(true)}
              className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black transition-all cursor-pointer"
            >
              Peel Activation Sticker
            </button>
          )}
        </div>
      )}
    </div>
  );
};
