import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Copy, ExternalLink, Lock, RotateCw } from 'lucide-react';
import { GiftCardDefinition, GiftCardId } from './GiftCardCatalog';

export interface AuthenticGiftCardProps {
  card: GiftCardDefinition;
  amount: number;
  variant?: 'store' | 'checkout' | 'vault';
  appleVariant?: 'itunes' | 'unified' | 'gold';
  showHangSlot?: boolean;
  isFlipped?: boolean;
  onFlip?: () => void;
  revealedCode?: string;
  serialNumber?: string;
  isPurchased?: boolean;
  onScratchComplete?: () => void;
  className?: string;
}

/** Crisp Apple glyph SVG */
const AppleGlyph: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.33c.67-.81 1.12-1.94.99-3.07-.96.04-2.12.64-2.81 1.45-.61.71-1.15 1.86-1 2.97 1.07.08 2.15-.54 2.82-1.35" />
  </svg>
);

/** Crisp Steam emblem SVG */
const SteamGlyph: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <circle cx="32" cy="32" r="30" fill="#ffffff" />
    <path
      d="M42.5 14a10.5 10.5 0 0 0-10.48 10.17L24.8 34.4a7.7 7.7 0 0 0-4.38.94L2.9 28.08A30 30 0 0 0 2 32c0 2.18.23 4.3.68 6.35l14.7 6.08a7.8 7.8 0 0 0 15.27-.24l10.22-7.3A10.5 10.5 0 1 0 42.5 14Zm0 15.2a4.7 4.7 0 1 1 0-9.4 4.7 4.7 0 0 1 0 9.4Zm0-7.1a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8ZM24.9 47.4a5.2 5.2 0 0 1-4.82-3.25l3.05 1.26a3.85 3.85 0 1 0 2.95-7.12l-3.17-1.31a5.2 5.2 0 1 1 2 10.42Z"
      fill="#101828"
    />
  </svg>
);

/** Multi-color Google Play triangle SVG */
const GooglePlayTriangle: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 512 512" className={className} aria-hidden="true">
    <path fill="#4285F4" d="M48 59.49v393a14.43 14.43 0 0 0 21.84 12.39l219.65-208.9L69.84 47.1A14.43 14.43 0 0 0 48 59.49Z" />
    <path fill="#34A853" d="m354.68 189.26-65.19 66.72L69.84 47.1a14.37 14.37 0 0 1 13.73 1.07l271.11 141.09Z" />
    <path fill="#EA4335" d="M289.49 255.98 69.84 464.88a14.37 14.37 0 0 0 13.73-1.07l271.11-141.09-65.19-66.74Z" />
    <path fill="#FBBC04" d="m453.17 240.38-98.49-51.12-65.19 66.72 65.19 66.74 98.49-51.12a17.52 17.52 0 0 0 0-31.22Z" />
  </svg>
);

/** Crisp Walmart 6-ray spark SVG */
const WalmartSpark: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <g fill="#FFC220">
      <rect x="21.5" y="4" width="5" height="12" rx="2.5" />
      <rect x="21.5" y="32" width="5" height="12" rx="2.5" />
      <rect x="21.5" y="4" width="5" height="12" rx="2.5" transform="rotate(60 24 24)" />
      <rect x="21.5" y="32" width="5" height="12" rx="2.5" transform="rotate(60 24 24)" />
      <rect x="21.5" y="4" width="5" height="12" rx="2.5" transform="rotate(120 24 24)" />
      <rect x="21.5" y="32" width="5" height="12" rx="2.5" transform="rotate(120 24 24)" />
    </g>
  </svg>
);

/** Crisp Xbox sphere SVG */
const XboxSphere: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <circle cx="32" cy="32" r="28" fill="#ffffff" />
    <path
      d="M17.5 13.8c3.9-2.7 9-4.3 14.5-4.3s10.6 1.6 14.5 4.3c-3.9 1.6-9.1 5-14.5 10.6-5.4-5.6-10.6-9-14.5-10.6ZM12.3 18.6c3.7 3.7 9 9.9 13.6 17.5-5.6 6.4-11 13.4-13.5 17.6A27.8 27.8 0 0 1 4 32c0-4.9 1.3-9.5 3.6-13.4l4.7 0ZM51.7 18.6c3.9 4.5 6.3 10.4 6.3 16.8a28 28 0 0 1-6.4 18.3c-2.5-4.2-7.9-11.2-13.5-17.6 4.6-7.6 9.9-13.8 13.6-17.5ZM32 39.2c5.4 6.4 10.4 13.3 12.7 17.6A27.8 27.8 0 0 1 32 60c-4.6 0-8.9-1.1-12.7-3.2 2.3-4.3 7.3-11.2 12.7-17.6Z"
      fill="#107C10"
      fillOpacity="0.92"
    />
  </svg>
);

