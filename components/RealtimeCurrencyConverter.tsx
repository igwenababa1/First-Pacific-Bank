import React, { useState, useEffect, useMemo } from 'react';
import { useCurrency } from '../contexts/CurrencyContext';
import { CURRENCIES_LIST, EXCHANGE_RATES } from './constants';
import { CurrencySelector } from './CurrencySelector';
import { 
    ArrowsRightLeftIcon, 
    SparklesIcon, 
    CheckCircleIcon, 
    TrendingUpIcon, 
    InfoIcon,
    TrashIcon,
    ActivityIcon,
    ChevronDownIcon,
    BellIcon,
    PlusIcon
} from './Icons';
import { getFlagUrl } from '../utils/flags';
import { priceTrackerService, PriceTrackingAlert } from '../services/priceTrackerService';
import { NotificationType } from '../types';

interface SavedConversion {
    id: string;
    fromCode: string;
    fromAmount: number;
    toCode: string;
    toAmount: number;
    rate: number;
    timestamp: Date;
}

export const RealtimeCurrencyConverter: React.FC<{ 
    onClose?: () => void;
    onSwitchToAlerts?: (from: string, to: string) => void;
    addNotification?: (type: any, title: string, message: string, linkTo?: any, metadata?: any) => void;
}> = ({ onClose, onSwitchToAlerts, addNotification }) => {
    const { rates, displayCurrency, setDisplayCurrency, formatCurrency } = useCurrency();
    
    // Core Converter State
    const [fromCurrency, setFromCurrency] = useState('USD');
    const [toCurrency, setToCurrency] = useState('EUR');
    const [amount, setAmount] = useState('100');
    const [savedConversions, setSavedConversions] = useState<SavedConversion[]>([]);
    const [justSaved, setJustSaved] = useState(false);
    const [justAppliedDisplay, setJustAppliedDisplay] = useState(false);

    // Price Tracking State
    const [showPriceTrackerForm, setShowPriceTrackerForm] = useState(false);
    const [trackerCondition, setTrackerCondition] = useState<'ABOVE' | 'BELOW'>('ABOVE');
    const [trackerCustomRate, setTrackerCustomRate] = useState('');
    const [trackerAlertCreated, setTrackerAlertCreated] = useState(false);
    const [activePairAlerts, setActivePairAlerts] = useState<PriceTrackingAlert[]>([]);

    // Initial load: Set target currency to display currency if it is different from source
    useEffect(() => {
        if (displayCurrency && displayCurrency !== 'USD') {
            setToCurrency(displayCurrency);
        }
    }, [displayCurrency]);

    // Format display currency changes nicely
    const handleSetDisplayCurrency = () => {
        setDisplayCurrency(toCurrency);
        setJustAppliedDisplay(true);
        setTimeout(() => setJustAppliedDisplay(false), 2000);
    };

    // Calculate conversion rates
    const fromRate = useMemo(() => rates[fromCurrency] || EXCHANGE_RATES[fromCurrency] || 1, [rates, fromCurrency]);
    const toRate = useMemo(() => rates[toCurrency] || EXCHANGE_RATES[toCurrency] || 1, [rates, toCurrency]);
    
    // 1 FromCurrency = X ToCurrency
    const conversionRate = useMemo(() => {
        if (fromRate === 0) return 0;
        return toRate / fromRate;
    }, [fromRate, toRate]);

    // Sync active alerts for current pair
    useEffect(() => {
        const updateAlerts = () => {
            const alerts = priceTrackerService.getAlertsForPair(fromCurrency, toCurrency)
                .filter(a => a.isActive && !a.isTriggered);
            setActivePairAlerts(alerts);
        };
        updateAlerts();
        const unsub = priceTrackerService.subscribe(() => updateAlerts());
        return unsub;
    }, [fromCurrency, toCurrency]);

    // Initialize custom rate input default when toggled
    useEffect(() => {
        if (conversionRate > 0) {
            const decimals = conversionRate > 100 ? 2 : 4;
            const defaultTarget = conversionRate * 1.02; // +2% by default
            setTrackerCustomRate(defaultTarget.toFixed(decimals));
        }
    }, [conversionRate, fromCurrency, toCurrency]);

    const handleCreateTargetRateAlert = (e: React.FormEvent) => {
        e.preventDefault();
        const targetRate = parseFloat(trackerCustomRate);
        if (isNaN(targetRate) || targetRate <= 0) return;

        priceTrackerService.addAlert({
            fromCurrency,
            toCurrency,
            targetRate,
            condition: trackerCondition,
            createdRate: conversionRate,
            notifyInApp: true,
            notifyBrowser: true,
            notifySound: true,
            notes: `Price tracking from Currency Converter (${fromCurrency}➔${toCurrency})`
        });

        setTrackerAlertCreated(true);
        setShowPriceTrackerForm(false);
        setTimeout(() => setTrackerAlertCreated(false), 3000);

        if (addNotification) {
            const decimals = targetRate > 100 ? 2 : 4;
            addNotification(
                NotificationType.ALERT,
                `🎯 Price Alert Active: ${fromCurrency}/${toCurrency}`,
                `Monitoring live rates for ${trackerCondition === 'ABOVE' ? '≥' : '≤'} ${targetRate.toFixed(decimals)} ${toCurrency}. We'll notify you when hit.`
            );
        }
    };

    const handleApplyDelta = (pct: number) => {
        const newRate = conversionRate * (1 + pct / 100);
        const decimals = conversionRate > 100 ? 2 : 4;
        setTrackerCustomRate(newRate.toFixed(decimals));
        setTrackerCondition(pct >= 0 ? 'ABOVE' : 'BELOW');
    };
    
    const inverseRate = useMemo(() => (conversionRate > 0 ? 1 / conversionRate : 0), [conversionRate]);
    
    const numericAmount = parseFloat(amount) || 0;
    const convertedAmount = numericAmount * conversionRate;

    // Load saved conversions on mount
    useEffect(() => {
        try {
            const saved = localStorage.getItem('fpb_saved_currency_conversions');
            if (saved) {
                const parsed = JSON.parse(saved);
                setSavedConversions(parsed.map((item: any) => ({
                    ...item,
                    timestamp: new Date(item.timestamp)
                })));
            }
        } catch (e) {
            console.error("Failed to load saved conversions", e);
        }
    }, []);

    // Save calculation to history
    const handleSaveConversion = () => {
        if (numericAmount <= 0) return;
        
        const newRecord: SavedConversion = {
            id: `conv_${Date.now()}`,
            fromCode: fromCurrency,
            fromAmount: numericAmount,
            toCode: toCurrency,
            toAmount: convertedAmount,
            rate: conversionRate,
            timestamp: new Date()
        };

        const updated = [newRecord, ...savedConversions].slice(0, 10); // Keep last 10
        setSavedConversions(updated);
        localStorage.setItem('fpb_saved_currency_conversions', JSON.stringify(updated));

        setJustSaved(true);
        setTimeout(() => setJustSaved(false), 2000);
    };

    // Delete a saved conversion
    const handleDeleteSaved = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        const updated = savedConversions.filter(item => item.id !== id);
        setSavedConversions(updated);
        localStorage.setItem('fpb_saved_currency_conversions', JSON.stringify(updated));
    };

    // Load a saved conversion back into converter
    const handleLoadSaved = (item: SavedConversion) => {
        setFromCurrency(item.fromCode);
        setToCurrency(item.toCode);
        setAmount(item.fromAmount.toString());
    };

    // Quick Currency Pair Quick-pads
    const popularPairs = [
        { from: 'EUR', to: 'USD' },
        { from: 'GBP', to: 'USD' },
        { from: 'USD', to: 'JPY' },
        { from: 'BTC', to: 'USD' },
        { from: 'USD', to: 'CAD' },
        { from: 'GBP', to: 'EUR' }
    ];

    // Quick Selectors
    const popularCurrencies = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'INR', 'BTC'];

    const handleSwapCurrencies = () => {
        const temp = fromCurrency;
        setFromCurrency(toCurrency);
        setToCurrency(temp);
        if (convertedAmount > 0) {
            setAmount(Number(convertedAmount.toFixed(4)).toString());
        }
    };

    // Quick percent/multiplier shortcuts
    const handleApplyShortcut = (value: number) => {
        setAmount(value.toString());
    };

    // Popular list values matching the numeric amount
    const otherCurrenciesList = useMemo(() => {
        return popularCurrencies
            .filter(code => code !== fromCurrency)
            .map(code => {
                const targetRate = rates[code] || EXCHANGE_RATES[code] || 1;
                const crossRate = targetRate / fromRate;
                const valueOfAmount = numericAmount * crossRate;
                const info = CURRENCIES_LIST.find(c => c.code === code);
                return {
                    code,
                    rate: crossRate,
                    totalValue: valueOfAmount,
                    symbol: info?.symbol || '$',
                    countryCode: info?.countryCode || 'US',
                    name: info?.name || ''
                };
            });
    }, [fromCurrency, fromRate, rates, numericAmount]);

    const fromCurrencyInfo = CURRENCIES_LIST.find(c => c.code === fromCurrency);
    const toCurrencyInfo = CURRENCIES_LIST.find(c => c.code === toCurrency);

    return (
        <div className="bg-[#0c121e] rounded-[2.5rem] shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden relative font-sans flex flex-col min-h-[620px] w-full max-w-lg mx-auto">
            {/* Ambient Background FX */}
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20 pointer-events-none"></div>
            
            {/* Header */}
            <div className="p-6 relative z-10 bg-slate-50 dark:bg-slate-900  border-b border-slate-100 dark:border-white/10 flex justify-between items-center">
                <div>
                    <h2 className="text-xl font-black text-[#0F172A] dark:text-white tracking-tight flex items-center gap-2">
                        <SparklesIcon className="w-5 h-5 text-amber-400 animate-pulse" /> Real-Time Rate Desk
                    </h2>
                    <div className="flex items-center gap-2 mt-1">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></div>
                        <span className="text-[10px] font-bold text-[#0F172A] dark:text-white uppercase tracking-widest flex items-center gap-1">
                            Live Exchange Streams Active
                        </span>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <div className="text-right text-[10px] font-mono text-[#0F172A] hidden sm:block">
                        Base System: USD
                    </div>
                    {onClose && (
                        <button onClick={onClose} className="p-2 bg-slate-200 dark:bg-slate-900 rounded-full hover:bg-slate-300 dark:hover:bg-white transition-colors">
                            <ChevronDownIcon className="w-5 h-5 text-[#0F172A] dark:text-white" />
                        </button>
                    )}
                </div>
            </div>

            {/* Scrollable Converter Body */}
            <div className="p-6 flex-grow overflow-y-auto custom-scrollbar relative z-10 space-y-5 max-h-[70vh]">
                
                {/* SOURCE ELEMENT */}
                <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-4 shadow-lg">
                    <div className="flex justify-between items-center text-xs">
                        <span className="text-[10px] font-bold text-[#0F172A] uppercase tracking-widest">Source Currency</span>
                        <span className="font-mono text-[10px] text-[#0F172A]">Rate: {fromRate.toFixed(4)} / USD</span>
                    </div>
                    
                    <div className="flex items-center gap-4">
                        <CurrencySelector 
                            selectedCurrency={fromCurrency}
                            onSelect={(c) => setFromCurrency(c)}
                            label="Source currency selection"
                            className="bg-slate-100 hover:bg-slate-200 border border-slate-200 dark:border-white/10 p-2 pl-3 group"
                        />
                        <input 
                            type="number" 
                            value={amount}
                            onChange={e => setAmount(e.target.value)}
                            placeholder="0.00"
                            className="bg-transparent text-right text-3xl font-mono font-bold text-[#0F172A] dark:text-white outline-none w-full placeholder-slate-700 focus:ring-0"
                            min="0"
                        />
                    </div>

                    {/* Numeric Presets */}
                    <div className="flex gap-2 justify-end">
                        {[10, 50, 100, 500, 1000].map(val => (
                            <button
                                key={val}
                                onClick={() => handleApplyShortcut(val)}
                                className={`text-[10px] font-bold px-2 py-1 rounded transition-colors ${numericAmount === val ? 'bg-primary text-[#0F172A]' : 'bg-white hover:bg-neutral-800 text-[#0F172A]'}`}
                            >
                                {fromCurrencyInfo?.symbol || ''}{val}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Central Interconnection */}
                <div className="flex justify-center -my-3.5 relative z-20">
                    <button 
                        onClick={handleSwapCurrencies}
                        title="Swap Currencies"
                        className="bg-white dark:bg-slate-900 border-4 border-[#0c121e] rounded-full p-2.5 shadow-xl hover:bg-slate-100 dark:hover:bg-slate-700 hover:scale-110 transition-all text-primary"
                    >
                        <ArrowsRightLeftIcon className="w-5 h-5 rotate-90" />
                    </button>
                </div>

                {/* TARGET ELEMENT */}
                <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 space-y-4 shadow-lg">
                    <div className="flex justify-between items-center text-xs">
                        <span className="text-[10px] font-bold text-[#0F172A] uppercase tracking-widest">Target Currency</span>
                        <span className="font-mono text-[10px] text-[#0F172A]">Rate: {toRate.toFixed(4)} / USD</span>
                    </div>
                    
                    <div className="flex items-center gap-4">
                        <CurrencySelector 
                            selectedCurrency={toCurrency}
                            onSelect={(c) => setToCurrency(c)}
                            label="Target currency selection"
                            className="bg-slate-100 hover:bg-slate-200 border border-slate-200 dark:border-white/10 p-2 pl-3 group"
                        />
                        <div className="text-right w-full">
                            <p className="text-3xl font-mono font-bold text-emerald-400 truncate select-all">
                                {toCurrencyInfo?.symbol || ''}{' '}
                                {convertedAmount.toLocaleString(undefined, {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: ['BTC', 'ETH'].includes(toCurrency) ? 6 : 4
                                })}
                            </p>
                        </div>
                    </div>

                    {/* Meta Action Elements inside Target box */}
                    <div className="flex justify-between items-center pt-1">
                        <p className="text-[10px] text-[#0F172A] flex items-center gap-1">
                            <InfoIcon className="w-3 h-3 text-[#0F172A] shrink-0" />
                            Inverse: 1 {toCurrency} ≈ {inverseRate.toFixed(4)} {fromCurrency}
                        </p>
                        {displayCurrency !== toCurrency ? (
                            <button
                                onClick={handleSetDisplayCurrency}
                                className={`text-[10px] font-bold px-3 py-1.5 rounded-lg border flex items-center gap-1 transition-all ${
                                    justAppliedDisplay 
                                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300' 
                                    : 'bg-white border-slate-300 text-[#0F172A] hover:bg-white'
                                }`}
                            >
                                {justAppliedDisplay ? (
                                    <>
                                        <CheckCircleIcon className="w-3 h-3" />
                                        Applied!
                                    </>
                                ) : (
                                    'Set as App Display Currency'
                                )}
                            </button>
                        ) : (
                            <span className="text-[9px] font-bold text-emerald-500 bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-500/20">
                                Active Display Currency
                            </span>
                        )}
                    </div>
                </div>

                {/* Exchange Rates Stream Info */}
                <div className="bg-slate-50 dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-white/10 space-y-2.5">
                    <div className="flex justify-between items-center text-xs">
                        <span className="text-[#0F172A] font-semibold">Standard Exchange Rate</span>
                        <span className="text-[#0F172A] dark:text-white font-mono font-bold">1 {fromCurrency} = {conversionRate.toFixed(4)} {toCurrency}</span>
                    </div>
                    <div className="h-px bg-slate-200 dark:bg-slate-900"></div>
                    <div className="flex justify-between text-[11px] text-[#0F172A] font-mono">
                        <span>Fee Tier</span>
                        <span className="text-emerald-400 font-bold">0.00% FREE (Standard Calc)</span>
                    </div>
                </div>

                {/* Live Price Tracker & Target Rate Alert Card */}
                <div className="bg-slate-900/90 border border-amber-500/30 rounded-3xl p-5 space-y-4 shadow-xl relative overflow-hidden">
                    {/* Background Subtle Gradient Glow */}
                    <div className="absolute -top-12 -right-12 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
                    
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                                <BellIcon className="w-4 h-4" />
                            </div>
                            <div>
                                <h4 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-2">
                                    Price Tracker & Alerts
                                    {activePairAlerts.length > 0 && (
                                        <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-black bg-amber-500 text-slate-950">
                                            {activePairAlerts.length} Active
                                        </span>
                                    )}
                                </h4>
                                <p className="text-[10px] text-slate-400">Notify me when {fromCurrency}/{toCurrency} hits target rate</p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => setShowPriceTrackerForm(prev => !prev)}
                            className="px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 flex items-center gap-1"
                        >
                            {showPriceTrackerForm ? (
                                'Cancel'
                            ) : (
                                <>
                                    <PlusIcon className="w-3 h-3" />
                                    <span>Track Rate</span>
                                </>
                            )}
                        </button>
                    </div>

                    {/* Feedback Toast */}
                    {trackerAlertCreated && (
                        <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 rounded-2xl flex items-center gap-2 text-emerald-300 text-xs font-bold animate-fade-in">
                            <CheckCircleIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span>Price tracker active! You will be notified instantly when target is hit.</span>
                        </div>
                    )}

                    {/* Active Alerts for this Pair */}
                    {activePairAlerts.length > 0 && !showPriceTrackerForm && (
                        <div className="space-y-2">
                            {activePairAlerts.map(alert => {
                                const decimals = conversionRate > 100 ? 2 : 4;
                                const distancePct = conversionRate > 0 ? ((alert.targetRate - conversionRate) / conversionRate) * 100 : 0;
                                return (
                                    <div 
                                        key={alert.id}
                                        className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-3 text-xs"
                                    >
                                        <div className="flex items-center gap-2.5">
                                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
                                            <div>
                                                <p className="font-mono font-bold text-white">
                                                    Target: {alert.condition === 'ABOVE' ? '≥' : '≤'} {alert.targetRate.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })} {alert.toCurrency}
                                                </p>
                                                <p className="text-[10px] text-slate-400 font-mono">
                                                    Current: {conversionRate.toFixed(decimals)} • Gap: {distancePct > 0 ? `+${distancePct.toFixed(2)}%` : `${distancePct.toFixed(2)}%`}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-1.5">
                                            {onSwitchToAlerts && (
                                                <button
                                                    type="button"
                                                    onClick={() => onSwitchToAlerts(fromCurrency, toCurrency)}
                                                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold"
                                                >
                                                    Manage
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => priceTrackerService.deleteAlert(alert.id)}
                                                className="p-1 rounded-lg bg-slate-800 hover:bg-rose-900/40 text-slate-400 hover:text-rose-400"
                                                title="Remove Alert"
                                            >
                                                <TrashIcon className="w-3 h-3" />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Inline Quick Alert Creator Form */}
                    {showPriceTrackerForm && (
                        <form onSubmit={handleCreateTargetRateAlert} className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3 animate-fade-in">
                            <div className="flex justify-between items-center text-[10px] uppercase font-bold text-slate-400">
                                <span>Notify When Rate Hits:</span>
                                <span className="text-amber-400 font-mono">Live: 1 {fromCurrency} = {conversionRate.toFixed(conversionRate > 100 ? 2 : 4)} {toCurrency}</span>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => setTrackerCondition('ABOVE')}
                                    className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                                        trackerCondition === 'ABOVE'
                                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 shadow-sm'
                                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                                    }`}
                                >
                                    ≥ Rise Above
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setTrackerCondition('BELOW')}
                                    className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                                        trackerCondition === 'BELOW'
                                            ? 'bg-rose-500/20 border-rose-500 text-rose-300 shadow-sm'
                                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                                    }`}
                                >
                                    ≤ Drop Below
                                </button>
                            </div>

                            <div className="relative">
                                <input
                                    type="number"
                                    step="any"
                                    value={trackerCustomRate}
                                    onChange={e => setTrackerCustomRate(e.target.value)}
                                    placeholder="Enter target exchange rate"
                                    className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono font-bold text-sm outline-none focus:border-amber-400"
                                    required
                                />
                                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
                                    {toCurrency}
                                </span>
                            </div>

                            {/* Shortcut Percentage Buttons */}
                            <div className="flex flex-wrap gap-1.5 justify-between">
                                {[-5, -2, -1, 1, 2, 5].map(delta => (
                                    <button
                                        key={delta}
                                        type="button"
                                        onClick={() => handleApplyDelta(delta)}
                                        className="flex-1 py-1 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[10px] font-mono font-bold text-slate-300 text-center"
                                    >
                                        {delta > 0 ? `+${delta}%` : `${delta}%`}
                                    </button>
                                ))}
                            </div>

                            <button
                                type="submit"
                                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20"
                            >
                                <BellIcon className="w-3.5 h-3.5" />
                                Activate Price Tracker
                            </button>
                        </form>
                    )}

                    {/* Quick Link to Alert Desk */}
                    {onSwitchToAlerts && (
                        <div className="flex justify-between items-center text-[10px] text-slate-400 pt-1">
                            <span>Audio chime & push notifications enabled</span>
                            <button
                                type="button"
                                onClick={() => onSwitchToAlerts(fromCurrency, toCurrency)}
                                className="text-amber-400 hover:underline font-bold flex items-center gap-1"
                            >
                                Open Price Tracker Desk ➔
                            </button>
                        </div>
                    )}
                </div>

                {/* Quick Currency Pairs Shortcut Matrix */}
                <div className="space-y-2">
                    <p className="text-[10px] font-black text-[#0F172A] uppercase tracking-wider">Common Exchange Anchors</p>
                    <div className="grid grid-cols-3 gap-2">
                        {popularPairs.map(pair => {
                            const active = fromCurrency === pair.from && toCurrency === pair.to;
                            return (
                                <button
                                    key={`${pair.from}-${pair.to}`}
                                    onClick={() => {
                                        setFromCurrency(pair.from);
                                        setToCurrency(pair.to);
                                    }}
                                    className={`py-2 px-3 rounded-xl border text-[11px] font-bold text-center transition-all ${
                                        active 
                                        ? 'bg-primary/20 border-primary text-primary-300' 
                                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 text-[#0F172A] hover:bg-slate-900 hover:text-white'
                                    }`}
                                >
                                    {pair.from} ➔ {pair.to}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Popular Rates Desk Multi-Cross Table */}
                {numericAmount > 0 && (
                    <div className="space-y-3 bg-slate-50 dark:bg-slate-800 p-4 rounded-3xl border border-slate-900">
                        <div className="flex justify-between items-center">
                            <p className="text-[10px] font-black text-[#0F172A] uppercase tracking-wider flex items-center gap-1">
                                <TrendingUpIcon className="w-3 h-3 text-emerald-400" /> Current Value Cross-Rates
                            </p>
                            <span className="text-[9px] text-[#0F172A] font-mono">Based on {fromCurrencyInfo?.symbol || ''}{numericAmount}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            {otherCurrenciesList.slice(0, 6).map(cross => (
                                <button
                                    key={cross.code}
                                    onClick={() => setToCurrency(cross.code)}
                                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-100 border border-slate-200 hover:border-slate-300 transition-colors text-left"
                                >
                                    <div className="flex items-center space-x-2">
                                        <img 
                                            src={getFlagUrl(cross.countryCode)} 
                                            alt={cross.name} 
                                            className="w-5 h-5 rounded-full object-cover shrink-0" 
                                        />
                                        <div>
                                            <p className="text-xs font-bold text-[#0F172A] dark:text-white">{cross.code}</p>
                                            <p className="text-[9px] text-[#0F172A] truncate max-w-[80px]">{cross.name}</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs font-mono font-bold text-[#0F172A]">
                                            {cross.symbol}{' '}
                                            {cross.totalValue.toLocaleString(undefined, {
                                                maximumFractionDigits: ['BTC', 'ETH'].includes(cross.code) ? 6 : 2,
                                                minimumFractionDigits: 2
                                            })}
                                        </p>
                                        <p className="text-[8px] text-[#0F172A] font-mono">1➔{cross.rate.toFixed(3)}</p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Save Calculation Call to Action */}
                <button
                    onClick={handleSaveConversion}
                    disabled={numericAmount <= 0}
                    className={`w-full py-4 rounded-2xl font-black uppercase tracking-wider text-xs shadow-xl transition-all flex items-center justify-center gap-2 ${
                        justSaved 
                        ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/10' 
                        : 'bg-primary hover:bg-opacity-90 text-slate-950 shadow-primary/10 hover:-translate-y-0.5 active:translate-y-0 active:scale-98 disabled:opacity-70 disabled:pointer-events-none'
                    }`}
                >
                    {justSaved ? (
                        <>
                            <CheckCircleIcon className="w-4 h-4 text-slate-950" />
                            Conversion Bookmarked!
                        </>
                    ) : (
                        <>
                            <CheckCircleIcon className="w-4 h-4" />
                            Bookmark This Conversion
                        </>
                    )}
                </button>

                {/* Saved Conversions Register */}
                {savedConversions.length > 0 && (
                    <div className="space-y-2">
                        <div className="flex justify-between items-center">
                            <p className="text-[10px] font-black text-[#0F172A] uppercase tracking-widest flex items-center gap-1">
                                <ActivityIcon className="w-3.5 h-3.5 text-[#0F172A]" /> Bookmarked Conversions ({savedConversions.length})
                            </p>
                            <button
                                onClick={() => {
                                    setSavedConversions([]);
                                    localStorage.removeItem('fpb_saved_currency_conversions');
                                }}
                                className="text-[9px] text-rose-500 hover:underline font-bold"
                            >
                                Clear All
                            </button>
                        </div>
                        <ul className="space-y-1.5 h-28 overflow-y-auto scrollbar-hide pr-1">
                            {savedConversions.map(item => (
                                <li 
                                    key={item.id}
                                    onClick={() => handleLoadSaved(item)}
                                    className="flex items-center justify-between p-3 rounded-xl bg-slate-100 border border-slate-900 hover:bg-slate-100 cursor-pointer group transition-all"
                                >
                                    <div className="text-left">
                                        <p className="text-xs font-mono font-bold text-[#0F172A]">
                                            {item.fromAmount} {item.fromCode} ➔ {item.toAmount.toLocaleString(undefined, { maximumFractionDigits: 4 })} {item.toCode}
                                        </p>
                                        <p className="text-[8px] text-[#0F172A] font-mono">
                                            Rate: {item.rate.toFixed(4)} • {new Date(item.timestamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                                        </p>
                                    </div>
                                    <button
                                        onClick={(e) => handleDeleteSaved(item.id, e)}
                                        className="p-1 text-[#0F172A] hover:text-rose-500 bg-white hover:bg-rose-500 rounded transition-colors dark:bg-slate-800"
                                        title="Delete Bookmark"
                                    >
                                        <TrashIcon className="w-3 h-3" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </div>
    );
};
