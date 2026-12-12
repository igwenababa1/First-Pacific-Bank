import React from 'react';

/**
 * Official 3D Embossed Gold Foil Bank Seal
 * Replicates the authentic physical notary and treasury seals of US National Banks.
 */
export const OfficialGoldNotarySeal: React.FC<{
  size?: number;
  className?: string;
  title?: string;
  subtitle?: string;
}> = ({
  size = 140,
  className = '',
  title = 'FIRST PACIFIC NATIONAL BANK',
  subtitle = 'OFFICIAL TREASURY SEAL',
}) => {
  const points = 28;
  const cx = 100;
  const cy = 100;
  const outerR = 96;
  const innerR = 86;

  // Generate starburst polygon points
  const starburstPoints: string[] = [];
  for (let i = 0; i < points; i++) {
    const angle1 = (i * 2 * Math.PI) / points;
    const angle2 = ((i + 0.5) * 2 * Math.PI) / points;
    const x1 = cx + innerR * Math.cos(angle1);
    const y1 = cy + innerR * Math.sin(angle1);
    const x2 = cx + outerR * Math.cos(angle2);
    const y2 = cy + outerR * Math.sin(angle2);
    starburstPoints.push(`${x1.toFixed(1)},${y1.toFixed(1)}`);
    starburstPoints.push(`${x2.toFixed(1)},${y2.toFixed(1)}`);
  }

  return (
    <div
      className={`relative select-none shrink-0 ${className}`}
      style={{ width: size, height: size }}
      title="First Pacific Bank - Official Comptroller & Treasury Seal"
    >
      <svg
        viewBox="0 0 200 200"
        width={size}
        height={size}
        className="w-full h-full drop-shadow-[0_8px_16px_rgba(180,130,20,0.35)]"
      >
        <defs>
          {/* Metallic Gold Gradients */}
          <linearGradient id="goldMetallic" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF2A3" />
            <stop offset="25%" stopColor="#D4AF37" />
            <stop offset="50%" stopColor="#AA7C11" />
            <stop offset="75%" stopColor="#E5C158" />
            <stop offset="100%" stopColor="#996515" />
          </linearGradient>

          <radialGradient id="goldRadialDisc" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF7C2" />
            <stop offset="55%" stopColor="#E6C265" />
            <stop offset="85%" stopColor="#B3861E" />
            <stop offset="100%" stopColor="#7A5200" />
          </radialGradient>

          <linearGradient id="navyCore" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0B192C" />
            <stop offset="100%" stopColor="#1E3E62" />
          </linearGradient>

          {/* Curved Text Paths */}
          <path
            id="sealTopArc"
            d="M 28,100 A 72,72 0 1,1 172,100"
            fill="none"
          />
          <path
            id="sealBottomArc"
            d="M 172,100 A 72,72 0 0,1 28,100"
            fill="none"
          />
        </defs>

        {/* 1. Scalloped Starburst Teeth */}
        <polygon
          points={starburstPoints.join(' ')}
          fill="url(#goldMetallic)"
          stroke="#8A5A00"
          strokeWidth="0.8"
        />

        {/* 2. Main Outer Golden Disc */}
        <circle
          cx={cx}
          cy={cy}
          r={84}
          fill="url(#goldRadialDisc)"
          stroke="#7A5200"
          strokeWidth="1.5"
        />

        {/* 3. Beaded Embossed Ring */}
        <circle
          cx={cx}
          cy={cy}
          r={78}
          fill="none"
          stroke="#AA7C11"
          strokeWidth="1.2"
          strokeDasharray="2,3"
        />

        {/* 4. Deep Corporate Navy Core Disc */}
        <circle
          cx={cx}
          cy={cy}
          r={62}
          fill="url(#navyCore)"
          stroke="url(#goldMetallic)"
          strokeWidth="2"
        />

        {/* Inner Gold Border Ring */}
        <circle
          cx={cx}
          cy={cy}
          r={56}
          fill="none"
          stroke="#D4AF37"
          strokeWidth="0.75"
        />

        {/* Curved Circular Inscriptions */}
        <text
          fill="#5C3D00"
          fontSize="8.5"
          fontWeight="bold"
          fontFamily="serif"
          letterSpacing="1.2"
        >
          <textPath href="#sealTopArc" startOffset="50%" textAnchor="middle">
            {title}
          </textPath>
        </text>

        <text
          fill="#5C3D00"
          fontSize="7"
          fontWeight="bold"
          fontFamily="serif"
          letterSpacing="1.4"
        >
          <textPath href="#sealBottomArc" startOffset="50%" textAnchor="middle">
            CHARTER NO. 121000358 • EST. 1863
          </textPath>
        </text>

        {/* Center Crest Emblems & Stars */}
        <g textAnchor="middle" fontFamily="serif">
          {/* Triple Gold Stars */}
          <text
            x={cx}
            y={cy - 24}
            fill="#FFD700"
            fontSize="10"
            fontWeight="bold"
          >
            ★ ★ ★
          </text>

          {/* Monogram / Crest */}
          <text
            x={cx}
            y={cy - 5}
            fill="url(#goldMetallic)"
            fontSize="19"
            fontWeight="900"
            letterSpacing="2"
          >
            FPB
          </text>

          {/* Subtitle */}
          <text
            x={cx}
            y={cy + 13}
            fill="#FFF2A3"
            fontSize="6.5"
            fontWeight="bold"
            letterSpacing="1.5"
          >
            {subtitle}
          </text>

          <text
            x={cx}
            y={cy + 25}
            fill="#E5C158"
            fontSize="5.2"
            fontWeight="600"
            fontFamily="sans-serif"
            letterSpacing="1.2"
          >
            FEDERAL DEPOSITORY
          </text>

          <text
            x={cx}
            y={cy + 35}
            fill="#D4AF37"
            fontSize="4.8"
            fontFamily="monospace"
          >
            OCC • FDIC REGISTERED
          </text>
        </g>
      </svg>
    </div>
  );
};

