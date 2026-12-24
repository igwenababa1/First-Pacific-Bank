import React, { useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Building2, Check, Clock, ArrowRight } from 'lucide-react';

export interface CurrencyFlightTransferVisualProps {
  senderName: string;
  senderAccountLabel?: string;
  senderMask?: string;
  senderCurrency?: string;
  receiverName: string;
  receiverBank?: string;
  receiverMask?: string;
  receiverCurrency?: string;
  amount: number;
  receiveAmount?: number;
  exchangeRate?: number;
  rail?: string;
  status?: 'preview' | 'sending' | 'completed' | 'pending_review';
  variant?: 'compact' | 'standard' | 'hero';
  showBalances?: boolean;
  senderBalanceBefore?: number;
  receiverBalanceBefore?: number;
  multiCurrencyStream?: boolean;
  className?: string;
}

interface CurrencyNoteSpec {
  code: string;
  symbol: string;
  name: string;
  paperLight: string;
  paperDark: string;
  borderLight: string;
  borderDark: string;
  inkLight: string;
  inkDark: string;
  accentStroke: string;
}

const CURRENCY_CATALOG: Record<string, CurrencyNoteSpec> = {
  USD: {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    paperLight: 'bg-[#f1f6f1]',
    paperDark: 'dark:bg-[#132219]',
    borderLight: 'border-[#9ec0a2]',
    borderDark: 'dark:border-[#2e5237]',
    inkLight: 'text-[#184524]',
    inkDark: 'dark:text-[#a8d5b3]',
    accentStroke: '#3c7a4c',
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    name: 'Euro',
    paperLight: 'bg-[#eff4fa]',
    paperDark: 'dark:bg-[#131e2e]',
    borderLight: 'border-[#9eb9dc]',
    borderDark: 'dark:border-[#2d496f]',
    inkLight: 'text-[#1c3e6e]',
    inkDark: 'dark:text-[#a6c8f2]',
    accentStroke: '#3867a8',
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    name: 'Pound Sterling',
    paperLight: 'bg-[#f4f1f8]',
    paperDark: 'dark:bg-[#1e162b]',
    borderLight: 'border-[#bcaed5]',
    borderDark: 'dark:border-[#4b386b]',
    inkLight: 'text-[#3c2463]',
    inkDark: 'dark:text-[#cab6ed]',
    accentStroke: '#664899',
  },
  JPY: {
    code: 'JPY',
    symbol: '¥',
    name: 'Japanese Yen',
    paperLight: 'bg-[#f9f4eb]',
    paperDark: 'dark:bg-[#261f12]',
    borderLight: 'border-[#d6be92]',
    borderDark: 'dark:border-[#5e4a27]',
    inkLight: 'text-[#664816]',
    inkDark: 'dark:text-[#e6cc98]',
    accentStroke: '#9c732e',
  },
  CHF: {
    code: 'CHF',
    symbol: 'Fr',
    name: 'Swiss Franc',
    paperLight: 'bg-[#faf1f1]',
    paperDark: 'dark:bg-[#291517]',
    borderLight: 'border-[#d8a7aa]',
    borderDark: 'dark:border-[#632f33]',
    inkLight: 'text-[#6e2226]',
    inkDark: 'dark:text-[#eab0b3]',
    accentStroke: '#a1383e',
  },
  CAD: {
    code: 'CAD',
    symbol: 'C$',
    name: 'Canadian Dollar',
    paperLight: 'bg-[#f0f6f6]',
    paperDark: 'dark:bg-[#122324]',
    borderLight: 'border-[#9ac4c7]',
    borderDark: 'dark:border-[#2a5458]',
    inkLight: 'text-[#184b4f]',
    inkDark: 'dark:text-[#9ed4d8]',
    accentStroke: '#32787d',
  },
  AUD: {
    code: 'AUD',
    symbol: 'A$',
    name: 'Australian Dollar',
    paperLight: 'bg-[#f6f5ef]',
    paperDark: 'dark:bg-[#222114]',
    borderLight: 'border-[#c8c296]',
    borderDark: 'dark:border-[#534f29]',
    inkLight: 'text-[#524c1b]',
    inkDark: 'dark:text-[#dad39c]',
    accentStroke: '#837b36',
  },
  SGD: {
    code: 'SGD',
    symbol: 'S$',
    name: 'Singapore Dollar',
    paperLight: 'bg-[#f2f4f8]',
    paperDark: 'dark:bg-[#171c29]',
    borderLight: 'border-[#abb7cf]',
    borderDark: 'dark:border-[#37435e]',
    inkLight: 'text-[#283857]',
    inkDark: 'dark:text-[#b4c4e3]',
    accentStroke: '#485f8c',
  },
};

