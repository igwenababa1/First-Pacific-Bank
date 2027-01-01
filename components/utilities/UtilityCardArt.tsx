import React, { useState } from 'react';
import { Droplets, Flame, Recycle, Smartphone, Wifi, Zap } from 'lucide-react';
import {
  UtilityCategoryId,
  UtilityProvider,
  getProviderLogoUrl,
  getUtilityCategory,
} from './UtilityCatalog';

interface UtilityCardArtProps {
  categoryId: UtilityCategoryId;
  provider?: UtilityProvider;
  providerLabel?: string;
  locationLabel?: string;
  amountLabel?: string;
  className?: string;
}

const CARD_STYLES: Record<
  UtilityCategoryId,
  {
    bg: string;
    accent: string;
    gridStroke: string;
    Icon: React.FC<{ className?: string }>;
  }
> = {
  electricity: {
    bg: 'bg-[linear-gradient(145deg,#181a1f_0%,#262932_52%,#3a3017_100%)] text-white',
    accent: 'text-[#f2c96b]',
    gridStroke: 'rgba(242,201,107,0.12)',
    Icon: Zap,
  },
  water: {
    bg: 'bg-[linear-gradient(145deg,#0f2230_0%,#153b52_55%,#0e4f63_100%)] text-white',
    accent: 'text-[#8ad8f5]',
    gridStroke: 'rgba(138,216,245,0.14)',
    Icon: Droplets,
  },
  gas: {
    bg: 'bg-[linear-gradient(145deg,#1e1817_0%,#3a231c_55%,#4f2a1c_100%)] text-white',
    accent: 'text-[#f6b189]',
    gridStroke: 'rgba(246,177,137,0.14)',
    Icon: Flame,
  },
  internet: {
    bg: 'bg-[linear-gradient(145deg,#111827_0%,#1f293d_58%,#223254_100%)] text-white',
    accent: 'text-[#b5ccf6]',
    gridStroke: 'rgba(181,204,246,0.12)',
    Icon: Wifi,
  },
  mobile: {
    bg: 'bg-[linear-gradient(145deg,#17171b_0%,#272830_60%,#363845_100%)] text-white',
    accent: 'text-[#d4dae8]',
    gridStroke: 'rgba(212,218,232,0.12)',
    Icon: Smartphone,
  },
  waste: {
    bg: 'bg-[linear-gradient(145deg,#13211b_0%,#1c362c_58%,#214437_100%)] text-white',
    accent: 'text-[#9fd7be]',
    gridStroke: 'rgba(159,215,190,0.14)',
    Icon: Recycle,
  },
};

/**
 * Renders the authentic official corporate logo on a clean high-contrast white stage,
 * with graceful fallback to a crisp architectural monogram/icon if no image is available.
 */
