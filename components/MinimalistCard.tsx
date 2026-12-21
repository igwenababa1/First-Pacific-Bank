import React, { useState, useEffect } from 'react';
import { Lock } from 'lucide-react';
import { Card } from '../types';

export type MinimalistCardVariant =
  | 'infinite'
  | 'cashback-white'
  | 'gold'
  | 'usd-blue'
  | 'classic';

export const MINIMALIST_CARD_VARIANTS: MinimalistCardVariant[] = [
  'infinite',
  'usd-blue',
  'gold',
  'classic',
  'cashback-white',
];

interface VariantStyle {
  label: string;
  subLabel?: string;
  background: string;
  border: string;
  facetFill: string;
  facetOpacity: number;
  textColor: string;
  subTextColor: string;
  chipTone: 'silver' | 'champagne';
  visaColor: string;
  bottomBand?: string;
  showBeveledEmblem?: boolean;
  isLight: boolean;
}

const VARIANT_STYLES: Record<MinimalistCardVariant, VariantStyle> = {
  infinite: {
    label: 'Infinite',
    background: 'linear-gradient(135deg, #27292C 0%, #1B1C1E 48%, #131416 100%)',
    border: 'rgba(255, 255, 255, 0.12)',
    facetFill: '#FFFFFF',
    facetOpacity: 0.04,
    textColor: '#FFFFFF',
    subTextColor: 'rgba(255, 255, 255, 0.78)',
    chipTone: 'silver',
    visaColor: '#FFFFFF',
    showBeveledEmblem: true,
    isLight: false,
  },
  'usd-blue': {
    label: 'US Dollar',
    background: 'linear-gradient(135deg, #2C6F95 0%, #16486B 56%, #0E3450 100%)',
    border: 'rgba(255, 255, 255, 0.14)',
    facetFill: '#072236',
    facetOpacity: 0.24,
    textColor: '#FFFFFF',
    subTextColor: 'rgba(255, 255, 255, 0.85)',
    chipTone: 'silver',
    visaColor: '#FFFFFF',
    bottomBand: 'rgba(7, 29, 46, 0.62)',
    isLight: false,
  },
  gold: {
    label: 'Signature',
    subLabel: 'Gold',
    background: 'linear-gradient(135deg, #CA9B40 0%, #B4842E 52%, #9F701F 100%)',
    border: 'rgba(130, 88, 18, 0.35)',
    facetFill: '#FFF3D1',
    facetOpacity: 0.11,
    textColor: '#111111',
    subTextColor: 'rgba(17, 17, 17, 0.8)',
    chipTone: 'champagne',
    visaColor: '#FFFFFF',
    isLight: true,
  },
  classic: {
    label: 'Classic',
    background: 'linear-gradient(125deg, #E8ECEF 0%, #F7F9FB 46%, #D7E8F6 100%)',
    border: 'rgba(148, 163, 184, 0.45)',
    facetFill: '#FFFFFF',
    facetOpacity: 0.55,
    textColor: '#111111',
    subTextColor: 'rgba(17, 17, 17, 0.72)',
    chipTone: 'silver',
    visaColor: '#1434CB',
    isLight: true,
  },
  'cashback-white': {
    label: 'Cash Back',
    background: 'linear-gradient(135deg, #FFFFFF 0%, #FAFBFC 62%, #F3F5F7 100%)',
    border: 'rgba(203, 213, 225, 0.85)',
    facetFill: '#E6ECF2',
    facetOpacity: 0.45,
    textColor: '#111111',
    subTextColor: 'rgba(17, 17, 17, 0.72)',
    chipTone: 'silver',
    visaColor: '#1434CB',
    isLight: true,
  },
};

