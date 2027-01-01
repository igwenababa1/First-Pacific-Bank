import React from 'react';
import {
  OFFICIAL_BANKING_MEDIA,
  OfficialBankingMediaKey,
} from './bankingImageAssets';
import { VerifiedSealSvg } from './VerifiedSeal';

export interface OfficialAssetBadgeProps {
  assetKey: OfficialBankingMediaKey;
  /**
   * 'paper': blends white backgrounds seamlessly onto white/cream documents & receipts
   * 'light': crisp clean frame for light UI surfaces
   * 'dark': subtle enameled white backing on dark backgrounds so seals read crisply
   * 'raw': edge-to-edge cropped frame without white backing pad
   */
  surface?: 'paper' | 'light' | 'dark' | 'raw';
  sizeClass?: string;
  className?: string;
  alt?: string;
  title?: string;
  showCaption?: boolean;
  caption?: string;
}

export const OfficialAssetBadge: React.FC<OfficialAssetBadgeProps> = ({
  assetKey,
  surface = 'light',
  sizeClass = 'w-14 h-14',
  className = '',
  alt,
  title,
  showCaption = false,
  caption,
}) => {
  const asset = OFFICIAL_BANKING_MEDIA[assetKey];
  if (!asset) return null;

  const isParchmentCrop = asset.framing === 'stamp-parchment-crop';
  const isHandshakeCrop = asset.framing === 'handshake-crop';
  const isVerifiedBlue = asset.framing === 'verified-blue';
  const isStampInk = asset.framing === 'stamp-ink';
  const isPhotoCover = asset.framing === 'photo-cover';

  // Inner image styling enforces clean UI artifact cropping and contrast blending
  let imgClass = 'w-full h-full object-contain select-none';
  if (isParchmentCrop) {
    // Crops out top-left '<' arrow & bottom-right zoom icon completely
    imgClass = 'w-full h-full object-cover object-[52%_62%] scale-[1.26] select-none';
  } else if (isHandshakeCrop) {
    // Masks outer checkerboard edge completely inside circular container
    imgClass = 'w-full h-full object-cover object-center scale-[1.28] mix-blend-multiply select-none';
  } else if (isVerifiedBlue) {
    // Tightly crops outer white JPEG margin so the crisp scalloped blue verified seal fills the frame
    imgClass = 'w-full h-full object-cover object-center scale-[1.34] saturate-[1.15] contrast-[1.06] select-none';
  } else if (isPhotoCover) {
    imgClass = 'w-full h-full object-cover object-center select-none';
  } else if (surface === 'paper' || isStampInk) {
    imgClass = 'w-full h-full object-contain mix-blend-multiply select-none';
  }

  // Container framing rules by asset category and surface
  let wrapperClass = `relative overflow-hidden shrink-0 inline-flex items-center justify-center ${sizeClass}`;

  if (isVerifiedBlue) {
    return (
      <div className={`inline-flex flex-col items-center gap-1 ${className}`}>
        <div
          className={`relative shrink-0 inline-flex items-center justify-center ${sizeClass}`}
          title={title || asset.label}
        >
          <VerifiedSealSvg state="verified" sizeClass="w-full h-full" title={title || asset.label} />
        </div>
        {showCaption && (
          <span className="text-[10px] font-semibold tracking-tight text-slate-600 dark:text-slate-300 text-center leading-tight">
            {caption || asset.label}
          </span>
        )}
      </div>
    );
  } else if (isHandshakeCrop) {
    wrapperClass += ' rounded-full bg-gradient-to-br from-sky-50 via-white to-indigo-100 ring-1 ring-slate-200/80 dark:ring-white/25 shadow-sm';
  } else if (isParchmentCrop || isPhotoCover) {
    wrapperClass += ' rounded-xl ring-1 ring-black/10 dark:ring-white/15 shadow-sm bg-slate-900';
  } else if (asset.framing === 'badge-card') {
    wrapperClass +=
      surface === 'paper'
        ? ' rounded-lg bg-transparent'
        : surface === 'dark'
        ? ' rounded-xl bg-white/95 p-1 ring-1 ring-white/25 shadow-md'
        : ' rounded-xl bg-white p-1 ring-1 ring-slate-200 shadow-sm';
  } else if (surface === 'paper') {
    wrapperClass += isStampInk ? ' rounded-lg' : ' rounded-full';
  } else if (surface === 'dark') {
    wrapperClass += ' rounded-full bg-white/95 p-1 ring-1 ring-white/25 shadow-md';
  } else if (surface === 'light') {
    wrapperClass += isStampInk
      ? ' rounded-lg bg-white/90 p-0.5 ring-1 ring-slate-200/70'
      : ' rounded-full bg-white p-0.5 ring-1 ring-slate-200/80 shadow-sm';
  }

  return (
    <div className={`inline-flex flex-col items-center gap-1 ${className}`}>
      <div className={wrapperClass} title={title || asset.label}>
        <img
          src={asset.path}
          alt={alt || asset.alt}
          referrerPolicy="no-referrer"
          loading={isVerifiedBlue ? 'eager' : 'lazy'}
          decoding={isVerifiedBlue ? 'sync' : 'async'}
          className={imgClass}
        />
      </div>
      {showCaption && (
        <span className="text-[10px] font-semibold tracking-tight text-slate-600 dark:text-slate-300 text-center leading-tight">
          {caption || asset.label}
        </span>
      )}
    </div>
  );
};

export default OfficialAssetBadge;
