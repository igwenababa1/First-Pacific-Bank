import React, { useId } from 'react';
import { BANK_IDENTITY } from '../config/bankIdentity';

/**
 * Engraved Heritage Bank Seal
 * Minimalist concentric-ring institutional seal styled after private-bank
 * embossed paper seals — crisp at any scale on white stationery or dark previews.
 */
export const OfficialGoldNotarySeal: React.FC<{
  size?: number;
  className?: string;
  title?: string;
  subtitle?: string;
  variant?: 'brass' | 'navy' | 'embossed';
}> = ({
  size = 112,
  className = '',
  title = 'FIRST PACIFIC BANK, N.A.',
  subtitle = 'CERTIFIED RECORD',
  variant = 'brass',
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const topArcId = `fpb_top_${uid}`;
  const bottomArcId = `fpb_bot_${uid}`;
  const gradId = `fpb_ring_${uid}`;

  const strokePrimary =
    variant === 'navy' ? '#0B1F3A' : variant === 'embossed' ? '#6B7280' : '#8C6E32';
  const strokeSecondary =
    variant === 'navy' ? '#1E3A5F' : variant === 'embossed' ? '#9CA3AF' : '#B89B5E';
  const centerFill =
    variant === 'navy' ? '#F8FAFC' : variant === 'embossed' ? '#F9FAFB' : '#FCFBF7';

  return (
    <div
      className={`relative select-none shrink-0 ${className}`}
      style={{ width: size, height: size }}
      title={`${BANK_IDENTITY.legalName} — Official Institutional Seal`}
      aria-label={`${BANK_IDENTITY.legalName} Official Seal`}
    >
      <svg viewBox="0 0 200 200" width={size} height={size} className="w-full h-full">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={strokeSecondary} />
            <stop offset="50%" stopColor={strokePrimary} />
            <stop offset="100%" stopColor={strokeSecondary} />
          </linearGradient>
          <path id={topArcId} d="M 30,100 A 70,70 0 1,1 170,100" fill="none" />
          <path id={bottomArcId} d="M 170,100 A 70,70 0 0,1 30,100" fill="none" />
        </defs>

        {/* Crisp Paper Disc */}
        <circle cx="100" cy="100" r="94" fill={centerFill} stroke={`url(#${gradId})`} strokeWidth="2.4" />
        {/* Hairline Outer Ring */}
        <circle cx="100" cy="100" r="88" fill="none" stroke={strokePrimary} strokeWidth="0.8" />
        {/* Engraved Fine Rope / Dotted Ring */}
        <circle
          cx="100"
          cy="100"
          r="83.5"
          fill="none"
          stroke={strokeSecondary}
          strokeWidth="1"
          strokeDasharray="1.5 3.2"
        />
        {/* Inner Text Track Border */}
        <circle cx="100" cy="100" r="59" fill="none" stroke={strokePrimary} strokeWidth="1.2" />
        <circle cx="100" cy="100" r="55" fill="none" stroke={strokeSecondary} strokeWidth="0.5" />

        {/* Outer Curved Institutional Legend */}
        <text
          fill={strokePrimary}
          fontSize="9.2"
          fontWeight="600"
          fontFamily="Georgia, 'Times New Roman', serif"
          letterSpacing="2.2"
        >
          <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
            {title}
          </textPath>
        </text>

        <text
          fill={strokePrimary}
          fontSize="7.4"
          fontWeight="600"
          fontFamily="Georgia, 'Times New Roman', serif"
          letterSpacing="1.8"
        >
          <textPath href={`#${bottomArcId}`} startOffset="50%" textAnchor="middle">
            {`${BANK_IDENTITY.charterNumber} · MEMBER FDIC`}
          </textPath>
        </text>

        {/* Central Engraved Emblem & Wordmark */}
        <g textAnchor="middle">
          <line x1="68" y1="81" x2="132" y2="81" stroke={strokeSecondary} strokeWidth="0.6" />
          <text
            x="100"
            y="76"
            fill={strokePrimary}
            fontSize="6.8"
            fontWeight="600"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            letterSpacing="2"
          >
            OFFICIAL
          </text>
          <text
            x="100"
            y="107"
            fill={BANK_IDENTITY.palette.navy}
            fontSize="26"
            fontWeight="700"
            fontFamily="Georgia, 'Times New Roman', serif"
            letterSpacing="3"
          >
            {BANK_IDENTITY.monogram}
          </text>
          <line x1="68" y1="115" x2="132" y2="115" stroke={strokeSecondary} strokeWidth="0.6" />
          <text
            x="100"
            y="128"
            fill={strokePrimary}
            fontSize="6.4"
            fontWeight="600"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            letterSpacing="1.6"
          >
            {subtitle}
          </text>
        </g>
      </svg>
    </div>
  );
};

/**
 * Refined Institutional Clearing & Settlement Stamp
 * Archival flat ink impression styled like authentic Fedwire / ACH confirmations.
 */
export const OfficialClearingStamp: React.FC<{
  refNumber?: string;
  isCredit?: boolean;
  date?: string;
  className?: string;
}> = ({
  refNumber = 'FPB-RTGS-SETTLED',
  isCredit = true,
  date,
  className = '',
}) => {
  const displayDate = date || new Date().toISOString().split('T')[0];
  return (
    <div
      className={`inline-block border border-[#1B3B6F]/70 bg-[#F4F7FB] text-[#0B1F3A] p-2 rounded select-none font-mono text-left ${className}`}
      style={{ transform: 'rotate(-0.8deg)' }}
      title={`${BANK_IDENTITY.legalName} — Settlement Confirmation Stamp`}
    >
      <div className="border border-[#1B3B6F]/35 px-3 py-2 rounded-[2px] min-w-[210px]">
        <div className="flex items-center justify-between gap-4 border-b border-[#1B3B6F]/25 pb-1 mb-1.5">
          <span className="text-[9px] font-bold tracking-[0.16em] uppercase text-[#1B3B6F]">
            Fedwire · ACH Clearing
          </span>
          <span className="text-[9px] font-semibold text-[#065F46] tracking-wider uppercase">
            {isCredit ? 'Credited' : 'Settled'}
          </span>
        </div>

        <div className="space-y-0.5 text-[9.5px] leading-snug text-[#1E293B]">
          <div className="flex justify-between gap-4">
            <span className="text-[#64748B]">ABA RTN</span>
            <span className="font-semibold tabular-nums">{BANK_IDENTITY.routingNumber}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#64748B]">REF</span>
            <span className="font-semibold tabular-nums truncate max-w-[140px]">{refNumber}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#64748B]">VALUE DATE</span>
            <span className="font-semibold tabular-nums">{displayDate}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Official Institutional Bank Letterhead
 * Consistent serif wordmark, hairline brass accent rule, charter & routing metadata.
 */
export const OfficialBankLetterhead: React.FC<{
  className?: string;
  documentTitle?: string;
  referenceNumber?: string;
  issuedDate?: string;
}> = ({ className = '', documentTitle, referenceNumber, issuedDate }) => {
  return (
    <div className={`border-b-2 border-[#0B1F3A] pb-4 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-[#0B1F3A] text-white flex items-center justify-center font-serif font-bold text-xs tracking-wider border border-[#9A7B3E]/60 shrink-0">
              {BANK_IDENTITY.monogram}
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-[#0B1F3A] font-serif leading-tight">
                {BANK_IDENTITY.legalName}
              </h2>
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#9A7B3E] font-medium">
                {BANK_IDENTITY.division}
              </p>
            </div>
          </div>
          <p className="text-[11px] text-[#4B5563] pt-1">
            {BANK_IDENTITY.headquarters} · {BANK_IDENTITY.phone}
          </p>
          <p className="text-[10px] font-mono text-[#6B7280] tracking-wide">
            {BANK_IDENTITY.charterNumber} · {BANK_IDENTITY.fdicCertificate} · ABA {BANK_IDENTITY.routingNumber} · SWIFT {BANK_IDENTITY.swiftBic}
          </p>
        </div>

        <div className="text-left sm:text-right shrink-0 space-y-0.5">
          {documentTitle && (
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0B1F3A]">
              {documentTitle}
            </p>
          )}
          {referenceNumber && (
            <p className="text-[11px] font-mono text-[#374151] tabular-nums">{referenceNumber}</p>
          )}
          {issuedDate && (
            <p className="text-[11px] text-[#6B7280]">Issued {issuedDate}</p>
          )}
          {!documentTitle && !referenceNumber && (
            <>
              <span className="inline-block px-2 py-0.5 rounded-[3px] border border-[#D8DEE6] bg-[#F8F9FB] text-[#0B1F3A] text-[10px] font-mono font-medium">
                SWIFT: {BANK_IDENTITY.swiftBic}
              </span>
              <p className="text-[10px] text-[#6B7280] font-mono mt-1">Member FDIC · Equal Housing Lender</p>
            </>
          )}
        </div>
      </div>
      <div className="h-[1px] w-full bg-[#9A7B3E]/45 mt-3 -mb-3" />
    </div>
  );
};

/**
 * Executive Authorized Signatory Block for Letters, Certificates & Confirmations
 */
export const OfficialSignatureBlock: React.FC<{
  name: string;
  title: string;
  division?: string;
  date?: string;
  className?: string;
}> = ({ name, title, division, date, className = '' }) => (
  <div className={`min-w-[190px] ${className}`}>
    <div className="h-10 flex items-end pb-1">
      <span
        className="text-2xl text-[#0B1F3A]/90 leading-none select-none"
        style={{ fontFamily: 'Georgia, "Times New Roman", serif', fontStyle: 'italic' }}
      >
        {name}
      </span>
    </div>
    <div className="border-t border-[#9CA3AF] pt-1.5">
      <p className="text-xs font-semibold text-[#111827] leading-tight">{name}</p>
      <p className="text-[11px] text-[#4B5563] leading-snug">{title}</p>
      {division && <p className="text-[10px] text-[#6B7280] leading-snug">{division}</p>}
      {date && <p className="text-[10px] font-mono text-[#6B7280] mt-0.5">Date: {date}</p>}
    </div>
  </div>
);
