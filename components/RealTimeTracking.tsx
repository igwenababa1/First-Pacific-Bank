import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Package, 
  CreditCard, 
  Search, 
  X, 
  CheckCircle2, 
  Clock, 
  Truck, 
  Plane, 
  ShieldCheck, 
  MapPin, 
  QrCode, 
  Copy, 
  ExternalLink, 
  Sparkles, 
  Navigation, 
  ChevronRight, 
  AlertCircle, 
  Radio, 
  Phone, 
  Lock, 
  RefreshCw, 
  ArrowRight,
  Fingerprint,
  Cpu,
  Layers,
  FileText,
  SlidersHorizontal,
  Check,
  Calendar,
  Timer,
  LocateFixed,
  Route,
  Activity
} from 'lucide-react';
import { ATMCardShipment, CardShipmentStage, Shipment } from '../types';
import { ATMCardShipmentMap } from './ATMCardShipmentMap';
import { DynamicTransitDateCalculator } from './DynamicTransitDateCalculator';

interface RealTimeTrackingProps {
  shipments: ATMCardShipment[];
  mainParcelShipment?: Shipment;
  onUpdateCardShipment?: (updatedShipment: ATMCardShipment) => void;
  onActivateCard?: (cardId: string) => void;
  onOpenSupport?: () => void;
}

// ---------------------------------------------------------------------------
// Flutter-Inspired Architecture Components: FadeSlideIn & _Gutter
// ---------------------------------------------------------------------------

interface FadeSlideInProps {
  delay?: number;
  duration?: number;
  className?: string;
  children: React.ReactNode;
}

