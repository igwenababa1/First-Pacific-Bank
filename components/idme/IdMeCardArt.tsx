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

const CARD_STYLES: Record<
  IdMeProgramId,
  {
    bg: string;
    accent: string;
    subText: string;
    lineStroke: string;
    Icon: React.FC<{ className?: string }>;
  }
> = {
  government: {
    bg: 'bg-[linear-gradient(145deg,#0d1b2a_0%,#152b3f_54%,#123b38_100%)] text-white',
    accent: 'text-[#6ee7b7]',
    subText: 'text-white/70',
    lineStroke: 'rgba(110,231,183,0.14)',
    Icon: Landmark,
  },
  identity: {
    bg: 'bg-[linear-gradient(145deg,#0b1f1a_0%,#12382f_55%,#0e4f41_100%)] text-white',
    accent: 'text-[#86efac]',
    subText: 'text-white/70',
    lineStroke: 'rgba(134,239,172,0.16)',
    Icon: ShieldCheck,
  },
  military: {
    bg: 'bg-[linear-gradient(145deg,#181c20_0%,#26302b_56%,#2d3d33_100%)] text-white',
    accent: 'text-[#d4d8b8]',
    subText: 'text-white/70',
    lineStroke: 'rgba(212,216,184,0.14)',
    Icon: BadgeCheck,
  },
  healthcare: {
    bg: 'bg-[linear-gradient(145deg,#0f2027_0%,#163847_56%,#134d5e_100%)] text-white',
    accent: 'text-[#7dd3fc]',
    subText: 'text-white/70',
    lineStroke: 'rgba(125,211,252,0.14)',
    Icon: Stethoscope,
  },
  responder: {
    bg: 'bg-[linear-gradient(145deg,#1c191a_0%,#342024_55%,#442529_100%)] text-white',
    accent: 'text-[#fda4af]',
    subText: 'text-white/70',
    lineStroke: 'rgba(253,164,175,0.14)',
    Icon: Siren,
  },
  education: {
    bg: 'bg-[linear-gradient(145deg,#141827_0%,#1f2942_55%,#27345a_100%)] text-white',
    accent: 'text-[#a5b4fc]',
    subText: 'text-white/70',
    lineStroke: 'rgba(165,180,252,0.14)',
    Icon: GraduationCap,
  },
  discounts: {
    bg: 'bg-[linear-gradient(145deg,#171a1f_0%,#232b36_58%,#1b3a36_100%)] text-white',
    accent: 'text-[#99f6e4]',
    subText: 'text-white/70',
    lineStroke: 'rgba(153,246,228,0.14)',
    Icon: Sparkles,
  },
};

export const IdMeCardArt: React.FC<IdMeCardArtProps> = ({
  programId,
  agencyLabel,
  locationLabel,
  holderLabel,
  statusLabel,
  className = '',
}) => {
  const program = getIdMeProgram(programId);
  const style = CARD_STYLES[programId];
  const Icon = style.Icon;

  return (
    <div
      className={`relative w-full h-full rounded-xl overflow-hidden select-none p-4 flex flex-col justify-between ${style.bg} ${className}`}
    >
      {/* Subtle architectural line pattern */}
      <svg
        viewBox="0 0 280 180"
        className="pointer-events-none absolute inset-0 w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M-24 128 C 72 86, 168 168, 304 78"
          stroke={style.lineStroke}
          strokeWidth="1.2"
        />
        <path
          d="M-24 152 C 86 112, 184 182, 304 112"
          stroke={style.lineStroke}
          strokeWidth="0.9"
        />
        <circle cx="242" cy="36" r="62" stroke={style.lineStroke} strokeWidth="0.9" />
      </svg>

      {/* Top Row: ID.me Wordmark & Program Icon */}
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white/10 backdrop-blur-[2px] border border-white/15 flex items-center justify-center shrink-0">
            <Icon className={`w-4 h-4 ${style.accent}`} />
          </div>
          <div className="min-w-0 leading-none">
            <span className="text-[12px] font-bold tracking-tight text-white">
              ID<span className={style.accent}>.me</span>
            </span>
            <p className="text-[9px] tracking-[0.08em] text-white/60 mt-0.5 truncate">
              {program.tag}
            </p>
          </div>
        </div>
        <span className="text-[10px] font-medium tracking-wide text-white/85 shrink-0">
          {statusLabel || program.credentialLabel}
        </span>
      </div>

      {/* Center Minimal Title */}
      <div className="relative z-10">
        <p className="text-[17px] font-semibold tracking-tight text-white leading-tight truncate">
          {agencyLabel || program.name}
        </p>
        <p className={`text-[11px] mt-0.5 truncate ${style.subText}`}>
          {locationLabel || program.subtitle}
        </p>
      </div>

      {/* Bottom Footer */}
      <div className="relative z-10 flex items-center justify-between pt-2 border-t border-white/10 text-[10px] text-white/70">
        <span className="truncate pr-2">{holderLabel || 'In-bank filing packet'}</span>
        <span className="font-medium text-white/90 shrink-0">Encrypted ref</span>
      </div>
    </div>
  );
};
