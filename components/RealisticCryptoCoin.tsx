import React from 'react';

export interface RealisticCryptoCoinProps {
    symbol: string;
    size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
    className?: string;
    animated?: boolean;
}

export const RealisticCryptoCoin: React.FC<RealisticCryptoCoinProps> = ({
    symbol,
    size = 'md',
    className = '',
    animated = false
}) => {
    const s = symbol.toUpperCase();

    const sizeClasses = {
        sm: 'w-6 h-6 text-[10px]',
        md: 'w-9 h-9 text-xs',
        lg: 'w-12 h-12 text-sm',
        xl: 'w-16 h-16 text-lg',
        '2xl': 'w-24 h-24 text-2xl'
    };

    const dimensionClass = sizeClasses[size] || sizeClasses.md;

    // Render realistic coin based on asset
    if (s === 'BTC') {
        return (
            <div className={`relative inline-flex items-center justify-center shrink-0 ${dimensionClass} ${animated ? 'hover:scale-110 hover:rotate-6 transition-transform duration-300' : ''} ${className}`}>
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_8px_16px_rgba(245,158,11,0.35)]">
                    <defs>
                        <radialGradient id="btcGold" cx="35%" cy="35%" r="65%">
                            <stop offset="0%" stopColor="#fef08a" />
                            <stop offset="30%" stopColor="#f59e0b" />
                            <stop offset="70%" stopColor="#d97706" />
                            <stop offset="100%" stopColor="#78350f" />
                        </radialGradient>
                        <linearGradient id="btcBim" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#fffbeb" />
                            <stop offset="50%" stopColor="#f59e0b" />
                            <stop offset="100%" stopColor="#451a03" />
                        </linearGradient>
                        <filter id="innerGlow" x="-20%" y="-20%" width="140%" height="140%">
                            <feGaussianBlur in="SourceAlpha" stdDeviation="3" result="blur" />
                            <feOffset dy="1" />
                            <feComposite in2="SourceAlpha" operator="arithmetic" k2="-1" k3="1" result="shadow" />
                            <feFlood floodColor="#000" floodOpacity="0.4" />
                            <feComposite in2="shadow" operator="in" />
                            <feComposite in2="SourceGraphic" operator="over" />
                        </filter>
                    </defs>
                    {/* Outer Coin Rim */}
                    <circle cx="50" cy="50" r="48" fill="url(#btcBim)" stroke="#fcd34d" strokeWidth="2" />
                    {/* Inner Coin Core */}
                    <circle cx="50" cy="50" r="41" fill="url(#btcGold)" filter="url(#innerGlow)" />
                    {/* Milled Ridge Border Pattern */}
                    <circle cx="50" cy="50" r="42" fill="none" stroke="#fff" strokeWidth="0.8" strokeDasharray="1.5 2.5" opacity="0.4" />
                    {/* High-fidelity Bitcoin Glyph */}
                    <path
                        d="M62 44.5c1.8-1.2 2.8-3.2 2.5-5.5-.6-3.8-3.9-5.5-8.5-5.8V26h-4.5v7.1h-3.6V26h-4.5v7.2H36v4.6h3.1c1.4 0 2 .7 2.1 1.7v21.5c-.1 1-.7 1.7-2.1 1.7H36v4.6h7.4V74h4.5v-7.1h3.6V74h4.5v-7.2c6.2-.4 10.3-2.6 10.7-7.7.3-4-1.9-6.3-4.7-7.6zm-14-11.2h6.8c3.2 0 5.4 1 5.6 3.5.2 2.7-2 3.8-5.6 3.8H48v-7.3zm8.2 25.5H48v-8.2h8.2c3.8 0 6.2 1.2 6 4.1-.2 2.8-2.5 4.1-6 4.1z"
                        fill="#ffffff"
                        filter="drop-shadow(0 2px 3px rgba(0,0,0,0.4))"
                    />
                    {/* Specular Highlight Arc */}
                    <path d="M 22 28 A 40 40 0 0 1 78 28" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
            </div>
        );
    }

    if (s === 'ETH') {
        return (
            <div className={`relative inline-flex items-center justify-center shrink-0 ${dimensionClass} ${animated ? 'hover:scale-110 hover:rotate-6 transition-transform duration-300' : ''} ${className}`}>
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_8px_16px_rgba(99,102,241,0.35)]">
                    <defs>
                        <radialGradient id="ethPlat" cx="40%" cy="30%" r="70%">
                            <stop offset="0%" stopColor="#e0e7ff" />
                            <stop offset="40%" stopColor="#6366f1" />
                            <stop offset="75%" stopColor="#312e81" />
                            <stop offset="100%" stopColor="#0f172a" />
                        </radialGradient>
                        <linearGradient id="ethFacetL" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
                            <stop offset="100%" stopColor="#818cf8" stopOpacity="0.7" />
                        </linearGradient>
                        <linearGradient id="ethFacetR" x1="100%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor="#c7d2fe" stopOpacity="0.6" />
                            <stop offset="100%" stopColor="#3730a3" stopOpacity="0.9" />
                        </linearGradient>
                    </defs>
                    <circle cx="50" cy="50" r="48" fill="url(#ethPlat)" stroke="#818cf8" strokeWidth="2" />
                    <circle cx="50" cy="50" r="42" fill="none" stroke="#e0e7ff" strokeWidth="0.8" strokeDasharray="2 3" opacity="0.4" />
                    {/* Top Pyramid Left */}
                    <polygon points="50,18 29,51 50,42" fill="url(#ethFacetL)" filter="drop-shadow(0 1px 2px rgba(0,0,0,0.3))" />
                    {/* Top Pyramid Right */}
                    <polygon points="50,18 50,42 71,51" fill="url(#ethFacetR)" />
                    {/* Bottom Inverted Left */}
                    <polygon points="50,60 29,55 50,82" fill="url(#ethFacetL)" />
                    {/* Bottom Inverted Right */}
                    <polygon points="50,60 71,55 50,82" fill="url(#ethFacetR)" />
                    {/* Specular Glint */}
                    <path d="M 24 28 A 38 38 0 0 1 76 28" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="2" strokeLinecap="round" />
                </svg>
            </div>
        );
    }

    if (s === 'SOL') {
        return (
            <div className={`relative inline-flex items-center justify-center shrink-0 ${dimensionClass} ${animated ? 'hover:scale-110 hover:rotate-6 transition-transform duration-300' : ''} ${className}`}>
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_8px_16px_rgba(20,241,149,0.35)]">
                    <defs>
                        <linearGradient id="solBg" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#1e1b4b" />
                            <stop offset="50%" stopColor="#0f172a" />
                            <stop offset="100%" stopColor="#090d16" />
                        </linearGradient>
                        <linearGradient id="solNeon" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#14f195" />
                            <stop offset="50%" stopColor="#00d2ff" />
                            <stop offset="100%" stopColor="#9945ff" />
                        </linearGradient>
                        <linearGradient id="solNeonRev" x1="100%" y1="0%" x2="0%" y2="0%">
                            <stop offset="0%" stopColor="#14f195" />
                            <stop offset="50%" stopColor="#00d2ff" />
                            <stop offset="100%" stopColor="#9945ff" />
                        </linearGradient>
                    </defs>
                    <circle cx="50" cy="50" r="48" fill="url(#solBg)" stroke="url(#solNeon)" strokeWidth="2.5" />
                    <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(20,241,149,0.3)" strokeWidth="1" strokeDasharray="3 3" />
                    {/* Top Bar */}
                    <path d="M 28 32 L 67 32 L 72 39 L 33 39 Z" fill="url(#solNeon)" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.5))" />
                    {/* Mid Bar */}
                    <path d="M 72 47 L 33 47 L 28 54 L 67 54 Z" fill="url(#solNeonRev)" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.5))" />
                    {/* Bottom Bar */}
                    <path d="M 28 62 L 67 62 L 72 69 L 33 69 Z" fill="url(#solNeon)" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.5))" />
                </svg>
            </div>
        );
    }

    if (s === 'USDT') {
        return (
            <div className={`relative inline-flex items-center justify-center shrink-0 ${dimensionClass} ${animated ? 'hover:scale-110 hover:rotate-6 transition-transform duration-300' : ''} ${className}`}>
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_8px_16px_rgba(16,185,129,0.35)]">
                    <defs>
                        <radialGradient id="usdtGreen" cx="35%" cy="30%" r="70%">
                            <stop offset="0%" stopColor="#6ee7b7" />
                            <stop offset="35%" stopColor="#10b981" />
                            <stop offset="75%" stopColor="#047857" />
                            <stop offset="100%" stopColor="#064e3b" />
                        </radialGradient>
                    </defs>
                    <circle cx="50" cy="50" r="48" fill="url(#usdtGreen)" stroke="#a7f3d0" strokeWidth="2" />
                    <circle cx="50" cy="50" r="41" fill="none" stroke="#fff" strokeWidth="0.8" strokeDasharray="2 3" opacity="0.4" />
                    {/* Tether Symbol */}
                    <path
                        d="M58.5 35h-17v-6h17v6zm7 7.5H54.2c-.3 4.1-3 7.2-4.2 7.8v19.7h-6V50.3c-1.2-.6-3.9-3.7-4.2-7.8H24.5V37h41v5.5z"
                        fill="#ffffff"
                        filter="drop-shadow(0 2px 3px rgba(0,0,0,0.4))"
                    />
                    <path d="M 23 28 A 38 38 0 0 1 77 28" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
            </div>
        );
    }

    if (s === 'BNB') {
        return (
            <div className={`relative inline-flex items-center justify-center shrink-0 ${dimensionClass} ${animated ? 'hover:scale-110 hover:rotate-6 transition-transform duration-300' : ''} ${className}`}>
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_8px_16px_rgba(234,179,8,0.35)]">
                    <defs>
                        <radialGradient id="bnbGold" cx="35%" cy="35%" r="65%">
                            <stop offset="0%" stopColor="#fef08a" />
                            <stop offset="40%" stopColor="#eab308" />
                            <stop offset="80%" stopColor="#ca8a04" />
                            <stop offset="100%" stopColor="#713f12" />
                        </radialGradient>
                    </defs>
                    <circle cx="50" cy="50" r="48" fill="url(#bnbGold)" stroke="#fef08a" strokeWidth="2" />
                    <circle cx="50" cy="50" r="42" fill="none" stroke="#fff" strokeWidth="0.8" strokeDasharray="1.5 2.5" opacity="0.5" />
                    {/* Central Diamond */}
                    <polygon points="50,38 62,50 50,62 38,50" fill="#ffffff" filter="drop-shadow(0 2px 3px rgba(0,0,0,0.4))" />
                    {/* Surrounding Chevron Diamonds */}
                    <polygon points="50,22 57,29 50,36 43,29" fill="#ffffff" />
                    <polygon points="50,64 57,71 50,78 43,71" fill="#ffffff" />
                    <polygon points="22,50 29,43 36,50 29,57" fill="#ffffff" />
                    <polygon points="64,50 71,43 78,50 71,57" fill="#ffffff" />
                </svg>
            </div>
        );
    }

    // Default High-Tech Realistic Coin
    return (
        <div className={`relative inline-flex items-center justify-center shrink-0 ${dimensionClass} ${animated ? 'hover:scale-110 hover:rotate-6 transition-transform duration-300' : ''} ${className}`}>
            <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_8px_16px_rgba(14,165,233,0.35)]">
                <defs>
                    <radialGradient id="defCoin" cx="35%" cy="35%" r="65%">
                        <stop offset="0%" stopColor="#38bdf8" />
                        <stop offset="50%" stopColor="#0284c7" />
                        <stop offset="100%" stopColor="#082f49" />
                    </radialGradient>
                </defs>
                <circle cx="50" cy="50" r="48" fill="url(#defCoin)" stroke="#7dd3fc" strokeWidth="2" />
                <circle cx="50" cy="50" r="42" fill="none" stroke="#fff" strokeWidth="0.8" strokeDasharray="2 3" opacity="0.4" />
                <text
                    x="50"
                    y="57"
                    fill="#ffffff"
                    fontSize="22"
                    fontWeight="900"
                    fontFamily="monospace"
                    textAnchor="middle"
                    filter="drop-shadow(0 2px 4px rgba(0,0,0,0.5))"
                >
                    {s.slice(0, 4)}
                </text>
            </svg>
        </div>
    );
};
