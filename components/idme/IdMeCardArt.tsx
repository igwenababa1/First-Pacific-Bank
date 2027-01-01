import React from 'react';
import {
  BadgeCheck,
  GraduationCap,
  Landmark,
  ShieldCheck,
  Siren,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { IdMeProgramId, getIdMeProgram } from './IdMeCatalog';

interface IdMeCardArtProps {
  programId: IdMeProgramId;
  agencyLabel?: string;
  locationLabel?: string;
  holderLabel?: string;
  statusLabel?: string;
  className?: string;
}

/** Crisp official-style ID.me wordmark + signature emerald verification checkmark */
const IdMeWordmark: React.FC<{ darkText?: boolean; compact?: boolean }> = ({
  darkText = false,
  compact = false,
}) => (
  <span className="inline-flex items-center gap-1 select-none leading-none">
    <span
      className={`${compact ? 'text-[11px]' : 'text-[13px]'} font-extrabold tracking-[-0.03em] ${
        darkText ? 'text-[#0F2438]' : 'text-white'
      }`}
    >
      ID<span className="text-[#2BB673]">.me</span>
    </span>
    <svg
      viewBox="0 0 18 18"
      className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'}
      aria-hidden="true"
    >
      <circle cx="9" cy="9" r="8.5" fill="#2BB673" />
      <path
        d="M5.2 9.2 7.8 11.7 12.9 6.6"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  </span>
);

/** Crisp vector micro-QR verification stamp matching real digital wallet cards */
const MicroQrStamp: React.FC<{ lightBg?: boolean; accent?: string }> = ({
  lightBg = false,
  accent = '#0F2438',
}) => {
  const fg = lightBg ? accent : '#FFFFFF';
  const op = lightBg ? '0.82' : '0.85';
  return (
    <svg
      viewBox="0 0 28 28"
      className="w-6 h-6 shrink-0 rounded-[3px] p-[2px]"
      style={{
        backgroundColor: lightBg ? 'rgba(15,36,56,0.06)' : 'rgba(255,255,255,0.14)',
      }}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="9" height="9" rx="1.2" fill="none" stroke={fg} strokeWidth="2" opacity={op} />
      <rect x="5" y="5" width="3" height="3" fill={fg} opacity={op} />
      <rect x="17" y="2" width="9" height="9" rx="1.2" fill="none" stroke={fg} strokeWidth="2" opacity={op} />
      <rect x="20" y="5" width="3" height="3" fill={fg} opacity={op} />
      <rect x="2" y="17" width="9" height="9" rx="1.2" fill="none" stroke={fg} strokeWidth="2" opacity={op} />
      <rect x="5" y="20" width="3" height="3" fill={fg} opacity={op} />
      <rect x="15" y="15" width="3" height="3" fill={fg} opacity={op} />
      <rect x="20" y="15" width="3" height="3" fill={fg} opacity={op} />
      <rect x="23" y="19" width="3" height="3" fill={fg} opacity={op} />
      <rect x="16" y="21" width="4" height="4" fill={fg} opacity={op} />
    </svg>
  );
};

/** Subtle brushed card sheen + physical bevel rim */
const SatinCardFinish: React.FC<{ lightBg?: boolean }> = ({ lightBg = false }) => (
  <>
    <div
      className="pointer-events-none absolute inset-0"
      style={{
        background: lightBg
          ? 'linear-gradient(128deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.08) 38%, rgba(15,23,42,0.03) 68%, rgba(15,23,42,0.06) 100%)'
          : 'linear-gradient(128deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.03) 34%, transparent 60%, rgba(0,0,0,0.22) 100%)',
      }}
      aria-hidden="true"
    />
    <div
      className={`pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ${
        lightBg ? 'ring-black/10' : 'ring-white/15'
      }`}
      aria-hidden="true"
    />
  </>
);

/** Subtle security guilloche waves found on official digital credentials */
const GuillochePattern: React.FC<{ stroke: string }> = ({ stroke }) => (
  <svg
    viewBox="0 0 320 200"
    className="pointer-events-none absolute inset-0 w-full h-full"
    fill="none"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <path d="M-20 130 C 70 76, 175 178, 340 94" stroke={stroke} strokeWidth="1" />
    <path d="M-20 144 C 76 92, 182 190, 340 108" stroke={stroke} strokeWidth="0.9" />
    <path d="M-20 158 C 84 108, 188 202, 340 122" stroke={stroke} strokeWidth="0.8" />
    <circle cx="272" cy="40" r="64" stroke={stroke} strokeWidth="0.9" />
    <circle cx="272" cy="40" r="46" stroke={stroke} strokeWidth="0.7" />
  </svg>
);

export const IdMeCardArt: React.FC<IdMeCardArtProps> = ({
  programId,
  agencyLabel,
  locationLabel,
  holderLabel,
  statusLabel,
  className = '',
}) => {
  const program = getIdMeProgram(programId);
  const holder = holderLabel || 'Verified Holder';
  const badgeText = statusLabel || 'Verified';

  switch (programId) {
    // 1. Official Signature ID.me Digital Identity Wallet Card (Porcelain White + Emerald Green)
    case 'identity':
      return (
        <div
          data-keep-dark="true"
          className={`relative w-full h-full rounded-xl overflow-hidden select-none bg-[#FFFFFF] text-[#0F2438] flex flex-col ${className}`}
        >
          <div className="h-1.5 w-full bg-[linear-gradient(90deg,#2BB673_0%,#1D9B5F_60%,#0F2438_100%)] shrink-0" />
          <GuillochePattern stroke="rgba(43,182,115,0.14)" />
          <div className="relative z-10 flex-1 p-3.5 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <IdMeWordmark darkText />
                <span className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-[#475569] pl-1.5 border-l border-[#CBD5E1] truncate">
                  Identity Wallet
                </span>
              </div>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#E8F8F0] text-[#157A4A] text-[8.5px] font-bold tracking-wide shrink-0">
                <ShieldCheck className="w-2.5 h-2.5" />
                {badgeText}
              </span>
            </div>

            <div className="flex items-center gap-2.5 my-1">
              <div className="w-10 h-10 rounded-full bg-[#EEF4F8] border border-[#CBD5E1] flex items-center justify-center shrink-0">
                <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#0F2438]/65" fill="currentColor" aria-hidden="true">
                  <circle cx="12" cy="8.5" r="4" />
                  <path d="M4.5 20c0-3.9 3.4-6.5 7.5-6.5s7.5 2.6 7.5 6.5" />
                </svg>
              </div>
              <div className="min-w-0">
                <p className="text-[13.5px] font-bold tracking-tight text-[#0F2438] leading-tight truncate">
                  {agencyLabel || program.name}
                </p>
                <p className="text-[10px] text-[#64748B] truncate mt-0.5">
                  {locationLabel || program.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0] gap-2">
              <div className="min-w-0">
                <p className="text-[8px] font-semibold uppercase tracking-[0.1em] text-[#64748B]">
                  NIST 800-63-3 · IAL2
                </p>
                <p className="text-[10px] font-semibold text-[#0F2438] truncate">
                  {holder}
                </p>
              </div>
              <MicroQrStamp lightBg accent="#0F2438" />
            </div>
          </div>
          <SatinCardFinish lightBg />
        </div>
      );

    // 2. Official Government & Tax Access Card (Federal Navy + White/Gold Seal)
    case 'government':
      return (
        <div
          data-keep-dark="true"
          className={`relative w-full h-full rounded-xl overflow-hidden select-none bg-[linear-gradient(145deg,#0B2545_0%,#133A6A_62%,#0E2E52_100%)] text-white flex flex-col ${className}`}
        >
          <div className="h-1 w-full bg-[linear-gradient(90deg,#B22234_0%,#FFFFFF_50%,#2BB673_100%)] shrink-0" />
          <GuillochePattern stroke="rgba(255,255,255,0.09)" />
          <div className="relative z-10 flex-1 p-3.5 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <IdMeWordmark />
                <span className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-white/75 pl-1.5 border-l border-white/25 truncate">
                  Government
                </span>
              </div>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#2BB673]/25 text-[#86EFAC] text-[8.5px] font-bold shrink-0">
                <Landmark className="w-2.5 h-2.5" />
                {badgeText}
              </span>
            </div>

            <div className="my-1">
              <p className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-[#E5C976]">
                {program.tag}
              </p>
              <p className="text-[14.5px] font-bold tracking-tight text-white leading-tight truncate mt-0.5">
                {agencyLabel || program.name}
              </p>
              <p className="text-[10px] text-white/75 truncate mt-0.5">
                {locationLabel || program.subtitle}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/15 gap-2">
              <div className="min-w-0">
                <p className="text-[8px] uppercase tracking-[0.1em] text-white/60">
                  Authorized Access
                </p>
                <p className="text-[10px] font-semibold text-white truncate">
                  {holder}
                </p>
              </div>
              <MicroQrStamp />
            </div>
          </div>
          <SatinCardFinish />
        </div>
      );

    // 3. Official Military & Veteran Card (Matte Tactical Charcoal-Olive + Brushed Brass)
    case 'military':
      return (
        <div
          data-keep-dark="true"
          className={`relative w-full h-full rounded-xl overflow-hidden select-none bg-[linear-gradient(145deg,#1C231E_0%,#2A362C_58%,#1F2821_100%)] text-white flex flex-col ${className}`}
        >
          <div className="h-1 w-full bg-[linear-gradient(90deg,#C8A951_0%,#E7CF8A_55%,#2BB673_100%)] shrink-0" />
          <GuillochePattern stroke="rgba(200,169,81,0.14)" />
          <div className="relative z-10 flex-1 p-3.5 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <IdMeWordmark />
                <span className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-[#E7CF8A] pl-1.5 border-l border-white/25 truncate">
                  Military
                </span>
              </div>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#C8A951]/20 text-[#F2DDA0] text-[8.5px] font-bold shrink-0">
                <BadgeCheck className="w-2.5 h-2.5" />
                {badgeText}
              </span>
            </div>

            <div className="my-1">
              <p className="text-[8.5px] font-semibold uppercase tracking-[0.14em] text-[#D8C27A]">
                {program.tag}
              </p>
              <p className="text-[14.5px] font-bold tracking-tight text-white leading-tight truncate mt-0.5">
                {agencyLabel || program.name}
              </p>
              <p className="text-[10px] text-white/75 truncate mt-0.5">
                {locationLabel || program.subtitle}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/15 gap-2">
              <div className="min-w-0">
                <p className="text-[8px] uppercase tracking-[0.1em] text-white/60">
                  Service Member / Veteran
                </p>
                <p className="text-[10px] font-semibold text-white truncate">
                  {holder}
                </p>
              </div>
              <MicroQrStamp />
            </div>
          </div>
          <SatinCardFinish />
        </div>
      );

    // 4. Official Healthcare & Nurse Card (Clean Clinical Porcelain + Medical Blue)
    case 'healthcare':
      return (
        <div
          data-keep-dark="true"
          className={`relative w-full h-full rounded-xl overflow-hidden select-none bg-[#F8FCFF] text-[#0C2B42] flex flex-col ${className}`}
        >
          <div className="h-1.5 w-full bg-[linear-gradient(90deg,#0284C7_0%,#0EA5E9_62%,#2BB673_100%)] shrink-0" />
          <GuillochePattern stroke="rgba(2,132,199,0.12)" />
          <div className="relative z-10 flex-1 p-3.5 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <IdMeWordmark darkText />
                <span className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-[#0369A1] pl-1.5 border-l border-[#BAE6FD] truncate">
                  Healthcare
                </span>
              </div>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#E0F2FE] text-[#0369A1] text-[8.5px] font-bold shrink-0">
                <Stethoscope className="w-2.5 h-2.5" />
                {badgeText}
              </span>
            </div>

            <div className="my-1">
              <p className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-[#0284C7]">
                {program.tag}
              </p>
              <p className="text-[14.5px] font-bold tracking-tight text-[#0C2B42] leading-tight truncate mt-0.5">
                {agencyLabel || program.name}
              </p>
              <p className="text-[10px] text-[#475569] truncate mt-0.5">
                {locationLabel || program.subtitle}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#E0F2FE] gap-2">
              <div className="min-w-0">
                <p className="text-[8px] font-semibold uppercase tracking-[0.1em] text-[#64748B]">
                  Clinical Credential
                </p>
                <p className="text-[10px] font-semibold text-[#0C2B42] truncate">
                  {holder}
                </p>
              </div>
              <MicroQrStamp lightBg accent="#0369A1" />
            </div>
          </div>
          <SatinCardFinish lightBg />
        </div>
      );

    // 5. Official First Responder Card (Midnight Slate + Thin Blue/Red Honor Stripe)
    case 'responder':
      return (
        <div
          data-keep-dark="true"
          className={`relative w-full h-full rounded-xl overflow-hidden select-none bg-[linear-gradient(145deg,#111318_0%,#1D222B_60%,#161A22_100%)] text-white flex flex-col ${className}`}
        >
          <div className="h-1.5 w-full bg-[linear-gradient(90deg,#1D4ED8_0%,#2563EB_48%,#DC2626_52%,#B91C1C_100%)] shrink-0" />
          <GuillochePattern stroke="rgba(255,255,255,0.08)" />
          <div className="relative z-10 flex-1 p-3.5 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <IdMeWordmark />
                <span className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-white/75 pl-1.5 border-l border-white/25 truncate">
                  Responder
                </span>
              </div>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-white/10 text-[#FCA5A5] text-[8.5px] font-bold shrink-0">
                <Siren className="w-2.5 h-2.5" />
                {badgeText}
              </span>
            </div>

            <div className="my-1">
              <p className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-[#93C5FD]">
                {program.tag}
              </p>
              <p className="text-[14.5px] font-bold tracking-tight text-white leading-tight truncate mt-0.5">
                {agencyLabel || program.name}
              </p>
              <p className="text-[10px] text-white/70 truncate mt-0.5">
                {locationLabel || program.subtitle}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/15 gap-2">
              <div className="min-w-0">
                <p className="text-[8px] uppercase tracking-[0.1em] text-white/55">
                  Duty Verification
                </p>
                <p className="text-[10px] font-semibold text-white truncate">
                  {holder}
                </p>
              </div>
              <MicroQrStamp />
            </div>
          </div>
          <SatinCardFinish />
        </div>
      );

    // 6. Official Student & Educator Card (Academic Indigo + Gold Crest Accent)
    case 'education':
      return (
        <div
          data-keep-dark="true"
          className={`relative w-full h-full rounded-xl overflow-hidden select-none bg-[linear-gradient(145deg,#1B2447_0%,#263466_58%,#1D2950_100%)] text-white flex flex-col ${className}`}
        >
          <div className="h-1 w-full bg-[linear-gradient(90deg,#6366F1_0%,#93C5FD_55%,#2BB673_100%)] shrink-0" />
          <GuillochePattern stroke="rgba(165,180,252,0.14)" />
          <div className="relative z-10 flex-1 p-3.5 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <IdMeWordmark />
                <span className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-[#C7D2FE] pl-1.5 border-l border-white/25 truncate">
                  Education
                </span>
              </div>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#6366F1]/25 text-[#E0E7FF] text-[8.5px] font-bold shrink-0">
                <GraduationCap className="w-2.5 h-2.5" />
                {badgeText}
              </span>
            </div>

            <div className="my-1">
              <p className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-[#A5B4FC]">
                {program.tag}
              </p>
              <p className="text-[14.5px] font-bold tracking-tight text-white leading-tight truncate mt-0.5">
                {agencyLabel || program.name}
              </p>
              <p className="text-[10px] text-white/75 truncate mt-0.5">
                {locationLabel || program.subtitle}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/15 gap-2">
              <div className="min-w-0">
                <p className="text-[8px] uppercase tracking-[0.1em] text-white/60">
                  Student / Faculty Pass
                </p>
                <p className="text-[10px] font-semibold text-white truncate">
                  {holder}
                </p>
              </div>
              <MicroQrStamp />
            </div>
          </div>
          <SatinCardFinish />
        </div>
      );

    // 7. Official ID.me Shop / Community Benefits Card (Clean Mint-White + Vibrant Emerald)
    case 'discounts':
    default:
      return (
        <div
          data-keep-dark="true"
          className={`relative w-full h-full rounded-xl overflow-hidden select-none bg-[#F3FBF6] text-[#0F2F20] flex flex-col ${className}`}
        >
          <div className="h-1.5 w-full bg-[linear-gradient(90deg,#2BB673_0%,#10B981_65%,#047857_100%)] shrink-0" />
          <GuillochePattern stroke="rgba(43,182,115,0.16)" />
          <div className="relative z-10 flex-1 p-3.5 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <IdMeWordmark darkText />
                <span className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-[#047857] pl-1.5 border-l border-[#A7F3D0] truncate">
                  Shop &amp; Benefits
                </span>
              </div>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[8.5px] font-bold shrink-0">
                <Sparkles className="w-2.5 h-2.5" />
                {badgeText}
              </span>
            </div>

            <div className="my-1">
              <p className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-[#15803D]">
                {program.tag}
              </p>
              <p className="text-[14.5px] font-bold tracking-tight text-[#0F2F20] leading-tight truncate mt-0.5">
                {agencyLabel || program.name}
              </p>
              <p className="text-[10px] text-[#3F6250] truncate mt-0.5">
                {locationLabel || program.subtitle}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#BBF7D0] gap-2">
              <div className="min-w-0">
                <p className="text-[8px] font-semibold uppercase tracking-[0.1em] text-[#15803D]/80">
                  shop.id.me Member
                </p>
                <p className="text-[10px] font-semibold text-[#0F2F20] truncate">
                  {holder}
                </p>
              </div>
              <MicroQrStamp lightBg accent="#15803D" />
            </div>
          </div>
          <SatinCardFinish lightBg />
        </div>
      );
  }
};
