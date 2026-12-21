import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  TrendingUp, 
  TrendingDown, 
  RefreshCw, 
  ArrowRightLeft, 
  Check, 
  ShieldCheck,
  Globe
} from 'lucide-react';
import { useCurrency } from '../contexts/CurrencyContext';
import { EXCHANGE_RATES } from './constants';
import { getFlagUrl } from '../utils/flags';
import { ContextTooltip } from './ContextTooltip';

interface ForexRatesWidgetProps {
  totalNetWorth?: number;
  onOpenCurrencyConverter?: () => void;
  className?: string;
  compact?: boolean;
}

interface MajorCurrencyConfig {
  code: 'EUR' | 'GBP' | 'JPY';
  symbol: string;
  name: string;
  countryCode: string;
  baselineRate: number;
  pipDecimals: number;
  typical24hChange: number;
}

const MAJOR_CURRENCIES: MajorCurrencyConfig[] = [
  {
    code: 'EUR',
    symbol: '€',
    name: 'Eurozone Euro',
    countryCode: 'eu',
    baselineRate: 0.9204,
    pipDecimals: 4,
    typical24hChange: +0.18,
  },
  {
    code: 'GBP',
    symbol: '£',
    name: 'British Pound Sterling',
    countryCode: 'gb',
    baselineRate: 0.7912,
    pipDecimals: 4,
    typical24hChange: -0.06,
  },
  {
    code: 'JPY',
    symbol: '¥',
    name: 'Japanese Yen',
    countryCode: 'jp',
    baselineRate: 151.42,
    pipDecimals: 2,
    typical24hChange: +0.29,
  },
];

