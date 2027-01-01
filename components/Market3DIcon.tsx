import React from 'react';

export interface Market3DIconProps {
    symbol: string;
    size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
    className?: string;
    animated?: boolean;
}

export const Market3DIcon: React.FC<Market3DIconProps> = ({
    symbol,
    size = 'sm',
    className = '',
    animated = true
}) => {
    const s = symbol.toUpperCase().replace(/\s+/g, '').replace(/[^A-Z0-9]/g, '');

    const sizeMap = {
        xs: 'w-5 h-5',
        sm: 'w-7 h-7',
        md: 'w-10 h-10',
        lg: 'w-14 h-14',
        xl: 'w-20 h-20'
    };

    const dimensionClass = sizeMap[size] || sizeMap.sm;
    const animClass = animated ? 'transition-transform duration-300 hover:scale-115 hover:rotate-3' : '';

    // ==========================================
    // 1. BITCOIN (BTC) - 3D Minted Gold Medallion
    // ==========================================
    if (s.includes('BTC')) {
        return (
            <div className={`relative inline-flex items-center justify-center shrink-0 ${dimensionClass} ${animClass} ${className}`}>
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_4px_12px_rgba(245,158,11,0.45)]">
                    <defs>
                        <radialGradient id="m3dBtcGold" cx="35%" cy="30%" r="70%">
                            <stop offset="0%" stopColor="#fffbeb" />
                            <stop offset="25%" stopColor="#fbbf24" />
                            <stop offset="65%" stopColor="#d97706" />
                            <stop offset="100%" stopColor="#78350f" />
                        </radialGradient>
                        <linearGradient id="m3dBtcRim" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#fef3c7" />
                            <stop offset="50%" stopColor="#f59e0b" />
                            <stop offset="100%" stopColor="#451a03" />
                        </linearGradient>
                        <filter id="m3dBtcShadow" x="-20%" y="-20%" width="140%" height="140%">
                            <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#451a03" floodOpacity="0.8" />
                        </filter>
                    </defs>
                    <circle cx="50" cy="50" r="48" fill="url(#m3dBtcRim)" stroke="#fde68a" strokeWidth="1.5" />
                    <circle cx="50" cy="50" r="42" fill="url(#m3dBtcGold)" />
                    <circle cx="50" cy="50" r="42" fill="none" stroke="#fff" strokeWidth="0.75" strokeDasharray="1.5 2.5" opacity="0.6" />
                    <path
                        d="M62 44.5c1.8-1.2 2.8-3.2 2.5-5.5-.6-3.8-3.9-5.5-8.5-5.8V26h-4.5v7.1h-3.6V26h-4.5v7.2H36v4.6h3.1c1.4 0 2 .7 2.1 1.7v21.5c-.1 1-.7 1.7-2.1 1.7H36v4.6h7.4V74h4.5v-7.1h3.6V74h4.5v-7.2c6.2-.4 10.3-2.6 10.7-7.7.3-4-1.9-6.3-4.7-7.6zm-14-11.2h6.8c3.2 0 5.4 1 5.6 3.5.2 2.7-2 3.8-5.6 3.8H48v-7.3zm8.2 25.5H48v-8.2h8.2c3.8 0 6.2 1.2 6 4.1-.2 2.8-2.5 4.1-6 4.1z"
                        fill="#ffffff"
                        filter="url(#m3dBtcShadow)"
                    />
                    <path d="M 24 26 A 38 38 0 0 1 76 26" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
            </div>
        );
    }

    // ==========================================
    // 2. ETHEREUM (ETH) - 3D Sapphire Prismatic Crystal
    // ==========================================
    if (s.includes('ETH')) {
        return (
            <div className={`relative inline-flex items-center justify-center shrink-0 ${dimensionClass} ${animClass} ${className}`}>
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_4px_12px_rgba(99,102,241,0.45)]">
                    <defs>
                        <radialGradient id="m3dEthPlat" cx="35%" cy="30%" r="70%">
                            <stop offset="0%" stopColor="#e0e7ff" />
                            <stop offset="35%" stopColor="#6366f1" />
                            <stop offset="75%" stopColor="#312e81" />
                            <stop offset="100%" stopColor="#0f172a" />
                        </radialGradient>
                        <linearGradient id="m3dEthFacetA" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                            <stop offset="100%" stopColor="#818cf8" stopOpacity="0.75" />
                        </linearGradient>
                        <linearGradient id="m3dEthFacetB" x1="100%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor="#c7d2fe" stopOpacity="0.6" />
                            <stop offset="100%" stopColor="#3730a3" stopOpacity="0.95" />
                        </linearGradient>
                    </defs>
                    <circle cx="50" cy="50" r="48" fill="url(#m3dEthPlat)" stroke="#818cf8" strokeWidth="1.5" />
                    <polygon points="50,18 29,51 50,42" fill="url(#m3dEthFacetA)" />
                    <polygon points="50,18 50,42 71,51" fill="url(#m3dEthFacetB)" />
                    <polygon points="50,60 29,55 50,82" fill="url(#m3dEthFacetA)" />
                    <polygon points="50,60 71,55 50,82" fill="url(#m3dEthFacetB)" />
                    <path d="M 24 28 A 38 38 0 0 1 76 28" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
            </div>
        );
    }

    // ==========================================
    // 3. GOLD (XAU / GOLD) - 3D 999.9 Bullion Ingot Medallion
    // ==========================================
    if (s.includes('GOLD') || s.includes('XAU')) {
        return (
            <div className={`relative inline-flex items-center justify-center shrink-0 ${dimensionClass} ${animClass} ${className}`}>
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_4px_14px_rgba(234,179,8,0.55)]">
                    <defs>
                        <radialGradient id="m3dGoldBase" cx="30%" cy="25%" r="75%">
                            <stop offset="0%" stopColor="#fef9c3" />
                            <stop offset="30%" stopColor="#eab308" />
                            <stop offset="70%" stopColor="#ca8a04" />
                            <stop offset="100%" stopColor="#713f12" />
                        </radialGradient>
                        <linearGradient id="m3dGoldRim" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#ffffff" />
                            <stop offset="50%" stopColor="#ca8a04" />
                            <stop offset="100%" stopColor="#581c87" />
                        </linearGradient>
                    </defs>
                    {/* Beveled Coin Body */}
                    <circle cx="50" cy="50" r="48" fill="url(#m3dGoldRim)" stroke="#fef08a" strokeWidth="1.5" />
                    <circle cx="50" cy="50" r="42" fill="url(#m3dGoldBase)" />
                    {/* Concentric Guilloche Rings */}
                    <circle cx="50" cy="50" r="39" fill="none" stroke="#fef08a" strokeWidth="0.8" strokeDasharray="1 2" opacity="0.6" />
                    <circle cx="50" cy="50" r="36" fill="none" stroke="#ffffff" strokeWidth="0.5" opacity="0.4" />
                    
                    {/* Bullion Bar Motif */}
                    <rect x="30" y="32" width="40" height="26" rx="4" fill="#ca8a04" stroke="#fef08a" strokeWidth="1.5" />
                    <rect x="33" y="35" width="34" height="20" rx="2" fill="url(#m3dGoldBase)" />
                    
                    {/* 999.9 Fine Gold Hallmark */}
                    <text x="50" y="49" fill="#451a03" fontSize="10" fontWeight="900" fontFamily="sans-serif" textAnchor="middle" letterSpacing="0.5">
                        999.9
                    </text>
                    <text x="50" y="72" fill="#ffffff" fontSize="9" fontWeight="900" fontFamily="sans-serif" textAnchor="middle" letterSpacing="1.5">
                        FINE GOLD
                    </text>
                    <path d="M 22 26 A 40 40 0 0 1 78 26" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
            </div>
        );
    }

    // ==========================================
    // 4. SILVER (XAG / SILVER) - 3D Polished Platinum Ingot
    // ==========================================
    if (s.includes('SILVER') || s.includes('XAG')) {
        return (
            <div className={`relative inline-flex items-center justify-center shrink-0 ${dimensionClass} ${animClass} ${className}`}>
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_4px_12px_rgba(203,213,225,0.45)]">
                    <defs>
                        <radialGradient id="m3dSilvBase" cx="30%" cy="25%" r="75%">
                            <stop offset="0%" stopColor="#ffffff" />
                            <stop offset="35%" stopColor="#cbd5e1" />
                            <stop offset="70%" stopColor="#64748b" />
                            <stop offset="100%" stopColor="#1e293b" />
                        </radialGradient>
                    </defs>
                    <circle cx="50" cy="50" r="48" fill="url(#m3dSilvBase)" stroke="#f8fafc" strokeWidth="1.5" />
                    <circle cx="50" cy="50" r="42" fill="#334155" />
                    <circle cx="50" cy="50" r="39" fill="url(#m3dSilvBase)" />
                    <text x="50" y="55" fill="#0f172a" fontSize="16" fontWeight="900" fontFamily="sans-serif" textAnchor="middle" letterSpacing="1">
                        Ag
                    </text>
                    <text x="50" y="68" fill="#1e293b" fontSize="8" fontWeight="800" fontFamily="sans-serif" textAnchor="middle" letterSpacing="1">
                        .999 SILVER
                    </text>
                    <path d="M 22 26 A 40 40 0 0 1 78 26" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
            </div>
        );
    }

    // ==========================================
    // 5. CRUDE OIL (BRENT / WTI / OIL) - 3D Titanium Barrel & Petro Luster
    // ==========================================
    if (s.includes('OIL') || s.includes('CRUDE') || s.includes('BRENT') || s.includes('WTI')) {
        return (
            <div className={`relative inline-flex items-center justify-center shrink-0 ${dimensionClass} ${animClass} ${className}`}>
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_4px_12px_rgba(249,115,22,0.45)]">
                    <defs>
                        <radialGradient id="m3dOilBg" cx="30%" cy="30%" r="70%">
                            <stop offset="0%" stopColor="#334155" />
                            <stop offset="50%" stopColor="#0f172a" />
                            <stop offset="100%" stopColor="#020617" />
                        </radialGradient>
                        <linearGradient id="m3dOilGold" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#fbbf24" />
                            <stop offset="100%" stopColor="#b45309" />
                        </linearGradient>
                    </defs>
                    <circle cx="50" cy="50" r="48" fill="url(#m3dOilBg)" stroke="#f97316" strokeWidth="1.5" />
                    {/* Barrel Rings */}
                    <path d="M 32 30 C 32 25, 68 25, 68 30 C 68 35, 32 35, 32 30 Z" fill="url(#m3dOilGold)" />
                    <rect x="32" y="30" width="36" height="42" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1" />
                    <line x1="32" y1="44" x2="68" y2="44" stroke="url(#m3dOilGold)" strokeWidth="2.5" />
                    <line x1="32" y1="58" x2="68" y2="58" stroke="url(#m3dOilGold)" strokeWidth="2.5" />
                    {/* Crude Drop Glow */}
                    <path d="M 50 36 C 50 36, 42 48, 42 54 C 42 59, 46 62, 50 62 C 54 62, 58 59, 58 54 C 58 48, 50 36, 50 36 Z" fill="#f97316" filter="drop-shadow(0 2px 4px rgba(249,115,22,0.6))" />
                    <path d="M 22 26 A 40 40 0 0 1 78 26" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="2" strokeLinecap="round" />
                </svg>
            </div>
        );
    }

    // ==========================================
    // 6. NASDAQ (NDX / QQQ) - 3D Quantum Cyan Polyhedron Crest
    // ==========================================
    if (s.includes('NASDAQ') || s.includes('NDX') || s.includes('QQQ')) {
        return (
            <div className={`relative inline-flex items-center justify-center shrink-0 ${dimensionClass} ${animClass} ${className}`}>
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_4px_14px_rgba(6,182,212,0.5)]">
                    <defs>
                        <radialGradient id="m3dNasBg" cx="30%" cy="25%" r="75%">
                            <stop offset="0%" stopColor="#22d3ee" />
                            <stop offset="35%" stopColor="#0891b2" />
                            <stop offset="75%" stopColor="#164e63" />
                            <stop offset="100%" stopColor="#082f49" />
                        </radialGradient>
                    </defs>
                    <circle cx="50" cy="50" r="48" fill="url(#m3dNasBg)" stroke="#67e8f9" strokeWidth="1.5" />
                    <circle cx="50" cy="50" r="42" fill="#042f2e" stroke="#22d3ee" strokeWidth="0.8" opacity="0.7" />
                    {/* Tech Candlestick Prism */}
                    <polygon points="32,68 44,48 56,58 72,28 78,34 56,70 44,58 32,74" fill="#ffffff" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.5))" />
                    <text x="50" y="85" fill="#a5f3fc" fontSize="9" fontWeight="900" fontFamily="sans-serif" textAnchor="middle" letterSpacing="1">
                        NASDAQ
                    </text>
                    <path d="M 22 26 A 40 40 0 0 1 78 26" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
            </div>
        );
    }

    // ==========================================
    // 7. S&P 500 (SP500 / SPX) - 3D Emerald Wall Street Bullion Shield
    // ==========================================
    if (s.includes('SP500') || s.includes('SPX') || s.includes('S&P')) {
        return (
            <div className={`relative inline-flex items-center justify-center shrink-0 ${dimensionClass} ${animClass} ${className}`}>
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_4px_14px_rgba(16,185,129,0.5)]">
                    <defs>
                        <radialGradient id="m3dSpBg" cx="30%" cy="25%" r="75%">
                            <stop offset="0%" stopColor="#6ee7b7" />
                            <stop offset="35%" stopColor="#10b981" />
                            <stop offset="70%" stopColor="#047857" />
                            <stop offset="100%" stopColor="#022c22" />
                        </radialGradient>
                    </defs>
                    <circle cx="50" cy="50" r="48" fill="url(#m3dSpBg)" stroke="#a7f3d0" strokeWidth="1.5" />
                    <circle cx="50" cy="50" r="42" fill="#064e3b" stroke="#34d399" strokeWidth="0.8" opacity="0.6" />
                    {/* Rising Crest */}
                    <path d="M 28 65 L 42 50 L 54 58 L 74 32" fill="none" stroke="#ffffff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.6))" />
                    <polygon points="76,32 64,32 74,42" fill="#ffffff" />
                    <text x="50" y="84" fill="#d1fae5" fontSize="10" fontWeight="900" fontFamily="sans-serif" textAnchor="middle" letterSpacing="1">
                        S&P 500
                    </text>
                    <path d="M 22 26 A 40 40 0 0 1 78 26" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
            </div>
        );
    }

    // ==========================================
    // 8. EUR/USD (EURUSD) - 3D Bimetallic Continental Euro Ring
    // ==========================================
    if (s.includes('EUR')) {
        return (
            <div className={`relative inline-flex items-center justify-center shrink-0 ${dimensionClass} ${animClass} ${className}`}>
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_4px_12px_rgba(59,130,246,0.45)]">
                    <defs>
                        <radialGradient id="m3dEuroGoldRing" cx="35%" cy="30%" r="70%">
                            <stop offset="0%" stopColor="#fef08a" />
                            <stop offset="40%" stopColor="#eab308" />
                            <stop offset="80%" stopColor="#ca8a04" />
                            <stop offset="100%" stopColor="#713f12" />
                        </radialGradient>
                        <radialGradient id="m3dEuroSilverCore" cx="35%" cy="30%" r="70%">
                            <stop offset="0%" stopColor="#ffffff" />
                            <stop offset="40%" stopColor="#e2e8f0" />
                            <stop offset="80%" stopColor="#94a3b8" />
                            <stop offset="100%" stopColor="#475569" />
                        </radialGradient>
                    </defs>
                    {/* Bimetallic Gold Outer Ring */}
                    <circle cx="50" cy="50" r="48" fill="url(#m3dEuroGoldRing)" stroke="#fde047" strokeWidth="1.5" />
                    {/* Silver Inner Center */}
                    <circle cx="50" cy="50" r="33" fill="url(#m3dEuroSilverCore)" stroke="#cbd5e1" strokeWidth="1.5" />
                    {/* Euro Glyph */}
                    <text x="49" y="58" fill="#1e293b" fontSize="26" fontWeight="900" fontFamily="sans-serif" textAnchor="middle" filter="drop-shadow(0 1px 2px rgba(255,255,255,0.6))">
                        €
                    </text>
                    {/* 12 Stars on Gold Ring */}
                    <circle cx="50" cy="10" r="1.5" fill="#ffffff" />
                    <circle cx="70" cy="15" r="1.5" fill="#ffffff" />
                    <circle cx="85" cy="30" r="1.5" fill="#ffffff" />
                    <circle cx="90" cy="50" r="1.5" fill="#ffffff" />
                    <circle cx="85" cy="70" r="1.5" fill="#ffffff" />
                    <circle cx="70" cy="85" r="1.5" fill="#ffffff" />
                    <circle cx="50" cy="90" r="1.5" fill="#ffffff" />
                    <circle cx="30" cy="85" r="1.5" fill="#ffffff" />
                    <circle cx="15" cy="70" r="1.5" fill="#ffffff" />
                    <circle cx="10" cy="50" r="1.5" fill="#ffffff" />
                    <circle cx="15" cy="30" r="1.5" fill="#ffffff" />
                    <circle cx="30" cy="15" r="1.5" fill="#ffffff" />
                    <path d="M 22 26 A 40 40 0 0 1 78 26" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
            </div>
        );
    }

    // ==========================================
    // 9. GBP/USD (GBPUSD) - 3D Royal Sovereign Sterling Medallion
    // ==========================================
    if (s.includes('GBP')) {
        return (
            <div className={`relative inline-flex items-center justify-center shrink-0 ${dimensionClass} ${animClass} ${className}`}>
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_4px_12px_rgba(225,29,72,0.45)]">
                    <defs>
                        <radialGradient id="m3dGbpPlat" cx="35%" cy="30%" r="70%">
                            <stop offset="0%" stopColor="#ffe4e6" />
                            <stop offset="40%" stopColor="#e11d48" />
                            <stop offset="80%" stopColor="#9f1239" />
                            <stop offset="100%" stopColor="#4c0519" />
                        </radialGradient>
                    </defs>
                    <circle cx="50" cy="50" r="48" fill="url(#m3dGbpPlat)" stroke="#fda4af" strokeWidth="1.5" />
                    <circle cx="50" cy="50" r="42" fill="#881337" stroke="#f43f5e" strokeWidth="0.8" />
                    <circle cx="50" cy="50" r="39" fill="none" stroke="#fff" strokeWidth="0.8" strokeDasharray="1.5 2" opacity="0.6" />
                    <text x="50" y="60" fill="#ffffff" fontSize="28" fontWeight="900" fontFamily="sans-serif" textAnchor="middle" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.6))">
                        £
                    </text>
                    <path d="M 22 26 A 40 40 0 0 1 78 26" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
            </div>
        );
    }

    // ==========================================
    // 10. USD/CHF (USDCHF) - 3D Swiss Sovereign Alpine Medallion
    // ==========================================
    if (s.includes('CHF')) {
        return (
            <div className={`relative inline-flex items-center justify-center shrink-0 ${dimensionClass} ${animClass} ${className}`}>
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_4px_12px_rgba(239,68,68,0.45)]">
                    <defs>
                        <radialGradient id="m3dChfRed" cx="35%" cy="30%" r="70%">
                            <stop offset="0%" stopColor="#fecaca" />
                            <stop offset="35%" stopColor="#dc2626" />
                            <stop offset="75%" stopColor="#991b1b" />
                            <stop offset="100%" stopColor="#450a0a" />
                        </radialGradient>
                    </defs>
                    <circle cx="50" cy="50" r="48" fill="url(#m3dChfRed)" stroke="#fca5a5" strokeWidth="1.5" />
                    <circle cx="50" cy="50" r="42" fill="#7f1d1d" stroke="#f87171" strokeWidth="0.8" />
                    {/* Swiss Cross */}
                    <rect x="44" y="28" width="12" height="44" rx="2" fill="#ffffff" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.5))" />
                    <rect x="28" y="44" width="44" height="12" rx="2" fill="#ffffff" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.5))" />
                    <path d="M 22 26 A 40 40 0 0 1 78 26" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
            </div>
        );
    }

    // ==========================================
    // 11. USD / DEFAULT CURRENCY ($ / DOW / GENERAL)
    // ==========================================
    return (
        <div className={`relative inline-flex items-center justify-center shrink-0 ${dimensionClass} ${animClass} ${className}`}>
            <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_4px_12px_rgba(16,185,129,0.45)]">
                <defs>
                    <radialGradient id="m3dDefGold" cx="35%" cy="30%" r="70%">
                        <stop offset="0%" stopColor="#d1fae5" />
                        <stop offset="35%" stopColor="#10b981" />
                        <stop offset="75%" stopColor="#047857" />
                        <stop offset="100%" stopColor="#064e3b" />
                    </radialGradient>
                </defs>
                <circle cx="50" cy="50" r="48" fill="url(#m3dDefGold)" stroke="#6ee7b7" strokeWidth="1.5" />
                <circle cx="50" cy="50" r="42" fill="#065f46" />
                <text x="50" y="60" fill="#ffffff" fontSize="28" fontWeight="900" fontFamily="sans-serif" textAnchor="middle" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.6))">
                    $
                </text>
                <path d="M 22 26 A 40 40 0 0 1 78 26" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
        </div>
    );
};
