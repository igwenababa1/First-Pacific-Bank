import React, { useEffect, useRef } from 'react';

interface Hero3DCanvasProps {
    className?: string;
}

export const Hero3DCanvas: React.FC<Hero3DCanvasProps> = ({ className = '' }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let animationFrameId: number;
        let width = (canvas.width = canvas.parentElement?.clientWidth || window.innerWidth);
        let height = (canvas.height = canvas.parentElement?.clientHeight || window.innerHeight);

        const handleResize = () => {
            if (!canvas.parentElement) return;
            width = canvas.width = canvas.parentElement.clientWidth;
            height = canvas.height = canvas.parentElement.clientHeight;
        };
        window.addEventListener('resize', handleResize);

        // 3D Particles with x, y, z coordinates
        const PARTICLE_COUNT = 45;
        const particles: Array<{
            x: number;
            y: number;
            z: number;
            vx: number;
            vy: number;
            vz: number;
            radius: number;
            color: string;
            alpha: number;
        }> = [];

        const colors = [
            'rgba(14, 197, 242, ', // Cyan
            'rgba(16, 185, 129, ', // Emerald
            'rgba(245, 158, 11, ', // Amber
            'rgba(148, 163, 184, ' // Slate
        ];

        for (let i = 0; i < PARTICLE_COUNT; i++) {
            particles.push({
                x: (Math.random() - 0.5) * width,
                y: (Math.random() - 0.5) * height,
                z: Math.random() * 800 + 100,
                vx: (Math.random() - 0.5) * 0.4,
                vy: (Math.random() - 0.5) * 0.4,
                vz: (Math.random() - 0.5) * 0.5,
                radius: Math.random() * 2.5 + 1.2,
                color: colors[Math.floor(Math.random() * colors.length)],
                alpha: Math.random() * 0.6 + 0.2
            });
        }

        let mouseX = 0;
        let mouseY = 0;
        let targetMouseX = 0;
        let targetMouseY = 0;

        const handlePointerMove = (e: MouseEvent) => {
            const rect = canvas.getBoundingClientRect();
            targetMouseX = (e.clientX - rect.left - width / 2) * 0.08;
            targetMouseY = (e.clientY - rect.top - height / 2) * 0.08;
        };

        window.addEventListener('mousemove', handlePointerMove);

        const render = () => {
            ctx.clearRect(0, 0, width, height);

            // Smooth mouse interpolation
            mouseX += (targetMouseX - mouseX) * 0.05;
            mouseY += (targetMouseY - mouseY) * 0.05;

            const focalLength = 500;
            const cx = width / 2;
            const cy = height / 2;

            // Draw projected 3D nodes
            const projectedNodes: Array<{ px: number; py: number; pSize: number; alpha: number; z: number }> = [];

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];

                p.x += p.vx;
                p.y += p.vy;
                p.z += p.vz;

                // Loop bounds
                if (p.z <= 50) p.z = 900;
                if (p.z > 900) p.z = 60;
                if (p.x > width / 2) p.x = -width / 2;
                if (p.x < -width / 2) p.x = width / 2;
                if (p.y > height / 2) p.y = -height / 2;
                if (p.y < -height / 2) p.y = height / 2;

                const rotX = p.x - mouseX * (p.z / 300);
                const rotY = p.y - mouseY * (p.z / 300);

                const scale = focalLength / (focalLength + p.z);
                const px = cx + rotX * scale;
                const py = cy + rotY * scale;
                const pSize = p.radius * scale * 1.8;

                if (px >= 0 && px <= width && py >= 0 && py <= height) {
                    const depthAlpha = Math.max(0.08, Math.min(0.65, (1 - p.z / 900) * p.alpha));
                    projectedNodes.push({ px, py, pSize, alpha: depthAlpha, z: p.z });

                    ctx.beginPath();
                    ctx.arc(px, py, pSize, 0, Math.PI * 2);
                    ctx.fillStyle = `${p.color}${depthAlpha})`;
                    ctx.fill();
                }
            }

            // Draw connecting constellation lines in 3D proximity
            for (let i = 0; i < projectedNodes.length; i++) {
                for (let j = i + 1; j < projectedNodes.length; j++) {
                    const p1 = projectedNodes[i];
                    const p2 = projectedNodes[j];
                    const dx = p1.px - p2.px;
                    const dy = p1.py - p2.py;
                    const dist = Math.sqrt(dx * dx + dy * dy);

                    if (dist < 110) {
                        const lineAlpha = (1 - dist / 110) * 0.18 * Math.min(p1.alpha, p2.alpha);
                        ctx.beginPath();
                        ctx.moveTo(p1.px, p1.py);
                        ctx.lineTo(p2.px, p2.py);
                        ctx.strokeStyle = `rgba(14, 197, 242, ${lineAlpha})`;
                        ctx.lineWidth = 0.75;
                        ctx.stroke();
                    }
                }
            }

            animationFrameId = requestAnimationFrame(render);
        };

        render();

        return () => {
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('mousemove', handlePointerMove);
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            className={`absolute inset-0 pointer-events-none z-10 w-full h-full ${className}`}
        />
    );
};