export const ForexRatesWidget: React.FC<ForexRatesWidgetProps> = ({
  totalNetWorth = 1250000,
  onOpenCurrencyConverter,
  className = '',
}) => {
  const { 
    displayCurrency, 
    setDisplayCurrency, 
    rates, 
    formatCurrency, 
    lastUpdated, 
    refreshRates, 
    isLoadingRates 
  } = useCurrency();

  const [quoteMode, setQuoteMode] = useState<'USD_TO_CUR' | 'CUR_TO_USD'>('USD_TO_CUR');
  const [isRefreshingManual, setIsRefreshingManual] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [secondsAgo, setSecondsAgo] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      if (lastUpdated) {
        const diffSecs = Math.floor((Date.now() - lastUpdated.getTime()) / 1000);
        setSecondsAgo(Math.max(0, diffSecs));
      }
    }, 10000);
    return () => clearInterval(timer);
  }, [lastUpdated]);

  const handleManualRefresh = async () => {
    setIsRefreshingManual(true);
    try {
      if (refreshRates) {
        await refreshRates();
      }
    } finally {
      setTimeout(() => {
        setIsRefreshingManual(false);
        setNotification('Interbank spot rates synchronized.');
        setTimeout(() => setNotification(null), 3000);
      }, 600);
    }
  };

  const handleSelectBalanceCurrency = (code: string) => {
    setDisplayCurrency(code);
    const currencyName = code === 'USD' ? 'United States Dollar (USD)' : code;
    setNotification(`Reporting currency set to ${currencyName}.`);
    setTimeout(() => setNotification(null), 3500);
  };

  const computedRates = useMemo(() => {
    return MAJOR_CURRENCIES.map(curr => {
      const rawRate = rates[curr.code] || EXCHANGE_RATES[curr.code] || curr.baselineRate;
      const rateUsdToCur = rawRate;
      const rateCurToUsd = rawRate > 0 ? 1 / rawRate : 1;
      const convertedWealth = totalNetWorth * rawRate;

      const halfSpread = rawRate * 0.00015;
      const bid = rawRate - halfSpread;
      const ask = rawRate + halfSpread;

      return {
        ...curr,
        rateUsdToCur,
        rateCurToUsd,
        convertedWealth,
        bid,
        ask,
        isActive: displayCurrency === curr.code,
      };
    });
  }, [rates, totalNetWorth, displayCurrency]);

  return (
    <div
      className={`bank-widget-card relative overflow-hidden rounded-3xl bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 shadow-widget p-6 text-slate-900 dark:text-white font-sans ${className}`}
    >
      {/* HEADER SECTION */}
      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
            <ContextTooltip
              title="Interbank Foreign Exchange Desk"
              category="SETTLEMENT"
              formula="Institutional Mid-Market Spot · 1.5 bps Spread"
              content="Wholesale interbank spot pricing across G10 currency pairs (EUR, GBP, JPY) for consolidated statement reporting and cross-border wire settlement."
              side="bottom"
              align="start"
            >
              <span className="text-amber-600 dark:text-amber-300 font-semibold flex items-center gap-1.5 cursor-help">
                <Globe className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                Interbank Foreign Exchange Desk
              </span>
            </ContextTooltip>
            <span aria-hidden="true">·</span>
            <span>G10 Spot Reference</span>
          </div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5 font-serif">
            <span>Foreign Exchange & Reporting Currency</span>
            {displayCurrency !== 'USD' && (
              <span className="text-xs font-sans font-semibold text-amber-700 dark:text-amber-300 bg-amber-500/10 px-2.5 py-0.5 rounded-lg border border-amber-500/30">
                Active Currency: {displayCurrency}
              </span>
            )}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Select a major currency below to convert your consolidated net worth and account balances.
          </p>
        </div>

        {/* CONTROLS & REFRESH */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => handleSelectBalanceCurrency('USD')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 border ${
              displayCurrency === 'USD'
                ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-sm'
                : 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/10'
            }`}
            title="Set Reporting Currency to Base USD"
          >
            <img src={getFlagUrl('us')} alt="USD" referrerPolicy="no-referrer" className="w-4 h-3 object-cover rounded-xs" />
            <span>USD (Base)</span>
            {displayCurrency === 'USD' && <Check className="w-3.5 h-3.5 ml-0.5" />}
          </button>

          <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <button
              onClick={() => setQuoteMode('USD_TO_CUR')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors ${
                quoteMode === 'USD_TO_CUR'
                  ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Show rates as 1 USD = Foreign Currency"
            >
              1 USD =
            </button>
            <button
              onClick={() => setQuoteMode('CUR_TO_USD')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors ${
                quoteMode === 'CUR_TO_USD'
                  ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Show rates as 1 Foreign Currency = USD"
            >
              Inverse
            </button>
          </div>

          <button
            onClick={handleManualRefresh}
            disabled={isRefreshingManual || isLoadingRates}
            className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-colors disabled:opacity-50 flex items-center gap-1.5 text-xs font-medium"
            title="Synchronize Spot Rates"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingManual || isLoadingRates ? 'animate-spin text-amber-500 dark:text-amber-400' : ''}`} />
            <span className="hidden sm:inline tabular-nums">
              {secondsAgo === 0 ? 'Synced' : `${secondsAgo}s ago`}
            </span>
          </button>

          {onOpenCurrencyConverter && (
            <button
              onClick={onOpenCurrencyConverter}
              className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
              title="Open Currency Conversion Desk"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Convert Funds</span>
            </button>
          )}
        </div>
      </div>

      {/* FEEDBACK NOTIFICATION */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -8, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -8, height: 0 }}
            className="relative z-20 mt-3 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-xs flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>{notification}</span>
            </div>
            {displayCurrency !== 'USD' && (
              <button
                onClick={() => handleSelectBalanceCurrency('USD')}
                className="text-xs underline hover:text-slate-950 dark:hover:text-white font-semibold"
              >
                Return to USD
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* MAJOR CURRENCY CARDS (EUR, GBP, JPY) */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
        {computedRates.map((curr, idx) => {
          const isUp = curr.typical24hChange >= 0;

          return (
            <motion.div
              key={curr.code}
              initial={{ opacity: 0, y: 20, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.42, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -3, scale: 1.01 }}
              className={`group relative p-4 rounded-2xl transition-colors duration-200 border ${
                curr.isActive
                  ? 'bg-amber-50/70 dark:bg-slate-900 border-amber-400/70 dark:border-amber-400/60 shadow-lg'
                  : 'bg-slate-50 dark:bg-slate-900/70 hover:bg-slate-100/80 dark:hover:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <img
                    src={getFlagUrl(curr.countryCode)}
                    alt={curr.name}
                    referrerPolicy="no-referrer"
                    className="w-7 h-5 object-cover rounded border border-slate-200 dark:border-white/15 shadow-sm"
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {curr.code}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        / USD
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
                      {curr.name}
                    </p>
                  </div>
                </div>

                <span
                  className={`flex items-center gap-1 text-xs font-semibold tabular-nums ${
                    isUp ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {isUp ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                  {isUp ? `+${curr.typical24hChange}%` : `${curr.typical24hChange}%`}
                </span>
              </div>

              {/* Rate & Quotation Display */}
              <div className="bg-white dark:bg-slate-950/60 rounded-xl p-3 border border-slate-200 dark:border-slate-800 mb-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    {quoteMode === 'USD_TO_CUR' ? '1 USD =' : `1 ${curr.code} =`}
                  </span>
                  <span className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                    {quoteMode === 'USD_TO_CUR'
                      ? `${curr.symbol}${curr.rateUsdToCur.toFixed(curr.pipDecimals)}`
                      : `$${curr.rateCurToUsd.toFixed(curr.pipDecimals)}`}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-2 pt-2 border-t border-slate-200 dark:border-slate-800 tabular-nums">
                  <span>
                    Bid {curr.bid.toFixed(curr.pipDecimals > 2 ? 4 : 2)}
                  </span>
                  <span>
                    Ask {curr.ask.toFixed(curr.pipDecimals > 2 ? 4 : 2)}
                  </span>
                </div>
              </div>

              {/* Converted Account Balance Preview */}
              <div className="mb-3 px-3 py-2 rounded-xl bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/5 flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">
                  Equivalent Valuation
                </span>
                <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatCurrency(totalNetWorth, curr.code)}
                </span>
              </div>

              {/* Primary Balance Toggle Action */}
              <button
                onClick={() => handleSelectBalanceCurrency(curr.code)}
                className={`w-full py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  curr.isActive
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-white dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white border border-slate-200 dark:border-white/10'
                }`}
              >
                {curr.isActive ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Active Reporting Currency</span>
                  </>
                ) : (
                  <>
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    <span>Report Balances in {curr.code}</span>
                  </>
                )}
              </button>
            </motion.div>
          );
        })}
      </div>

      {/* FOOTER BAR */}
      <div className="relative z-10 mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 shrink-0" />
          <span>Wholesale Interbank FX Execution · Zero Retail Markup</span>
        </div>

        {displayCurrency !== 'USD' && (
          <button
            onClick={() => handleSelectBalanceCurrency('USD')}
            className="text-amber-600 dark:text-amber-300 hover:text-slate-950 dark:hover:text-white font-semibold underline underline-offset-2"
          >
            Return to USD Base Reporting
          </button>
        )}
      </div>
    </div>
  );
};
