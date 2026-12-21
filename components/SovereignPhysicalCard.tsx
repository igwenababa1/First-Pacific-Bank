import React from 'react';
import { Lock, Unlock } from 'lucide-react';

export type PhysicalCardTheme =
  | 'obsidian-matte'
  | 'obsidian-gold'
  | 'sapphire-matte'
  | 'emerald-matte'
  | 'titanium-frosted';

export interface SovereignPhysicalCardProps {
  currency?: string;
  cardholderName: string;
  cardNumberFormatted: string;
  issueDate?: string;
  expiryDate?: string;
  cvc?: string;
  cardTypeLabel?: string; // e.g., 'DEBIT CARD', 'CREDIT CARD', 'VIRTUAL CARD'
  tierWordmark?: string;  // defaults to 'premium'
  network?: 'Mastercard' | 'Visa' | 'Amex' | string;
  isFrozen?: boolean;
  showCvc?: boolean;
  theme?: PhysicalCardTheme;
  lastFour?: string;
  side?: 'front' | 'back';
  onToggleFreeze?: (e: React.MouseEvent) => void;
  topActionSlot?: React.ReactNode;
  numberActionSlot?: React.ReactNode;
  className?: string;
}

const CURRENCY_FLAG_SVG: Record<string, React.ReactNode> = {
  USD: (
    <svg viewBox="0 0 32 32" className="w-full h-full">
      <defs>
        <clipPath id="fpb-flag-us">
          <circle cx="16" cy="16" r="16" />
        </clipPath>
      </defs>
      <g clipPath="url(#fpb-flag-us)">
        <rect width="32" height="32" fill="#FFFFFF" />
        {[0, 4.9, 9.8, 14.7, 19.6, 24.5, 29.4].map((y, idx) => (
          <rect key={idx} x="0" y={y} width="32" height="2.45" fill="#B22234" />
        ))}
        <rect x="0" y="0" width="16.5" height="17.2" fill="#3C3B6E" />
        {[3, 6.5, 10, 13.5].map((x) =>
          [3, 7, 11, 14.5].map((y) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="0.7" fill="#FFFFFF" />
          ))
        )}
      </g>
    </svg>
  ),
  EUR: (
    <svg viewBox="0 0 32 32" className="w-full h-full">
      <circle cx="16" cy="16" r="16" fill="#003399" />
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i * 30 * Math.PI) / 180;
        const cx = 16 + Math.cos(angle) * 9.5;
        const cy = 16 + Math.sin(angle) * 9.5;
        return <circle key={i} cx={cx} cy={cy} r="1.25" fill="#FFCC00" />;
      })}
    </svg>
  ),
  GBP: (
    <svg viewBox="0 0 32 32" className="w-full h-full">
      <defs>
        <clipPath id="fpb-flag-uk">
          <circle cx="16" cy="16" r="16" />
        </clipPath>
      </defs>
      <g clipPath="url(#fpb-flag-uk)">
        <rect width="32" height="32" fill="#012169" />
        <path d="M0 0L32 32M32 0L0 32" stroke="#FFFFFF" strokeWidth="5.5" />
        <path d="M0 0L32 32M32 0L0 32" stroke="#C8102E" strokeWidth="2.8" />
        <path d="M16 0V32M0 16H32" stroke="#FFFFFF" strokeWidth="8" />
        <path d="M16 0V32M0 16H32" stroke="#C8102E" strokeWidth="4.6" />
      </g>
    </svg>
  ),
};

const THEME_PALETTES: Record<
  PhysicalCardTheme,
  {
    baseBg: string;
    capsuleFill1: string;
    capsuleFill2: string;
    capsuleFill3: string;
    hairline: string;
    borderColor: string;
    textPrimary: string;
    textMuted: string;
    goldText: string;
  }