const MetallicEmvChip: React.FC<{ tone: 'silver' | 'champagne' }> = ({ tone }) => {
  const id = tone === 'champagne' ? 'mc-chip-champagne' : 'mc-chip-silver';
  const strokeColor = tone === 'champagne' ? '#4C402E' : '#3A3D42';
  return (
    <svg viewBox="0 0 60 44" className="w-[42px] h-[31px] sm:w-[48px] sm:h-[35px] shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
          {tone === 'champagne' ? (
            <>
              <stop offset="0%" stopColor="#F2E6CB" />
              <stop offset="48%" stopColor="#C8B99D" />
              <stop offset="100%" stopColor="#9C8D70" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#ECEEF1" />
              <stop offset="46%" stopColor="#BFC3C9" />
              <stop offset="100%" stopColor="#8E939A" />
            </>
          )}
        </linearGradient>
      </defs>
      <rect
        x="1"
        y="1"
        width="58"
        height="42"
        rx="7"
        fill={`url(#${id})`}
        stroke={strokeColor}
        strokeWidth="1.2"
        strokeOpacity="0.85"
      />
      <path
        d="M1 15 H20 M1 29 H20 M40 15 H59 M40 29 H59 M20 1 V43 M40 1 V43 M20 11 Q30 9.5 40 11 M20 33 Q30 34.5 40 33"
        fill="none"
        stroke={strokeColor}
        strokeOpacity="0.72"
        strokeWidth="1.2"
      />
      <rect
        x="22"
        y="14"
        width="16"
        height="16"
        rx="3.5"
        fill="none"
        stroke={strokeColor}
        strokeOpacity="0.65"
        strokeWidth="1.15"
      />
    </svg>
  );
};

const ContactlessMark: React.FC<{ color: string }> = ({ color }) => (
  <svg
    viewBox="0 0 28 32"
    className="w-5 h-6 sm:w-[22px] sm:h-[26px] shrink-0"
    fill="none"
    stroke={color}
    strokeWidth="2.4"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M5 11.5 A8 8 0 0 1 5 20.5" />
    <path d="M10.5 8.5 A13 13 0 0 1 10.5 23.5" />
    <path d="M16 5.5 A18 18 0 0 1 16 26.5" />
    <path d="M21.5 2.5 A23 23 0 0 1 21.5 29.5" />
  </svg>
);

const TonalGeometricPattern: React.FC<{ fill: string; opacity: number; idSuffix: string }> = ({
  fill,
  opacity,
  idSuffix,
}) => (
  <svg
    viewBox="0 0 420 265"
    preserveAspectRatio="xMidYMid slice"
    className="absolute inset-0 w-full h-full pointer-events-none select-none"
    aria-hidden="true"
    style={{ opacity }}
  >
    <defs>
      <clipPath id={`mc-clip-${idSuffix}`}>
        <rect width="420" height="265" />
      </clipPath>
    </defs>
    <g clipPath={`url(#mc-clip-${idSuffix})`} fill={fill}>
      <polygon points="0,0 132,0 64,95 0,72" />
      <polygon points="150,0 265,0 198,118 112,56" />
      <polygon points="270,0 385,0 420,90 322,126 248,64" />
      <polygon points="18,148 116,96 176,192 66,228" />
      <polygon points="182,118 292,72 340,218 216,244" />
      <polygon points="340,140 420,108 420,265 298,265" />
      <polygon points="0,208 92,188 124,265 0,265" />
    </g>
  </svg>
);

const BeveledMonogram: React.FC<{ idSuffix: string }> = ({ idSuffix }) => (
  <svg
    viewBox="0 0 120 170"
    className="absolute right-[10%] top-[20%] h-[58%] w-auto pointer-events-none select-none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id={`mc-bevel-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#63666B" stopOpacity="0.95" />
        <stop offset="45%" stopColor="#3D3F43" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#26282B" stopOpacity="0.95" />
      </linearGradient>
    </defs>
    <polygon
      points="12,0 44,32 44,86 78,52 108,82 70,120 112,162 44,162 44,132 12,164"
      fill={`url(#mc-bevel-${idSuffix})`}
      stroke="rgba(255,255,255,0.28)"
      strokeWidth="1.2"
      strokeLinejoin="miter"
    />
  </svg>
);