const DEFAULT_STREAM_ORDER = ['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'SGD'];

function getCurrencySpec(code?: string): CurrencyNoteSpec {
  const normalized = (code || 'USD').toUpperCase().trim();
  if (CURRENCY_CATALOG[normalized]) {
    return CURRENCY_CATALOG[normalized];
  }
  return {
    code: normalized.slice(0, 3) || 'USD',
    symbol: normalized.slice(0, 2) || '$',
    name: normalized,
    paperLight: 'bg-[#f2f5f7]',
    paperDark: 'dark:bg-[#161e26]',
    borderLight: 'border-[#aebcc9]',
    borderDark: 'dark:border-[#364758]',
    inkLight: 'text-[#1f3347]',
    inkDark: 'dark:text-[#b8cadc]',
    accentStroke: '#476582',
  };
}

function formatCompactMoney(value: number, currencyCode: string): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currencyCode || 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currencyCode || 'USD'} ${value.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
}

interface BanknoteMicroCardProps {
  spec: CurrencyNoteSpec;
  compact?: boolean;
  isPrimary?: boolean;
}

const BanknoteMicroCard: React.FC<BanknoteMicroCardProps> = ({
  spec,
  compact = false,
  isPrimary = false,
}) => {
  const widthClass = compact ? 'w-[46px] h-[25px]' : 'w-[58px] h-[31px]';

  return (
    <div
      className={`relative select-none rounded-[3px] border shadow-sm overflow-hidden flex items-center justify-between px-1.5 ${widthClass} ${spec.paperLight} ${spec.paperDark} ${spec.borderLight} ${spec.borderDark} ${spec.inkLight} ${spec.inkDark} ${
        isPrimary ? 'ring-1 ring-slate-900/15 dark:ring-white/20 shadow-md' : ''
      }`}
    >
      {/* Inner guilloché safety frame */}
      <div
        className="pointer-events-none absolute inset-[2.5px] rounded-[1.5px] border border-current opacity-25"
        aria-hidden="true"
      />
      {/* Subtle micro-wave watermark */}
      <svg
        viewBox="0 0 60 32"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-20"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M-4 24 C 12 10, 28 28, 44 12 C 52 5, 60 12, 66 18"
          stroke={spec.accentStroke}
          strokeWidth="0.9"
        />
        <path
          d="M-4 18 C 12 4, 28 22, 44 6 C 52 -1, 60 6, 66 12"
          stroke={spec.accentStroke}
          strokeWidth="0.6"
          strokeDasharray="2 1.5"
        />
        <circle cx="30" cy="16" r="7.5" stroke={spec.accentStroke} strokeWidth="0.7" />
      </svg>

      {/* Left vertical security thread */}
      <div
        className="relative z-10 w-[1.5px] h-[14px] rounded-full opacity-35 bg-current shrink-0"
        aria-hidden="true"
      />

      {/* Symbol & ISO Code */}
      <div className="relative z-10 flex items-baseline gap-0.5 leading-none">
        <span className={`${compact ? 'text-[10px]' : 'text-[12px]'} font-semibold font-serif`}>
          {spec.symbol}
        </span>
        <span
          className={`${
            compact ? 'text-[7px]' : 'text-[8px]'
          } font-mono font-bold tracking-tight uppercase opacity-85`}
        >
          {spec.code}
        </span>
      </div>

      {/* Right micro seal */}
      <div
        className="relative z-10 w-[4px] h-[4px] rounded-full border border-current opacity-40 shrink-0"
        aria-hidden="true"
      />
    </div>
  );
};

