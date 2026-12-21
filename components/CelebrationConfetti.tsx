import React, { useEffect, useRef } from 'react';

interface CelebrationConfettiProps {
  /** Triggers a smooth celebratory confetti burst when true */
  active: boolean;
  /** Optional unique key to re-trigger bursts even if active stays true */
  burstKey?: number | string;
  /** Duration of particle emission & fade lifecycle in ms */
  durationMs?: number;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  shape: 'ribbon' | 'rect' | 'diamond';
  rotation: number;
  rotationSpeed: number;
  tiltAngle: number;
  tiltSpeed: number;
  swayPhase: number;
  swaySpeed: number;
  drag: number;
  gravity: number;
  alpha: number;
  life: number;
  maxLife: number;
}

const CONFETTI_PALETTE = [
  '#10B981', // Sovereign Emerald
  '#34D399', // Mint Accent
  '#D4AF37', // Institutional Gold
  '#FBBF24', // Warm Gold
  '#2563EB', // Certified Royal Blue
  '#38BDF8', // Sky Highlight
  '#F8FAFC', // Platinum White
];

export const CelebrationConfetti: React.FC<CelebrationConfettiProps> = ({
  active,
  burstKey,
  durationMs = 3200,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active || typeof window === 'undefined') return;

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const createBurst = (
      originX: number,
      originY: number,
      angleDeg: number,
      spreadDeg: number,
      count: number,
      speedMin: number,
      speedMax: number,
    ): ConfettiParticle[] => {
      const created: ConfettiParticle[] = [];
      const shapes: ConfettiParticle['shape'][] = ['ribbon', 'rect', 'diamond'];

      for (let i = 0; i < count; i++) {
        const angleRad = ((angleDeg + (Math.random() - 0.5) * spreadDeg) * Math.PI) / 180;
        const speed = speedMin + Math.random() * (speedMax - speedMin);
        const shape = shapes[i % shapes.length];
        const sizeBase = 6 + Math.random() * 6;

        created.push({
          x: originX + (Math.random() - 0.5) * 24,
          y: originY + (Math.random() - 0.5) * 16,
          vx: Math.cos(angleRad) * speed,
          vy: Math.sin(angleRad) * speed,
          w: shape === 'ribbon' ? sizeBase * 1.45 : sizeBase,
          h: shape === 'ribbon' ? sizeBase * 0.48 : sizeBase * 0.72,
          color: CONFETTI_PALETTE[Math.floor(Math.random() * CONFETTI_PALETTE.length)],
          shape,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.16,
          tiltAngle: Math.random() * Math.PI * 2,
          tiltSpeed: 0.08 + Math.random() * 0.14,
          swayPhase: Math.random() * Math.PI * 2,
          swaySpeed: 0.04 + Math.random() * 0.06,
          drag: 0.976 + Math.random() * 0.012,
          gravity: 0.18 + Math.random() * 0.1,
          alpha: 1,
          life: 0,
          maxLife: durationMs * (0.72 + Math.random() * 0.28),
        });
      }
      return created;
    };

    const isMobile = width < 640;
    const baseSpeedMin = isMobile ? 9 : 11.5;
    const baseSpeedMax = isMobile ? 16 : 21;

    // Symmetrical upward side cannons + delicate celebratory crest burst
    const particles: ConfettiParticle[] = [
      ...createBurst(width * 0.22, height * 0.86, -68, 38, isMobile ? 28 : 42, baseSpeedMin, baseSpeedMax),
      ...createBurst(width * 0.78, height * 0.86, -112, 38, isMobile ? 28 : 42, baseSpeedMin, baseSpeedMax),
      ...createBurst(width * 0.5, height * 0.34, -90, 140, isMobile ? 22 : 34, 4.5, 11.5),
    ];

    let lastTime = performance.now();

    const tick = (now: number) => {
      const elapsedMs = Math.min(32, Math.max(4, now - lastTime));
      lastTime = now;
      const dt = elapsedMs / 16.667; // Normalized 60fps frame step

      ctx.clearRect(0, 0, width, height);

      let aliveCount = 0;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.life += elapsedMs;
        if (p.life >= p.maxLife || p.y > height + 60) {
          continue;
        }
        aliveCount++;

        const dragFactor = Math.pow(p.drag, dt);
        p.vx *= dragFactor;
        p.vy = p.vy * dragFactor + p.gravity * dt;

        p.swayPhase += p.swaySpeed * dt;
        p.x += p.vx * dt + Math.sin(p.swayPhase) * 0.55 * dt;
        p.y += p.vy * dt;

        p.rotation += p.rotationSpeed * dt;
        p.tiltAngle += p.tiltSpeed * dt;

        const fadeStart = p.maxLife * 0.65;
        if (p.life > fadeStart) {
          p.alpha = Math.max(0, 1 - (p.life - fadeStart) / (p.maxLife - fadeStart));
        }

        const tiltScale = Math.cos(p.tiltAngle);

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(1, Math.abs(tiltScale) < 0.15 ? 0.15 : tiltScale);
        ctx.fillStyle = p.color;

        if (p.shape === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(0, -p.w * 0.55);
          ctx.lineTo(p.w * 0.55, 0);
          ctx.lineTo(0, p.w * 0.55);
          ctx.lineTo(-p.w * 0.55, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }

      if (aliveCount > 0) {
        animationFrameId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    animationFrameId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
      ctx.clearRect(0, 0, width, height);
    };
  }, [active, burstKey, durationMs]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[100000]"
    />
  );
};

export default CelebrationConfetti;
