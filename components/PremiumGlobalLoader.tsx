import React, { useState, useEffect, useRef } from 'react';

interface PremiumGlobalLoaderProps {
  isVisible: boolean;
  onClose?: () => void;
  autoCloseDuration?: number;
  onlyCoins?: boolean;
}

/**
 * Minimal, non-blocking top navigation progress bar modeled after standard US retail
 * and commercial banking portals. Never blocks clicks or covers account content.
 */
export const PremiumGlobalLoader: React.FC<PremiumGlobalLoaderProps> = ({
  isVisible,
  onClose,
  autoCloseDuration = 450,
}) => {
  const [active, setActive] = useState(false);
  const [scale, setScale] = useState(0);
  const [opacity, setOpacity] = useState(0);
  const timerRefs = useRef<number[]>([]);

  const clearTimers = () => {
    timerRefs.current.forEach((id) => window.clearTimeout(id));
    timerRefs.current = [];
  };

  useEffect(() => {
    clearTimers();

    if (isVisible) {
      setActive(true);
      setOpacity(1);
      setScale(0.22);

      timerRefs.current.push(
        window.setTimeout(() => setScale(0.68), 60),
        window.setTimeout(() => setScale(0.86), 190)
      );
    } else if (active) {
      setScale(1);
      timerRefs.current.push(
        window.setTimeout(() => setOpacity(0), 140),
        window.setTimeout(() => {
          setActive(false);
          setScale(0);
          onClose?.();
        }, 320)
      );
    }

    return clearTimers;
  }, [isVisible]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep event listener compatibility for any legacy callers without blocking the screen.
  useEffect(() => {
    const handleForceTrigger = (e: Event) => {
      const customEvent = e as CustomEvent;
      const requested = Number(customEvent.detail?.duration);
      const duration = Number.isFinite(requested)
        ? Math.min(Math.max(requested, 220), 650)
        : Math.min(autoCloseDuration, 550);

      clearTimers();
      setActive(true);
      setOpacity(1);
      setScale(0.28);

      timerRefs.current.push(
        window.setTimeout(() => setScale(0.78), 80),
        window.setTimeout(() => setScale(1), duration),
        window.setTimeout(() => setOpacity(0), duration + 120),
        window.setTimeout(() => {
          setActive(false);
          setScale(0);
          onClose?.();
        }, duration + 300)
      );
    };

    window.addEventListener('TRIGGER_PREMIUM_LOADER', handleForceTrigger);
    return () => {
      window.removeEventListener('TRIGGER_PREMIUM_LOADER', handleForceTrigger);
      clearTimers();
    };
  }, [autoCloseDuration, onClose]);

  if (!active) return null;

  return (
    <div
      role="progressbar"
      aria-label="Loading page"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(scale * 100)}
      className="fixed top-0 left-0 right-0 h-[2.5px] z-[9999] pointer-events-none overflow-hidden bg-transparent transition-opacity duration-200 motion-reduce:transition-none"
      style={{ opacity }}
    >
      <div
        className="h-full w-full origin-left bg-[#0B192C] dark:bg-sky-400 transition-transform duration-200 ease-out motion-reduce:transition-none"
        style={{ transform: `scaleX(${scale})` }}
      />
    </div>
  );
};
