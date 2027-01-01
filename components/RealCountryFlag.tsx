import React from 'react';

export type SupportedFlagCode =
  | 'US'
  | 'CA'
  | 'BR'
  | 'GB'
  | 'EU'
  | 'CH'
  | 'NG'
  | 'ZA'
  | 'AE'
  | 'IN'
  | 'SG'
  | 'JP'
  | 'AU';

interface RealCountryFlagProps {
  code: SupportedFlagCode;
  className?: string;
  label?: string;
}

/**
 * Crisp inline vector flags for core global banking corridors.
 * Zero external CDN dependencies so flags render identically offline and on high-DPI displays.
 */
export const RealCountryFlag: React.FC<RealCountryFlagProps> = ({
  code,
  className = 'w-full h-full',
  label,
}) => {
  const title = label || `${code} flag`;

  switch (code) {
    case 'US':
      return (
        <svg viewBox="0 0 60 40" className={className} role="img" aria-label={title} preserveAspectRatio="xMidYMid slice">
          <rect width="60" height="40" fill="#B22234" />
          <g fill="#FFFFFF">
            <rect y="3.08" width="60" height="3.08" />
            <rect y="9.23" width="60" height="3.08" />
            <rect y="15.38" width="60" height="3.08" />
            <rect y="21.54" width="60" height="3.08" />
            <rect y="27.69" width="60" height="3.08" />
            <rect y="33.85" width="60" height="3.08" />
          </g>
          <rect width="26" height="21.54" fill="#3C3B6E" />
          <g fill="#FFFFFF">
            <circle cx="4" cy="3.5" r="1.1" />
            <circle cx="9.5" cy="3.5" r="1.1" />
            <circle cx="15" cy="3.5" r="1.1" />
            <circle cx="20.5" cy="3.5" r="1.1" />
            <circle cx="6.7" cy="7" r="1.1" />
            <circle cx="12.2" cy="7" r="1.1" />
            <circle cx="17.7" cy="7" r="1.1" />
            <circle cx="4" cy="10.7" r="1.1" />
            <circle cx="9.5" cy="10.7" r="1.1" />
            <circle cx="15" cy="10.7" r="1.1" />
            <circle cx="20.5" cy="10.7" r="1.1" />
            <circle cx="6.7" cy="14.3" r="1.1" />
            <circle cx="12.2" cy="14.3" r="1.1" />
            <circle cx="17.7" cy="14.3" r="1.1" />
            <circle cx="4" cy="18" r="1.1" />
            <circle cx="9.5" cy="18" r="1.1" />
            <circle cx="15" cy="18" r="1.1" />
            <circle cx="20.5" cy="18" r="1.1" />
          </g>
        </svg>
      );

    case 'CA':
      return (
        <svg viewBox="0 0 60 40" className={className} role="img" aria-label={title} preserveAspectRatio="xMidYMid slice">
          <rect width="60" height="40" fill="#FFFFFF" />
          <rect width="15" height="40" fill="#D80621" />
          <rect x="45" width="15" height="40" fill="#D80621" />
          <path
            fill="#D80621"
            d="M30 8.5l2.1 4.2 3.3-1.2-1.1 5.1 2.9-.7-.8 2.4 3.6 2.1-1.9 1.6.9 2.4-5.4-.7.6 3.3-3.2-.5V32h-2v-5.5l-3.2.5.6-3.3-5.4.7.9-2.4-1.9-1.6 3.6-2.1-.8-2.4 2.9.7-1.1-5.1 3.3 1.2z"
          />
        </svg>
      );

    case 'BR':
      return (
        <svg viewBox="0 0 60 40" className={className} role="img" aria-label={title} preserveAspectRatio="xMidYMid slice">
          <rect width="60" height="40" fill="#009B3A" />
          <polygon points="30,5 54,20 30,35 6,20" fill="#FEDF00" />
          <circle cx="30" cy="20" r="8.8" fill="#002776" />
          <path d="M21.5 18.2c5.5-2.2 11.7-1.6 17.1 2.4" fill="none" stroke="#FFFFFF" strokeWidth="1.9" />
        </svg>
      );

    case 'GB':
      return (
        <svg viewBox="0 0 60 40" className={className} role="img" aria-label={title} preserveAspectRatio="xMidYMid slice">
          <rect width="60" height="40" fill="#012169" />
          <path d="M0 0l60 40M60 0L0 40" stroke="#FFFFFF" strokeWidth="7.5" />
          <path d="M0 0l60 40M60 0L0 40" stroke="#C8102E" strokeWidth="4" />
          <path d="M30 0v40M0 20h60" stroke="#FFFFFF" strokeWidth="11.5" />
          <path d="M30 0v40M0 20h60" stroke="#C8102E" strokeWidth="6.8" />
        </svg>
      );

    case 'EU': {
      const stars = Array.from({ length: 12 }, (_, i) => {
        const angle = (i * 30 - 90) * (Math.PI / 180);
        const cx = 30 + Math.cos(angle) * 11.5;
        const cy = 20 + Math.sin(angle) * 11.5;
        return <circle key={i} cx={cx.toFixed(2)} cy={cy.toFixed(2)} r="1.55" fill="#FFCC00" />;
      });
      return (
        <svg viewBox="0 0 60 40" className={className} role="img" aria-label={title} preserveAspectRatio="xMidYMid slice">
          <rect width="60" height="40" fill="#003399" />
          {stars}
        </svg>
      );
    }

    case 'CH':
      return (
        <svg viewBox="0 0 60 40" className={className} role="img" aria-label={title} preserveAspectRatio="xMidYMid slice">
          <rect width="60" height="40" fill="#D52B1E" />
          <rect x="25.8" y="8" width="8.4" height="24" fill="#FFFFFF" />
          <rect x="18" y="15.8" width="24" height="8.4" fill="#FFFFFF" />
        </svg>
      );

    case 'NG':
      return (
        <svg viewBox="0 0 60 40" className={className} role="img" aria-label={title} preserveAspectRatio="xMidYMid slice">
          <rect width="20" height="40" fill="#008751" />
          <rect x="20" width="20" height="40" fill="#FFFFFF" />
          <rect x="40" width="20" height="40" fill="#008751" />
        </svg>
      );

    case 'ZA':
      return (
        <svg viewBox="0 0 60 40" className={className} role="img" aria-label={title} preserveAspectRatio="xMidYMid slice">
          <rect width="60" height="20" fill="#E03C31" />
          <rect y="20" width="60" height="20" fill="#001489" />
          <path d="M0 0l26 20L0 40h10l21-16h29v-8H31L10 0z" fill="#FFFFFF" />
          <path d="M0 0l24.5 20L0 40h6.5L28 23h32v-6H28L6.5 0z" fill="#007749" />
          <polygon points="0,4.5 18.5,20 0,35.5" fill="#FFB81C" />
          <polygon points="0,8 14,20 0,32" fill="#000000" />
        </svg>
      );

    case 'AE':
      return (
        <svg viewBox="0 0 60 40" className={className} role="img" aria-label={title} preserveAspectRatio="xMidYMid slice">
          <rect x="16" width="44" height="13.34" fill="#00732F" />
          <rect x="16" y="13.33" width="44" height="13.34" fill="#FFFFFF" />
          <rect x="16" y="26.66" width="44" height="13.34" fill="#000000" />
          <rect width="16" height="40" fill="#FF0000" />
        </svg>
      );

    case 'IN':
      return (
        <svg viewBox="0 0 60 40" className={className} role="img" aria-label={title} preserveAspectRatio="xMidYMid slice">
          <rect width="60" height="13.34" fill="#FF9933" />
          <rect y="13.33" width="60" height="13.34" fill="#FFFFFF" />
          <rect y="26.66" width="60" height="13.34" fill="#138808" />
          <circle cx="30" cy="20" r="4.6" fill="none" stroke="#000080" strokeWidth="1.2" />
          <circle cx="30" cy="20" r="1" fill="#000080" />
          <g stroke="#000080" strokeWidth="0.55">
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i * 30 * Math.PI) / 180;
              return (
                <line
                  key={i}
                  x1={(30 - Math.cos(a) * 4.2).toFixed(2)}
                  y1={(20 - Math.sin(a) * 4.2).toFixed(2)}
                  x2={(30 + Math.cos(a) * 4.2).toFixed(2)}
                  y2={(20 + Math.sin(a) * 4.2).toFixed(2)}
                />
              );
            })}
          </g>
        </svg>
      );

    case 'SG':
      return (
        <svg viewBox="0 0 60 40" className={className} role="img" aria-label={title} preserveAspectRatio="xMidYMid slice">
          <rect width="60" height="20" fill="#EF3340" />
          <rect y="20" width="60" height="20" fill="#FFFFFF" />
          <circle cx="15" cy="10" r="6.2" fill="#FFFFFF" />
          <circle cx="17.2" cy="10" r="5.5" fill="#EF3340" />
          <g fill="#FFFFFF">
            <circle cx="20.5" cy="6.2" r="0.95" />
            <circle cx="23.2" cy="8.2" r="0.95" />
            <circle cx="22.1" cy="11.4" r="0.95" />
            <circle cx="18.9" cy="11.4" r="0.95" />
            <circle cx="17.8" cy="8.2" r="0.95" />
          </g>
        </svg>
      );

    case 'JP':
      return (
        <svg viewBox="0 0 60 40" className={className} role="img" aria-label={title} preserveAspectRatio="xMidYMid slice">
          <rect width="60" height="40" fill="#FFFFFF" />
          <circle cx="30" cy="20" r="10.2" fill="#BC002D" />
        </svg>
      );

    case 'AU':
      return (
        <svg viewBox="0 0 60 40" className={className} role="img" aria-label={title} preserveAspectRatio="xMidYMid slice">
          <rect width="60" height="40" fill="#00008B" />
          <g transform="scale(0.5)">
            <rect width="60" height="40" fill="#012169" />
            <path d="M0 0l60 40M60 0L0 40" stroke="#FFFFFF" strokeWidth="7.5" />
            <path d="M0 0l60 40M60 0L0 40" stroke="#C8102E" strokeWidth="4" />
            <path d="M30 0v40M0 20h60" stroke="#FFFFFF" strokeWidth="11.5" />
            <path d="M30 0v40M0 20h60" stroke="#C8102E" strokeWidth="6.8" />
          </g>
          <g fill="#FFFFFF">
            <circle cx="15" cy="29.5" r="2.7" />
            <circle cx="44" cy="10" r="1.7" />
            <circle cx="37" cy="18" r="1.7" />
            <circle cx="51" cy="16.5" r="1.7" />
            <circle cx="44" cy="30" r="1.9" />
            <circle cx="47.5" cy="22.5" r="1.1" />
          </g>
        </svg>
      );
  }
};
