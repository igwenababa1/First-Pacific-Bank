import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Info, ShieldCheck, TrendingUp, Landmark, Lock, HelpCircle } from 'lucide-react';

export type TooltipCategory = 'REGULATION' | 'SECURITY' | 'TREASURY' | 'SETTLEMENT' | 'YIELD' | 'METRIC' | 'PAYMENT';

export interface ContextTooltipProps {
  children?: React.ReactNode;
  title: string;
  content: string;
  category?: TooltipCategory;
  formula?: string;
  side?: 'top' | 'bottom' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
  iconVariant?: 'info' | 'shield' | 'trending' | 'bank' | 'lock' | 'help';
  showIcon?: boolean;
  className?: string;
  delayMs?: number;
}

const CATEGORY_STYLES: Record<TooltipCategory, { label: string; color: string; border: string; bg: string }> = {
  REGULATION: {
    label: 'COMPLIANCE & REGULATION',
    color: 'text-amber-400',
    border: 'border-amber-500/30',
    bg: 'bg-amber-950/40',
  },
  SECURITY: {
    label: 'SECURITY PROTOCOL',
    color: 'text-emerald-400',
    border: 'border-emerald-500/30',
    bg: 'bg-emerald-950/40',
  },
  TREASURY: {
    label: 'TREASURY & LIQUIDITY',
    color: 'text-blue-400',
    border: 'border-blue-500/30',
    bg: 'bg-blue-950/40',
  },
  SETTLEMENT: {
    label: 'CLEARING & SETTLEMENT',
    color: 'text-indigo-400',
    border: 'border-indigo-500/30',
    bg: 'bg-indigo-950/40',
  },
  YIELD: {
    label: 'YIELD & EARNINGS',
    color: 'text-teal-400',
    border: 'border-teal-500/30',
    bg: 'bg-teal-950/40',
  },
  METRIC: {
    label: 'FINANCIAL METRIC',
    color: 'text-cyan-400',
    border: 'border-cyan-500/30',
    bg: 'bg-cyan-950/40',
  },
  PAYMENT: {
    label: 'PAYMENT RAILS',
    color: 'text-purple-400',
    border: 'border-purple-500/30',
    bg: 'bg-purple-950/40',
  },
};

export const ContextTooltip: React.FC<ContextTooltipProps> = ({
  children,
  title,
  content,
  category = 'METRIC',
  formula,
  side = 'top',
  align = 'center',
  iconVariant = 'info',
  showIcon = false,
  className = '',
  delayMs = 150,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const tooltipId = useRef(`ctx-tip-${Math.random().toString(36).substring(2, 9)}`).current;

  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setIsOpen(true), delayMs);
  };

  const handleMouseLeave = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setIsOpen(false), 100);
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const catConfig = CATEGORY_STYLES[category] || CATEGORY_STYLES.METRIC;

  // Render Icon if no children or showIcon is true
  const renderTriggerIcon = () => {
    switch (iconVariant) {
      case 'shield':
        return <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 hover:text-emerald-300 transition-colors" />;
      case 'trending':
        return <TrendingUp className="w-3.5 h-3.5 text-teal-400 hover:text-teal-300 transition-colors" />;
      case 'bank':
        return <Landmark className="w-3.5 h-3.5 text-blue-400 hover:text-blue-300 transition-colors" />;
      case 'lock':
        return <Lock className="w-3.5 h-3.5 text-indigo-400 hover:text-indigo-300 transition-colors" />;
      case 'help':
        return <HelpCircle className="w-3.5 h-3.5 text-slate-400 hover:text-white transition-colors" />;
      case 'info':
      default:
        return <Info className="w-3.5 h-3.5 text-slate-400 hover:text-cyan-300 transition-colors" />;
    }
  };

  // Position classes
  const getSideClasses = () => {
    switch (side) {
      case 'bottom':
        return 'top-full mt-2.5';
      case 'left':
        return 'right-full mr-2.5 top-1/2 -translate-y-1/2';
      case 'right':
        return 'left-full ml-2.5 top-1/2 -translate-y-1/2';
      case 'top':
      default:
        return 'bottom-full mb-2.5';
    }
  };

  const getAlignClasses = () => {
    if (side === 'left' || side === 'right') return '';
    switch (align) {
      case 'start':
        return 'left-0';
      case 'end':
        return 'right-0';
      case 'center':
      default:
        return 'left-1/2 -translate-x-1/2';
    }
  };

  return (
    <div
      className={`relative inline-flex items-center ${className}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleMouseEnter}
      onBlur={handleMouseLeave}
      tabIndex={0}
      aria-describedby={isOpen ? tooltipId : undefined}
    >
      {children ? (
        <div className="inline-flex items-center gap-1 cursor-help group/tip">
          {children}
          {showIcon && (
            <span className="opacity-70 group-hover/tip:opacity-100 transition-opacity ml-1">
              {renderTriggerIcon()}
            </span>
          )}
        </div>
      ) : (
        <button
          type="button"
          className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors focus:outline-none focus:ring-1 focus:ring-cyan-500/50 cursor-help"
          aria-label={title}
        >
          {renderTriggerIcon()}
        </button>
      )}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            id={tooltipId}
            role="tooltip"
            initial={{ opacity: 0, scale: 0.95, y: side === 'top' ? 4 : side === 'bottom' ? -4 : 0 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: side === 'top' ? 4 : side === 'bottom' ? -4 : 0 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className={`absolute z-[999] ${getSideClasses()} ${getAlignClasses()} w-72 sm:w-80 pointer-events-none filter drop-shadow-[0_12px_24px_rgba(0,0,0,0.85)]`}
          >
            <div className="bg-[#0b101d]/98 border border-slate-700/80 rounded-2xl p-3.5 shadow-2xl backdrop-blur-2xl text-left overflow-hidden relative">
              {/* Subtle ambient light edge */}
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent" />
              
              {/* Category pill */}
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className={`text-[8.5px] font-mono font-bold tracking-widest px-2 py-0.5 rounded-md ${catConfig.bg} ${catConfig.color} border ${catConfig.border} uppercase`}>
                  {catConfig.label}
                </span>
                <span className="text-[8px] font-mono text-slate-500 tracking-wider">SECURE BANKING PROTOCOL</span>
              </div>

              {/* Title */}
              <h4 className="text-xs font-bold text-white tracking-tight leading-snug mb-1 flex items-center gap-1.5">
                {title}
              </h4>

              {/* Content explanation */}
              <p className="text-[11px] leading-relaxed text-slate-300 font-sans">
                {content}
              </p>

              {/* Formula or Reference Code */}
              {formula && (
                <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[9px] font-mono text-slate-400 bg-slate-900/60 -mx-1 -mb-1 px-2.5 py-1.5 rounded-lg border border-white/5">
                  <span className="text-slate-500 uppercase font-semibold">Formula / Rule:</span>
                  <span className="text-cyan-300 font-bold">{formula}</span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
