import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, 
  Clock, 
  Truck, 
  Plane, 
  ShieldCheck, 
  AlertCircle, 
  RefreshCw, 
  ChevronRight, 
  Sparkles, 
  Timer, 
  CheckCircle2, 
  SlidersHorizontal,
  Compass,
  ArrowRight,
  Shield,
  Zap,
  Building2,
  MapPin,
  CalendarCheck
} from 'lucide-react';
import { ATMCardShipment } from '../types';
import { 
  calculateEstimatedArrival, 
  CARRIER_PROFILES, 
  CalculatedTransitETA 
} from '../services/transitCalculator';

interface DynamicTransitDateCalculatorProps {
  shipment: ATMCardShipment;
  onApplyCalculatedDate?: (newDate: string, newTime: string) => void;
  className?: string;
  isCompact?: boolean;
}

export const DynamicTransitDateCalculator: React.FC<DynamicTransitDateCalculatorProps> = ({
  shipment,
  onApplyCalculatedDate,
  className = '',
  isCompact = false
}) => {
  const [selectedCarrierOverride, setSelectedCarrierOverride] = useState<string>('');
  const [includeWeekendRule, setIncludeWeekendRule] = useState<boolean>(true);
  const [isRecalculating, setIsRecalculating] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [showBreakdown, setShowBreakdown] = useState<boolean>(false);
  const [appliedToast, setAppliedToast] = useState<boolean>(false);

  // Live clock for precise countdown
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Compute transit ETA dynamically
  const etaData: CalculatedTransitETA = useMemo(() => {
    return calculateEstimatedArrival(shipment, selectedCarrierOverride || undefined, includeWeekendRule);
  }, [shipment, selectedCarrierOverride, includeWeekendRule]);

  // Live countdown calculation
  const countdown = useMemo(() => {
    if (shipment.currentStage === 'delivered') {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, isPassed: true };
    }
    const diff = Math.max(0, etaData.estimatedArrivalDate.getTime() - currentTime.getTime());
    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return { days, hours, minutes, seconds, isPassed: diff <= 0 };
  }, [etaData.estimatedArrivalDate, currentTime, shipment.currentStage]);

  // Simulate refresh / re-calculation
  const handleRecalculate = () => {
    setIsRecalculating(true);
    setTimeout(() => {
      setIsRecalculating(false);
    }, 500);
  };

  const handleApplyToShipment = () => {
    if (onApplyCalculatedDate) {
      onApplyCalculatedDate(etaData.formattedDateOnly, etaData.formattedTimeOnly);
      setAppliedToast(true);
      setTimeout(() => setAppliedToast(false), 3000);
    }
  };

  return (
    <div 
      id={`transit-date-calculator-${shipment.id}`}
      className={`bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 space-y-6 shadow-sm ${className}`}
    >
      {/* Header with Title and Recalculate Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/80 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Timer className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base md:text-lg font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              Carrier Transit & Dynamic Date Calculator
              <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                LIVE
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Real-time ETA algorithmic synthesis based on {etaData.carrier.name} transit metrics.
            </p>
          </div>
        </div>

        <button
          onClick={handleRecalculate}
          className="self-start sm:self-auto flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          title="Recalculate based on real-time transit status"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRecalculating ? 'animate-spin' : ''}`} />
          Recalculate
        </button>
      </div>

      {/* Main Calculated ETA Hero Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-950 to-black text-white relative overflow-hidden border border-slate-800 shadow-xl">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Plane className="w-36 h-36" />
        </div>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          
          {/* Left: Computed Arrival Date & Window */}
          <div className="lg:col-span-7 space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400 flex items-center gap-1">
                <CalendarCheck className="w-3.5 h-3.5" /> Calculated Estimated Arrival
              </span>
              <span className="text-[10px] text-slate-400">•</span>
              <span className="text-[10px] font-mono text-emerald-400 font-bold">
                {etaData.confidenceScore}% SLA Confidence
              </span>
            </div>

            <h4 className="text-2xl md:text-3xl font-black text-white tracking-tight leading-tight">
              {etaData.formattedDateOnly}
            </h4>
            <p className="text-sm font-semibold text-slate-300 flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-400" /> Target Window: <span className="font-mono text-white">{etaData.formattedTimeOnly}</span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/10 text-slate-200">
                {etaData.relativeTimeLabel}
              </span>
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2 text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3 text-slate-400" /> {etaData.transitDistanceEstimatedKm.toLocaleString()} KM Total Transit
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-400" /> {etaData.securityClearanceStatus}
              </span>
            </div>
          </div>

          {/* Right: Real-Time Dynamic Countdown Clock */}
          <div className="lg:col-span-5 bg-white/5 backdrop-blur-md p-4.5 rounded-2xl border border-white/10 flex flex-col justify-center space-y-2.5">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center justify-between">
              <span>Time Remaining to Delivery</span>
              <span className="text-indigo-400 font-mono">LIVE TIMER</span>
            </p>

            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-2 rounded-xl bg-black/40 border border-white/5">
                <p className="text-lg md:text-xl font-black font-mono text-white">{String(countdown.days).padStart(2, '0')}</p>
                <p className="text-[9px] font-bold text-slate-400 uppercase">Days</p>
              </div>
              <div className="p-2 rounded-xl bg-black/40 border border-white/5">
                <p className="text-lg md:text-xl font-black font-mono text-white">{String(countdown.hours).padStart(2, '0')}</p>
                <p className="text-[9px] font-bold text-slate-400 uppercase">Hours</p>
              </div>
              <div className="p-2 rounded-xl bg-black/40 border border-white/5">
                <p className="text-lg md:text-xl font-black font-mono text-white">{String(countdown.minutes).padStart(2, '0')}</p>
                <p className="text-[9px] font-bold text-slate-400 uppercase">Mins</p>
              </div>
              <div className="p-2 rounded-xl bg-black/40 border border-white/5">
                <p className="text-lg md:text-xl font-black font-mono text-emerald-400">{String(countdown.seconds).padStart(2, '0')}</p>
                <p className="text-[9px] font-bold text-slate-400 uppercase">Secs</p>
              </div>
            </div>

            {onApplyCalculatedDate && (
              <button
                onClick={handleApplyToShipment}
                className="w-full mt-2 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-colors flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/30"
              >
                <Sparkles className="w-3.5 h-3.5" /> Sync ETA with Shipment Record
              </button>
            )}
          </div>

        </div>
      </div>

      {appliedToast && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4" /> Estimated arrival date synced to active tracking record!
        </motion.div>
      )}

      {/* Transit Parameters & Carrier Matrix Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* Active Carrier Service Level */}
        <div className="p-4.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-2.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-indigo-500" /> Carrier Service Speed Tier
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              {etaData.carrier.code}
            </span>
          </label>

          <select
            value={selectedCarrierOverride || etaData.carrier.name}
            onChange={(e) => setSelectedCarrierOverride(e.target.value)}
            className="w-full text-xs font-semibold py-2.5 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {Object.keys(CARRIER_PROFILES).map((carrierName) => (
              <option key={carrierName} value={carrierName}>
                {carrierName} ({CARRIER_PROFILES[carrierName].nominalTransitHours}h nominal)
              </option>
            ))}
          </select>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Escort Protocol: <strong className="text-slate-700 dark:text-slate-300">{etaData.carrier.escortSecurityLevel}</strong>
          </p>
        </div>

        {/* Dynamic Route Rules & Weekend Calculation */}
        <div className="p-4.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex flex-col justify-between space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                24/7 Diplomatic Priority Clearance
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Ignore weekend freight halts for sovereign cards.
              </p>
            </div>
            <input
              type="checkbox"
              checked={includeWeekendRule}
              onChange={(e) => setIncludeWeekendRule(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-600"
            />
          </div>

          <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
            <span className="text-slate-500">Route Weather Risk:</span>
            <span className={`font-bold ${
              etaData.weatherDelayRisk === 'None' ? 'text-emerald-500' : etaData.weatherDelayRisk === 'Minimal' ? 'text-sky-500' : 'text-amber-500'
            }`}>
              {etaData.weatherDelayRisk} Delay Factor ({etaData.healthAdjustmentHours > 0 ? `+${etaData.healthAdjustmentHours}h` : `${etaData.healthAdjustmentHours}h`})
            </span>
          </div>
        </div>

      </div>

      {/* Expandable Algorithmic Breakdown Accordion */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <button
          onClick={() => setShowBreakdown(prev => !prev)}
          className="w-full p-4 flex justify-between items-center bg-slate-50/70 dark:bg-slate-800/40 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-500" />
            Algorithmic Transit Duration Breakdown
          </span>
          <span className="text-indigo-600 dark:text-indigo-400 font-mono text-[11px]">
            {showBreakdown ? 'Hide Formula' : 'View Variables'}
          </span>
        </button>

        <AnimatePresence>
          {showBreakdown && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="p-5 space-y-3 bg-white dark:bg-slate-900 text-xs border-t border-slate-200 dark:border-slate-800"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 space-y-1">
                  <span className="text-slate-400 text-[10px] uppercase font-bold">Base Flight/Drive</span>
                  <p className="text-base font-black font-mono text-slate-900 dark:text-white">{etaData.breakdown.baseTransitHours} hrs</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 space-y-1">
                  <span className="text-slate-400 text-[10px] uppercase font-bold">Customs Verification</span>
                  <p className="text-base font-black font-mono text-slate-900 dark:text-white">+{etaData.breakdown.customsInspectionHours} hrs</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 space-y-1">
                  <span className="text-slate-400 text-[10px] uppercase font-bold">Courier Last-Mile</span>
                  <p className="text-base font-black font-mono text-slate-900 dark:text-white">+{etaData.breakdown.lastMileDeliveryHours} hrs</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 space-y-1">
                  <span className="text-slate-400 text-[10px] uppercase font-bold">Status Variance</span>
                  <p className="text-base font-black font-mono text-slate-900 dark:text-white">
                    {etaData.breakdown.varianceOffsetHours > 0 ? `+${etaData.breakdown.varianceOffsetHours}` : etaData.breakdown.varianceOffsetHours} hrs
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-mono">
                Formula: ETA = (Base Transit [{etaData.breakdown.baseTransitHours}h] + Customs [{etaData.breakdown.customsInspectionHours}h] + Last-Mile [{etaData.breakdown.lastMileDeliveryHours}h] + Offset [{etaData.breakdown.varianceOffsetHours}h]) × (1 - Completed Weight [{etaData.stageProgressPercent}%]) = <strong>{etaData.remainingHours}h {etaData.remainingMinutes}m remaining</strong>.
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

    </div>
  );
};

export default DynamicTransitDateCalculator;
