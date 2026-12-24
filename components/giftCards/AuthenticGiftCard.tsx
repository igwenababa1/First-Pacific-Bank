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

/** Renders the authentic retail front face for each supported gift card */
export const GiftCardFrontFace: React.FC<{
  cardId: GiftCardId;
  amount: number;
  appleVariant?: 'itunes' | 'unified' | 'gold';
  showHangSlot?: boolean;
}> = ({ cardId, amount, appleVariant = 'itunes', showHangSlot = false }) => {
  const formattedAmt = Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;

  const hangSlot = showHangSlot ? (
    <div
      className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 w-10 h-2.5 rounded-full bg-white/85 dark:bg-slate-900/75 border border-black/10 shadow-inner z-20"
      aria-hidden="true"
    />
  ) : null;

  switch (cardId) {
    case 'steam':
      return (
        <div className="relative w-full h-full overflow-hidden rounded-xl bg-[#0e1522] text-white select-none">
          <img
            src="/assets/giftcards/steam_bg.jpg"
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-80"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-tr from-[#08101c]/90 via-[#0f1c30]/55 to-[#163d34]/45" />
          <div className="absolute -top-6 -right-6 w-20 h-20 bg-[#2d7a4f]/50 rotate-45" aria-hidden="true" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col justify-between p-4">
            <div className="flex justify-end items-start">
              <span className="text-xs font-mono font-semibold tracking-tight text-white/95 drop-shadow">
                {formattedAmt}
              </span>
            </div>
            <div className="flex flex-col items-center justify-center -mt-2">
              <SteamGlyph className="w-11 h-11 drop-shadow-md" />
              <span className="mt-1.5 text-lg font-bold tracking-[0.22em] text-white drop-shadow">
                STEAM
              </span>
            </div>
            <div className="flex items-center justify-between text-[10px] tracking-[0.14em] uppercase text-white/75 font-medium">
              <span>Wallet Code</span>
              <span>PC · Mac · Deck</span>
            </div>
          </div>
        </div>
      );

    case 'itunes': {
      if (appleVariant === 'unified') {
        return (
          <div className="relative w-full h-full overflow-hidden rounded-xl bg-[#fafaf9] text-slate-900 border border-slate-200 select-none">
            {hangSlot}
            <div className="relative z-10 h-full flex flex-col justify-between p-4">
              <div className="flex justify-between items-start">
                <span className="text-[11px] font-medium text-slate-500">Apple Gift Card</span>
                <span className="text-sm font-semibold tabular-nums text-slate-900">{formattedAmt}</span>
              </div>
              <div className="flex items-center justify-center">
                <div className="w-16 h-16 rounded-full bg-[conic-gradient(from_140deg,#ff375f,#ff9f0a,#ffd60a,#30d158,#64d2ff,#5e5ce6,#bf5af2,#ff375f)] flex items-center justify-center shadow-sm">
                  <AppleGlyph className="w-9 h-9 text-white" />
                </div>
              </div>
              <div className="text-[10px] text-slate-500 flex justify-between">
                <span>Products · Apps · Services</span>
                <span>apple.com</span>
              </div>
            </div>
          </div>
        );
      }
      if (appleVariant === 'gold') {
        return (
          <div className="relative w-full h-full overflow-hidden rounded-xl bg-gradient-to-br from-[#2a2315] via-[#1c1914] to-[#3a2c14] text-[#f5e1a4] border border-[#b59348]/40 select-none">
            {hangSlot}
            <div className="relative z-10 h-full flex flex-col justify-between p-4">
              <div className="flex justify-between items-start">
                <span className="text-[11px] font-medium text-[#e7cf8a]/85">Apple Gift Card</span>
                <span className="text-sm font-semibold tabular-nums text-[#f5e1a4]">{formattedAmt}</span>
              </div>
              <div className="flex items-center justify-center">
                <AppleGlyph className="w-14 h-14 text-[#e9c871]" />
              </div>
              <div className="text-[10px] text-[#e7cf8a]/75 flex justify-between">
                <span>Reserve Edition</span>
                <span>apple.com/redeem</span>
              </div>
            </div>
          </div>
        );
      }
      // Exact iTunes blue/teal gradient from the attached reference
      return (
        <div className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(155deg,#074e6c_0%,#057593_36%,#08a196_70%,#044b6d_100%)] text-white select-none">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.22),transparent_55%)]" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col justify-between p-4">
            <div className="flex justify-end">
              <span className="text-sm font-bold tabular-nums text-white tracking-tight">
                {formattedAmt}
              </span>
            </div>
            <div className="flex flex-col items-center justify-center -mt-3">
              <span className="text-xl font-semibold tracking-tight text-white">iTunes</span>
              <span className="text-[9px] text-white/80 mt-0.5 text-center leading-tight">
                Apps, games, music, movies, TV shows & more
              </span>
              <AppleGlyph className="w-11 h-11 text-white mt-2.5 drop-shadow" />
            </div>
            <div className="flex justify-between items-center text-[9px] text-white/75">
              <span>App Store & iTunes</span>
              <span>US Store</span>
            </div>
          </div>
        </div>
      );
    }

    case 'google-play':
      return (
        <div className="relative w-full h-full overflow-hidden rounded-xl bg-white text-slate-900 border border-slate-200 select-none">
          {/* Iconic rainbow top half matching screenshot */}
          <div className="absolute inset-x-0 top-0 h-[56%] bg-[linear-gradient(115deg,#0b84e8_0%,#19c37d_48%,#ffd22b_78%,#ff5743_100%)]" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col justify-between p-3.5">
            <div className="flex justify-end items-start">
              <span className="text-xs font-bold tabular-nums text-white drop-shadow-sm">
                {formattedAmt}
              </span>
            </div>
            <div className="text-center -mt-5">
              <span className="text-lg font-medium tracking-tight text-white drop-shadow-sm">
                Google Play
              </span>
              <p className="text-[8.5px] uppercase tracking-[0.06em] text-white/90 font-medium">
                Apps · Games · Movies · Books
              </p>
            </div>
            <div className="bg-white rounded-lg py-2 flex flex-col items-center justify-center shadow-sm border border-slate-100 mt-1">
              <GooglePlayTriangle className="w-10 h-10" />
            </div>
          </div>
        </div>
      );

    case 'razer-gold':
      return (
        <div className="relative w-full h-full overflow-hidden rounded-xl bg-white text-slate-900 border border-slate-200 select-none">
          {/* Top dark curved banner with green slash matching screenshot */}
          <div className="absolute inset-x-0 top-0 h-[58%] bg-[#09090b] [clip-path:ellipse(125%_95%_at_50%_0%)]" />
          <div className="absolute -top-4 -left-4 w-24 h-16 bg-[#44d62c]/85 -rotate-12 blur-[1px]" aria-hidden="true" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col justify-between p-3.5">
            <div className="flex justify-end items-start">
              <span className="text-sm font-bold tabular-nums text-white">{formattedAmt}</span>
            </div>
            <div className="flex items-center justify-center gap-2 -mt-2">
              <div className="w-9 h-9 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffe47a,#d49a17_70%,#7c5200)] border border-[#ffe58f]/60 flex items-center justify-center shadow">
                <span className="font-bold text-[#3b2600] text-lg leading-none">Z</span>
              </div>
              <div className="leading-none">
                <span className="block text-[9px] tracking-[0.22em] text-white/80 font-semibold uppercase">
                  Razer
                </span>
                <span className="block text-base font-bold text-[#e7b93c] tracking-tight">Gold</span>
              </div>
            </div>
            <div className="text-center pt-1">
              <p className="text-[10px] font-extrabold tracking-tight text-slate-900 leading-tight uppercase">
                Play games and shop <span className="text-[#2fa81f]">online!</span>
              </p>
              <p className="text-[8.5px] text-slate-500 mt-0.5">gold.razer.com</p>
            </div>
          </div>
        </div>
      );

    case 'ebay':
      return (
        <div className="relative w-full h-full overflow-hidden rounded-xl bg-[#fafafa] text-slate-900 border border-slate-200 select-none">
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col justify-between p-4">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                Gift Card
              </span>
              <span className="text-sm font-bold tabular-nums text-slate-500">{formattedAmt}</span>
            </div>
            <div className="flex items-center justify-center">
              <div className="text-[34px] font-bold tracking-[-0.07em] leading-none" aria-label="eBay">
                <span className="text-[#E53238]">e</span>
                <span className="text-[#0064D2]">b</span>
                <span className="text-[#F5AF02]">a</span>
                <span className="text-[#86B817]">y</span>
              </div>
            </div>
            <div className="mx-auto w-[72%] rounded-md border border-slate-200 bg-white px-3 py-1.5 flex items-center justify-between shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
              <div className="text-xs font-bold tracking-[-0.06em]">
                <span className="text-[#E53238]">e</span>
                <span className="text-[#0064D2]">b</span>
                <span className="text-[#F5AF02]">a</span>
                <span className="text-[#86B817]">y</span>
              </div>
              <span className="text-[9px] text-slate-400 font-medium">ebay.com</span>
            </div>
          </div>
        </div>
      );

    case 'amazon':
      return (
        <div className="relative w-full h-full overflow-hidden rounded-xl bg-[#111317] text-white select-none">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_15%,rgba(255,153,0,0.14),transparent_48%)]" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col justify-between p-4">
            <div className="flex justify-end items-start">
              <span className="text-sm font-bold tabular-nums text-[#FF9900]">{formattedAmt}</span>
            </div>
            <div className="flex flex-col items-center justify-center -mt-1">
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
            <div className="flex justify-between text-[9px] text-white/60">
              <span>Gift Card</span>
              <span>amazon.com</span>
            </div>
          </div>
        </div>
      );

    case 'visa-gold':
      return (
        <div className="relative w-full h-full overflow-hidden rounded-xl bg-[#d8b460] text-[#3d2b06] border border-[#e7cb83]/60 select-none">
          <img
            src="/assets/giftcards/visa_gold_bg.jpg"
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-tr from-[#b8861e]/20 via-transparent to-[#fff9e8]/30" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col justify-between p-4">
            <div className="flex justify-between items-start">
              <span className="text-sm font-black italic tracking-tight text-[#2d1f04]">
                VISA
              </span>
              <span className="text-sm font-bold tabular-nums text-[#2d1f04]">{formattedAmt}</span>
            </div>
            <div className="mx-auto px-4 py-2 rounded-md bg-white/65 backdrop-blur-[2px] border border-[#d4af37]/50 text-center shadow-sm">
              <span className="block font-serif text-lg font-bold tracking-wider text-[#6e4c06] leading-tight">
                VISA
              </span>
              <span className="block text-[8.5px] uppercase tracking-[0.26em] text-[#7a5a14] font-semibold">
                Gift Card
              </span>
            </div>
            <div className="flex justify-between items-end text-[9px] font-semibold text-[#3d2b06]/85">
              <span>Prepaid Debit</span>
              <span>US · Online</span>
            </div>
          </div>
        </div>
      );

    case 'walmart':
      return (
        <div className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(160deg,#0065b8_0%,#0071ce_60%,#004f9a_100%)] text-white select-none">
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col justify-between p-4 text-center">
            <div className="pt-2">
              <span className="text-2xl sm:text-[26px] font-bold tabular-nums tracking-tight text-white">
                {formattedAmt}
              </span>
            </div>
            <div className="flex flex-col items-center justify-center -mt-1">
              <div className="flex items-center justify-center gap-1.5">
                <span className="text-xl font-bold tracking-tight text-white">Walmart</span>
                <WalmartSpark className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-medium text-white/90 mt-0.5">Gift Card</span>
            </div>
            <div className="text-[9px] text-white/70">walmart.com</div>
          </div>
        </div>
      );

    case 'visa-ribbon':
      return (
        <div className="relative w-full h-full overflow-hidden rounded-xl bg-[#eef1f3] text-slate-900 border border-slate-200 select-none">
          <img
            src="/assets/giftcards/visa_ribbon_bg.jpg"
            alt=""
            className="absolute inset-0 w-full h-full object-cover object-bottom"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-white/70 via-transparent to-black/15" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col justify-between p-3.5">
            <div className="flex justify-between items-start">
              <span className="text-xs font-black italic text-[#1A1F71]">VISA</span>
              <span className="text-xs font-bold tabular-nums text-slate-800">{formattedAmt}</span>
            </div>
            <div className="text-center -mt-10">
              <span className="font-serif italic text-xl font-bold text-[#145369] drop-shadow-sm">
                Gift Card
              </span>
            </div>
            <div className="flex justify-between items-end text-[8.5px] font-semibold uppercase tracking-[0.14em] text-slate-800/85">
              <span>Debit</span>
              <span>Visa Gift Card</span>
            </div>
          </div>
        </div>
      );

    case 'xbox':
      return (
        <div className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(155deg,#107C10_0%,#0e6f0e_100%)] text-white select-none">
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col justify-between p-4">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-1 opacity-90">
                <span className="grid grid-cols-2 gap-[1px] w-2.5 h-2.5" aria-hidden="true">
                  <span className="bg-white" />
                  <span className="bg-white" />
                  <span className="bg-white" />
                  <span className="bg-white" />
                </span>
                <span className="text-[9px] font-semibold tracking-tight">Microsoft</span>
              </div>
              <span className="text-sm font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex flex-col items-center justify-center -mt-1">
              <XboxSphere className="w-12 h-12 drop-shadow-sm" />
              <span className="mt-2 text-sm font-semibold tracking-tight">Xbox Gift Card</span>
            </div>
            <div className="text-center bg-white text-[#107C10] rounded py-0.5 text-[9px] font-bold uppercase tracking-[0.14em]">
              Digital Code
            </div>
          </div>
        </div>
      );

    case 'playstation':
      return (
        <div className="relative w-full h-full overflow-hidden rounded-xl bg-[linear-gradient(145deg,#003791_0%,#0054c6_60%,#002159_100%)] text-white select-none">
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col justify-between p-4">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-white/85">
                PlayStation Store
              </span>
              <span className="text-sm font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex items-center justify-center">
              <PlayStationGlyph className="w-16 h-12 text-white" />
            </div>
            <div className="text-[9px] text-white/75 flex justify-between">
              <span>PS5 · PS4</span>
              <span>Digital Code</span>
            </div>
          </div>
        </div>
      );

    case 'roblox':
      return (
        <div className="relative w-full h-full overflow-hidden rounded-xl bg-[#111827] text-white select-none">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(225,29,72,0.22),transparent_45%)]" />
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col justify-between p-4">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-white/80">
                Roblox
              </span>
              <span className="text-sm font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex flex-col items-center justify-center">
              <div className="w-10 h-10 bg-white rounded-[3px] rotate-12 flex items-center justify-center shadow">
                <div className="w-3.5 h-3.5 bg-[#111827] rounded-[1px]" />
              </div>
              <span className="mt-2.5 text-sm font-extrabold tracking-[0.18em]">ROBLOX</span>
            </div>
            <div className="text-[9px] text-white/70 flex justify-between">
              <span>Robux & Premium</span>
              <span>roblox.com</span>
            </div>
          </div>
        </div>
      );

    case 'netflix':
      return (
        <div className="relative w-full h-full overflow-hidden rounded-xl bg-[#141414] text-white select-none">
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col justify-between p-4">
            <div className="flex justify-end">
              <span className="text-sm font-bold tabular-nums text-white">{formattedAmt}</span>
            </div>
            <div className="flex items-center justify-center">
              <span className="text-3xl font-black tracking-[0.06em] text-[#E50914]">NETFLIX</span>
            </div>
            <div className="text-[9px] text-white/65 flex justify-between">
              <span>Gift Card</span>
              <span>netflix.com</span>
            </div>
          </div>
        </div>
      );

    case 'spotify':
      return (
        <div className="relative w-full h-full overflow-hidden rounded-xl bg-[#121212] text-white select-none">
          {hangSlot}
          <div className="relative z-10 h-full flex flex-col justify-between p-4">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-semibold text-[#1DB954]">Premium</span>
              <span className="text-sm font-bold tabular-nums">{formattedAmt}</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <div className="w-9 h-9 rounded-full bg-[#1DB954] flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#121212]" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
                  <path d="M5 9.5c4.5-1.5 10-1.2 14 .9" />
                  <path d="M6.5 13c3.5-1 8-.8 11 .8" />
                  <path d="M8 16.5c2.5-.6 5.5-.5 8 .5" />
                </svg>
              </div>
              <span className="text-xl font-bold tracking-tight">Spotify</span>
            </div>
            <div className="text-[9px] text-white/65 flex justify-between">
              <span>Gift Card</span>
              <span>spotify.com</span>
            </div>
          </div>
        </div>
      );
  }
};

export const AuthenticGiftCard: React.FC<AuthenticGiftCardProps> = ({
  card,
  amount,
  variant = 'store',
  appleVariant = 'itunes',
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