> = {
  'obsidian-matte': {
    baseBg: 'linear-gradient(145deg, #060608 0%, #0d0e11 52%, #070709 100%)',
    capsuleFill1: 'rgba(255, 255, 255, 0.045)',
    capsuleFill2: 'rgba(255, 255, 255, 0.07)',
    capsuleFill3: 'rgba(255, 255, 255, 0.03)',
    hairline: 'rgba(255, 255, 255, 0.16)',
    borderColor: 'rgba(255, 255, 255, 0.12)',
    textPrimary: '#FFFFFF',
    textMuted: 'rgba(226, 232, 240, 0.62)',
    goldText: 'linear-gradient(135deg, #f3d27d 0%, #dca842 52%, #b58021 100%)',
  },
  'obsidian-gold': {
    baseBg: 'linear-gradient(145deg, #090806 0%, #15120c 55%, #070605 100%)',
    capsuleFill1: 'rgba(234, 179, 8, 0.05)',
    capsuleFill2: 'rgba(253, 224, 71, 0.075)',
    capsuleFill3: 'rgba(234, 179, 8, 0.035)',
    hairline: 'rgba(245, 196, 81, 0.22)',
    borderColor: 'rgba(234, 179, 8, 0.25)',
    textPrimary: '#FFFFFF',
    textMuted: 'rgba(254, 240, 199, 0.65)',
    goldText: 'linear-gradient(135deg, #fae39c 0%, #e5b34c 52%, #b67e1d 100%)',
  },
  'sapphire-matte': {
    baseBg: 'linear-gradient(145deg, #050b16 0%, #0b182e 55%, #040914 100%)',
    capsuleFill1: 'rgba(148, 197, 255, 0.055)',
    capsuleFill2: 'rgba(186, 230, 253, 0.08)',
    capsuleFill3: 'rgba(56, 189, 248, 0.035)',
    hairline: 'rgba(186, 230, 253, 0.2)',
    borderColor: 'rgba(56, 189, 248, 0.22)',
    textPrimary: '#FFFFFF',
    textMuted: 'rgba(224, 242, 254, 0.65)',
    goldText: 'linear-gradient(135deg, #f3d27d 0%, #dca842 52%, #b58021 100%)',
  },
  'emerald-matte': {
    baseBg: 'linear-gradient(145deg, #03120e 0%, #07221b 55%, #030e0b 100%)',
    capsuleFill1: 'rgba(110, 231, 183, 0.05)',
    capsuleFill2: 'rgba(167, 243, 208, 0.075)',
    capsuleFill3: 'rgba(52, 211, 153, 0.03)',
    hairline: 'rgba(167, 243, 208, 0.18)',
    borderColor: 'rgba(52, 211, 153, 0.22)',
    textPrimary: '#FFFFFF',
    textMuted: 'rgba(209, 250, 229, 0.65)',
    goldText: 'linear-gradient(135deg, #f3d27d 0%, #dca842 52%, #b58021 100%)',
  },
  'titanium-frosted': {
    baseBg: 'linear-gradient(145deg, #16181d 0%, #242730 52%, #13151a 100%)',
    capsuleFill1: 'rgba(255, 255, 255, 0.06)',
    capsuleFill2: 'rgba(255, 255, 255, 0.095)',
    capsuleFill3: 'rgba(255, 255, 255, 0.04)',
    hairline: 'rgba(255, 255, 255, 0.22)',
    borderColor: 'rgba(255, 255, 255, 0.2)',
    textPrimary: '#FFFFFF',
    textMuted: 'rgba(226, 232, 240, 0.7)',
    goldText: 'linear-gradient(135deg, #f3d27d 0%, #dca842 52%, #b58021 100%)',
  },
};