export const CurrencyFlightTransferVisual: React.FC<CurrencyFlightTransferVisualProps> = ({
  senderName,
  senderAccountLabel,
  senderMask,
  senderCurrency = 'USD',
  receiverName,
  receiverBank,
  receiverMask,
  receiverCurrency = 'USD',
  amount,
  receiveAmount,
  exchangeRate,
  rail = 'Cleared Settlement Rail',
  status = 'sending',
  variant = 'standard',
  showBalances = false,
  senderBalanceBefore,
  receiverBalanceBefore,
  multiCurrencyStream = true,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();

  const srcCode = (senderCurrency || 'USD').toUpperCase();
  const dstCode = (receiverCurrency || srcCode).toUpperCase();
  const isCrossCurrency = srcCode !== dstCode;
  const computedReceive =
    receiveAmount !== undefined
      ? receiveAmount
      : exchangeRate !== undefined
        ? amount * exchangeRate
        : amount;

  const flightNotes = useMemo(() => {
    const srcSpec = getCurrencySpec(srcCode);
    const dstSpec = getCurrencySpec(dstCode);

    if (!multiCurrencyStream) {
      return [srcSpec, dstSpec, srcSpec, dstSpec];
    }

    const others = DEFAULT_STREAM_ORDER.filter((c) => c !== srcCode && c !== dstCode).slice(
      0,
      variant === 'compact' ? 2 : 3
    );

    const sequence = [
      srcSpec,
      ...others.map((c) => getCurrencySpec(c)),
      dstSpec,
    ];

    return sequence;
  }, [srcCode, dstCode, multiCurrencyStream, variant]);

  const isCompact = variant === 'compact';
  const isHero = variant === 'hero';

  const containerPadding = isCompact ? 'p-3.5 sm:p-4' : isHero ? 'p-5 sm:p-6' : 'p-4 sm:p-5';
  const stageHeight = isCompact ? 'h-[78px]' : isHero ? 'h-[112px]' : 'h-[94px]';

  const statusLabel =
    status === 'completed'
      ? 'Funds Settled'
      : status === 'pending_review'
        ? 'Custody Verification Hold'
        : status === 'preview'
          ? 'Settlement Corridor Ready'
          : 'Currency In Transit';

  const senderBalanceAfter =
    senderBalanceBefore !== undefined ? Math.max(0, senderBalanceBefore - amount) : undefined;
  const receiverBalanceAfter =
    receiverBalanceBefore !== undefined ? receiverBalanceBefore + computedReceive : undefined;

  return (
    <div
      className={`rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/90 dark:bg-slate-900/90 text-slate-900 dark:text-white ${containerPadding} ${className}`}
    >
      {/* Top corridor metadata line */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200/80 dark:border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {rail}
          </span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
            •
          </span>
          <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200 truncate">
            {statusLabel}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
          <span>{srcCode}</span>
          <ArrowRight className="w-3 h-3 text-slate-400 dark:text-slate-500" />
          <span>{dstCode}</span>
          {isCrossCurrency && exchangeRate ? (
            <span className="ml-1 text-[10px] text-slate-500 dark:text-slate-400">
              @ {exchangeRate.toFixed(4)}
            </span>
          ) : null}
        </div>
      </div>

      {/* Main horizontal flight corridor */}
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(110px,1.25fr)_minmax(0,1fr)] items-center gap-2 sm:gap-4">
        {/* SENDER NODE */}
        <div className="min-w-0 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/70 p-2.5 sm:p-3">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              From
            </span>
            <span className="text-[10px] font-mono font-semibold text-slate-700 dark:text-slate-300">
              {srcCode}
            </span>
          </div>
          <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
            {senderName}
          </p>
          {(senderAccountLabel || senderMask) && (
            <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 font-mono">
              {senderAccountLabel ? `${senderAccountLabel}` : ''}
              {senderAccountLabel && senderMask ? ' • ' : ''}
              {senderMask || ''}
            </p>
          )}
          <div className="mt-2 pt-1.5 border-t border-slate-100 dark:border-white/5 flex items-baseline justify-between gap-1">
            <span className="text-[10px] text-slate-500 dark:text-slate-400">Debit</span>
            <span className="text-xs sm:text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
              -{formatCompactMoney(amount, srcCode)}
            </span>
          </div>
          {showBalances && senderBalanceBefore !== undefined && senderBalanceAfter !== undefined && (
            <div className="mt-1 flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
              <span>Bal</span>
              <span>
                {status === 'completed'
                  ? formatCompactMoney(senderBalanceAfter, srcCode)
                  : formatCompactMoney(senderBalanceBefore, srcCode)}
              </span>
            </div>
          )}
        </div>

        {/* CENTER FLIGHT STAGE */}
        <div className={`relative w-full ${stageHeight} flex items-center justify-center overflow-hidden`}>
          {/* Architectural curved clearing track */}
          <svg
            viewBox="0 0 240 96"
            className="w-full h-full overflow-visible"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {/* Subtle baseline horizon */}
            <line
              x1="6"
              y1="72"
              x2="234"
              y2="72"
              className="stroke-slate-200 dark:stroke-white/10"
              strokeWidth="1"
            />
            {/* Shallow flight arc */}
            <path
              d="M 8 62 Q 120 8 232 62"
              fill="none"
              className={
                status === 'completed'
                  ? 'stroke-emerald-600/60 dark:stroke-emerald-400/60'
                  : status === 'pending_review'
                    ? 'stroke-amber-600/60 dark:stroke-amber-400/60'
                    : 'stroke-slate-400/70 dark:stroke-slate-500/70'
              }
              strokeWidth="1.25"
              strokeDasharray={status === 'completed' ? 'none' : '4 4'}
            />
            {/* Departure & Arrival anchor ticks */}
            <circle
              cx="8"
              cy="62"
              r="2.5"
              className="fill-slate-400 dark:fill-slate-500"
            />
            <circle
              cx="232"
              cy="62"
              r="2.5"
              className={
                status === 'completed'
                  ? 'fill-emerald-600 dark:fill-emerald-400'
                  : 'fill-slate-400 dark:fill-slate-500'
              }
            />
          </svg>

          {/* Flying Banknote Notes */}
          {status === 'completed' ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="flex items-center -space-x-3 mb-1.5">
                <div className="-rotate-6 opacity-80">
                  <BanknoteMicroCard spec={getCurrencySpec(srcCode)} compact={isCompact} />
                </div>
                <div className="rotate-3 z-10">
                  <BanknoteMicroCard spec={getCurrencySpec(dstCode)} compact={isCompact} isPrimary />
                </div>
              </div>
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/70 text-[10px] font-medium text-emerald-800 dark:text-emerald-300">
                <Check className="w-3 h-3" />
                <span>Delivered</span>
              </div>
            </div>
          ) : status === 'pending_review' ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="flex items-center -space-x-3 mb-1.5">
                <div className="-rotate-3">
                  <BanknoteMicroCard spec={getCurrencySpec(srcCode)} compact={isCompact} isPrimary />
                </div>
                {isCrossCurrency && (
                  <div className="rotate-3">
                    <BanknoteMicroCard spec={getCurrencySpec(dstCode)} compact={isCompact} />
                  </div>
                )}
              </div>
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/70 text-[10px] font-medium text-amber-800 dark:text-amber-300">
                <Clock className="w-3 h-3" />
                <span>Review</span>
              </div>
            </div>
          ) : prefersReducedMotion ? (
            <div className="absolute inset-0 flex items-center justify-center gap-1.5">
              {flightNotes.slice(0, 3).map((spec, idx) => (
                <div
                  key={`${spec.code}-${idx}`}
                  className={idx === 1 ? '-translate-y-2' : 'opacity-85'}
                >
                  <BanknoteMicroCard
                    spec={spec}
                    compact={isCompact}
                    isPrimary={idx === 0 || idx === 2}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="absolute inset-0 pointer-events-none">
              {flightNotes.map((spec, idx) => {
                const count = flightNotes.length;
                const duration = status === 'preview' ? 4.4 : 2.5;
                const delay = (idx / count) * duration;
                const isEndpointCurrency = spec.code === srcCode || spec.code === dstCode;

                return (
                  <motion.div
                    key={`${spec.code}-${idx}`}
                    className="absolute left-1/2 top-1/2 -ml-[26px] -mt-[14px]"
                    initial={{
                      x: isCompact ? -58 : -84,
                      y: 12,
                      rotate: -9,
                      scale: 0.86,
                      opacity: 0,
                    }}
                    animate={{
                      x: isCompact ? [-58, -28, 0, 28, 58] : [-86, -42, 0, 42, 86],
                      y: [14, -12, -20, -10, 14],
                      rotate: [-9, -4, 0, 4, 8],
                      scale: [0.85, 0.96, 1.03, 0.96, 0.86],
                      opacity: [0, 0.95, 1, 0.95, 0],
                    }}
                    transition={{
                      duration,
                      repeat: Infinity,
                      ease: 'linear',
                      delay,
                      times: [0, 0.24, 0.5, 0.76, 1],
                    }}
                  >
                    <BanknoteMicroCard
                      spec={spec}
                      compact={isCompact}
                      isPrimary={isEndpointCurrency}
                    />
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Subtle center bottom currency legend when multi-currency stream is active */}
          {(status === 'sending' || status === 'preview') && (
            <div className="absolute bottom-0.5 inset-x-0 flex items-center justify-center gap-1 text-[9px] font-mono tracking-wider text-slate-400 dark:text-slate-500">
              {flightNotes.map((n, i) => (
                <React.Fragment key={`${n.code}-tag-${i}`}>
                  <span
                    className={
                      n.code === srcCode || n.code === dstCode
                        ? 'text-slate-700 dark:text-slate-300 font-semibold'
                        : ''
                    }
                  >
                    {n.code}
                  </span>
                  {i < flightNotes.length - 1 && <span aria-hidden="true">·</span>}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>

        {/* RECEIVER NODE */}
        <div className="min-w-0 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/70 p-2.5 sm:p-3 text-right">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[10px] font-mono font-semibold text-slate-700 dark:text-slate-300">
              {dstCode}
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              To
            </span>
          </div>
          <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
            {receiverName}
          </p>
          {(receiverBank || receiverMask) && (
            <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 inline-flex items-center justify-end gap-1 max-w-full">
              <Building2 className="w-2.5 h-2.5 shrink-0 opacity-70" />
              <span className="truncate">
                {receiverBank || ''}
                {receiverBank && receiverMask ? ' • ' : ''}
                {receiverMask || ''}
              </span>
            </p>
          )}
          <div className="mt-2 pt-1.5 border-t border-slate-100 dark:border-white/5 flex items-baseline justify-between gap-1">
            <span className="text-[10px] text-slate-500 dark:text-slate-400">Credit</span>
            <span className="text-xs sm:text-sm font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
              +{formatCompactMoney(computedReceive, dstCode)}
            </span>
          </div>
          {showBalances &&
            receiverBalanceBefore !== undefined &&
            receiverBalanceAfter !== undefined && (
              <div className="mt-1 flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                <span>Bal</span>
                <span>
                  {status === 'completed'
                    ? formatCompactMoney(receiverBalanceAfter, dstCode)
                    : formatCompactMoney(receiverBalanceBefore, dstCode)}
                </span>
              </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default CurrencyFlightTransferVisual;