export const FadeSlideIn: React.FC<FadeSlideInProps> = ({ 
  delay = 0, 
  duration = 0.4, 
  className = '', 
  children 
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const _Gutter: React.FC<{ children: React.ReactNode; className?: string }> = ({ 
  children, 
  className = '' 
}) => {
  return (
    <div className={`w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${className}`}>
      {children}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Progress Stepper Stage Configuration
// ---------------------------------------------------------------------------

const STAGES: { key: CardShipmentStage; label: string; sub: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'processing', label: 'Processing', sub: 'Laser Milling & Key Injection', icon: Cpu },
  { key: 'shipped', label: 'Shipped', sub: 'Air Manifest & Custody Lock', icon: Package },
  { key: 'in_transit', label: 'In Transit', sub: 'High-Security Diplomatic Transit', icon: Truck },
  { key: 'out_for_delivery', label: 'Out for Delivery', sub: 'Local Courier Hand-off', icon: Navigation },
  { key: 'delivered', label: 'Delivered', sub: 'Safe Handover & Ready to Activate', icon: ShieldCheck }
];

const getStageIndex = (stage: CardShipmentStage): number => {
  const index = STAGES.findIndex(s => s.key === stage);
  return index >= 0 ? index : 0;
};

// ---------------------------------------------------------------------------
// Main Real-Time Tracking Component
// ---------------------------------------------------------------------------

export const RealTimeTracking: React.FC<RealTimeTrackingProps> = ({
  shipments: initialShipments,
  mainParcelShipment,
  onUpdateCardShipment,
  onActivateCard,
  onOpenSupport
}) => {
  const [cardShipments, setCardShipments] = useState<ATMCardShipment[]>(initialShipments);
  const [selectedShipmentId, setSelectedShipmentId] = useState<string>(
    initialShipments[0]?.id || ''
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filter, setFilter] = useState<string>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [showActivationModal, setShowActivationModal] = useState<boolean>(false);
  const [newPin, setNewPin] = useState<string>('');
  const [pinConfirmed, setPinConfirmed] = useState<boolean>(false);
  const [isActivating, setIsActivating] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'stepper' | 'calculator' | 'telemetry' | 'directives'>('stepper');
  const [showSuccessToast, setShowSuccessToast] = useState<string | null>(null);

  // Active Selected Card Shipment
  const currentCard = useMemo(() => {
    return cardShipments.find(s => s.id === selectedShipmentId) || cardShipments[0];
  }, [cardShipments, selectedShipmentId]);

  // Handle syncing dynamically calculated arrival date
  const handleApplyCalculatedDate = (newDate: string, newTime: string) => {
    if (!currentCard) return;
    const updatedCard: ATMCardShipment = {
      ...currentCard,
      estimatedDeliveryDate: newDate,
      estimatedDeliveryTime: newTime,
    };
    setCardShipments(prev => prev.map(s => s.id === updatedCard.id ? updatedCard : s));
    if (onUpdateCardShipment) onUpdateCardShipment(updatedCard);
    setShowSuccessToast(`Shipment ETA dynamically synced to ${newDate} (${newTime})`);
    setTimeout(() => setShowSuccessToast(null), 3500);
  };

  // Filtering options
  const filterOptions = [
    { key: 'ALL', label: 'All Items', count: cardShipments.length },
    { key: 'ATM_CARDS', label: 'ATM Cards', count: cardShipments.length },
    { key: 'processing', label: 'Processing', count: cardShipments.filter(s => s.currentStage === 'processing').length },
    { key: 'shipped', label: 'Shipped', count: cardShipments.filter(s => s.currentStage === 'shipped').length },
    { key: 'in_transit', label: 'In Transit', count: cardShipments.filter(s => s.currentStage === 'in_transit').length },
    { key: 'delivered', label: 'Delivered', count: cardShipments.filter(s => s.currentStage === 'delivered').length }
  ];

  // Filtered shipments
  const filteredShipments = useMemo(() => {
    return cardShipments.filter(shipment => {
      const matchesSearch = 
        shipment.cardNickname.toLowerCase().includes(searchQuery.toLowerCase()) ||
        shipment.trackingNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        shipment.carrier.toLowerCase().includes(searchQuery.toLowerCase()) ||
        shipment.cardLast4.includes(searchQuery) ||
        shipment.destinationAddress.city.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      if (filter === 'ALL' || filter === 'ATM_CARDS') return true;
      return shipment.currentStage === filter;
    });
  }, [cardShipments, searchQuery, filter]);

  // Copy tracking number with UI feedback
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setShowSuccessToast(`Tracking code ${text} copied to clipboard!`);
    setTimeout(() => {
      setCopiedId(null);
      setShowSuccessToast(null);
    }, 3000);
  };

  // Simulate Next Step in the Delivery Lifecycle
  const handleSimulateNextStep = () => {
    if (!currentCard) return;
    setIsSimulating(true);

    const currentIndex = getStageIndex(currentCard.currentStage);
    const nextIndex = Math.min(currentIndex + 1, STAGES.length - 1);
    const nextStage = STAGES[nextIndex].key;

    setTimeout(() => {
      const updatedEvents = currentCard.events.map((evt, idx) => {
        if (idx <= nextIndex) {
          return { ...evt, isCompleted: true, isCurrent: idx === nextIndex };
        }
        return { ...evt, isCompleted: false, isCurrent: false };
      });

      const updatedCard: ATMCardShipment = {
        ...currentCard,
        currentStage: nextStage,
        events: updatedEvents,
        telemetry: currentCard.telemetry ? {
          ...currentCard.telemetry,
          speedMph: nextStage === 'delivered' ? 0 : nextStage === 'in_transit' ? 62 : 25,
          transitMethod: nextStage === 'delivered' ? 'Delivered & Handed Over' : currentCard.telemetry.transitMethod
        } : undefined
      };

      setCardShipments(prev => prev.map(s => s.id === updatedCard.id ? updatedCard : s));
      if (onUpdateCardShipment) onUpdateCardShipment(updatedCard);
      setIsSimulating(false);
      setShowSuccessToast(`Status updated: ${STAGES[nextIndex].label} recorded in real-time!`);
      setTimeout(() => setShowSuccessToast(null), 3500);
    }, 600);
  };

  // Complete ATM Card Activation
  const handleCompleteActivation = () => {
    if (!currentCard) return;
    setIsActivating(true);
    setTimeout(() => {
      const updatedCard: ATMCardShipment = {
        ...currentCard,
        cardActivated: true
      };
      setCardShipments(prev => prev.map(s => s.id === updatedCard.id ? updatedCard : s));
      if (onUpdateCardShipment) onUpdateCardShipment(updatedCard);
      if (onActivateCard && currentCard.cardId) onActivateCard(currentCard.cardId);
      setIsActivating(false);
      setShowActivationModal(false);
      setPinConfirmed(true);
      setShowSuccessToast(`ATM Card ${currentCard.cardNickname} is now active and ready for global usage!`);
      setTimeout(() => setShowSuccessToast(null), 4000);
    }, 1200);
  };

  const currentStageIndex = currentCard ? getStageIndex(currentCard.currentStage) : 0;
  const progressPercent = Math.round((currentStageIndex / (STAGES.length - 1)) * 100);

  // Card theme helper
  const getCardStyle = (color: string) => {
    switch (color) {
      case 'gold':
        return 'from-amber-400 via-amber-500 to-yellow-600 text-slate-950 shadow-amber-500/20';
      case 'platinum':
        return 'from-slate-200 via-slate-300 to-slate-400 text-slate-900 shadow-slate-400/20';
      case 'emerald':
        return 'from-emerald-600 via-teal-700 to-slate-900 text-white shadow-emerald-700/20';
      case 'obsidian':
      default:
        return 'from-slate-900 via-slate-950 to-black text-white border border-slate-700/50 shadow-slate-950/40';
    }
  };

  const _step = 0.08;

  return (
    <div id="real-time-card-tracking-engine" className="w-full space-y-6">
      
      {/* Toast Notification Alert */}
      <AnimatePresence>
        {showSuccessToast && (
          <motion.div 
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 right-6 z-50 bg-slate-900 text-white border border-emerald-500/40 shadow-2xl px-5 py-4 rounded-2xl flex items-center gap-3"
          >
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold">{showSuccessToast}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. Page Header (FadeSlideIn delay: _step * 0) */}
      <FadeSlideIn delay={_step * 0}>
        <_Gutter>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900/90 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                  <Radio className="w-3 h-3 animate-pulse text-sky-500" /> Live Satellite Tracking
                </span>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {cardShipments.length} Active Card Dispatches
                </span>
              </div>
              <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                ATM Card Logistics & Real-Time Tracking
              </h2>
              <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400">
                Track production, high-security courier custody, encrypted flight routing, and physical card delivery.
              </p>
            </div>

            <div className="flex items-center gap-3 self-start md:self-auto">
              <button
                onClick={handleSimulateNextStep}
                disabled={isSimulating || currentStageIndex === STAGES.length - 1}
                id="btn-simulate-tracking-step"
                className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 border ${
                  currentStageIndex === STAGES.length - 1
                    ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed dark:bg-slate-800 dark:border-slate-700'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-500 shadow-md shadow-indigo-600/20 hover:scale-[1.02] active:scale-[0.98]'
                }`}
                title="Advance the live courier milestone simulation"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSimulating ? 'animate-spin' : ''}`} />
                {isSimulating ? 'Updating Radar...' : 'Advance Next Milestone'}
              </button>
            </div>
          </div>
        </_Gutter>
      </FadeSlideIn>

      {/* 2. Search Field (FadeSlideIn delay: _step * 1) */}
      <FadeSlideIn delay={_step * 1}>
        <_Gutter>
          <div className="relative flex items-center">
            <div className="absolute left-4.5 pointer-events-none text-slate-400 dark:text-slate-500 flex items-center">
              <Search className="w-4 h-4" />
            </div>
            <input
              id="input-search-parcel"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Tracking ID, Card name, Last 4 digits, or Delivery City..."
              className="w-full bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-xs md:text-sm font-medium py-3.5 pl-11 pr-24 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
            />
            <div className="absolute right-3 flex items-center gap-1.5">
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  aria-label="Clear search query"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200/60 dark:border-slate-700/60">
                {filteredShipments.length} Result{filteredShipments.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>
        </_Gutter>
      </FadeSlideIn>

      {/* 3. Filter Chip Bar (FadeSlideIn delay: _step * 2) */}
      <FadeSlideIn delay={_step * 2}>
        <_Gutter>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
              <SlidersHorizontal className="w-3 h-3" /> Filter:
            </span>
            {filterOptions.map((opt) => {
              const isSelected = filter === opt.key;
              return (
                <button
                  key={opt.key}
                  id={`filter-chip-${opt.key.toLowerCase()}`}
                  onClick={() => setFilter(opt.key)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 border ${
                    isSelected
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-sm'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}>
                    {opt.count}
                  </span>
                </button>
              );
            })}
          </div>
        </_Gutter>
      </FadeSlideIn>

      {/* 4. Shipment Cards Selector Carousel */}
      <FadeSlideIn delay={_step * 3}>
        <_Gutter>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {filteredShipments.map((item) => {
              const isSelected = item.id === currentCard?.id;
              const stageIdx = getStageIndex(item.currentStage);
              const isDelivered = item.currentStage === 'delivered';

              return (
                <div
                  key={item.id}
                  id={`card-shipment-selector-${item.id}`}
                  onClick={() => setSelectedShipmentId(item.id)}
                  className={`cursor-pointer p-4 rounded-2xl border transition-all text-left relative overflow-hidden group ${
                    isSelected
                      ? 'bg-white dark:bg-slate-900 border-indigo-500 ring-2 ring-indigo-500/20 shadow-lg'
                      : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-sm'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center bg-gradient-to-br ${getCardStyle(item.cardColor)} shadow-sm`}>
                        <CreditCard className="w-4 h-4 text-inherit" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[130px]">
                          {item.cardNickname}
                        </h4>
                        <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                          •••• {item.cardLast4}
                        </p>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${
                      isDelivered 
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                    }`}>
                      {STAGES[stageIdx]?.label || item.currentStage}
                    </span>
                  </div>

                  <div className="space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <div className="flex justify-between items-center font-mono">
                      <span>{item.trackingNumber}</span>
                      <span className="font-bold text-slate-700 dark:text-slate-300">{item.estimatedDeliveryDate}</span>
                    </div>
                  </div>

                  {/* Micro Progress Bar */}
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full mt-3 overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-500 rounded-full ${
                        isDelivered ? 'bg-emerald-500' : 'bg-indigo-600'
                      }`}
                      style={{ width: `${Math.round((stageIdx / (STAGES.length - 1)) * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </_Gutter>
      </FadeSlideIn>

      {/* 5. Primary Active Shipment Dashboard & Progress Stepper */}
      {currentCard && (
        <FadeSlideIn delay={_step * 4}>
          <_Gutter>
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
              
              {/* Header Details Bar */}
              <div className="p-6 md:p-8 bg-slate-50/70 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                  {/* Luxury Card Mockup Preview */}
                  <div className={`w-36 h-22 rounded-xl p-3 bg-gradient-to-br ${getCardStyle(currentCard.cardColor)} shadow-md flex flex-col justify-between shrink-0 relative overflow-hidden`}>
                    <div className="flex justify-between items-center">
                      <Cpu className="w-4 h-4 opacity-80" />
                      <span className="text-[8px] font-black uppercase tracking-wider opacity-90">{currentCard.cardType}</span>
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-[10px] font-mono tracking-wider">•••• •••• •••• {currentCard.cardLast4}</p>
                      <p className="text-[8px] uppercase tracking-widest font-bold truncate opacity-80">{currentCard.cardholderName}</p>
                    </div>
                    <div className="absolute -right-4 -bottom-4 w-12 h-12 rounded-full bg-white/10 blur-sm pointer-events-none" />
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xl font-black text-slate-900 dark:text-white">
                        {currentCard.cardNickname}
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                        {currentCard.carrier}
                      </span>
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1 font-mono font-bold text-slate-700 dark:text-slate-300">
                        Tracking: {currentCard.trackingNumber}
                      </span>
                      <button
                        onClick={() => handleCopy(currentCard.trackingNumber, currentCard.id)}
                        className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors flex items-center gap-1 text-[11px] font-bold"
                        title="Copy tracking code"
                      >
                        {copiedId === currentCard.id ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                        {copiedId === currentCard.id ? 'Copied' : 'Copy'}
                      </button>
                      <span>•</span>
                      <span>Seal: <span className="font-mono text-slate-600 dark:text-slate-300">{currentCard.securitySealNumber}</span></span>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Target: <span className="font-semibold text-slate-700 dark:text-slate-200">{currentCard.destinationAddress.street}, {currentCard.destinationAddress.city}, {currentCard.destinationAddress.state}</span>
                    </p>
                  </div>
                </div>

                {/* Status & Delivery Countdown */}
                <div className="flex flex-row lg:flex-col lg:items-end justify-between items-center gap-3 bg-white dark:bg-slate-800/80 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/60 shrink-0">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Estimated Delivery</p>
                    <p className="text-base font-black text-slate-900 dark:text-white">
                      {currentCard.estimatedDeliveryDate} • {currentCard.estimatedDeliveryTime}
                    </p>
                  </div>
                  {currentCard.cardActivated ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Activated & Online
                    </span>
                  ) : currentCard.currentStage === 'delivered' ? (
                    <button
                      onClick={() => setShowActivationModal(true)}
                      className="px-4 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 transition-all flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Activate ATM Card Now
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                      <Clock className="w-3.5 h-3.5" /> Secure Transit Active
                    </span>
                  )}
                </div>
              </div>

              {/* Navigation Tabs (Progress Stepper / Dynamic Date Calculator / Live GPS Map / Directives) */}
              <div className="flex flex-wrap items-center border-b border-slate-200 dark:border-slate-800 px-6 pt-3 gap-2 bg-slate-50/40 dark:bg-slate-900">
                <button
                  onClick={() => setActiveTab('stepper')}
                  className={`pb-3 px-3 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
                    activeTab === 'stepper'
                      ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" /> Progress Stepper & Milestones
                </button>
                <button
                  onClick={() => setActiveTab('calculator')}
                  className={`pb-3 px-3 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
                    activeTab === 'calculator'
                      ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" /> Dynamic ETA & Date Calculator
                </button>
                <button
                  onClick={() => setActiveTab('telemetry')}
                  className={`pb-3 px-3 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
                    activeTab === 'telemetry'
                      ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Navigation className="w-3.5 h-3.5" /> Live GPS & Interactive Map
                </button>
                <button
                  onClick={() => setActiveTab('directives')}
                  className={`pb-3 px-3 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
                    activeTab === 'directives'
                      ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" /> Courier & Directives
                </button>
              </div>

              {/* TAB CONTENT 1: PROGRESS STEPPER WITH SUBTLE SMOOTH ANIMATIONS */}
              {activeTab === 'stepper' && (
                <div className="p-6 md:p-10 space-y-10">
                  
                  {/* Visual Stepper Track */}
                  <div className="space-y-6">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                          Transit Progress:
                        </span>
                        <motion.span 
                          key={progressPercent}
                          initial={{ scale: 1.2, color: '#6366f1' }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                          className="text-slate-900 dark:text-white font-black font-mono text-sm"
                        >
                          {progressPercent}%
                        </motion.span>
                      </div>

                      <motion.div 
                        key={currentCard.currentStage}
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35 }}
                        className="font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60"
                      >
                        <Radio className="w-3.5 h-3.5 animate-pulse text-indigo-600 dark:text-indigo-400" />
                        <span>Stage: {STAGES[currentStageIndex]?.label}</span>
                      </motion.div>
                    </div>

                    {/* Progress Bar Container with Fluid Spring Motion */}
                    <div className="relative pt-2">
                      <div className="w-full bg-slate-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden p-0.5 border border-slate-200 dark:border-slate-700/60 relative">
                        <motion.div
                          className="h-full bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-500 rounded-full relative"
                          initial={{ width: 0 }}
                          animate={{ width: `${progressPercent}%` }}
                          transition={{ type: 'spring', stiffness: 120, damping: 18 }}
                        >
                          {/* Animated Shimmer Flare on Progress Bar */}
                          <motion.div
                            animate={{ x: ['-100%', '200%'] }}
                            transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
                            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent w-20"
                          />
                        </motion.div>
                      </div>

                      {/* Smooth Interactive Stepper Nodes */}
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-6">
                        {STAGES.map((stg, idx) => {
                          const isPast = idx < currentStageIndex;
                          const isCurrent = idx === currentStageIndex;
                          const isFuture = idx > currentStageIndex;
                          const IconComp = stg.icon;

                          return (
                            <motion.div 
                              key={stg.key}
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.3, delay: idx * 0.05 }}
                              className={`relative p-3 rounded-2xl text-center flex flex-col items-center space-y-2 transition-all duration-300 ${
                                isCurrent
                                  ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-2 border-indigo-500 shadow-md shadow-indigo-500/10'
                                  : isPast
                                  ? 'bg-slate-50 dark:bg-slate-800/60 border border-emerald-500/30'
                                  : 'bg-transparent border border-slate-200 dark:border-slate-800/80 opacity-60'
                              }`}
                            >
                              {/* Glowing Pulse Ring for Active Step */}
                              <div className="relative">
                                {isCurrent && (
                                  <motion.div
                                    animate={{ scale: [1, 1.35, 1], opacity: [0.7, 0, 0.7] }}
                                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                                    className="absolute -inset-1.5 rounded-2xl bg-indigo-500/30 -z-10"
                                  />
                                )}

                                <motion.div
                                  layout
                                  transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                                  className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                                    isCurrent
                                      ? 'bg-indigo-600 text-white ring-4 ring-indigo-500/25 shadow-lg'
                                      : isPast
                                      ? 'bg-emerald-500 text-white shadow-sm'
                                      : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700'
                                  }`}
                                >
                                  {isPast ? (
                                    <Check className="w-4 h-4 text-white" />
                                  ) : (
                                    <IconComp className="w-4 h-4" />
                                  )}
                                </motion.div>
                              </div>

                              <div className="space-y-0.5">
                                <span className={`text-[11px] font-bold block leading-tight ${
                                  isCurrent 
                                    ? 'text-indigo-600 dark:text-indigo-400 font-extrabold' 
                                    : isPast 
                                    ? 'text-slate-900 dark:text-white font-bold' 
                                    : 'text-slate-400'
                                }`}>
                                  {stg.label}
                                </span>
                                <span className="text-[9px] text-slate-400 dark:text-slate-500 leading-tight block">
                                  {stg.sub}
                                </span>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Detailed Step-by-Step Checkpoint Timeline */}
                  <div className="space-y-4 pt-6 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5" /> Chain of Custody & Audit Timeline
                      </h4>
                      <span className="text-[11px] font-mono text-slate-400">
                        {currentCard.events.length} Verification Events Logged
                      </span>
                    </div>

                    <div className="space-y-3.5">
                      <AnimatePresence mode="popLayout">
                        {currentCard.events.map((evt, idx) => {
                          return (
                            <motion.div 
                              key={evt.id}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              transition={{ duration: 0.25, delay: idx * 0.04 }}
                              className={`p-4.5 rounded-2xl border transition-all flex items-start gap-4 ${
                                evt.isCurrent
                                  ? 'bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800/80 shadow-sm'
                                  : evt.isCompleted
                                  ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                                  : 'bg-slate-50/50 dark:bg-slate-900/30 border-dashed border-slate-200 dark:border-slate-800 opacity-60'
                              }`}
                            >
                              <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 transition-all ${
                                evt.isCurrent
                                  ? 'bg-indigo-600 text-white ring-4 ring-indigo-500/20 shadow-md'
                                  : evt.isCompleted
                                  ? 'bg-emerald-500 text-white'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                              }`}>
                                {evt.isCompleted ? <Check className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                              </div>

                              <div className="flex-1 space-y-1">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                                  <h5 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                    {evt.title}
                                    {evt.isCurrent && (
                                      <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-indigo-600 text-white">
                                        Active Point
                                      </span>
                                    )}
                                  </h5>
                                  <span className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400">
                                    {evt.timestamp}
                                  </span>
                                </div>

                                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                  {evt.description}
                                </p>

                                <div className="flex items-center gap-3 pt-1 text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                                  <span className="flex items-center gap-1">
                                    <MapPin className="w-3 h-3 text-slate-400" /> {evt.location}
                                  </span>
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>
                  </div>

                </div>
              )}

              {/* TAB CONTENT 2: DYNAMIC TRANSIT DATE CALCULATOR */}
              {activeTab === 'calculator' && (
                <div className="p-6 md:p-10 space-y-6">
                  <DynamicTransitDateCalculator 
                    shipment={currentCard}
                    onApplyCalculatedDate={handleApplyCalculatedDate}
                  />
                </div>
              )}

              {/* TAB CONTENT 3: INTERACTIVE GPS MAP & TELEMETRY */}
              {activeTab === 'telemetry' && (
                <div className="p-6 md:p-10 space-y-6">
                  
                  {/* Interactive GPS Map Component */}
                  <ATMCardShipmentMap shipment={currentCard} />

                  {/* Telemetry Sensor Gauges */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                    
                    <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 space-y-2">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Transport Velocity</p>
                      <p className="text-2xl font-black text-slate-900 dark:text-white font-mono">
                        {currentCard.telemetry?.speedMph || 0} <span className="text-sm font-normal text-slate-500">MPH</span>
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Method: {currentCard.telemetry?.transitMethod || 'Armored Transport'}
                      </p>
                    </div>

                    <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 space-y-2">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Storage Climate Control</p>
                      <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                        {currentCard.telemetry?.tempC || 21.0} <span className="text-sm font-normal text-slate-500">°C</span>
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Status: Nominal Environmental Range
                      </p>
                    </div>

                    <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 space-y-2">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Cryptographic Tamper Sensor</p>
                      <p className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                        <ShieldCheck className="w-6 h-6 text-emerald-500" /> Secure
                      </p>
                      <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                        0 Tamper Events Detected
                      </p>
                    </div>

                  </div>

                </div>
              )}

              {/* TAB CONTENT 4: COURIER & DIRECTIVES */}
              {activeTab === 'directives' && (
                <div className="p-6 md:p-10 space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    
                    <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-4">
                      <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider flex items-center gap-2">
                        <Fingerprint className="w-4 h-4 text-indigo-500" /> Authorized Courier Protocol
                      </h4>
                      <div className="space-y-2">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          Assigned Officer: {currentCard.courierName || 'Diplomatic Secure Escort'}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Direct Contact: <span className="font-mono font-bold text-slate-700 dark:text-slate-300">{currentCard.courierPhone || '+1 (800) 555-0199'}</span>
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Verification: Government-issued Photo ID & Biometric Handshake required upon physical handover.
                        </p>
                      </div>
                    </div>

                    <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-4">
                      <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider flex items-center gap-2">
                        <FileText className="w-4 h-4 text-indigo-500" /> Delivery Instructions
                      </h4>
                      <p className="text-xs text-slate-700 dark:text-slate-300 italic border-l-2 border-indigo-500 pl-3">
                        "{currentCard.specialInstructions || 'Direct hand-off to principal only. Biometric authorization required.'}"
                      </p>
                      <div className="flex gap-2 pt-2">
                        <button 
                          onClick={() => {
                            if (onOpenSupport) onOpenSupport();
                            else setShowSuccessToast('Concierge service notified of delivery preferences.');
                          }}
                          className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-700 text-slate-800 dark:text-white border border-slate-200 dark:border-slate-600 hover:bg-slate-100 transition-colors"
                        >
                          Modify Delivery Directives
                        </button>
                      </div>
                    </div>

                  </div>
                </div>
              )}

            </div>
          </_Gutter>
        </FadeSlideIn>
      )}

      {/* 6. ATM Card Activation Modal */}
      <AnimatePresence>
        {showActivationModal && currentCard && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 md:p-8 space-y-6"
            >
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white">
                    Activate Your ATM Card
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Verify delivery of {currentCard.cardNickname} (•••• {currentCard.cardLast4}).
                  </p>
                </div>
                <button
                  onClick={() => setShowActivationModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Seal Serial Code:</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">{currentCard.securitySealNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Cardholder:</span>
                    <span className="font-bold text-slate-900 dark:text-white">{currentCard.cardholderName}</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Set 4-Digit ATM PIN
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••"
                    className="w-full text-center tracking-[1em] text-2xl font-mono py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <p className="text-[10px] text-slate-400 text-center">
                    This PIN will be immediately provisioned to global ATM networks.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowActivationModal(false)}
                  className="flex-1 py-3 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCompleteActivation}
                  disabled={newPin.length !== 4 || isActivating}
                  className={`flex-1 py-3 rounded-xl text-xs font-bold text-white transition-all flex items-center justify-center gap-2 ${
                    newPin.length === 4 && !isActivating
                      ? 'bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/20'
                      : 'bg-slate-300 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {isActivating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  {isActivating ? 'Provisioning...' : 'Confirm & Activate'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default RealTimeTracking;