/** Crisp PlayStation logo glyph */
const PlayStationGlyph: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 64 48" fill="currentColor" className={className} aria-hidden="true">
    <path d="M25.5 6v32.5l6.5 2V13.8c0-1.6.7-2.6 1.9-2.2 1.5.5 1.8 1.9 1.8 3.5v10.2c6.2 3 11-.6 11-8.5 0-8.2-2.9-11.8-11.4-14.6C31.8 1 28.1.3 25.5 6Zm-4 28.5-10 3.6c-2.6.9-3.1 2.2-1.1 3.1 2.1.9 5.5 1 8.3.1l2.8-1v-5.8Zm24.2 1.6c-2.8-.9-6.6-1.2-10.3-.4v5l4.4-1.5c2.2-.7 4.7-.6 6.2.1 1.4.6 1.3 1.7-.4 2.3l-10.2 3.7v4.9l14.6-5.2c4-1.4 4.7-3.7 2.2-5.4-1.6-1.1-4-2.6-6.5-3.5ZM10.5 34.4l11-3.9v-4.8L5.3 31.6c-4 1.5-4.8 3.8-2.2 5.4 1.8 1.2 4.6 2 7.4 2.5v-5.1Z" />
  </svg>
);

const BarcodeGraphic: React.FC = () => (
  <div className="flex items-stretch h-6 gap-[1.5px]" aria-hidden="true">
    {[2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 2, 1, 1, 3, 1, 2, 1, 2, 3, 1, 2, 1, 1, 2, 1, 3, 1, 2].map(
      (w, idx) => (
        <div
          key={idx}
          className="bg-slate-900 dark:bg-slate-100 rounded-[0.5px]"
          style={{ width: `${w}px`, opacity: idx % 5 === 0 ? 0.85 : 0.95 }}
        />
      )
    )}
  </div>
);

/** Subtle realistic EMV chip SVG for prepaid Visa / Mastercard cards */
const EmvChipGlyph: React.FC<{ tone?: 'gold' | 'silver' }> = ({ tone = 'gold' }) => {
  const stroke = tone === 'gold' ? '#8B6914' : '#64748B';
  const fill =
    tone === 'gold'
      ? 'url(#emvGoldGrad)'
      : 'url(#emvSilverGrad)';
  return (
    <svg viewBox="0 0 36 26" className="w-7 h-5 shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.2)]" aria-hidden="true">
      <defs>
        <linearGradient id="emvGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F5DE93" />
          <stop offset="50%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#B88E1E" />
        </linearGradient>
        <linearGradient id="emvSilverGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F1F5F9" />
          <stop offset="50%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="34" height="24" rx="4" fill={fill} stroke={stroke} strokeWidth="0.9" />
      <path d="M1 9h10M1 17h10M25 9h10M25 17h10M11 1v24M25 1v24M11 13h14" stroke={stroke} strokeWidth="0.8" fill="none" opacity="0.7" />
    </svg>
  );
};

/** Subtle contactless wave glyph for prepaid cards */
const ContactlessGlyph: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M8.5 16.5a6.5 6.5 0 0 0 0-9" />
    <path d="M12 19a10 10 0 0 0 0-14" />
    <path d="M15.5 21a13.5 13.5 0 0 0 0-18" />
  </svg>
);

