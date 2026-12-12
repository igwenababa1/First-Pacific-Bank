import React, { useState, useRef, useCallback } from 'react';
import { ShieldCheck, Wifi, Cpu, Eye, RotateCw, Sparkles, CheckCircle2 } from 'lucide-react';
import { FirstPacificLogo } from './Icons';

export type CardFinish = 'obsidian' | 'gold' | 'platinum' | 'emerald';

interface Hero3DMetalCardProps {
    className?: string;
    onOpenAccount?: () => void;
    cardholderName?: string;
}

export const Hero3DMetalCard: React.FC<Hero3DMetalCardProps> = ({
    className = '',
    onOpenAccount,
    cardholderName = 'SOVEREIGN TREASURY CLIENT'
}) => {
    const cardRef = useRef<HTMLDivElement>(null);
    const [isFlipped, setIsFlipped] = useState(false);
    const [finish, setFinish] = useState<CardFinish>('obsidian');
    const [rotation, setRotation] = useState({ x: 0, y: 0 });
    const [glarePos, setGlarePos] = useState({ x: 50, y: 50, opacity: 0 });
    const [isHovered, setIsHovered] = useState(false);
    const [showCvv, setShowCvv] = useState(false);

    const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
        if (!cardRef.current) return;
        const rect = cardRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const rotX = ((y - centerY) / centerY) * -16;
        const rotY = ((x - centerX) / centerX) * 16;

        setRotation({ x: rotX, y: rotY });
        setGlarePos({
            x: (x / rect.width) * 100,
            y: (y / rect.height) * 100,
            opacity: 0.75
        });
    }, []);

    const handleMouseLeave = () => {
        setIsHovered(false);
        setRotation({ x: 0, y: 0 });
        setGlarePos(prev => ({ ...prev, opacity: 0 }));
    };

    const handleMouseEnter = () => {
        setIsHovered(true);
    };

    const finishConfigs: Record<CardFinish, {
        name: string;
        bg: string;
        border: string;
        accent: string;
        text: string;
        foil: string;
        chip: string;
    }> = {
        obsidian: {
            name: 'Obsidian Black Titanium',
            bg: 'bg-gradient-to-br from-[#121722] via-[#0b0f19] to-[#040711]',
            border: 'border-slate-700/60 shadow-[0_20px_50px_rgba(0,0,0,0.8)]',
            accent: 'text-cyan-400',
            text: 'text-slate-100',
            foil: 'from-cyan-400/20 via-emerald-400/10 to-indigo-400/20',
            chip: 'from-amber-200 via-amber-400 to-amber-600'
        },
        gold: {
            name: 'Sovereign Champagne Gold',
            bg: 'bg-gradient-to-br from-[#241e12] via-[#1a150b] to-[#0c0903]',
            border: 'border-amber-500/40 shadow-[0_20px_50px_rgba(217,119,6,0.25)]',
            accent: 'text-amber-300',
            text: 'text-amber-100',
            foil: 'from-amber-300/30 via-yellow-200/20 to-amber-500/30',
            chip: 'from-yellow-100 via-amber-300 to-yellow-600'
        },
        platinum: {
            name: 'Pure Platinum Sapphire',
            bg: 'bg-gradient-to-br from-[#151d2e] via-[#0f1726] to-[#080d16]',
            border: 'border-blue-400/40 shadow-[0_20px_50px_rgba(59,130,246,0.25)]',
            accent: 'text-blue-300',
            text: 'text-slate-100',
            foil: 'from-blue-300/25 via-teal-200/15 to-indigo-400/25',
            chip: 'from-slate-200 via-slate-400 to-slate-600'
        },
        emerald: {
            name: 'Emerald Matrix Cyber',
            bg: 'bg-gradient-to-br from-[#0b1f1a] via-[#071612] to-[#030a08]',
            border: 'border-emerald-500/50 shadow-[0_20px_50px_rgba(16,185,129,0.3)]',
            accent: 'text-emerald-300',
            text: 'text-emerald-100',
            foil: 'from-emerald-400/30 via-teal-300/20 to-cyan-400/30',
            chip: 'from-emerald-200 via-teal-400 to-emerald-700'
        }
    };

    const currentConfig = finishConfigs[finish];

    return (
        <div className={`flex flex-col items-center select-none ${className}`}>
            {/* Top Micro Toolbar: Finish Selector & 3D Interactive Flip */}
            <div className="flex items-center justify-between w-full max-w-sm px-2 mb-3 text-xs">
                <div className="flex items-center gap-1 p-1 bg-slate-900/80 backdrop-blur-md rounded-xl border border-white/10">
                    {(['obsidian', 'gold', 'platinum', 'emerald'] as CardFinish[]).map((f) => (
                        <button
                            key={f}
                            onClick={() => setFinish(f)}
                            className={`px-2 py-1 rounded-lg font-medium text-[10px] sm:text-[11px] transition-all cursor-pointer capitalize ${
                                finish === f
                                    ? 'bg-white/15 text-white shadow-sm font-bold'
                                    : 'text-slate-400 hover:text-slate-200'
                            }`}
                        >
                            {f}
                        </button>
                    ))}
                </div>

                <button
                    onClick={() => setIsFlipped(!isFlipped)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-900 text-slate-300 hover:text-white border border-white/10 text-[11px] font-medium transition-colors cursor-pointer shadow-sm"
                    title="Inspect 3D Card Security Reverse"
                >
                    <RotateCw className={`w-3.5 h-3.5 transition-transform duration-500 ${isFlipped ? 'rotate-180 text-cyan-400' : ''}`} />
                    <span>{isFlipped ? 'Front' : 'Flip 3D'}</span>
                </button>
            </div>

            {/* 3D Perspective Stage */}
            <div 
                className="w-full max-w-sm h-56 sm:h-60 relative"
                style={{ perspective: '1200px' }}
            >
                <div
                    ref={cardRef}
                    onMouseMove={handleMouseMove}
                    onMouseEnter={handleMouseEnter}
                    onMouseLeave={handleMouseLeave}
                    style={{
                        transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y + (isFlipped ? 180 : 0)}deg) scale3d(${isHovered ? 1.03 : 1}, ${isHovered ? 1.03 : 1}, 1)`,
                        transformStyle: 'preserve-3d',
                        transition: isHovered ? 'transform 0.08s ease-out' : 'transform 0.6s cubic-bezier(0.23, 1, 0.32, 1)',
                    }}
                    className={`w-full h-full rounded-[1.75rem] border ${currentConfig.border} ${currentConfig.bg} relative cursor-pointer will-change-transform overflow-hidden`}
                >
                    {/* Dynamic Specular 3D Lighting Glare */}
                    <div
                        className="absolute inset-0 pointer-events-none z-30 transition-opacity duration-300"
                        style={{
                            opacity: glarePos.opacity,
                            background: `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(255, 255, 255, 0.22) 0%, rgba(255, 255, 255, 0.06) 40%, transparent 70%)`
                        }}
                    />

                    {/* Holographic Metal Texture & Circuit Mesh */}
                    <div className={`absolute inset-0 bg-gradient-to-tr ${currentConfig.foil} opacity-30 pointer-events-none mix-blend-overlay`} />
                    <div className="absolute inset-0 bg-[radial-gradient(#ffffff0a_1px,transparent_1px)] [background-size:12px_12px] opacity-40 pointer-events-none" />

                    {/* FRONT FACE OF 3D CARD */}
                    <div 
                        className="absolute inset-0 p-6 flex flex-col justify-between"
                        style={{
                            backfaceVisibility: 'hidden',
                            transform: 'translateZ(1px)'
                        }}
                    >
                        {/* Header: Bank Logo + Contactless Icon */}
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-white shadow-inner">
                                    <FirstPacificLogo className="w-4 h-4" />
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-[11px] font-bold tracking-[0.2em] uppercase text-white font-sans">FIRST PACIFIC</span>
                                    <span className="text-[8px] tracking-[0.3em] font-medium text-slate-400 uppercase font-sans">PRIVATE BANKING</span>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 text-slate-400">
                                <span className="text-[9px] font-mono uppercase tracking-widest px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300">
                                    DEBIT WORLD
                                </span>
                                <Wifi className="w-4 h-4 rotate-90 text-slate-300" />
                            </div>
                        </div>

                        {/* Middle: EMV Microchip & Contactless Circuit */}
                        <div className="flex items-center gap-4 my-1">
                            <div className={`w-11 h-8 rounded-lg bg-gradient-to-br ${currentConfig.chip} p-0.5 shadow-md border border-amber-300/40 relative overflow-hidden flex items-center justify-center`}>
                                <div className="w-full h-full border border-amber-900/30 rounded flex items-center justify-center relative">
                                    <div className="w-3 h-full border-x border-amber-900/30" />
                                    <div className="absolute w-full h-2 border-y border-amber-900/30" />
                                    <Cpu className="w-4 h-4 text-amber-950/60 z-10" />
                                </div>
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400 font-semibold tracking-wider">
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                                <span>QUANTUM ENCLAVE</span>
                            </div>
                        </div>

                        {/* Footer: Card Number & Cardholder Name */}
                        <div>
                            <div className="text-base sm:text-lg font-mono font-bold tracking-[0.22em] text-white drop-shadow-sm mb-2.5">
                                4921 •••• •••• 8840
                            </div>
                            <div className="flex items-center justify-between">
                                <div>
                                    <span className="text-[8px] font-medium uppercase tracking-[0.2em] text-slate-400 block font-sans">
                                        CARDHOLDER
                                    </span>
                                    <span className="text-xs font-semibold tracking-wider text-slate-100 uppercase font-sans truncate max-w-[170px] block">
                                        {cardholderName}
                                    </span>
                                </div>
                                <div className="text-right">
                                    <span className="text-[8px] font-medium uppercase tracking-[0.2em] text-slate-400 block font-sans">
                                        VALID THRU
                                    </span>
                                    <span className="text-xs font-mono font-bold text-slate-100">
                                        12/31
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* REAR FACE OF 3D CARD (when flipped in 3D) */}
                    <div 
                        className="absolute inset-0 flex flex-col justify-between py-6"
                        style={{
                            backfaceVisibility: 'hidden',
                            transform: 'rotateY(180deg) translateZ(1px)'
                        }}
                    >
                        {/* Magnetic Stripe */}
                        <div className="w-full h-11 bg-[#05070d] border-y border-slate-800 shadow-inner flex items-center justify-end px-6">
                            <span className="text-[8px] font-mono text-slate-600 tracking-widest uppercase">HIGH-COERCIVITY MAGNETIC STRIPE</span>
                        </div>

                        {/* Signature Strip & CVV Security Code */}
                        <div className="px-6 space-y-3">
                            <div className="flex items-center justify-between">
                                <div className="flex-1 h-7 bg-slate-200/95 rounded-l flex items-center px-3 border border-slate-300">
                                    <span className="text-[10px] font-serif italic text-slate-700 tracking-widest">Authorized Sovereign Signature</span>
                                </div>
                                <div 
                                    onClick={(e) => { e.stopPropagation(); setShowCvv(!showCvv); }}
                                    className="h-7 px-3 bg-white rounded-r border-y border-r border-slate-300 flex items-center justify-center font-mono font-bold text-xs text-slate-900 cursor-pointer hover:bg-slate-100 select-none"
                                    title="Click to reveal CVV"
                                >
                                    {showCvv ? '928' : '•••'}
                                </div>
                            </div>

                            <p className="text-[8px] text-slate-400 leading-tight font-sans">
                                This card is the property of First Pacific Bank. Issuance subject to Private Wealth Sovereign Member agreement. FDIC Insured up to legal limits.
                            </p>
                        </div>

                        {/* Holographic Certified Strip */}
                        <div className="px-6 flex items-center justify-between text-[9px] font-mono text-slate-400 border-t border-white/10 pt-2">
                            <div className="flex items-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                                <span>CIP-256 HARDWARE SECURE</span>
                            </div>
                            <span className="text-white font-bold">MEMBER FDIC</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* 3D Depth Floor Shadow */}
            <div className="w-64 h-4 bg-cyan-500/10 blur-xl rounded-full mt-2 pointer-events-none" />
        </div>
    );
};