/**
 * Official Certified Fedwire / FedNow RTGS Clearing Stamp
 * Replicates the authentic central bank wire clearance ink impression.
 */
export const OfficialClearingStamp: React.FC<{
  refNumber?: string;
  isCredit?: boolean;
  className?: string;
}> = ({
  refNumber = 'FPB-RTGS-902481',
  isCredit = true,
  className = '',
}) => {
  return (
    <div
      className={`inline-block border-2 border-blue-800/80 bg-blue-50/70 dark:bg-blue-950/40 p-2.5 rounded-lg font-mono text-left select-none relative shadow-sm ${className}`}
      style={{ transform: 'rotate(-1.5deg)' }}
      title="Federal Reserve / Fedwire Real-Time Clearing Stamp"
    >
      {/* Inner double border */}
      <div className="border border-blue-700/60 p-2 rounded">
        <div className="bg-blue-800 text-white text-[9px] font-black uppercase tracking-widest text-center py-0.5 px-2 rounded mb-1.5 flex items-center justify-center gap-1.5">
          <span>★</span>
          <span>FEDWIRE / FEDNOW INSTANT CLEARING</span>
          <span>★</span>
        </div>

        <div className="text-[10px] font-extrabold text-blue-900 dark:text-blue-200 uppercase tracking-tight text-center mb-1">
          {isCredit ? 'CREDIT SETTLED · FUNDS FINAL' : 'DEBIT CLEARED · UNCONDITIONAL'}
        </div>

        <div className="space-y-0.5 text-[8.5px] text-blue-950 dark:text-blue-300">
          <div className="flex justify-between gap-3">
            <span className="font-semibold text-slate-600 dark:text-slate-400">TRANSIT:</span>
            <span className="font-bold">121000358 (DISTRICT 2)</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="font-semibold text-slate-600 dark:text-slate-400">IMAD/OMAD:</span>
            <span className="font-bold">{refNumber}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="font-semibold text-slate-600 dark:text-slate-400">STATUS:</span>
            <span className="font-bold text-emerald-700 dark:text-emerald-400">IRREVOCABLE RTGS</span>
          </div>
        </div>

        <div className="mt-1.5 pt-1 border-t border-blue-700/30 text-center text-[8px] font-bold text-emerald-700 dark:text-emerald-400 flex items-center justify-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
          <span>FEDERALLY VERIFIED & SECURED</span>
        </div>
      </div>
    </div>
  );
};

/**
 * Official Bank Letterhead Banner
 */
export const OfficialBankLetterhead: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div className={`border-b border-slate-200 pb-4 ${className}`}>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black tracking-tight text-slate-900 font-serif">
            FIRST PACIFIC NATIONAL BANK & TRUST
          </h2>
          <p className="text-[11px] font-mono text-slate-500 uppercase tracking-wider mt-0.5">
            Chartered Federal Depository Institution · Member FDIC · Fedwire ABA: 121000358
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Executive Treasury Division: 100 Wall Street, Suite 4800, New York, NY 10005
          </p>
        </div>
        <div className="text-right">
          <span className="inline-block px-2.5 py-1 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-mono font-bold">
            SWIFT: FPACUS33XXX
          </span>
          <p className="text-[10px] text-slate-500 font-mono mt-1">ISO 20022 COMPLIANT</p>
        </div>
      </div>
    </div>
  );
};
