import React, { useRef, useState, useCallback } from 'react';

interface Modern3DCardProps {
    children: React.ReactNode;
    className?: string;
    maxTilt?: number;
    scale?: number;
    glare?: boolean;
    onClick?: () => void;
    id?: string;
    depth?: number;
}

export const Modern3DCard: React.FC<Modern3DCardProps> = ({
    children,
    className = '',
    maxTilt = 12,
    scale = 1.02,
    glare = true,
    onClick,
    id,
    depth = 30
}) => {
    const cardRef = useRef<HTMLDivElement>(null);
    const [transform, setTransform] = useState<string>('perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)');
    const [glareStyle, setGlareStyle] = useState<React.CSSProperties>({
        opacity: 0,
        background: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.15) 0%, transparent 60%)'
    });
    const [isHovered, setIsHovered] = useState(false);

    const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
        if (!cardRef.current) return;
        const rect = cardRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const rotateX = ((y - centerY) / centerY) * -maxTilt;
        const rotateY = ((x - centerX) / centerX) * maxTilt;

        const glareX = (x / rect.width) * 100;
        const glareY = (y / rect.height) * 100;

        setTransform(
            `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(${scale}, ${scale}, 1)`
        );

        if (glare) {
            setGlareStyle({
                opacity: 0.85,
                background: `radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.14) 0%, rgba(14, 197, 242, 0.08) 35%, transparent 65%)`
            });
        }
    }, [maxTilt, scale, glare]);

    const handleMouseEnter = () => {
        setIsHovered(true);
    };

    const handleMouseLeave = () => {
        setIsHovered(false);
        setTransform('perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)');
        setGlareStyle(prev => ({ ...prev, opacity: 0 }));
    };

    return (
        <div
            id={id}
            ref={cardRef}
            onClick={onClick}
            onMouseMove={handleMouseMove}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            style={{
                transform,
                transformStyle: 'preserve-3d',
                transition: isHovered ? 'transform 0.1s ease-out' : 'transform 0.5s cubic-bezier(0.23, 1, 0.32, 1)',
            }}
            className={`relative will-change-transform ${className}`}
        >
            {/* Dynamic Specular 3D Glare */}
            {glare && (
                <div
                    className="absolute inset-0 rounded-[inherit] pointer-events-none transition-opacity duration-300 z-30 overflow-hidden"
                    style={glareStyle}
                />
            )}
            
            {/* 3D Child Content with Depth Projection */}
            <div 
                className="relative z-10 w-full h-full"
                style={{
                    transformStyle: 'preserve-3d',
                    transform: isHovered ? `translateZ(${depth}px)` : 'translateZ(0px)',
                    transition: 'transform 0.3s cubic-bezier(0.23, 1, 0.32, 1)'
                }}
            >
                {children}
            </div>
        </div>
    );
};
