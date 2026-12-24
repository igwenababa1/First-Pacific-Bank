import React, { useState, useRef, useCallback } from 'react';
import { RotateCw } from 'lucide-react';
import { SovereignPhysicalCard, PhysicalCardTheme } from './SovereignPhysicalCard';

export type CardFinish = 'obsidian' | 'gold' | 'platinum' | 'emerald';

interface Hero3DMetalCardProps {
    className?: string;
    onOpenAccount?: () => void;
    cardholderName?: string;
}

const FINISH_TO_THEME: Record<CardFinish, PhysicalCardTheme> = {
    obsidian: 'obsidian-matte',
    gold: 'obsidian-gold',
    platinum: 'titanium-frosted',
    emerald: 'emerald-matte',
};

export const Hero3DMetalCard: React.FC<Hero3DMetalCardProps> = ({
    className = '',
    cardholderName = 'ZIGODE ZAMANI'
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

        const rotX = ((y - centerY) / centerY) * -14;
        const rotY = ((x - centerX) / centerX) * 14;

        setRotation({ x: rotX, y: rotY });
        setGlarePos({
            x: (x / rect.width) * 100,
            y: (y / rect.height) * 100,
            opacity: 0.65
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

    return (
        <div className={`flex flex-col items-center select-none ${className}`}>
            {/* Minimalist Finish Selector & 3D Flip Toggle */}
            <div className="flex items-center justify-between w-full max-w-[400px] px-1 mb-3 text-xs">
                <div className="flex items-center gap-1 p-1 bg-slate-900/85 backdrop-blur-md rounded-xl border border-white/10">
                    {(['obsidian', 'gold', 'platinum', 'emerald'] as CardFinish[]).map((f) => (
                        <button
                            key={f}
                            type="button"
                            onClick={() => setFinish(f)}
                            className={`px-2.5 py-1 rounded-lg font-medium text-[11px] transition-all cursor-pointer capitalize ${
                                finish === f
                                    ? 'bg-white/15 text-white font-semibold'
                                    : 'text-slate-400 hover:text-slate-200'
                            }`}
                        >
                            {f}
                        </button>
                    ))}
                </div>

                <button
                    type="button"
                    onClick={() => setIsFlipped(prev => !prev)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/85 hover:bg-slate-900 text-slate-300 hover:text-white border border-white/10 text-[11px] font-medium transition-colors cursor-pointer"
                    title="Inspect 3D Card Security Reverse"
                >
                    <RotateCw className={`w-3.5 h-3.5 transition-transform duration-500 ${isFlipped ? 'rotate-180 text-amber-400' : ''}`} />
                    <span>{isFlipped ? 'Front' : 'Flip 3D'}</span>
                </button>
            </div>

            {/* 3D Perspective Stage */}
            <div
                className="w-full max-w-[400px] aspect-[1.586/1] relative"
                style={{ perspective: '1200px' }}
            >
                <div
                    ref={cardRef}
                    onMouseMove={handleMouseMove}
                    onMouseEnter={handleMouseEnter}
                    onMouseLeave={handleMouseLeave}
                    onClick={() => setIsFlipped(prev => !prev)}
                    style={{
                        transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y + (isFlipped ? 180 : 0)}deg) scale3d(${isHovered ? 1.02 : 1}, ${isHovered ? 1.02 : 1}, 1)`,
                        transformStyle: 'preserve-3d',
                        transition: isHovered ? 'transform 0.08s ease-out' : 'transform 0.55s cubic-bezier(0.23, 1, 0.32, 1)',
                    }}
                    className="w-full h-full relative cursor-pointer will-change-transform"
                >
                    {/* Dynamic Specular 3D Lighting Glare */}
                    <div
                        className="absolute inset-0 pointer-events-none z-30 rounded-[20px] transition-opacity duration-300"
                        style={{
                            opacity: glarePos.opacity,
                            background: `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.04) 40%, transparent 70%)`
                        }}
                    />

                    {/* Front Face */}
                    <div
                        className="absolute inset-0"
                        style={{
                            backfaceVisibility: 'hidden',
                            WebkitBackfaceVisibility: 'hidden',
                            transform: 'translateZ(1px)',
                        }}
                    >
                        <SovereignPhysicalCard
                            side="front"
                            currency="USD"
                            tierWordmark="premium"
                            cardTypeLabel="DEBIT CARD"
                            cardholderName={cardholderName.toUpperCase()}
                            cardNumberFormatted="2006  5463  1113  0990"
                            issueDate="07/15"
                            expiryDate="07/29"
                            network="Mastercard"
                            theme={FINISH_TO_THEME[finish]}
                        />
                    </div>

                    {/* Reverse Face */}
                    <div
                        className="absolute inset-0"
                        style={{
                            backfaceVisibility: 'hidden',
                            WebkitBackfaceVisibility: 'hidden',
                            transform: 'rotateY(180deg) translateZ(1px)',
                        }}
                    >
                        <SovereignPhysicalCard
                            side="back"
                            currency="USD"
                            cardholderName={cardholderName.toUpperCase()}
                            cardNumberFormatted="2006  5463  1113  0990"
                            cvc="928"
                            showCvc={showCvv}
                            theme={FINISH_TO_THEME[finish]}
                            topActionSlot={
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setShowCvv(v => !v);
                                    }}
                                    className="text-[10px] font-mono text-white underline cursor-pointer"
                                >
                                    {showCvv ? 'Hide CVC' : 'Reveal CVC'}
                                </button>
                            }
                        />
                    </div>
                </div>
            </div>

            <div className="w-64 h-4 bg-black/30 blur-xl rounded-full mt-2 pointer-events-none" />
        </div>
    );
};
