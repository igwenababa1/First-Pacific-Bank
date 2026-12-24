import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RefreshCw, CheckCircle2, ArrowDown, Database, Sparkles } from 'lucide-react';
import { Haptics, triggerSuccessHaptic } from '../utils/haptics';

interface PullToRefreshContainerProps {
  onRefresh: () => Promise<void> | void;
  isRefreshing?: boolean;
  children: React.ReactNode;
  className?: string;
  pullThreshold?: number;
}

export const PullToRefreshContainer: React.FC<PullToRefreshContainerProps> = ({
  onRefresh,
  isRefreshing = false,
  children,
  className = '',
  pullThreshold = 65,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pullDistance, setPullDistance] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const [refreshState, setRefreshState] = useState<'idle' | 'pulling' | 'threshold' | 'refreshing' | 'success'>('idle');
  const startYRef = useRef<number | null>(null);
  const hasTriggeredHapticRef = useRef(false);

  // Sync internal state with external isRefreshing prop
  useEffect(() => {
    if (isRefreshing) {
      setRefreshState('refreshing');
      setPullDistance(56);
    } else if (refreshState === 'refreshing') {
      // Completed refreshing -> show success briefly then reset
      setRefreshState('success');
      const timer = setTimeout(() => {
        setRefreshState('idle');
        setPullDistance(0);
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [isRefreshing]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (refreshState === 'refreshing') return;
    const container = containerRef.current;
    // Only allow pull-to-refresh if at the very top of scroll container
    if (container && container.scrollTop <= 0) {
      startYRef.current = e.touches[0].clientY;
      setIsPulling(true);
      hasTriggeredHapticRef.current = false;
    } else {
      startYRef.current = null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (startYRef.current === null || refreshState === 'refreshing') return;
    const container = containerRef.current;
    if (container && container.scrollTop > 0) {
      setPullDistance(0);
      setIsPulling(false);
      return;
    }

    const currentY = e.touches[0].clientY;
    const diff = currentY - startYRef.current;

    if (diff > 0) {
      // Non-linear damping for natural rubber-band iOS feel
      const distance = Math.min(110, Math.pow(diff, 0.82) * 1.6);
      setPullDistance(distance);

      if (distance >= pullThreshold) {
        if (!hasTriggeredHapticRef.current) {
          Haptics.medium();
          hasTriggeredHapticRef.current = true;
        }
        setRefreshState('threshold');
      } else {
        hasTriggeredHapticRef.current = false;
        setRefreshState('pulling');
      }
    } else {
      setPullDistance(0);
      setRefreshState('idle');
    }
  };

  const handleTouchEnd = async () => {
    if (startYRef.current === null || refreshState === 'refreshing') return;
    startYRef.current = null;
    setIsPulling(false);

    if (pullDistance >= pullThreshold) {
      setRefreshState('refreshing');
      setPullDistance(56);
      Haptics.tap();
      try {
        await onRefresh();
      } catch (err) {
        console.error('Error during pull to refresh:', err);
      }
    } else {
      setPullDistance(0);
      setRefreshState('idle');
    }
  };

  // Manual trigger for desktop or keyboard navigation
  const triggerManualRefresh = async () => {
    if (refreshState === 'refreshing') return;
    Haptics.tap();
    setRefreshState('refreshing');
    setPullDistance(56);
    try {
      await onRefresh();
    } catch (err) {
      console.error('Error during manual refresh:', err);
    }
  };

  const rotationAngle = Math.min(360, (pullDistance / pullThreshold) * 180);
  const progressRatio = Math.min(1, pullDistance / pullThreshold);

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className={`relative flex-1 w-full overflow-y-auto overflow-x-hidden custom-scrollbar ${className}`}
      id="main-pull-refresh-container"
    >
      {/* Pull-to-Refresh Indicator Banner */}
      <motion.div
        animate={{
          height: refreshState === 'refreshing' || refreshState === 'success' ? 56 : pullDistance,
          opacity: pullDistance > 8 || refreshState === 'refreshing' || refreshState === 'success' ? 1 : 0,
        }}
        transition={{
          type: 'spring',
          stiffness: 400,
          damping: isPulling ? 40 : 25,
        }}
        className="w-full overflow-hidden flex items-center justify-center pointer-events-none select-none z-30 relative"
      >
        <div className="flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-lg text-xs font-bold text-slate-800 dark:text-slate-100">
          {refreshState === 'refreshing' ? (
            <>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 0.9, ease: 'linear' }}
                className="text-indigo-600 dark:text-indigo-400"
              >
                <RefreshCw className="w-4 h-4" />
              </motion.div>
              <span className="text-[11px] font-mono tracking-tight text-indigo-600 dark:text-indigo-400 font-bold uppercase">
                Syncing Ledger with Database...
              </span>
            </>
          ) : refreshState === 'success' ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span className="text-[11px] font-mono tracking-tight text-emerald-600 dark:text-emerald-400 font-bold uppercase">
                Ledger Synchronized
              </span>
            </>
          ) : refreshState === 'threshold' ? (
            <>
              <motion.div
                animate={{ scale: [1, 1.25, 1] }}
                transition={{ repeat: Infinity, duration: 0.6 }}
                className="text-emerald-500"
              >
                <Sparkles className="w-4 h-4" />
              </motion.div>
              <span className="text-[11px] font-mono tracking-tight text-emerald-600 dark:text-emerald-400 font-bold uppercase">
                Release to Sync Ledger
              </span>
            </>
          ) : (
            <>
              <motion.div
                style={{ transform: `rotate(${rotationAngle}deg)` }}
                className="text-slate-500 dark:text-slate-400 transition-transform"
              >
                <ArrowDown className="w-4 h-4" />
              </motion.div>
              <span className="text-[11px] font-mono tracking-tight text-slate-500 dark:text-slate-400 uppercase">
                Pull to refresh ledger ({Math.round(progressRatio * 100)}%)
              </span>
            </>
          )}
        </div>
      </motion.div>

      {/* Desktop / Quick manual sync floating pill trigger */}
      <div className="w-full flex justify-end px-4 sm:px-6 pt-2 pb-0 -mb-2">
        <button
          onClick={triggerManualRefresh}
          disabled={refreshState === 'refreshing'}
          id="btn-manual-sync-ledger"
          title="Immediate Ledger Sync from Database"
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider font-bold bg-slate-100 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 border border-slate-200 dark:border-white/10 transition-all shadow-sm active:scale-95 disabled:opacity-50"
        >
          <RefreshCw className={`w-3 h-3 ${refreshState === 'refreshing' ? 'animate-spin text-indigo-600' : ''}`} />
          <span>{refreshState === 'refreshing' ? 'Syncing...' : 'Sync Ledger'}</span>
        </button>
      </div>

      {/* Child View Content */}
      <div className="w-full">
        {children}
      </div>
    </div>
  );
};