/** Shared satin card sheen + crisp ISO edge rim for authentic physical realism */
const CardSurfaceFinish: React.FC<{ light?: boolean }> = ({ light = false }) => (
  <>
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-20 rounded-xl ${
        light
          ? 'bg-[linear-gradient(125deg,rgba(255,255,255,0.45)_0%,rgba(255,255,255,0)_42%,rgba(15,23,42,0.035)_100%)] ring-1 ring-inset ring-black/[0.08]'
          : 'bg-[linear-gradient(125deg,rgba(255,255,255,0.14)_0%,rgba(255,255,255,0)_38%,rgba(0,0,0,0.18)_100%)] ring-1 ring-inset ring-white/[0.14]'
      }`}
    />
  </>
);

/** Renders the authentic, official-website-faithful front face for each supported gift card */
export const GiftCardFrontFace: React.FC<{
  cardId: GiftCardId;
  amount: number;
  appleVariant?: 'itunes' | 'unified' | 'gold';
  showHangSlot?: boolean;
}> = ({ cardId, amount, appleVariant = 'unified', showHangSlot = false }) => {
  const formattedAmt = Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;

  const hangSlot = showHangSlot ? (
    <div
      className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 w-9 h-2 rounded-full bg-white/85 dark:bg-slate-900/75 border border-black/10 shadow-inner z-30"
      aria-hidden="true"
    />
  ) : null;

  switch (cardId) {
    case 'steam':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[#171A21] text-white select-none"
        >
          <img
            src="/assets/giftcards/steam_bg.jpg"
            alt=""
            className="absolute inset-0 w-full h-full object-cover object-center opacity-60 scale-105"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(102,192,244,0.22),transparent_55%),linear-gradient(145deg,rgba(23,26,33,0.92)_0%,rgba(27,40,56,0.78)_52%,rgba(42,71,94,0.88)_100%)]" />
          <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#66C0F4] via-[#1B9FFF] to-[#0056A3]" aria-hidden="true" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#C7D5E0]">
                Steam Wallet
              </span>
              <span className="text-[12px] font-bold tabular-nums tracking-tight text-white drop-shadow-sm">
                {formattedAmt}
              </span>
            </div>
            <div className="flex-1 flex flex-col items-center justify-center gap-1.5">
              <SteamGlyph className="w-11 h-11 drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)]" />
              <span className="text-[17px] font-bold tracking-[0.26em] text-white pl-[0.26em] leading-none">
                STEAM
              </span>
            </div>
            <div className="flex items-center justify-between text-[8.5px] font-medium tracking-[0.12em] uppercase text-[#C7D5E0]/85">
              <span>Digital Code</span>
              <span>store.steampowered.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'itunes': {
      if (appleVariant === 'gold') {
        return (
          <div
            data-keep-dark="true"
            className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(145deg,#241E14_0%,#15120D_55%,#332714_100%)] text-[#F5E1A4] select-none"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_22%,rgba(233,200,113,0.18),transparent_50%)]" />
            {hangSlot}
            <div className="relative z-10 h-full flex flex-col p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[9.5px] font-medium tracking-wide text-[#E7CF8A]/85">
                  Apple Gift Card
                </span>
                <span className="text-[12px] font-semibold tabular-nums text-[#F5E1A4]">
                  {formattedAmt}
                </span>
              </div>
              <div className="flex-1 flex items-center justify-center">
                <AppleGlyph className="w-[52px] h-[52px] text-[#E9C871] drop-shadow-md" />
              </div>
              <div className="flex items-center justify-between text-[8.5px] text-[#E7CF8A]/75 tracking-wide">
                <span>Reserve Edition</span>
                <span>apple.com/redeem</span>
              </div>
            </div>
            <CardSurfaceFinish />
          </div>
        );
      }
      // Official modern unified Apple Gift Card aesthetic (apple.com/shop/gift-cards)
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[#FAF9F7] text-[#1D1D1F] select-none"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,rgba(255,55,95,0.16),rgba(191,90,242,0.13)_28%,rgba(100,210,255,0.12)_52%,rgba(250,249,247,0)_76%)]"
          />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-medium tracking-[-0.01em] text-[#6E6E73]">
                Apple Gift Card
              </span>
              <span className="text-[12px] font-semibold tabular-nums text-[#1D1D1F]">
                {formattedAmt}
              </span>
            </div>
            <div className="flex-1 flex items-center justify-center">
              <div className="w-14 h-14 rounded-2xl bg-[conic-gradient(from_210deg,#FF375F,#FF9F0A,#FFD60A,#30D158,#64D2FF,#5E5CE6,#BF5AF2,#FF375F)] p-[2px] shadow-[0_6px_18px_-6px_rgba(94,92,230,0.45)] flex items-center justify-center">
                <div className="w-full h-full rounded-[14px] bg-white/95 flex items-center justify-center">
                  <AppleGlyph className="w-8 h-8 text-[#1D1D1F]" />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-[#6E6E73]">
              <span>Products · Apps · iCloud+</span>
              <span>apple.com</span>
            </div>
          </div>
          <CardSurfaceFinish light />
        </div>
      );
    }

    case 'google-play':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[#FFFFFF] text-[#202124] select-none"
        >
          <div
            aria-hidden="true"
            className="absolute top-0 inset-x-0 h-[3px] bg-[linear-gradient(90deg,#4285F4_0%,#34A853_34%,#FBBC04_68%,#EA4335_100%)]"
          />
          <div
            aria-hidden="true"
            className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-[radial-gradient(circle,rgba(66,133,244,0.09),transparent_70%)]"
          />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-medium text-[#5F6368]">Gift Card</span>
              <span className="text-[12px] font-semibold tabular-nums text-[#202124]">
                {formattedAmt}
              </span>
            </div>
            <div className="flex-1 flex flex-col items-center justify-center gap-2">
              <GooglePlayTriangle className="w-10 h-10 drop-shadow-[0_2px_6px_rgba(0,0,0,0.08)]" />
              <span className="text-[15px] font-medium tracking-[-0.015em] text-[#3C4043] leading-none">
                Google Play
              </span>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-[#5F6368]">
              <span>Apps · Games · Books</span>
              <span>play.google.com</span>
            </div>
          </div>
          <CardSurfaceFinish light />
        </div>
      );

    case 'razer-gold':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(150deg,#0A0A0C_0%,#141417_55%,#09090B_100%)] text-white select-none"
        >
          <div
            aria-hidden="true"
            className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#44D62C] via-[#E7B93C] to-[#B78212]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,rgba(231,185,60,0.18),transparent_52%)]"
          />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#44D62C]">
                Razer
              </span>
              <span className="text-[12px] font-bold tabular-nums text-[#F4D06F]">
                {formattedAmt}
              </span>
            </div>
            <div className="flex-1 flex items-center justify-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-[radial-gradient(circle_at_35%_30%,#FFF0A6,#D49A17_68%,#6F4900)] border border-[#F6D365]/60 flex items-center justify-center shadow-[0_4px_14px_rgba(212,154,23,0.4)]">
                <span className="font-black text-[#3B2600] text-lg leading-none">Z</span>
              </div>
              <div className="leading-none">
                <span className="block text-[9px] tracking-[0.22em] text-white/75 font-semibold uppercase">
                  Razer
                </span>
                <span className="block text-[19px] font-bold text-[#E7B93C] tracking-tight mt-0.5">
                  Gold
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-white/60">
              <span>Digital Gaming PIN</span>
              <span>gold.razer.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'ebay':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[#FFFFFF] text-[#111827] select-none"
        >
          <div
            aria-hidden="true"
            className="absolute bottom-0 inset-x-0 h-[3px] bg-[linear-gradient(90deg,#E53238_0%,#E53238_25%,#0064D2_25%,#0064D2_50%,#F5AF02_50%,#F5AF02_75%,#86B817_75%,#86B817_100%)]"
          />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-medium uppercase tracking-[0.14em] text-[#6B7280]">
                Gift Card
              </span>
              <span className="text-[12px] font-bold tabular-nums text-[#374151]">
                {formattedAmt}
              </span>
            </div>
            <div className="flex-1 flex items-center justify-center">
              <div className="text-[36px] font-extrabold tracking-[-0.065em] leading-none" aria-label="eBay">
                <span className="text-[#E53238]">e</span>
                <span className="text-[#0064D2]">b</span>
                <span className="text-[#F5AF02]">a</span>
                <span className="text-[#86B817]">y</span>
              </div>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-[#6B7280] pb-0.5">
              <span>Marketplace Credit</span>
              <span>ebay.com/giftcards</span>
            </div>
          </div>
          <CardSurfaceFinish light />
        </div>
      );

    case 'amazon':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(145deg,#131921_0%,#0F1111_58%,#1F2937_100%)] text-white select-none"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,153,0,0.16),transparent_52%)]"
          />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-medium text-white/65 tracking-wide">
                Gift Card
              </span>
              <span className="text-[12px] font-bold tabular-nums text-[#FF9900]">
                {formattedAmt}
              </span>
            </div>
            <div className="flex-1 flex flex-col items-center justify-center">
              <span className="text-[30px] font-bold tracking-[-0.04em] leading-none text-white">
                amazon
              </span>
              <svg viewBox="0 0 120 22" className="w-24 h-4 -mt-0.5" fill="none" aria-hidden="true">
                <path
                  d="M14 5C34 18 76 19 102 6"
                  stroke="#FF9900"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
                <path
                  d="M95 3L106 5L101 15"
                  stroke="#FF9900"
                  strokeWidth="3.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-white/55">
              <span>No Expiration</span>
              <span>amazon.com/gc/redeem</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'visa-gold':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[#D4B05E] text-[#2F2104] select-none"
        >
          <img
            src="/assets/giftcards/visa_gold_bg.jpg"
            alt=""
            className="absolute inset-0 w-full h-full object-cover object-center"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,248,224,0.34)_0%,rgba(212,175,55,0.12)_50%,rgba(120,84,12,0.28)_100%)]" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-[#3B2A06]/90">
                Gift Card
              </span>
              <span className="text-[12px] font-bold tabular-nums text-[#2A1D03]">
                {formattedAmt}
              </span>
            </div>
            <div className="flex-1 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <EmvChipGlyph tone="gold" />
                <ContactlessGlyph className="w-3.5 h-3.5 text-[#3B2A06]/70" />
              </div>
              <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#3B2A06]/80">
                Gold Reserve
              </span>
            </div>
            <div className="flex items-end justify-between">
              <span className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-[#3B2A06]/80">
                Prepaid Debit · US
              </span>
              <span className="text-[20px] font-black italic tracking-[-0.04em] leading-none text-[#1A1F71] drop-shadow-[0_1px_0_rgba(255,255,255,0.35)]">
                VISA
              </span>
            </div>
          </div>
          <CardSurfaceFinish light />
        </div>
      );

    case 'walmart':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(150deg,#0071CE_0%,#005EA8_65%,#004C91_100%)] text-white select-none"
        >
          <div
            aria-hidden="true"
            className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/[0.08]"
          />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-medium text-white/85">Gift Card</span>
              <span className="text-[12px] font-bold tabular-nums text-white">{formattedAmt}</span>
            </div>
            <div className="flex-1 flex items-center justify-center gap-1.5">
              <span className="text-[22px] font-bold tracking-tight text-white leading-none">
                Walmart
              </span>
              <WalmartSpark className="w-6 h-6 shrink-0" />
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-white/75">
              <span>Stores & Online</span>
              <span>walmart.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'visa-ribbon':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[#EEF2F6] text-[#111827] select-none"
        >
          <img
            src="/assets/giftcards/visa_ribbon_bg.jpg"
            alt=""
            className="absolute inset-0 w-full h-full object-cover object-center"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.78)_0%,rgba(255,255,255,0.28)_50%,rgba(15,23,42,0.18)_100%)]" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#1A1F71]">
                Gift Card
              </span>
              <span className="text-[12px] font-bold tabular-nums text-[#111827]">
                {formattedAmt}
              </span>
            </div>
            <div className="flex-1 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <EmvChipGlyph tone="silver" />
                <ContactlessGlyph className="w-3.5 h-3.5 text-[#1A1F71]/70" />
              </div>
              <span className="font-serif italic text-[17px] font-bold text-[#145369] drop-shadow-[0_1px_2px_rgba(255,255,255,0.75)]">
                For You
              </span>
            </div>
            <div className="flex items-end justify-between">
              <span className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-[#1E293B]">
                Prepaid Debit
              </span>
              <span className="text-[20px] font-black italic tracking-[-0.04em] leading-none text-[#1A1F71] drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]">
                VISA
              </span>
            </div>
          </div>
          <CardSurfaceFinish light />
        </div>
      );

    case 'xbox':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(150deg,#107C10_0%,#0C660C_62%,#084B08_100%)] text-white select-none"
        >
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 opacity-95">
                <span className="grid grid-cols-2 gap-[1.5px] w-2.5 h-2.5" aria-hidden="true">
                  <span className="bg-white" />
                  <span className="bg-white" />
                  <span className="bg-white" />
                  <span className="bg-white" />
                </span>
                <span className="text-[9.5px] font-semibold tracking-tight">Microsoft</span>
              </div>
              <span className="text-[12px] font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex-1 flex flex-col items-center justify-center gap-1.5">
              <XboxSphere className="w-11 h-11 drop-shadow-md" />
              <span className="text-[13px] font-bold tracking-[0.06em] uppercase">Xbox</span>
            </div>
            <div className="flex items-center justify-between text-[8.5px] font-medium text-white/85">
              <span>Digital Gift Card</span>
              <span>xbox.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'playstation':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(145deg,#003791_0%,#0054C6_58%,#001E56_100%)] text-white select-none"
        >
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-white/90">
                PlayStation Store
              </span>
              <span className="text-[12px] font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex-1 flex items-center justify-center">
              <PlayStationGlyph className="w-16 h-11 text-white drop-shadow-md" />
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-white/80">
              <span>PS5 · PS4</span>
              <span>playstation.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'roblox':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(145deg,#18181B_0%,#111827_100%)] text-white select-none"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_22%,rgba(225,29,72,0.22),transparent_48%)]" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-white/80">
                Gift Card
              </span>
              <span className="text-[12px] font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex-1 flex flex-col items-center justify-center gap-2">
              <div className="w-9 h-9 bg-white rounded-[3px] rotate-12 flex items-center justify-center shadow">
                <div className="w-3 h-3 bg-[#111827] rounded-[1px]" />
              </div>
              <span className="text-[14px] font-extrabold tracking-[0.2em] pl-[0.2em]">ROBLOX</span>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-white/70">
              <span>Robux & Premium</span>
              <span>roblox.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'netflix':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[#0F0F10] text-white select-none"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_55%,rgba(229,9,20,0.2),transparent_62%)]" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-medium uppercase tracking-[0.14em] text-white/60">
                Gift Card
              </span>
              <span className="text-[12px] font-bold tabular-nums text-white">{formattedAmt}</span>
            </div>
            <div className="flex-1 flex items-center justify-center">
              <span className="text-[28px] font-black tracking-[0.07em] text-[#E50914] drop-shadow-[0_2px_10px_rgba(229,9,20,0.35)]">
                NETFLIX
              </span>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-white/60">
              <span>Streaming Plans</span>
              <span>netflix.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'spotify':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[#121212] text-white select-none"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_80%,rgba(29,185,84,0.18),transparent_55%)]" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-semibold text-[#1DB954] tracking-wide">
                Premium
              </span>
              <span className="text-[12px] font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex-1 flex items-center justify-center gap-2">
              <div className="w-9 h-9 rounded-full bg-[#1DB954] flex items-center justify-center shadow-sm">
                <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#121212]" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
                  <path d="M5 9.5c4.5-1.5 10-1.2 14 .9" />
                  <path d="M6.5 13c3.5-1 8-.8 11 .8" />
                  <path d="M8 16.5c2.5-.6 5.5-.5 8 .5" />
                </svg>
              </div>
              <span className="text-[20px] font-bold tracking-tight">Spotify</span>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-white/60">
              <span>Gift Card</span>
              <span>spotify.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'mastercard':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(145deg,#18181B_0%,#27272A_55%,#09090B_100%)] text-white select-none"
        >
          <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-[#EB001B]/18 blur-2xl" aria-hidden="true" />
          <div className="absolute -left-8 -bottom-8 w-36 h-36 rounded-full bg-[#F79E1B]/18 blur-2xl" aria-hidden="true" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-white/80">
                Prepaid Debit
              </span>
              <span className="text-[12px] font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex-1 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <EmvChipGlyph tone="silver" />
                <ContactlessGlyph className="w-3.5 h-3.5 text-white/60" />
              </div>
              <span className="text-[10px] font-medium tracking-wide text-white/70">
                mastercard
              </span>
            </div>
            <div className="flex items-end justify-between">
              <span className="text-[8.5px] text-white/60 uppercase tracking-[0.1em]">
                Gift Card · US
              </span>
              <div className="flex items-center -space-x-2.5">
                <span className="w-6 h-6 rounded-full bg-[#EB001B]/95" aria-hidden="true" />
                <span className="w-6 h-6 rounded-full bg-[#F79E1B]/90 mix-blend-screen" aria-hidden="true" />
              </div>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'target':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(155deg,#CC0000_0%,#B00000_100%)] text-white select-none"
        >
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-white/90">
                GiftCard
              </span>
              <span className="text-[12px] font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex-1 flex flex-col items-center justify-center gap-1.5">
              <svg viewBox="0 0 64 64" className="w-11 h-11 drop-shadow-sm" aria-hidden="true">
                <circle cx="32" cy="32" r="24" fill="none" stroke="#FFFFFF" strokeWidth="8.5" />
                <circle cx="32" cy="32" r="9.5" fill="#FFFFFF" />
              </svg>
              <span className="text-[14px] font-bold tracking-tight leading-none">Target</span>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-white/80">
              <span>Stores & Online</span>
              <span>target.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'best-buy':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(155deg,#0046BE_0%,#002D82_100%)] text-white select-none"
        >
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-white/85">
                Gift Card
              </span>
              <span className="text-[12px] font-bold tabular-nums text-[#FFF200]">
                {formattedAmt}
              </span>
            </div>
            <div className="flex-1 flex items-center justify-center">
              <div className="relative bg-[#FFF200] text-[#001E73] pl-4 pr-3 py-1.5 [clip-path:polygon(14%_0%,100%_0%,100%_100%,14%_100%,0%_50%)] shadow-md flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0046BE]" aria-hidden="true" />
                <div className="leading-[0.95] font-black text-[13px] tracking-tight">
                  <div>BEST</div>
                  <div>BUY</div>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-white/80">
              <span>Tech & Appliances</span>
              <span>bestbuy.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'home-depot':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[#F96302] text-white select-none"
        >
          <div className="absolute inset-0 bg-[repeating-linear-gradient(-45deg,rgba(255,255,255,0.05)_0px,rgba(255,255,255,0.05)_10px,transparent_10px,transparent_22px)]" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-white/90">
                Gift Card
              </span>
              <span className="text-[12px] font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex-1 flex items-center justify-center">
              <div className="border-2 border-white px-2.5 py-1.5 -rotate-3 text-center leading-none shadow-sm">
                <span className="block text-[8px] font-bold tracking-[0.2em]">THE</span>
                <span className="block text-[14px] font-black tracking-tight">HOME</span>
                <span className="block text-[14px] font-black tracking-tight">DEPOT</span>
              </div>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-white/85">
              <span>Tools & Home</span>
              <span>homedepot.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'lowes':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(155deg,#004990_0%,#002E5D_100%)] text-white select-none"
        >
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-white/85">
                Gift Card
              </span>
              <span className="text-[12px] font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex-1 flex items-center justify-center">
              <svg viewBox="0 0 120 56" className="w-28 h-12" aria-hidden="true">
                <path d="M8 22 60 6l52 16v26H8V22Z" fill="#004990" stroke="#FFFFFF" strokeWidth="3.5" />
                <text x="60" y="38" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="800" fontFamily="system-ui, sans-serif">
                  LOWE&apos;S
                </text>
              </svg>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-white/80">
              <span>Home Improvement</span>
              <span>lowes.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'nike':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[#0B0B0C] text-white select-none"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_20%,rgba(255,255,255,0.12),transparent_50%)]" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-bold uppercase tracking-[0.2em] text-white/75">
                NIKE
              </span>
              <span className="text-[12px] font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex-1 flex items-center justify-center">
              <svg viewBox="0 0 120 44" className="w-24 h-9 text-white" fill="currentColor" aria-hidden="true">
                <path d="M26 2C12 16 4 29 10 38c6 9 22 5 39-1L118 8 44 27c-13 3-21 1-23-5-2-5 1-13 5-20Z" />
              </svg>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-white/60">
              <span>Gift Card</span>
              <span>nike.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'sephora':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[#0A0A0A] text-white select-none"
        >
          <div
            className="absolute inset-y-0 left-0 w-9 bg-[repeating-linear-gradient(90deg,#FFFFFF_0px,#FFFFFF_4px,#0A0A0A_4px,#0A0A0A_9px)] opacity-95"
            aria-hidden="true"
          />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5 pl-12">
            <div className="flex justify-end">
              <span className="text-[12px] font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex-1 flex items-center justify-center">
              <span className="text-[18px] font-semibold tracking-[0.26em] pl-[0.26em] text-white">
                SEPHORA
              </span>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-white/65">
              <span>Beauty</span>
              <span>sephora.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'macys':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[#FFFFFF] text-[#111827] select-none"
        >
          <div className="absolute inset-x-0 bottom-0 h-1 bg-[#E21A2C]" aria-hidden="true" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-medium uppercase tracking-[0.12em] text-[#6B7280]">
                Gift Card
              </span>
              <span className="text-[12px] font-bold tabular-nums text-[#111827]">
                {formattedAmt}
              </span>
            </div>
            <div className="flex-1 flex items-center justify-center gap-1.5">
              <svg viewBox="0 0 24 24" className="w-6 h-6 text-[#E21A2C]" fill="currentColor" aria-hidden="true">
                <path d="M12 2.5 14.9 9H21.7l-5.5 4 2.1 6.7L12 15.6 5.7 19.7l2.1-6.7-5.5-4h6.8L12 2.5Z" />
              </svg>
              <span className="text-[22px] font-bold tracking-tight text-[#111827]">macy&apos;s</span>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-[#6B7280] pb-0.5">
              <span>Fashion & Home</span>
              <span>macys.com</span>
            </div>
          </div>
          <CardSurfaceFinish light />
        </div>
      );

    case 'starbucks':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(150deg,#006241_0%,#004D33_65%,#1E3932_100%)] text-white select-none"
        >
          <div className="absolute -right-8 -bottom-8 w-36 h-36 rounded-full border-[18px] border-white/10" aria-hidden="true" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#D4E9E2]">
                eGift
              </span>
              <span className="text-[12px] font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex-1 flex flex-col items-center justify-center gap-1.5">
              <div className="w-10 h-10 rounded-full bg-white text-[#006241] flex items-center justify-center shadow-sm">
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor" aria-hidden="true">
                  <path d="M12 2l2.1 5.2L19.5 8l-4 3.7 1.1 5.5L12 14.5 7.4 17.2l1.1-5.5-4-3.7 5.4-.8L12 2Z" />
                </svg>
              </div>
              <span className="text-[12px] font-bold tracking-[0.18em] pl-[0.18em]">STARBUCKS</span>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-[#D4E9E2]/85">
              <span>Rewards Ready</span>
              <span>starbucks.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'doordash':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(155deg,#FF3008_0%,#D92600_100%)] text-white select-none"
        >
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-white/90">
                Gift Card
              </span>
              <span className="text-[12px] font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex-1 flex flex-col items-center justify-center gap-1">
              <svg viewBox="0 0 64 28" className="w-12 h-5 text-white" fill="currentColor" aria-hidden="true">
                <path d="M51 3H12L4 11h42c3.2 0 5.4 2.1 5.4 4.8 0 2.6-2.2 4.7-5.4 4.7H24l-5.5 6.5h29C56.8 27 63 21.8 63 14.8 63 7.9 57.6 3 51 3Z" />
              </svg>
              <span className="text-[14px] font-extrabold tracking-[0.14em] pl-[0.14em]">
                DOORDASH
              </span>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-white/80">
              <span>Food & Grocery</span>
              <span>doordash.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'chipotle':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(155deg,#451400_0%,#6E2107_65%,#310D00_100%)] text-white select-none"
        >
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-amber-200/80">
                Mexican Grill
              </span>
              <span className="text-[12px] font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex-1 flex flex-col items-center justify-center gap-1.5">
              <div className="w-9 h-9 rounded-full border-2 border-white/85 flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] text-[#E53935]" fill="currentColor" aria-hidden="true">
                  <path d="M16.5 4.5c-.5-1-1.8-1.3-2.7-.7l-.8.6c-.8-.3-1.8-.3-2.6.2-3 1.8-5.4 6.5-6.2 12.1-.2 1.2.9 2.2 2.1 1.9 5.5-1.2 10.1-4.1 11.7-7.7.7-1.7.1-3.4-1.1-4.3l.3-.6c.3-.5.3-1-.7-1.5Z" />
                </svg>
              </div>
              <span className="text-[14px] font-black tracking-[0.16em] pl-[0.16em]">
                CHIPOTLE
              </span>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-amber-100/75">
              <span>Gift Card</span>
              <span>chipotle.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'uber':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[#000000] text-white select-none"
        >
          <div className="absolute right-0 inset-y-0 w-1/3 bg-[linear-gradient(180deg,#06C167_0%,#038044_100%)] opacity-25" aria-hidden="true" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-semibold text-[#06C167]">Rides & Eats</span>
              <span className="text-[12px] font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex-1 flex items-center justify-center">
              <span className="text-[30px] font-semibold tracking-tight text-white">Uber</span>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-white/60">
              <span>Uber Cash</span>
              <span>uber.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'airbnb':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(145deg,#FF5A5F_0%,#E00B41_100%)] text-white select-none"
        >
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-white/90">
                Gift Card
              </span>
              <span className="text-[12px] font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex-1 flex items-center justify-center gap-2">
              <svg viewBox="0 0 32 32" className="w-7 h-7 text-white" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                <path d="M16 4c2.4 0 4.2 3.1 7.6 10.2 3.1 6.4 3.4 9.2 1.8 11.4-1.5 2-4.6 2.5-6.9 1-1-.6-1.9-1.5-2.5-2.5-.6 1-1.5 1.9-2.5 2.5-2.3 1.5-5.4 1-6.9-1-1.6-2.2-1.3-5 1.8-11.4C11.8 7.1 13.6 4 16 4Z" />
                <circle cx="16" cy="18.5" r="2.2" />
              </svg>
              <span className="text-[22px] font-bold tracking-tight">airbnb</span>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-white/85">
              <span>Stays & Experiences</span>
              <span>airbnb.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'delta':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(155deg,#003366_0%,#001C3D_100%)] text-white select-none"
        >
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-white/80">
                Air Lines
              </span>
              <span className="text-[12px] font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex-1 flex items-center justify-center gap-2">
              <svg viewBox="0 0 36 28" className="w-7 h-[22px]" aria-hidden="true">
                <path d="M18 2 2 26h16V2Z" fill="#E31837" />
                <path d="M18 2 34 26H18V2Z" fill="#991B2E" />
              </svg>
              <span className="text-[22px] font-bold tracking-[0.16em]">DELTA</span>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-white/75">
              <span>eGift Card</span>
              <span>delta.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'southwest':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(145deg,#304CB2_0%,#1F337D_65%,#142357_100%)] text-white select-none"
        >
          <div className="absolute -bottom-6 -right-6 w-28 h-28 rounded-full bg-[#FFBF27]/90" aria-hidden="true" />
          <div className="absolute -bottom-10 right-2 w-24 h-24 rounded-full bg-[#E51D23]/90" aria-hidden="true" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-white/85">
                Airlines
              </span>
              <span className="text-[12px] font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex-1 flex items-center justify-center">
              <span className="text-[22px] font-bold tracking-tight">Southwest</span>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-white/85">
              <span>Gift Card</span>
              <span>southwest.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'disney':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(155deg,#113CCF_0%,#061A66_70%,#040E38_100%)] text-white select-none"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(147,197,253,0.3),transparent_55%)]" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-blue-200/85">
                Gift Card
              </span>
              <span className="text-[12px] font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex-1 flex flex-col items-center justify-center">
              <svg viewBox="0 0 80 18" className="w-16 h-4 text-blue-200/90" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M6 15C20 1 60 1 74 15" />
              </svg>
              <span className="font-serif italic text-[28px] font-bold tracking-tight leading-none">
                Disney
              </span>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-blue-100/75">
              <span>Parks & Store</span>
              <span>disneygiftcard.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );

    case 'nintendo':
      return (
        <div
          data-keep-dark="true"
          className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(155deg,#E60012_0%,#B8000E_100%)] text-white select-none"
        >
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-white/90">
                eShop
              </span>
              <span className="text-[12px] font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex-1 flex flex-col items-center justify-center gap-1.5">
              <div className="px-3.5 py-1 rounded-full border-2 border-white">
                <span className="text-[15px] font-black tracking-[0.14em] pl-[0.14em]">
                  Nintendo
                </span>
              </div>
              <span className="text-[9.5px] font-semibold text-white/90">eShop Card</span>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-white/80">
              <span>Switch · Digital</span>
              <span>ec.nintendo.com</span>
            </div>
          </div>
          <CardSurfaceFinish />
        </div>
      );
  }
};

export const AuthenticGiftCard: React.FC<AuthenticGiftCardProps> = ({
  card,
  amount,
  variant = 'store',
  appleVariant = 'unified',
  showHangSlot = false,
  isFlipped = false,
  onFlip,
  revealedCode = '',
  serialNumber = '',
  isPurchased = false,
  onScratchComplete,
  className = '',
}) => {
  const [scratchCells, setScratchCells] = useState<boolean[]>(() => Array(18).fill(false));
  const [isRevealed, setIsRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleScratch = (idx: number) => {
    if (!isPurchased || isRevealed) return;
    const next = [...scratchCells];
    if (next[idx]) return;
    next[idx] = true;
    setScratchCells(next);
    const ratio = next.filter(Boolean).length / next.length;
    if (ratio >= 0.55) {
      setIsRevealed(true);
      onScratchComplete?.();
    }
  };

  const revealAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isPurchased) return;
    setScratchCells(Array(18).fill(true));
    setIsRevealed(true);
    onScratchComplete?.();
  };

  const copyCode = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!revealedCode) return;
    navigator.clipboard.writeText(revealedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (variant === 'store') {
    return (
      <div className={`w-full aspect-[1.586/1] rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 ${className}`}>
        <GiftCardFrontFace
          cardId={card.id}
          amount={amount}
          appleVariant={appleVariant}
          showHangSlot={showHangSlot}
        />
      </div>
    );
  }

  return (
    <div className={`w-full flex flex-col items-center gap-3 ${className}`}>
      <div
        className="relative w-full max-w-[380px] aspect-[1.586/1] [perspective:1200px] cursor-pointer"
        onClick={onFlip}
        role={onFlip ? 'button' : undefined}
        tabIndex={onFlip ? 0 : undefined}
        onKeyDown={(e) => {
          if (onFlip && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onFlip();
          }
        }}
        aria-label={`Flip ${card.name}`}
      >
        <motion.div
          className="relative w-full h-full [transform-style:preserve-3d]"
          animate={{ rotateY: isFlipped ? 180 : 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Front */}
          <div className="absolute inset-0 w-full h-full [backface-visibility:hidden] rounded-xl shadow-md">
            <GiftCardFrontFace
              cardId={card.id}
              amount={amount}
              appleVariant={appleVariant}
              showHangSlot={false}
            />
          </div>

          {/* Back */}
          <div className="absolute inset-0 w-full h-full [backface-visibility:hidden] [transform:rotateY(180deg)] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 p-4 flex flex-col justify-between shadow-md">
            <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white leading-tight">
                  {card.name}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Redeem at {card.officialSiteLabel}
                </p>
              </div>
              <span className="text-xs font-mono font-semibold tabular-nums">
                ${amount.toFixed(2)}
              </span>
            </div>

            {/* Code / Scratch strip */}
            <div className="my-2">
              {!isPurchased ? (
                <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 py-3 px-3 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Code unlocks after payment</span>
                </div>
              ) : (
                <div className="relative rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 overflow-hidden">
                  {!isRevealed && (
                    <div
                      className="absolute inset-0 z-10 grid grid-cols-6 grid-rows-3 rounded-lg overflow-hidden"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {scratchCells.map((cleared, i) => (
                        <div
                          key={i}
                          onMouseEnter={() => handleScratch(i)}
                          onTouchStart={() => handleScratch(i)}
                          className={`transition-opacity duration-150 ${
                            cleared
                              ? 'opacity-0 pointer-events-none'
                              : 'bg-slate-300 dark:bg-slate-600'
                          }`}
                        />
                      ))}
                      <button
                        type="button"
                        onClick={revealAll}
                        className="absolute inset-0 m-auto h-fit w-fit px-3 py-1 rounded-md bg-slate-900/85 text-white text-[11px] font-medium hover:bg-slate-900 transition-colors"
                      >
                        Reveal code
                      </button>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        Redemption code
                      </p>
                      <p className="font-mono text-sm font-semibold tracking-wider text-slate-900 dark:text-white tabular-nums truncate">
                        {revealedCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={copyCode}
                      className="shrink-0 p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      aria-label="Copy code"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <BarcodeGraphic />
                <p className="font-mono text-[10px] text-slate-400 mt-0.5 tabular-nums">
                  {serialNumber || 'SERIAL ASSIGNED ON ISSUE'}
                </p>
              </div>
              <a
                href={card.officialRedeemUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline underline-offset-2"
              >
                Redeem site
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </motion.div>
      </div>

      {onFlip && (
        <button
          type="button"
          onClick={onFlip}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span>{isFlipped ? 'Show front' : 'Flip card'}</span>
        </button>
      )}
    </div>
  );
};