export const UtilityBrandLogo: React.FC<{
  provider?: UtilityProvider;
  categoryId: UtilityCategoryId;
  size?: 'sm' | 'md' | 'banner';
}> = ({ provider, categoryId, size = 'md' }) => {
  const [failed, setFailed] = useState(false);
  const style = CARD_STYLES[categoryId];
  const Icon = style.Icon;
  const logoUrl = getProviderLogoUrl(provider);

  if (logoUrl && !failed) {
    if (size === 'banner') {
      return (
        <div className="w-full h-full flex items-center justify-center p-2">
          <img
            src={logoUrl}
            alt={provider?.name || 'Utility provider'}
            onError={() => setFailed(true)}
            loading="lazy"
            className="max-h-[42px] max-w-[82%] w-auto h-auto object-contain"
          />
        </div>
      );
    }

    const boxClass = size === 'sm' ? 'w-9 h-9 p-1' : 'w-12 h-9 px-1.5 py-1';
    return (
      <div
        className={`${boxClass} rounded-lg bg-white border border-slate-200/80 flex items-center justify-center shrink-0 overflow-hidden shadow-xs`}
      >
        <img
          src={logoUrl}
          alt={provider?.name || 'Utility provider'}
          onError={() => setFailed(true)}
          loading="lazy"
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  const dim = size === 'banner' ? 'px-3 py-1.5 text-sm' : size === 'sm' ? 'w-9 h-9 text-[10px]' : 'w-10 h-10 text-[11px]';
  if (provider?.brandMark) {
    return (
      <div
        className={`${dim} rounded-lg flex items-center justify-center shrink-0 font-bold tracking-tight text-white shadow-xs`}
        style={{ background: provider.brandBg }}
        aria-hidden="true"
      >
        {provider.brandMark.slice(0, 4)}
      </div>
    );
  }

  return (
    <div
      className={`${dim} rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <Icon className={`w-4 h-4 ${style.accent}`} />
    </div>
  );
};

export const UtilityCardArt: React.FC<UtilityCardArtProps> = ({
  categoryId,
  provider,
  providerLabel,
  locationLabel,
  amountLabel,
  className = '',
}) => {
  const category = getUtilityCategory(categoryId);
  const style = CARD_STYLES[categoryId];
  const displayAmount = amountLabel || `$${provider?.defaultAmount ?? category.defaultAmount}`;

  return (
    <div
      className={`relative w-full h-full rounded-xl overflow-hidden select-none p-4 flex flex-col justify-between text-white ${
        provider ? '' : style.bg
      } ${className}`}
      style={provider ? { background: provider.brandBg } : undefined}
    >
      {/* Subtle architectural line pattern */}
      <svg
        viewBox="0 0 280 180"
        className="pointer-events-none absolute inset-0 w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M-20 135 C 60 85, 160 165, 300 72"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="1.2"
        />
        <circle cx="238" cy="40" r="64" stroke="rgba(255,255,255,0.09)" strokeWidth="0.9" />
      </svg>

      {/* Top Row: Official logo on crisp white plate + Amount */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="h-10 min-w-[78px] max-w-[138px] px-2.5 rounded-lg bg-white shadow-sm flex items-center justify-center overflow-hidden">
          {getProviderLogoUrl(provider) ? (
            <img
              src={getProviderLogoUrl(provider)}
              alt={provider?.name || category.name}
              className="max-h-[26px] max-w-full w-auto h-auto object-contain"
            />
          ) : (
            <span className="text-xs font-bold text-slate-900 truncate">
              {provider?.shortName || provider?.brandMark || category.shortName}
            </span>
          )}
        </div>
        <span className="text-sm font-mono font-semibold tabular-nums text-white shrink-0">
          {displayAmount}
        </span>
      </div>

      {/* Center Minimal Title */}
      <div className="relative z-10">
        <p className="text-lg font-semibold tracking-tight text-white leading-tight truncate">
          {providerLabel || provider?.name || category.name}
        </p>
        <p className="text-[11px] mt-0.5 truncate text-white/80">
          {locationLabel ||
            (provider
              ? provider.national
                ? 'United States · Nationwide'
                : `${provider.city}, ${provider.state}`
              : category.subtitle)}
        </p>
      </div>

      {/* Bottom Footer */}
      <div className="relative z-10 flex items-center justify-between pt-2 border-t border-white/15 text-[10px] text-white/80">
        <span>{provider?.typicalCycle || 'Direct bill pay'}</span>
        <span className="font-medium text-white">$0 fee</span>
      </div>
    </div>
  );
};

/**
 * Realistic modern-bank biller gallery card featuring the real official company logo
 * displayed cleanly on a high-contrast white stage.
 */
export const UtilityGalleryTile: React.FC<{
  provider: UtilityProvider;
  amountLabel: string;
  onClick: () => void;
}> = ({ provider, amountLabel, onClick }) => {
  const category = getUtilityCategory(provider.category);
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative w-full h-full min-h-[112px] rounded-xl overflow-hidden flex flex-col justify-between text-left border border-slate-200 dark:border-slate-700/80 hover:border-slate-400 dark:hover:border-slate-500 bg-white dark:bg-[#131924] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 shadow-xs hover:shadow-md transition-all"
      aria-label={`Pay ${provider.name}`}
    >
      {/* Clean white authentic brand stage so official logos are sharp in light & dark mode */}
      <div className="relative w-full h-[64px] bg-white flex items-center justify-center border-b border-slate-100 dark:border-slate-200/80 overflow-hidden px-3">
        <div
          className="absolute inset-x-0 top-0 h-[3px]"
          style={{ background: provider.brandBg }}
          aria-hidden="true"
        />
        <UtilityBrandLogo provider={provider} categoryId={provider.category} size="banner" />
      </div>

      {/* Minimalist details bar */}
      <div className="w-full px-3 py-2 flex items-center justify-between gap-2 bg-white dark:bg-[#131924]">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold tracking-tight leading-tight text-slate-900 dark:text-white truncate">
            {provider.shortName || provider.name}
          </p>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
            {category.shortName} · {provider.national ? 'Nationwide' : provider.state}
          </p>
        </div>
        <span className="text-[11px] font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
          {amountLabel}
        </span>
      </div>
    </button>
  );
};