const NetworkMark: React.FC<{
  network?: string;
  color: string;
  showInfinite?: boolean;
}> = ({ network = 'Visa', color, showInfinite = false }) => {
  const norm = (network || 'Visa').toLowerCase();

  if (norm === 'mastercard') {
    return (
      <div className="flex flex-col items-end select-none shrink-0">
        <svg viewBox="0 0 56 34" className="w-10 sm:w-12 h-auto" aria-label="Mastercard">
          <circle cx="19" cy="17" r="13.5" fill="#EB001B" />
          <circle cx="37" cy="17" r="13.5" fill="#F79E1B" />
          <path
            d="M28 6.4A13.5 13.5 0 0 0 23.5 17A13.5 13.5 0 0 0 28 27.6A13.5 13.5 0 0 0 32.5 17A13.5 13.5 0 0 0 28 6.4Z"
            fill="#FF5F00"
          />
        </svg>
      </div>
    );
  }

  if (norm === 'amex') {
    return (
      <div
        className="px-2 py-1 rounded text-[10px] font-black tracking-wider leading-none border"
        style={{
          color,
          borderColor: color === '#FFFFFF' ? 'rgba(255,255,255,0.45)' : 'rgba(17,17,17,0.35)',
        }}
      >
        AMEX
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end select-none shrink-0 leading-none">
      <svg viewBox="0 0 74 24" className="w-[56px] sm:w-[66px] h-auto" aria-label="VISA">
        <path
          d="M28.2 2.4L23.5 21.6H19.1L23.8 2.4H28.2Z"
          fill={color}
        />
        <path
          d="M49.1 2.9C48.2 2.5 46.8 2.2 45.1 2.2C40.7 2.2 37.6 4.5 37.6 7.8C37.6 10.2 39.8 11.6 41.5 12.4C43.2 13.2 43.8 13.8 43.8 14.5C43.8 15.7 42.3 16.2 41 16.2C39.2 16.2 38.2 15.9 36.7 15.2L36.1 14.9L35.5 18.9C36.6 19.4 38.6 19.9 40.7 19.9C45.4 19.9 48.4 17.6 48.4 14.1C48.4 12.2 47.2 10.7 44.7 9.5C43.2 8.7 42.3 8.2 42.3 7.4C42.3 6.7 43.1 6 44.8 6C46.2 6 47.3 6.3 48.1 6.6L48.5 6.8L49.1 2.9Z"
          fill={color}
        />
        <path
          d="M60.4 2.4H57C55.9 2.4 55.1 2.7 54.6 3.9L47.9 21.6H52.6L53.5 19H59.2L59.7 21.6H63.8L60.4 2.4ZM54.9 14.5C55.3 13.5 56.7 9.7 56.7 9.7C56.7 9.7 57 8.7 57.3 8.1L57.6 9.5C57.6 9.5 58.4 13.5 58.6 14.5H54.9Z"
          fill={color}
        />
        <path
          d="M15.4 2.4L11.1 15.5L10.6 13.1C9.8 10.3 7.3 7.2 4.4 5.7L8.4 21.6H13.1L20.1 2.4H15.4Z"
          fill={color}
        />
        <path
          d="M7.1 2.4H0.1L0 2.7C5.4 4.1 9 7.6 10.5 11.7L9 3.9C8.7 2.9 8 2.4 7.1 2.4Z"
          fill={color}
        />
      </svg>
      {showInfinite && (
        <span
          className="text-[10px] sm:text-[11px] font-medium tracking-[0.04em] mt-1"
          style={{ color }}
        >
          Infinite
        </span>
      )}
    </div>
  );
};

export interface MinimalistCardProps {
  card: Card;
  variant?: MinimalistCardVariant;
  isFrozen?: boolean;
  showDetails?: boolean;
  interactive?: boolean;
  className?: string;
}

export const MinimalistCard: React.FC<MinimalistCardProps> = ({
  card,
  variant = 'infinite',
  isFrozen = false,
  showDetails = false,
  interactive = true,
  className = '',
}) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const style = VARIANT_STYLES[variant] || VARIANT_STYLES.infinite;
  const suffix = (card.id || 'card').replace(/[^a-zA-Z0-9]/g, '').slice(-8) || variant;

  // Reset flip when switching to a different card
  useEffect(() => {
    setIsFlipped(false);
  }, [card.id]);

  const rawNumber = (card.fullNumber || `453288412209${card.lastFour || '0990'}`).replace(
    /\s+/g,
    ''
  );
  const formattedNumber = rawNumber.replace(/(\d{4})/g, '$1 ').trim();
  const cardholder = (card.cardholderName || 'VALUED MEMBER').toUpperCase();
  const tierLabel =
    variant === 'infinite'
      ? ''
      : style.label;
  const network = card.network || 'Visa';

  return (
    <div
      className={`w-full aspect-[1.586/1] [perspective:1200px] select-none ${
        interactive ? 'cursor-pointer' : ''
      } ${className}`}
      onClick={() => {
        if (interactive) setIsFlipped((prev) => !prev);
      }}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? `${cardholder} card ending in ${card.lastFour || '0990'}. Click to flip.` : undefined}
      onKeyDown={(e) => {
        if (interactive && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          setIsFlipped((prev) => !prev);
        }
      }}
    >
      <div
        className="relative w-full h-full transition-transform duration-500 ease-out [transform-style:preserve-3d] motion-reduce:transition-none"
        style={{
          transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        {/* Front Face */}
        <div
          data-keep-dark={!style.isLight ? 'true' : undefined}
          className={`absolute inset-0 w-full h-full rounded-[16px] sm:rounded-[18px] overflow-hidden flex flex-col justify-between [backface-visibility:hidden] [-webkit-backface-visibility:hidden] transition-[filter] duration-300 ${
            isFrozen ? 'grayscale opacity-80' : ''
          }`}
          style={{
            background: style.background,
            border: `1px solid ${style.border}`,
            boxShadow:
              '0 18px 36px -14px rgba(15, 23, 42, 0.28), 0 4px 12px -2px rgba(15, 23, 42, 0.12)',
            color: style.textColor,
          }}
        >
          {/* Subtle tonal geometric facet pattern */}
          <TonalGeometricPattern
            fill={style.facetFill}
            opacity={style.facetOpacity}
            idSuffix={suffix}
          />

          {/* Signature matte metallic grain */}
          <div
            className="absolute inset-0 pointer-events-none opacity-[0.06]"
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.6) 0.5px, transparent 0.5px)',
              backgroundSize: '3px 3px',
            }}
          />

          {/* Optional deep navy lower band matching US Dollar reference card */}
          {style.bottomBand && (
            <div
              className="absolute bottom-0 inset-x-0 h-[25%] pointer-events-none"
              style={{ background: style.bottomBand }}
            />
          )}

          {/* Optional beveled graphite emblem matching Infinite reference card */}
          {style.showBeveledEmblem && <BeveledMonogram idSuffix={suffix} />}

          {/* Top Row: Clean Bank Wordmark & Tier */}
          <div className="relative z-10 flex items-start justify-between px-5 sm:px-6 pt-5 sm:pt-6">
            <div className="leading-none">
              <div
                className="text-[17px] sm:text-[20px] tracking-tight"
                style={{ color: style.textColor }}
              >
                <span className="font-bold">First </span>
                <span className="font-serif italic font-semibold">Pacific</span>
              </div>
              <p
                className="text-[8.5px] sm:text-[9.5px] mt-1 tracking-[0.01em] font-medium"
                style={{ color: style.subTextColor }}
              >
                private &amp; retail banking
              </p>
            </div>

            {tierLabel && (
              <div
                className="text-right leading-[1.08] text-[13px] sm:text-[15px] tracking-tight"
                style={{ color: style.textColor }}
              >
                <span className="font-semibold block">{tierLabel}</span>
                {style.subLabel && (
                  <span className="italic font-light block text-[13px] sm:text-[14.5px]">
                    {style.subLabel}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Middle Row: Brushed Silver/Champagne Chip + Contactless */}
          <div className="relative z-10 px-5 sm:px-6 flex items-center gap-3 my-auto">
            <MetallicEmvChip tone={style.chipTone} />
            <ContactlessMark color={style.textColor} />
            {isFrozen && (
              <span className="ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/70 text-white text-[9px] font-semibold uppercase tracking-wider">
                <Lock className="w-2.5 h-2.5" />
                Frozen
              </span>
            )}
          </div>

          {/* Optional Revealed Number Row (only when Show Info is toggled) */}
          {showDetails && (
            <div className="relative z-10 px-5 sm:px-6 -mb-1 flex items-center justify-between gap-2">
              <p
                className="font-mono text-[12px] sm:text-[14px] font-semibold tracking-[0.12em] tabular-nums"
                style={{ color: style.textColor }}
              >
                {formattedNumber}
              </p>
              <span
                className="font-mono text-[10px] sm:text-[11px] font-medium tabular-nums shrink-0"
                style={{ color: style.subTextColor }}
              >
                {card.expiryDate || '07/29'}
              </span>
            </div>
          )}

          {/* Bottom Row: Cardholder Name & Network Mark */}
          <div className="relative z-10 flex items-end justify-between px-5 sm:px-6 pb-4 sm:pb-5 gap-3">
            <p
              className="text-[11.5px] sm:text-[13px] font-bold uppercase tracking-[0.06em] truncate leading-none pb-0.5"
              style={{ color: style.textColor }}
            >
              {cardholder}
            </p>
            <NetworkMark
              network={network}
              color={style.visaColor}
              showInfinite={variant === 'infinite' && network.toLowerCase() === 'visa'}
            />
          </div>
        </div>

        {/* Back Face */}
        <div
          data-keep-dark={!style.isLight ? 'true' : undefined}
          className="absolute inset-0 w-full h-full rounded-[16px] sm:rounded-[18px] overflow-hidden flex flex-col justify-between [backface-visibility:hidden] [-webkit-backface-visibility:hidden]"
          style={{
            background: style.background,
            border: `1px solid ${style.border}`,
            boxShadow:
              '0 18px 36px -14px rgba(15, 23, 42, 0.28), 0 4px 12px -2px rgba(15, 23, 42, 0.12)',
            color: style.textColor,
            transform: 'rotateY(180deg)',
          }}
        >
          {/* Magnetic Stripe */}
          <div className="w-full h-9 sm:h-11 bg-[#111214] mt-5 sm:mt-6" />

          {/* Signature & CVV Strip */}
          <div className="px-5 sm:px-6 my-auto space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="flex-1 h-8 rounded bg-white/95 border border-slate-300/60 px-3 flex items-center justify-between text-slate-800">
                <span className="font-serif italic text-[11px] truncate">
                  {cardholder}
                </span>
                <span className="text-[8px] uppercase tracking-wider text-slate-400">
                  Authorized
                </span>
              </div>
              <div className="h-8 min-w-[54px] rounded bg-white border border-slate-300/60 px-2.5 flex flex-col items-center justify-center text-slate-900">
                <span className="text-[7px] font-semibold uppercase tracking-wider text-slate-500 leading-none">
                  CVV
                </span>
                <span className="font-mono text-xs font-bold tabular-nums leading-tight">
                  {showDetails ? card.cvc || '482' : '•••'}
                </span>
              </div>
            </div>
            <div
              className="flex items-center justify-between text-[10px] font-mono tabular-nums"
              style={{ color: style.subTextColor }}
            >
              <span>•••• {card.lastFour || '0990'}</span>
              <span>EXP {card.expiryDate || '07/29'}</span>
            </div>
          </div>

          {/* Back Footer */}
          <div
            className="px-5 sm:px-6 pb-4 flex items-center justify-between text-[9px]"
            style={{ color: style.subTextColor }}
          >
            <span className="font-medium tracking-wide">
              First Pacific Bank · Member FDIC
            </span>
            <span className="uppercase tracking-wider opacity-75">
              Tap to flip
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
