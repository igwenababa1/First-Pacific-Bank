import React, { useState, useEffect, useRef } from 'react';

export interface AnimatedCounterProps {
  value: number;
  formatCurrency: (v: number) => string;
  className?: string;
  accountId?: string;
  highlightOnUpdate?: boolean;
  pulseColor?: "emerald" | "amber" | "cyan" | "teal";
  showLiveBadge?: boolean;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  formatCurrency,
  className = "",
  accountId,
  highlightOnUpdate = false,
  pulseColor = "emerald",
}) => {
  const [displayValue, setDisplayValue] = useState(value);
  const [isHighlighted, setIsHighlighted] = useState(false);
  const prevValueRef = useRef<number>(value);
  const isInitialMount = useRef<boolean>(true);
  const highlightTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const triggerHighlight = () => {
    if (!highlightOnUpdate) return;
    setIsHighlighted(true);
    if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
    highlightTimeoutRef.current = setTimeout(() => {
      setIsHighlighted(false);
    }, 1200);
  };

  // Listen for explicit transaction/balance adjustment events only
  useEffect(() => {
    const handleBalanceEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{
        accountId?: string;
        oldBalance?: number;
        newBalance?: number;
        [key: string]: any;
      }>;
      const detail = customEvent.detail;
      if (!detail) return;

      if (accountId && detail.accountId && detail.accountId !== accountId) {
        return;
      }

      const diff =
        typeof detail.newBalance === "number" && typeof detail.oldBalance === "number"
          ? Math.abs(detail.newBalance - detail.oldBalance)
          : 0;

      if (diff >= 0.01) {
        triggerHighlight();
      }
    };

    window.addEventListener("BALANCE_ADJUSTMENT_TRIGGERED", handleBalanceEvent);
    window.addEventListener("REALTIME_BALANCE_UPDATED", handleBalanceEvent);

    return () => {
      window.removeEventListener("BALANCE_ADJUSTMENT_TRIGGERED", handleBalanceEvent);
      window.removeEventListener("REALTIME_BALANCE_UPDATED", handleBalanceEvent);
      if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
    };
  }, [accountId, highlightOnUpdate]);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      prevValueRef.current = value;
      setDisplayValue(value);
      return;
    }

    const delta = Math.abs(value - prevValueRef.current);
    // Ignore sub-cent floating point jitter
    if (delta < 0.01) {
      setDisplayValue(value);
      return;
    }

    if (delta >= 1) {
      triggerHighlight();
    }
    prevValueRef.current = value;

    let startTimestamp: number | null = null;
    let animationFrameId: number;
    const duration = 650;
    const startValue = displayValue;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);

      setDisplayValue(startValue + (value - startValue) * easeProgress);

      if (progress < 1) {
        animationFrameId = window.requestAnimationFrame(step);
      } else {
        setDisplayValue(value);
      }
    };

    animationFrameId = window.requestAnimationFrame(step);

    return () => window.cancelAnimationFrame(animationFrameId);
  }, [value]);

  const highlightTextColor = {
    emerald: "text-emerald-400",
    amber: "text-amber-300",
    cyan: "text-slate-200",
    teal: "text-teal-300",
  }[pulseColor];

  return (
    <span
      className={`inline-block tabular-nums tracking-tight transition-colors duration-300 ${
        isHighlighted ? highlightTextColor : ""
      } ${className}`}
      style={{ fontVariantNumeric: "tabular-nums" }}
    >
      {formatCurrency(displayValue)}
    </span>
  );
};
