
import React, { useState, useEffect } from 'react';
import { CurrencyConverter } from './CurrencyConverter';
import { RealtimeCurrencyConverter } from './RealtimeCurrencyConverter';
import { CurrencyTradeView } from './CurrencyTradeView';
import { CurrencySwapRateAlerts } from './CurrencySwapRateAlerts';
import { XIcon, BellIcon, ArrowsRightLeftIcon } from './Icons';
import { NotificationType } from '../types';
import { priceTrackerService } from '../services/priceTrackerService';

interface CurrencyConverterModalProps {
  onClose: () => void;
  balances?: { usd: number; btc: number };
  accounts?: any[];
  setAccounts?: React.Dispatch<React.SetStateAction<any[]>>;
  cryptoHoldings?: any[];
  setCryptoHoldings?: React.Dispatch<React.SetStateAction<any[]>>;
  onSwap?: (fromId: string, toId: string, fromAmount: number, toAmount: number, rate: number, symbol: string) => void;
  addNotification?: (type: NotificationType, title: string, message: string, linkTo?: any, metadata?: any) => void;
}

export const CurrencyConverterModal: React.FC<CurrencyConverterModalProps> = ({ 
  onClose, 
  balances, 
  accounts, 
  setAccounts, 
  cryptoHoldings, 
  setCryptoHoldings, 
  onSwap,
  addNotification 
}) => {
  const [activeTab, setActiveTab] = useState<'trade' | 'alerts' | 'calculator'>('trade');
  const [tradeInitialPair, setTradeInitialPair] = useState<{ from: string; to: string } | null>(null);
  const [alertsInitialPair, setAlertsInitialPair] = useState<{ from: string; to: string } | null>(null);
  const [activeAlertsCount, setActiveAlertsCount] = useState<number>(() => priceTrackerService.getActiveAlerts().length);

  useEffect(() => {
    const unsub = priceTrackerService.subscribe(alerts => {
      setActiveAlertsCount(alerts.filter(a => a.isActive && !a.isTriggered).length);
    });
    return unsub;
  }, []);

  const handleSelectPairForTrade = (from: string, to: string) => {
    setTradeInitialPair({ from, to });
    setActiveTab('trade');
  };

  const handleSwitchToAlerts = (from: string, to: string) => {
    setAlertsInitialPair({ from, to });
    setActiveTab('alerts');
  };

  return (
    <div 
      className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[100] flex flex-col items-center justify-center p-3 sm:p-4 animate-fade-in overflow-y-auto"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-xl relative animate-fade-in-up flex flex-col gap-3.5 my-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Floating Segmented Pill Tab Switcher */}
        <div className="flex bg-slate-900/90 backdrop-blur-md p-1.5 rounded-2xl border border-slate-800 shadow-2xl max-w-md mx-auto w-full shrink-0">
          <button
            onClick={() => setActiveTab('trade')}
            className={`flex-1 py-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all duration-300 flex items-center justify-center gap-1.5 ${
              activeTab === 'trade' 
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.35)]' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ArrowsRightLeftIcon className="w-3.5 h-3.5" />
            Trade & Swap
          </button>

          <button
            onClick={() => setActiveTab('alerts')}
            className={`flex-1 py-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all duration-300 flex items-center justify-center gap-1.5 ${
              activeTab === 'alerts' 
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.35)]' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <BellIcon className="w-3.5 h-3.5 text-amber-400" />
            <span>Price Tracker</span>
            {activeAlertsCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[9px] font-mono font-bold bg-amber-400 text-slate-950">
                {activeAlertsCount}
              </span>
            )}
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
          </button>

          <button
            onClick={() => setActiveTab('calculator')}
            className={`flex-1 py-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all duration-300 flex items-center justify-center gap-1.5 ${
              activeTab === 'calculator' 
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.35)]' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Converter
          </button>
        </div>

        {/* Modal Content */}
        <div className="relative w-full">
          <button 
            onClick={onClose}
            title="Close modal"
            className="absolute -top-3 -right-2 sm:-right-3 w-9 h-9 bg-slate-800 hover:bg-slate-700 rounded-full flex items-center justify-center text-white z-30 border border-slate-700 shadow-xl transition-transform hover:scale-110 active:scale-95"
          >
            <XIcon className="w-5 h-5" />
          </button>
          
          {activeTab === 'trade' && (
            <CurrencyTradeView
              balances={balances}
              accounts={accounts}
              setAccounts={setAccounts}
              cryptoHoldings={cryptoHoldings}
              setCryptoHoldings={setCryptoHoldings}
              onSwap={onSwap}
              onClose={onClose}
              addNotification={addNotification}
              onSwitchToAlerts={handleSwitchToAlerts}
              initialPair={tradeInitialPair}
            />
          )}

          {activeTab === 'alerts' && (
            <CurrencySwapRateAlerts
              onSelectPairForTrade={handleSelectPairForTrade}
              addNotification={addNotification}
              initialPair={alertsInitialPair}
            />
          )}

          {activeTab === 'calculator' && (
            <RealtimeCurrencyConverter 
              onClose={onClose} 
              onSwitchToAlerts={handleSwitchToAlerts}
              addNotification={addNotification}
            />
          )}
        </div>
      </div>
    </div>
  );
};