export const SovereignEmvChip: React.FC<{ className?: string }> = ({ className = 'w-11 h-8 sm:w-12 sm:h-9' }) => (
  <svg viewBox="0 0 64 48" className={`${className} drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]`} aria-hidden="true">
    <defs>
      <linearGradient id="fpb-emv-gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#F5DC93" />
        <stop offset="45%" stopColor="#DFB150" />
        <stop offset="100%" stopColor="#BD8928" />
      </linearGradient>
    </defs>
    <rect x="1" y="1" width="62" height="46" rx="7" fill="url(#fpb-emv-gold)" stroke="#8F6315" strokeWidth="1" />
    {/* Crisp ISO-7816 gold chip contact plate grooves */}
    <path
      d="M1 16 H20 M1 32 H20 M44 16 H63 M44 32 H63 M20 1 V47 M44 1 V47 M20 12 Q32 10 44 12 M20 36 Q32 38 44 36 M28 11 V37 M36 11 V37"
      fill="none"
      stroke="#6B4A10"
      strokeOpacity="0.58"
      strokeWidth="1.25"
    />
    <rect x="23" y="16" width="18" height="16" rx="4" fill="none" stroke="#6B4A10" strokeOpacity="0.5" strokeWidth="1.1" />
  </svg>
);

export const SovereignContactlessWaves: React.FC<{ className?: string }> = ({ className = 'w-7 h-7 sm:w-8 sm:h-8' }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
    <circle cx="7" cy="20" r="2.7" fill="currentColor" />
    <path d="M13 13.5 A9.5 9.5 0 0 1 13 26.5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M18.5 9.5 A15.5 15.5 0 0 1 18.5 30.5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M24 5.5 A21.5 21.5 0 0 1 24 34.5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M29.5 2 A27.5 27.5 0 0 1 29.5 38" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" opacity="0.92" />
  </svg>
);

export const SovereignMastercardMark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex flex-col items-center select-none ${className}`}>
    <svg viewBox="0 0 64 40" className="w-12 sm:w-14 h-auto" aria-label="Mastercard">
      <circle cx="22" cy="20" r="16" fill="#EB001B" />
      <circle cx="42" cy="20" r="16" fill="#F79E1B" />
      {/* Interlocking orange blend lens */}
      <path
        d="M32 7.5A16 16 0 0 0 26 20A16 16 0 0 0 32 32.5A16 16 0 0 0 38 20A16 16 0 0 0 32 7.5Z"
        fill="#FF5F00"
      />
    </svg>
    <span className="text-[9px] sm:text-[10px] font-semibold tracking-tight text-white leading-none -mt-0.5">
      mastercard<span className="opacity-70">.</span>
    </span>
  </div>
);

export const SovereignNetworkBadge: React.FC<{ network?: string }> = ({ network = 'Mastercard' }) => {
  const norm = (network || 'Mastercard').toLowerCase();
  if (norm === 'visa') {
    return (
      <div className="flex flex-col items-end select-none">
        <svg viewBox="0 0 60 20" className="w-12 sm:w-14 h-auto" aria-label="VISA" xmlns="http://www.w3.org/2000/svg">
          <path d="M23.1 2.2L19.4 17.8H15.8L19.5 2.2H23.1Z" fill="#FFFFFF" />
          <path d="M39.9 2.6C39.2 2.3 38 2 36.6 2C33 2 30.5 3.9 30.5 6.6C30.5 8.6 32.3 9.7 33.7 10.4C35.1 11.1 35.6 11.5 35.6 12.1C35.6 13.1 34.4 13.5 33.3 13.5C31.8 13.5 31 13.3 29.7 12.7L29.2 12.5L28.7 15.8C29.6 16.2 31.3 16.6 33 16.6C36.8 16.6 39.3 14.7 39.3 11.8C39.3 10.2 38.4 9 36.3 8C35.1 7.4 34.3 7 34.3 6.3C34.3 5.8 34.9 5.2 36.3 5.2C37.5 5.2 38.4 5.4 39 5.7L39.4 5.9L39.9 2.6Z" fill="#FFFFFF" />
          <path d="M49.1 2.2H46.3C45.4 2.2 44.8 2.5 44.4 3.4L39 16.3H42.8L43.5 14.2H48.1L48.5 16.3H51.9L49.1 2.2ZM44.6 11.4C44.9 10.6 46 7.5 46 7.5C46 7.5 46.3 6.7 46.5 6.2L46.7 7.4C46.7 7.4 47.4 10.6 47.5 11.4H44.6Z" fill="#FFFFFF" />
          <path d="M12.9 2.2L9.4 12.8L9 10.9C8.3 8.6 6.2 6.1 3.8 4.9L7.1 17.8H10.9L16.6 2.2H12.9Z" fill="#FFFFFF" />
          <path d="M6.1 2.2H0.3L0.2 2.5C4.7 3.7 7.7 6.5 8.9 9.8L7.6 3.5C7.4 2.6 6.8 2.2 6.1 2.2Z" fill="#FAA61A" />
        </svg>
        <span className="text-[7.5px] font-semibold tracking-[0.2em] text-amber-300/90 uppercase mt-0.5">
          INFINITE
        </span>
      </div>
    );
  }
  if (norm === 'amex') {
    return (
      <svg viewBox="0 0 44 26" className="w-10 sm:w-11 h-auto" aria-label="American Express" xmlns="http://www.w3.org/2000/svg">
        <rect width="44" height="26" rx="4" fill="#016FD0" fillOpacity="0.92" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1" />
        <text x="22" y="16.2" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="900" fontFamily="Inter, system-ui, sans-serif" letterSpacing="0.9">
          AMEX
        </text>
      </svg>
    );
  }
  return <SovereignMastercardMark />;
};

export const SovereignPhysicalCard: React.FC<SovereignPhysicalCardProps> = ({
  currency = 'USD',
  cardholderName,
  cardNumberFormatted,
  issueDate = '07/15',
  expiryDate = '07/29',
  cvc = '381',
  cardTypeLabel = 'DEBIT CARD',
  tierWordmark = 'premium',
  network = 'Mastercard',
  isFrozen = false,
  showCvc = false,
  theme = 'obsidian-matte',
  lastFour = '0990',
  side = 'front',
  onToggleFreeze,
  topActionSlot,
  numberActionSlot,
  className = '',
}) => {
  const palette = THEME_PALETTES[theme] || THEME_PALETTES['obsidian-matte'];
  const flagNode = CURRENCY_FLAG_SVG[currency.toUpperCase()] || CURRENCY_FLAG_SVG.USD;

  // Signature overlapping diagonal capsule pattern matching attached matte physical bank card
  const DiagonalCapsulePattern = () => (
    <svg
      viewBox="0 0 460 290"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <g transform="translate(80, 10) rotate(-42 260 175)">
        {/* Large sweeping overlapping rounded capsules */}
        <rect x="75" y="55" width="320" height="84" rx="42" fill={palette.capsuleFill1} />
        <rect x="135" y="112" width="310" height="62" rx="31" fill={palette.capsuleFill2} />
        <rect x="40" y="174" width="330" height="58" rx="29" fill={palette.capsuleFill1} />
        <rect x="150" y="218" width="290" height="44" rx="22" fill={palette.capsuleFill2} />
        <rect x="200" y="-12" width="260" height="56" rx="28" fill={palette.capsuleFill3} />
        {/* Crisp specular diagonal hairlines */}
        <line x1="10" y1="78" x2="450" y2="78" stroke={palette.hairline} strokeWidth="0.9" />
        <line x1="65" y1="224" x2="465" y2="224" stroke={palette.hairline} strokeWidth="0.7" opacity="0.65" />
        <rect
          x="105"
          y="132"
          width="255"
          height="78"
          rx="39"
          fill="none"
          stroke={palette.hairline}
          strokeWidth="0.8"
          opacity="0.55"
        />
      </g>
    </svg>
  );

  if (side === 'back') {
    return (
      <div
        data-keep-dark="true"
        className={`relative w-full aspect-[1.586/1] rounded-[18px] sm:rounded-[20px] overflow-hidden flex flex-col justify-between select-none ${
          isFrozen ? 'ring-1 ring-rose-500/45' : ''
        } ${className}`}
        style={{
          background: isFrozen
            ? 'linear-gradient(145deg, #16090d 0%, #0d0709 60%, #080507 100%)'
            : palette.baseBg,
          border: `1px solid ${isFrozen ? 'rgba(244,63,94,0.4)' : palette.borderColor}`,
          boxShadow: '0 22px 50px -14px rgba(0, 0, 0, 0.78)',
          color: palette.textPrimary,
        }}
      >
        <DiagonalCapsulePattern />

        {/* High-coercivity magnetic stripe */}
        <div className="relative z-10 w-full h-10 sm:h-11 bg-[#030304] border-y border-white/10 mt-5 sm:mt-6" />

        {/* Middle security strip or locked state */}
        <div className="relative z-10 px-5 sm:px-6 my-auto">
          {isFrozen ? (
            <div className="flex flex-col items-center text-center gap-2 py-1">
              <div className="w-9 h-9 rounded-full bg-rose-500/15 border border-rose-500/40 flex items-center justify-center">
                <Lock className="w-4 h-4 text-rose-400" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-rose-300">
                  Card Security Lock Engaged
                </p>
                <p className="text-[10px] text-slate-300 mt-0.5 tabular-nums">
                  POS, ATM &amp; online charges blocked for •••• {lastFour}
                </p>
              </div>
              {onToggleFreeze && (
                <button
                  type="button"
                  onClick={onToggleFreeze}
                  className="mt-1 px-4 py-1.5 rounded-lg bg-white text-slate-950 hover:bg-slate-200 text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Unlock className="w-3 h-3" />
                  <span>Unlock Card</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="flex-1 h-8 rounded bg-slate-100/95 px-3 flex items-center justify-between text-slate-800">
                  <span className="text-[10px] font-serif italic tracking-wider truncate">
                    {cardholderName}
                  </span>
                  <span className="text-[8px] uppercase tracking-widest text-slate-400 font-semibold">
                    AUTHORIZED
                  </span>
                </div>
                <div className="h-8 px-3 rounded bg-white text-slate-950 flex flex-col items-center justify-center min-w-[54px]">
                  <span className="text-[7px] font-bold uppercase tracking-widest text-slate-500 leading-none">
                    CVC
                  </span>
                  <span className="font-mono font-bold text-xs tabular-nums leading-tight">
                    {showCvc ? cvc : '•••'}
                  </span>
                </div>
              </div>
              <p className="text-[8.5px] leading-relaxed text-slate-400">
                Issued by First Pacific Bank under EMVCo &amp; 3DS 2.2 cryptographic custody. Report lost cards immediately.
              </p>
            </div>
          )}
        </div>

        {/* Bottom bar */}
        <div className="relative z-10 px-5 sm:px-6 pb-4 flex items-center justify-between text-[9px] text-slate-400 font-mono">
          <span>FIRST PACIFIC BANK · FDIC INSURED</span>
          {!isFrozen && onToggleFreeze ? (
            <button
              type="button"
              onClick={onToggleFreeze}
              className="px-2.5 py-1 rounded bg-white/10 hover:bg-rose-500/20 text-slate-200 hover:text-rose-200 text-[9px] font-sans font-semibold uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1"
            >
              <Lock className="w-2.5 h-2.5" />
              <span>Lock</span>
            </button>
          ) : (
            <span className="uppercase tracking-widest text-slate-500">CLICK TO FLIP</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      data-keep-dark="true"
      className={`relative w-full aspect-[1.586/1] rounded-[18px] sm:rounded-[20px] overflow-hidden p-5 sm:p-6 flex flex-col justify-between select-none transition-all duration-300 ${
        isFrozen ? 'grayscale brightness-75' : ''
      } ${className}`}
      style={{
        background: palette.baseBg,
        border: `1px solid ${palette.borderColor}`,
        boxShadow: '0 22px 50px -14px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(255,255,255,0.08)',
        color: palette.textPrimary,
      }}
    >
      {/* Signature diagonal overlapping matte capsules & crisp hairline cuts */}
      <DiagonalCapsulePattern />

      {/* Subtle matte surface sheen */}
      <div
        className="absolute inset-0 pointer-events-none opacity-40"
        style={{
          background:
            'radial-gradient(ellipse at 20% 10%, rgba(255,255,255,0.06) 0%, transparent 55%)',
        }}
      />

      {/* Row 1: Currency + Flag badge (left) and Champagne Gold 'premium' script (right) */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-base sm:text-lg font-extrabold tracking-tight text-white leading-none">
            {currency.toUpperCase()}
          </span>
          <div className="w-5 h-5 sm:w-[22px] sm:h-[22px] rounded-full overflow-hidden ring-1 ring-white/25 shadow-sm relative shrink-0">
            {flagNode}
            <div className="absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-black/25 pointer-events-none" />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {topActionSlot}
          <span
            className="italic font-serif text-lg sm:text-[21px] leading-none tracking-tight select-none"
            style={{
              fontFamily: '"Brush Script MT", "Apple Chancery", "Playfair Display", Georgia, serif',
              backgroundImage: palette.goldText,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.6))',
            }}
          >
            {tierWordmark}
          </span>
        </div>
      </div>

      {/* Row 2: Brushed Gold EMV Chip + Pure White Contactless Waves */}
      <div className="relative z-10 flex items-center gap-3 my-auto pt-1">
        <SovereignEmvChip className="w-11 h-8 sm:w-[46px] sm:h-[34px]" />
        <SovereignContactlessWaves className="w-7 h-7 sm:w-8 sm:h-8 text-white" />
      </div>

      {/* Row 3 & 4: Card Number + Month/Year + Expires End + Debit Card + Cardholder + Mastercard */}
      <div className="relative z-10 space-y-2.5 sm:space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[15px] sm:text-[18px] md:text-[19px] font-medium tracking-[0.09em] sm:tracking-[0.11em] text-white tabular-nums leading-none whitespace-nowrap">
            {cardNumberFormatted}
          </p>
          {numberActionSlot}
        </div>

        <div className="flex items-end justify-between gap-2">
          <div className="flex items-center gap-5 sm:gap-7">
            <div>
              <p
                className="text-[7px] sm:text-[7.5px] uppercase tracking-[0.08em] font-semibold leading-none mb-1"
                style={{ color: palette.textMuted }}
              >
                MONTH/YEAR
              </p>
              <p className="text-[11px] sm:text-[12.5px] font-medium text-white tabular-nums leading-none">
                {issueDate}
              </p>
            </div>
            <div>
              <p
                className="text-[7px] sm:text-[7.5px] uppercase tracking-[0.08em] font-semibold leading-none mb-1"
                style={{ color: palette.textMuted }}
              >
                EXPIRES END
              </p>
              <p className="text-[11px] sm:text-[12.5px] font-medium text-white tabular-nums leading-none">
                {expiryDate}
              </p>
            </div>
          </div>

          <span className="text-[8.5px] sm:text-[9.5px] font-semibold uppercase tracking-[0.06em] text-white/95 leading-none pb-0.5">
            {cardTypeLabel}
          </span>
        </div>

        {/* Bottom row: Cardholder Name & Network Mark */}
        <div className="flex items-end justify-between gap-3 pt-0.5">
          <p className="text-[11.5px] sm:text-[13.5px] font-medium uppercase tracking-[0.05em] text-white truncate leading-none pb-1">
            {cardholderName}
          </p>
          <SovereignNetworkBadge network={network} />
        </div>
      </div>
    </div>
  );
};
