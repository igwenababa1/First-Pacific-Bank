import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import * as d3 from 'd3';
import { Account, CryptoAsset, CryptoHolding, Transaction, TransactionStatus } from '../types';
import { useCurrency } from '../contexts/CurrencyContext';
import { db } from '../services/database';
import {
    socket,
    subscribeToAllocationIntelligence,
    emitAllocationShift,
    emitMarketShock
} from '../services/socket';
import { 
    ChartBarIcon, 
    ArrowPathIcon, 
    ShieldCheckIcon, 
    ZapIcon, 
    SparklesIcon, 
    CheckCircleIcon, 
    ArrowRightIcon, 
    ArrowDownTrayIcon,
    ArrowsRightLeftIcon
} from './Icons';
import { X } from 'lucide-react';
import { downloadTransactionPDFReceipt } from '../utils/pdfReceiptGenerator';

export interface RiskProfile {
    id: string;
    name: string;
    fiatTargetPercent: number;
    cryptoTargetPercent: number;
    description: string;
    badgeColor: string;
    barColor: string;
    riskLevel: 'Low' | 'Moderate' | 'Growth' | 'High';
}

export const RISK_PROFILES: RiskProfile[] = [
    {
        id: 'conservative',
        name: 'Conservative Treasury',
        fiatTargetPercent: 80,
        cryptoTargetPercent: 20,
        description: 'Emphasizes capital preservation, high-liquidity cash reserves, and measured digital asset exposure.',
        badgeColor: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
        barColor: 'bg-emerald-500',
        riskLevel: 'Low'
    },
    {
        id: 'balanced',
        name: 'Balanced Sovereign',
        fiatTargetPercent: 60,
        cryptoTargetPercent: 40,
        description: 'Optimal institutional equilibrium between yield-bearing fiat cash reserves and core digital assets.',
        badgeColor: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
        barColor: 'bg-amber-500',
        riskLevel: 'Moderate'
    },
    {
        id: 'growth',
        name: 'Growth Multi-Asset',
        fiatTargetPercent: 40,
        cryptoTargetPercent: 60,
        description: 'Prioritizes upside expansion across major Layer-1 digital assets while maintaining core fiat liquidity.',
        badgeColor: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25',
        barColor: 'bg-indigo-500',
        riskLevel: 'Growth'
    },
    {
        id: 'aggressive',
        name: 'Crypto High Conviction',
        fiatTargetPercent: 20,
        cryptoTargetPercent: 80,
        description: 'Maximum digital asset allocation focused on Bitcoin, Ethereum, and high-yield institutional staking vaults.',
        badgeColor: 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/25',
        barColor: 'bg-purple-500',
        riskLevel: 'High'
    }
];

export type CryptoRoutingStrategy = 'INSTITUTIONAL_BASKET' | 'PROPORTIONAL' | 'btc' | 'eth' | 'sol';

interface ExecutedRebalanceRecord {
    txRef: string;
    timestamp: Date;
    action: 'BUY_CRYPTO' | 'SELL_CRYPTO' | 'HOLD';
    amount: number;
    fromLabel: string;
    toLabel: string;
    prevFiatPercent: number;
    prevCryptoPercent: number;
    newFiatPercent: number;
    newCryptoPercent: number;
    prevAccountsSnapshot: Account[];
    prevHoldingsSnapshot: CryptoHolding[];
}

interface AssetAllocationIntelligenceProps {
    accounts?: Account[];
    setAccounts?: React.Dispatch<React.SetStateAction<Account[]>>;
    cryptoHoldings?: CryptoHolding[];
    setCryptoHoldings?: React.Dispatch<React.SetStateAction<CryptoHolding[]>>;
    cryptoAssets?: CryptoAsset[];
    setTransactions?: React.Dispatch<React.SetStateAction<Transaction[]>>;
    userEmail?: string;
    onExecuteRebalance?: (transfers: { from: string; to: string; amount: number }[]) => void;
    className?: string;
}

// Default fallback data if props are omitted or empty
const DEFAULT_ACCOUNTS: Account[] = [
    { id: 'acc-1', nickname: 'Sovereign Wealth Vault', accountNumber: '4829102938', balance: 145200.00, type: 'Checking' as any, currency: 'USD', features: [] },
    { id: 'acc-2', nickname: 'High-Yield Reserve', accountNumber: '9920194821', balance: 84500.00, type: 'Savings' as any, currency: 'USD', features: [] },
    { id: 'acc-3', nickname: 'Institutional Certificate of Deposit', accountNumber: '3391028491', balance: 50000.00, type: 'Certificate of Deposit' as any, currency: 'USD', features: [] }
];

const BASELINE_SPOT_PRICES: Record<string, number> = {
    BTC: 92450.00,
    ETH: 3420.00,
    SOL: 185.00,
    USDT: 1.00,
    ADA: 0.78,
    XRP: 1.42,
    DOT: 8.65,
    LINK: 18.90
};

const DEFAULT_CRYPTO_ASSETS: Partial<CryptoAsset>[] = [
    { id: 'btc', symbol: 'BTC', name: 'Bitcoin', price: 92450.00 },
    { id: 'eth', symbol: 'ETH', name: 'Ethereum', price: 3420.00 },
    { id: 'sol', symbol: 'SOL', name: 'Solana', price: 185.00 },
    { id: 'usdt', symbol: 'USDT', name: 'Tether USD', price: 1.00 }
];

const DEFAULT_CRYPTO_HOLDINGS: CryptoHolding[] = [
    { assetId: 'btc', amount: 1.45, avgBuyPrice: 65000 },
    { assetId: 'eth', amount: 12.8, avgBuyPrice: 2800 },
    { assetId: 'sol', amount: 85, avgBuyPrice: 120 },
    { assetId: 'usdt', amount: 25000, avgBuyPrice: 1.00 }
];

const FIAT_PALETTE = ['#10b981', '#059669', '#34d399', '#0d9488'];
const CRYPTO_PALETTE = ['#f59e0b', '#6366f1', '#8b5cf6', '#ec4899', '#06b6d4'];

export const AssetAllocationIntelligence: React.FC<AssetAllocationIntelligenceProps> = ({
    accounts,
    setAccounts,
    cryptoHoldings,
    setCryptoHoldings,
    cryptoAssets,
    setTransactions,
    userEmail,
    onExecuteRebalance,
    className = ''
}) => {
    const { formatCurrency } = useCurrency();
    const svgRef = useRef<SVGSVGElement | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);
    const processedEventIdsRef = useRef<Set<string>>(new Set());

    // Reactive local state synced with parent props and live Socket.IO subscriptions
    const [localAccounts, setLocalAccounts] = useState<Account[]>(() =>
        accounts && accounts.length > 0 ? accounts : DEFAULT_ACCOUNTS
    );
    const [localHoldings, setLocalHoldings] = useState<CryptoHolding[]>(() =>
        cryptoHoldings && cryptoHoldings.length > 0 ? cryptoHoldings : DEFAULT_CRYPTO_HOLDINGS
    );
    const [liveSpotPrices, setLiveSpotPrices] = useState<Record<string, number>>(() => ({
        ...BASELINE_SPOT_PRICES
    }));

    // Socket subscription status & telemetry state
    const [isSocketConnected, setIsSocketConnected] = useState<boolean>(() => socket.connected);
    const [isLiveStreamActive, setIsLiveStreamActive] = useState<boolean>(true);
    const [lastTickDirection, setLastTickDirection] = useState<'up' | 'down' | null>(null);
    const [socketPushCount, setSocketPushCount] = useState<number>(0);
    const [lastSocketEventLabel, setLastSocketEventLabel] = useState<string>('allocation:subscribe');
    const [lastPushTimestamp, setLastPushTimestamp] = useState<string>(() => new Date().toLocaleTimeString());

    const [selectedProfileId, setSelectedProfileId] = useState<string>('balanced');
    const [customCryptoPercent, setCustomCryptoPercent] = useState<number>(40);
    const [isCustomMode, setIsCustomMode] = useState<boolean>(false);
    const [selectedFiatAccountId, setSelectedFiatAccountId] = useState<string>('ALL_PROPORTIONAL');
    const [selectedCryptoRouting, setSelectedCryptoRouting] = useState<CryptoRoutingStrategy>('INSTITUTIONAL_BASKET');
    const [autoRebalanceEnabled, setAutoRebalanceEnabled] = useState<boolean>(false);
    const [activeConstituentId, setActiveConstituentId] = useState<string | null>(null);

    const [tooltipData, setTooltipData] = useState<{ x: number; y: number; label: string; value: number; percent: number; category: string; color: string } | null>(null);
    const [isLogicTooltipOpen, setIsLogicTooltipOpen] = useState<boolean>(false);
    const [isLogicTooltipPinned, setIsLogicTooltipPinned] = useState<boolean>(false);
    const [customBtcSwapAmount, setCustomBtcSwapAmount] = useState<string>('5000');
    const [btcSwapDirection, setBtcSwapDirection] = useState<'FIAT_TO_BTC' | 'BTC_TO_FIAT'>('FIAT_TO_BTC');
    const [isExecuting, setIsExecuting] = useState<boolean>(false);
    const [lastExecutedRecord, setLastExecutedRecord] = useState<ExecutedRebalanceRecord | null>(null);

    // Sync incoming prop changes when parent updates accounts or holdings
    useEffect(() => {
        if (accounts && accounts.length > 0) {
            setLocalAccounts(accounts);
        }
    }, [accounts]);

    useEffect(() => {
        if (cryptoHoldings && cryptoHoldings.length > 0) {
            setLocalHoldings(cryptoHoldings);
        }
    }, [cryptoHoldings]);

    // Real-Time Socket.IO Data Subscription (price updates, allocation shifts, and balance pushes)
    useEffect(() => {
        const unsubscribe = subscribeToAllocationIntelligence({
            email: userEmail,
            onConnectionChange: (connected) => {
                setIsSocketConnected(connected);
            },
            onPriceUpdate: (payload) => {
                if (!isLiveStreamActive) return;

                setLiveSpotPrices((prev) => {
                    const incoming = payload.crypto || {};
                    const nextPrices: Record<string, number> = { ...prev };
                    let prevBtc = prev.BTC || BASELINE_SPOT_PRICES.BTC;

                    Object.keys(incoming).forEach((key) => {
                        const upper = key.toUpperCase();
                        const val = Number(incoming[key]);
                        if (!isNaN(val) && val > 0) {
                            // Normalize server BTC baseline (~64k or ~92.45k) smoothly if needed
                            if (upper === 'BTC' && val < 70000 && prev.BTC > 75000 && payload.source !== 'market_shock') {
                                const microDelta = (val - 64000) / 64000;
                                nextPrices.BTC = Number((prev.BTC * (1 + microDelta * 2.5)).toFixed(2));
                            } else {
                                nextPrices[upper] = val;
                            }
                        }
                    });

                    // Ensure SOL also ticks smoothly if the incoming packet only included BTC/ETH
                    if (incoming.SOL === undefined && nextPrices.SOL) {
                        const btcRatio = nextPrices.BTC / prevBtc;
                        const solDelta = 1 + (btcRatio - 1) * 1.35 + (Math.random() - 0.495) * 0.002;
                        nextPrices.SOL = Number((nextPrices.SOL * solDelta).toFixed(2));
                    }

                    setLastTickDirection(nextPrices.BTC >= prevBtc ? 'up' : 'down');
                    return nextPrices;
                });

                setSocketPushCount((c) => c + 1);
                setLastSocketEventLabel(payload.source === 'market_shock' ? 'allocation:market_shock' : 'allocation:price_update');
                setLastPushTimestamp(new Date(payload.timestamp || Date.now()).toLocaleTimeString());
            },
            onAllocationShift: (payload) => {
                if (payload.eventId) {
                    if (processedEventIdsRef.current.has(payload.eventId)) return;
                    processedEventIdsRef.current.add(payload.eventId);
                }

                if (payload.accounts && Array.isArray(payload.accounts) && payload.accounts.length > 0) {
                    setLocalAccounts(payload.accounts);
                    setAccounts?.(payload.accounts);
                }
                if (payload.cryptoHoldings && Array.isArray(payload.cryptoHoldings) && payload.cryptoHoldings.length > 0) {
                    setLocalHoldings(payload.cryptoHoldings);
                    setCryptoHoldings?.(payload.cryptoHoldings);
                }
                if (payload.selectedProfileId) {
                    setSelectedProfileId(payload.selectedProfileId);
                }
                if (typeof payload.customCryptoPercent === 'number') {
                    setCustomCryptoPercent(payload.customCryptoPercent);
                }
                if (typeof payload.isCustomMode === 'boolean') {
                    setIsCustomMode(payload.isCustomMode);
                }

                setSocketPushCount((c) => c + 1);
                setLastSocketEventLabel('allocation:updated');
                setLastPushTimestamp(new Date(payload.timestamp || Date.now()).toLocaleTimeString());
            },
            onBalanceUpdate: (payload) => {
                if (payload.accounts && Array.isArray(payload.accounts) && payload.accounts.length > 0) {
                    setLocalAccounts(payload.accounts);
                    setAccounts?.(payload.accounts);
                } else if (payload.accountId && typeof payload.newBalance === 'number') {
                    setLocalAccounts((prev) => {
                        const updated = prev.map((acc) =>
                            acc.id === payload.accountId ? { ...acc, balance: payload.newBalance! } : acc
                        );
                        setAccounts?.(updated);
                        return updated;
                    });
                }

                setSocketPushCount((c) => c + 1);
                setLastSocketEventLabel('user:balance_updated');
                setLastPushTimestamp(new Date().toLocaleTimeString());
            }
        });

        return () => {
            unsubscribe();
        };
    }, [userEmail, isLiveStreamActive, setAccounts, setCryptoHoldings]);

    const effectiveAssets = useMemo(() => {
        const base = (cryptoAssets && cryptoAssets.length > 0 ? cryptoAssets : DEFAULT_CRYPTO_ASSETS) as CryptoAsset[];
        return base.map(asset => {
            const sym = (asset.symbol || asset.id || '').toUpperCase();
            const livePrice = sym === 'USDT' ? 1.00 : (liveSpotPrices[sym] ?? asset.price ?? 1);
            return {
                ...asset,
                price: livePrice
            };
        });
    }, [cryptoAssets, liveSpotPrices]);

    // Helper to update both local and parent accounts + persist to DB
    const commitAccountsUpdate = useCallback((nextAccounts: Account[]) => {
        setLocalAccounts(nextAccounts);
        if (setAccounts) {
            setAccounts(nextAccounts);
        }
        if (userEmail) {
            db.saveAccounts(userEmail, nextAccounts);
        }
    }, [setAccounts, userEmail]);

    // Helper to update both local and parent crypto holdings
    const commitHoldingsUpdate = useCallback((nextHoldings: CryptoHolding[]) => {
        setLocalHoldings(nextHoldings);
        if (setCryptoHoldings) {
            setCryptoHoldings(nextHoldings);
        }
    }, [setCryptoHoldings]);

    // Calculate total balances in real time
    const fiatTotal = useMemo(() => {
        return localAccounts.reduce((acc, curr) => acc + (curr.balance || 0), 0);
    }, [localAccounts]);

    const cryptoDetails = useMemo(() => {
        return localHoldings.map((h, idx) => {
            const symUpper = h.assetId.toUpperCase();
            const asset = effectiveAssets.find(
                a => a.id.toLowerCase() === h.assetId.toLowerCase() || a.symbol.toLowerCase() === h.assetId.toLowerCase()
            ) || {
                id: h.assetId,
                name: symUpper,
                symbol: symUpper,
                price: liveSpotPrices[symUpper] || BASELINE_SPOT_PRICES[symUpper] || 1
            };
            const val = (h.amount || 0) * (asset.price || 1);
            return {
                ...h,
                name: asset.name,
                symbol: asset.symbol,
                price: asset.price,
                totalValue: val,
                color: CRYPTO_PALETTE[idx % CRYPTO_PALETTE.length]
            };
        });
    }, [localHoldings, effectiveAssets, liveSpotPrices]);

    const cryptoTotal = useMemo(() => {
        return cryptoDetails.reduce((acc, curr) => acc + curr.totalValue, 0);
    }, [cryptoDetails]);

    const portfolioTotal = fiatTotal + cryptoTotal;

    const currentFiatPercent = portfolioTotal > 0 ? (fiatTotal / portfolioTotal) * 100 : 50;
    const currentCryptoPercent = portfolioTotal > 0 ? (cryptoTotal / portfolioTotal) * 100 : 50;

    // Active Target Percentages
    const activeTargetCryptoPercent = useMemo(() => {
        if (isCustomMode) return customCryptoPercent;
        const prof = RISK_PROFILES.find(p => p.id === selectedProfileId);
        return prof ? prof.cryptoTargetPercent : 40;
    }, [isCustomMode, customCryptoPercent, selectedProfileId]);

    const activeTargetFiatPercent = 100 - activeTargetCryptoPercent;

    // Target monetary values
    const targetFiatValue = (portfolioTotal * activeTargetFiatPercent) / 100;
    const targetCryptoValue = (portfolioTotal * activeTargetCryptoPercent) / 100;

    // Rebalance Deltas
    const fiatDriftVal = fiatTotal - targetFiatValue; // Positive = excess fiat (need to buy crypto)
    const cryptoDriftVal = cryptoTotal - targetCryptoValue; // Positive = excess crypto (need to sell crypto)
    const driftPercentagePoints = Math.abs(currentCryptoPercent - activeTargetCryptoPercent);

    const needsRebalance = Math.abs(fiatDriftVal) > 50 && driftPercentagePoints >= 0.15;

    // Labels for selected routing
    const selectedFiatAccountLabel = useMemo(() => {
        if (selectedFiatAccountId === 'ALL_PROPORTIONAL') return 'All Fiat Reserves (Proportional)';
        const found = localAccounts.find(a => a.id === selectedFiatAccountId);
        return found ? (found.nickname || found.type || 'Cash Account') : 'Sovereign Cash Ledger';
    }, [selectedFiatAccountId, localAccounts]);

    const selectedCryptoRoutingLabel = useMemo(() => {
        switch (selectedCryptoRouting) {
            case 'INSTITUTIONAL_BASKET':
                return 'Institutional Basket (60% BTC · 30% ETH · 10% SOL)';
            case 'PROPORTIONAL':
                return 'All Digital Vaults (Proportional Weight)';
            case 'btc':
                return 'Bitcoin (BTC) Sovereign Vault';
            case 'eth':
                return 'Ethereum (ETH) Liquid Vault';
            case 'sol':
                return 'Solana (SOL) High-Velocity Vault';
            default:
                return 'Digital Asset Vaults';
        }
    }, [selectedCryptoRouting]);

    // Combined Breakdown List for Legend & D3
    const breakdownItems = useMemo(() => {
        const items = [
            ...localAccounts.map((a, i) => ({
                id: `fiat-${a.id}`,
                rawId: a.id,
                label: a.nickname || a.type || 'Cash Account',
                subLabel: 'Fiat Cash Reserve',
                category: 'Fiat' as const,
                value: a.balance || 0,
                percent: portfolioTotal > 0 ? ((a.balance || 0) / portfolioTotal) * 100 : 0,
                color: FIAT_PALETTE[i % FIAT_PALETTE.length]
            })),
            ...cryptoDetails.map((c, i) => ({
                id: `crypto-${c.assetId}`,
                rawId: c.assetId,
                label: `${c.name} (${c.symbol})`,
                subLabel: `${c.amount.toLocaleString('en-US', { maximumFractionDigits: 4 })} ${c.symbol} @ ${formatCurrency(c.price)}`,
                category: 'Crypto' as const,
                value: c.totalValue,
                percent: portfolioTotal > 0 ? (c.totalValue / portfolioTotal) * 100 : 0,
                color: CRYPTO_PALETTE[i % CRYPTO_PALETTE.length]
            }))
        ];
        return items.filter(item => item.value > 0);
    }, [localAccounts, cryptoDetails, portfolioTotal, formatCurrency]);

    // Rebalance strategy action plan
    const rebalancePlan = useMemo(() => {
        if (!needsRebalance) {
            return {
                action: 'HOLD' as const,
                summary: 'Portfolio is in optimal alignment with target risk parameters.',
                amount: 0,
                fromLabel: selectedFiatAccountLabel,
                toLabel: selectedCryptoRoutingLabel,
                directionText: 'Live portfolio ratio aligns with target risk parameters.'
            };
        }

        if (fiatDriftVal > 0) {
            return {
                action: 'BUY_CRYPTO' as const,
                summary: `Rebalance ${formatCurrency(Math.abs(fiatDriftVal))} from ${selectedFiatAccountLabel} into ${selectedCryptoRoutingLabel}`,
                amount: Math.abs(fiatDriftVal),
                fromLabel: selectedFiatAccountLabel,
                toLabel: selectedCryptoRoutingLabel,
                directionText: `Allocate ${((fiatDriftVal / portfolioTotal) * 100).toFixed(1)}% of portfolio capital (${formatCurrency(Math.abs(fiatDriftVal))}) from Fiat Reserves into Digital Assets.`
            };
        } else {
            return {
                action: 'SELL_CRYPTO' as const,
                summary: `Rebalance ${formatCurrency(Math.abs(cryptoDriftVal))} from ${selectedCryptoRoutingLabel} into ${selectedFiatAccountLabel}`,
                amount: Math.abs(cryptoDriftVal),
                fromLabel: selectedCryptoRoutingLabel,
                toLabel: selectedFiatAccountLabel,
                directionText: `Liquidate ${((cryptoDriftVal / portfolioTotal) * 100).toFixed(1)}% of portfolio capital (${formatCurrency(Math.abs(cryptoDriftVal))}) from Digital Assets into Fiat Reserves.`
            };
        }
    }, [fiatDriftVal, cryptoDriftVal, portfolioTotal, needsRebalance, formatCurrency, selectedFiatAccountLabel, selectedCryptoRoutingLabel]);

    // Core Real-Time Rebalance Execution Engine + Socket Push
    const performRealTimeRebalance = useCallback(() => {
        if (!needsRebalance || rebalancePlan.amount <= 0) return;

        const transferAmount = rebalancePlan.amount;
        const prevAccountsSnapshot = localAccounts.map(a => ({ ...a }));
        const prevHoldingsSnapshot = localHoldings.map(h => ({ ...h }));
        const prevFiatPct = currentFiatPercent;
        const prevCryptoPct = currentCryptoPercent;

        // 1. Compute Updated Fiat Accounts
        let nextAccounts = localAccounts.map(a => ({ ...a }));
        if (rebalancePlan.action === 'BUY_CRYPTO') {
            if (selectedFiatAccountId !== 'ALL_PROPORTIONAL') {
                const targetIdx = nextAccounts.findIndex(a => a.id === selectedFiatAccountId);
                if (targetIdx !== -1 && (nextAccounts[targetIdx].balance || 0) >= transferAmount) {
                    nextAccounts[targetIdx].balance = Math.max(0, (nextAccounts[targetIdx].balance || 0) - transferAmount);
                } else {
                    const totalFiat = nextAccounts.reduce((s, a) => s + (a.balance || 0), 0);
                    nextAccounts = nextAccounts.map(a => ({
                        ...a,
                        balance: Math.max(0, (a.balance || 0) - (totalFiat > 0 ? transferAmount * ((a.balance || 0) / totalFiat) : 0))
                    }));
                }
            } else {
                const totalFiat = nextAccounts.reduce((s, a) => s + (a.balance || 0), 0);
                nextAccounts = nextAccounts.map(a => ({
                    ...a,
                    balance: Math.max(0, (a.balance || 0) - (totalFiat > 0 ? transferAmount * ((a.balance || 0) / totalFiat) : 0))
                }));
            }
        } else {
            if (selectedFiatAccountId !== 'ALL_PROPORTIONAL') {
                const targetIdx = nextAccounts.findIndex(a => a.id === selectedFiatAccountId);
                if (targetIdx !== -1) {
                    nextAccounts[targetIdx].balance = (nextAccounts[targetIdx].balance || 0) + transferAmount;
                } else if (nextAccounts.length > 0) {
                    nextAccounts[0].balance = (nextAccounts[0].balance || 0) + transferAmount;
                }
            } else {
                const totalFiat = nextAccounts.reduce((s, a) => s + (a.balance || 0), 0);
                nextAccounts = nextAccounts.map((a, idx) => ({
                    ...a,
                    balance: (a.balance || 0) + (totalFiat > 0 ? transferAmount * ((a.balance || 0) / totalFiat) : (idx === 0 ? transferAmount : 0))
                }));
            }
        }

        // 2. Compute Updated Crypto Holdings
        let nextHoldings = localHoldings.map(h => ({ ...h }));
        const getPrice = (assetId: string) => {
            const symUpper = assetId.toUpperCase();
            if (liveSpotPrices[symUpper] && liveSpotPrices[symUpper] > 0) return liveSpotPrices[symUpper];
            const found = effectiveAssets.find(a => a.id.toLowerCase() === assetId.toLowerCase() || a.symbol.toLowerCase() === assetId.toLowerCase());
            if (found && found.price > 0) return found.price;
            return BASELINE_SPOT_PRICES[symUpper] || 1;
        };

        const addCryptoUsdValue = (assetId: string, usdDelta: number) => {
            const price = getPrice(assetId);
            const tokenDelta = usdDelta / price;
            const idx = nextHoldings.findIndex(h => h.assetId.toLowerCase() === assetId.toLowerCase());
            if (idx !== -1) {
                const existing = nextHoldings[idx];
                const newAmt = Math.max(0, existing.amount + tokenDelta);
                nextHoldings[idx] = {
                    ...existing,
                    amount: newAmt
                };
            } else if (tokenDelta > 0) {
                nextHoldings.push({
                    assetId,
                    amount: tokenDelta,
                    avgBuyPrice: price
                });
            }
        };

        if (rebalancePlan.action === 'BUY_CRYPTO') {
            if (selectedCryptoRouting === 'INSTITUTIONAL_BASKET') {
                addCryptoUsdValue('btc', transferAmount * 0.60);
                addCryptoUsdValue('eth', transferAmount * 0.30);
                addCryptoUsdValue('sol', transferAmount * 0.10);
            } else if (selectedCryptoRouting === 'PROPORTIONAL') {
                if (cryptoTotal > 0) {
                    cryptoDetails.forEach(c => {
                        const weight = c.totalValue / cryptoTotal;
                        addCryptoUsdValue(c.assetId, transferAmount * weight);
                    });
                } else {
                    addCryptoUsdValue('btc', transferAmount);
                }
            } else {
                addCryptoUsdValue(selectedCryptoRouting, transferAmount);
            }
        } else {
            if (selectedCryptoRouting !== 'INSTITUTIONAL_BASKET' && selectedCryptoRouting !== 'PROPORTIONAL') {
                const targetDetail = cryptoDetails.find(c => c.assetId.toLowerCase() === selectedCryptoRouting.toLowerCase());
                if (targetDetail && targetDetail.totalValue >= transferAmount) {
                    addCryptoUsdValue(selectedCryptoRouting, -transferAmount);
                } else if (cryptoTotal > 0) {
                    cryptoDetails.forEach(c => {
                        const weight = c.totalValue / cryptoTotal;
                        addCryptoUsdValue(c.assetId, -transferAmount * weight);
                    });
                }
            } else if (cryptoTotal > 0) {
                cryptoDetails.forEach(c => {
                    const weight = c.totalValue / cryptoTotal;
                    addCryptoUsdValue(c.assetId, -transferAmount * weight);
                });
            }
        }

        // Commit state updates in real time
        commitAccountsUpdate(nextAccounts);
        commitHoldingsUpdate(nextHoldings);

        const txId = `REBAL-${Math.floor(100000 + Math.random() * 900000)}`;
        const eventId = `alloc_${txId}_${Date.now()}`;
        processedEventIdsRef.current.add(eventId);

        // Broadcast allocation shift over Socket.IO to synchronize all active sessions & server state
        emitAllocationShift({
            eventId,
            email: userEmail,
            accounts: nextAccounts,
            cryptoHoldings: nextHoldings,
            selectedProfileId,
            customCryptoPercent,
            isCustomMode,
            txRef: txId,
            amount: transferAmount,
            fromLabel: rebalancePlan.fromLabel,
            toLabel: rebalancePlan.toLabel,
            reason: `Algorithmic Rebalance (${txId})`
        });

        setSocketPushCount((c) => c + 1);
        setLastSocketEventLabel('allocation:shift');
        setLastPushTimestamp(new Date().toLocaleTimeString());

        const newTx: Transaction = {
            id: txId,
            accountId: nextAccounts[0]?.id || 'acc-1',
            sendAmount: transferAmount,
            receiveAmount: transferAmount,
            fee: 0,
            complianceFee: 0,
            exchangeRate: 1,
            baseCurrency: 'USD',
            receiveCurrency: 'USD',
            description: `Algorithmic Rebalance: ${rebalancePlan.fromLabel} → ${rebalancePlan.toLabel}`,
            estimatedArrival: new Date(),
            type: rebalancePlan.action === 'BUY_CRYPTO' ? ('debit' as any) : ('credit' as any),
            status: TransactionStatus.FUNDS_ARRIVED,
            transferMethod: 'ALGORITHMIC REBALANCE RAIL',
            statusTimestamps: {
                [TransactionStatus.SUBMITTED]: new Date(),
                [TransactionStatus.FUNDS_ARRIVED]: new Date()
            },
            recipient: {
                id: 'rebal-vault',
                fullName: rebalancePlan.toLabel,
                accountNumber: '•••• 9901',
                bankName: 'First Pacific Sovereign Vault',
                country: 'United States' as any,
                routingNumber: 'FPACUS33XXX',
                realDetails: {} as any
            }
        };

        if (setTransactions) {
            setTransactions(prev => [newTx, ...prev]);
        }
        db.createTransaction(newTx).catch(() => {});

        setLastExecutedRecord({
            txRef: txId,
            timestamp: new Date(),
            action: rebalancePlan.action,
            amount: transferAmount,
            fromLabel: rebalancePlan.fromLabel,
            toLabel: rebalancePlan.toLabel,
            prevFiatPercent: prevFiatPct,
            prevCryptoPercent: prevCryptoPct,
            newFiatPercent: activeTargetFiatPercent,
            newCryptoPercent: activeTargetCryptoPercent,
            prevAccountsSnapshot,
            prevHoldingsSnapshot
        });

        if (onExecuteRebalance) {
            onExecuteRebalance([{
                from: rebalancePlan.fromLabel,
                to: rebalancePlan.toLabel,
                amount: transferAmount
            }]);
        }
    }, [
        needsRebalance,
        rebalancePlan,
        localAccounts,
        localHoldings,
        currentFiatPercent,
        currentCryptoPercent,
        selectedFiatAccountId,
        selectedCryptoRouting,
        liveSpotPrices,
        effectiveAssets,
        cryptoTotal,
        cryptoDetails,
        commitAccountsUpdate,
        commitHoldingsUpdate,
        userEmail,
        selectedProfileId,
        customCryptoPercent,
        isCustomMode,
        setTransactions,
        activeTargetFiatPercent,
        activeTargetCryptoPercent,
        onExecuteRebalance
    ]);

    // Auto-Rebalance Guardrail Effect (triggers automatically when enabled and drift > 2.0%)
    useEffect(() => {
        if (autoRebalanceEnabled && needsRebalance && driftPercentagePoints >= 2.0 && !isExecuting) {
            performRealTimeRebalance();
        }
    }, [autoRebalanceEnabled, needsRebalance, driftPercentagePoints, isExecuting, performRealTimeRebalance]);

    // Manual Execute Rebalance Button Handler
    const handleExecuteRebalance = () => {
        if (!needsRebalance || isExecuting) return;
        setIsExecuting(true);
        setTimeout(() => {
            performRealTimeRebalance();
            setIsExecuting(false);
        }, 350);
    };

    // Undo / Revert Last Rebalance in Real Time & Push via Socket
    const handleUndoLastRebalance = () => {
        if (!lastExecutedRecord) return;
        const restoredAccounts = lastExecutedRecord.prevAccountsSnapshot;
        const restoredHoldings = lastExecutedRecord.prevHoldingsSnapshot;

        commitAccountsUpdate(restoredAccounts);
        commitHoldingsUpdate(restoredHoldings);

        const eventId = `alloc_undo_${Date.now()}`;
        processedEventIdsRef.current.add(eventId);
        emitAllocationShift({
            eventId,
            email: userEmail,
            accounts: restoredAccounts,
            cryptoHoldings: restoredHoldings,
            reason: `Reverted Rebalance ${lastExecutedRecord.txRef}`
        });

        setLastExecutedRecord(null);
    };

    // Real-time constituent adjustment (+$10k / -$10k on any individual account or crypto holding) + Socket Push
    const handleAdjustConstituent = (item: typeof breakdownItems[0], usdDelta: number) => {
        const eventId = `alloc_adj_${Date.now()}`;
        processedEventIdsRef.current.add(eventId);

        if (item.category === 'Fiat') {
            const nextAccounts = localAccounts.map(a => {
                if (a.id === item.rawId) {
                    return { ...a, balance: Math.max(0, (a.balance || 0) + usdDelta) };
                }
                return a;
            });
            commitAccountsUpdate(nextAccounts);
            emitAllocationShift({
                eventId,
                email: userEmail,
                accounts: nextAccounts,
                cryptoHoldings: localHoldings,
                reason: `Adjusted Fiat Reserve (${item.label})`
            });
        } else {
            const foundAsset = effectiveAssets.find(a => a.id.toLowerCase() === item.rawId.toLowerCase() || a.symbol.toLowerCase() === item.rawId.toLowerCase());
            const price = foundAsset?.price || 1;
            const tokenDelta = usdDelta / price;
            const nextHoldings = localHoldings.map(h => {
                if (h.assetId.toLowerCase() === item.rawId.toLowerCase()) {
                    return { ...h, amount: Math.max(0, h.amount + tokenDelta) };
                }
                return h;
            });
            commitHoldingsUpdate(nextHoldings);
            emitAllocationShift({
                eventId,
                email: userEmail,
                accounts: localAccounts,
                cryptoHoldings: nextHoldings,
                reason: `Adjusted Digital Vault (${item.label})`
            });
        }
    };

    // Market Stress-Test Simulation Controls pushed through Socket.IO
    const handleMarketShock = (factor: number) => {
        setLastTickDirection(factor >= 1 ? 'up' : 'down');
        // Optimistic immediate update
        setLiveSpotPrices(prev => {
            const next = { ...prev };
            Object.keys(next).forEach(k => {
                if (k !== 'USDT') {
                    next[k] = Number((next[k] * factor).toFixed(2));
                }
            });
            return next;
        });
        // Broadcast authoritative shock via Socket.IO server
        emitMarketShock({ factor });
    };

    const handleResetSimulation = () => {
        setLiveSpotPrices({ ...BASELINE_SPOT_PRICES });
        const resetAccs = accounts && accounts.length > 0 ? accounts : DEFAULT_ACCOUNTS;
        const resetHolds = cryptoHoldings && cryptoHoldings.length > 0 ? cryptoHoldings : DEFAULT_CRYPTO_HOLDINGS;
        setLocalAccounts(resetAccs);
        setLocalHoldings(resetHolds);
        setLastExecutedRecord(null);
        emitMarketShock({ reset: true });
    };

    // Real-Time Instant Swap to Bitcoin (BTC) <-> Fiat Reserve Handler
    const handleInstantBitcoinSwap = (usdAmountInput: number, direction: 'FIAT_TO_BTC' | 'BTC_TO_FIAT' = btcSwapDirection) => {
        const usdAmount = Math.max(0, Number(usdAmountInput) || 0);
        if (usdAmount <= 0) return;

        const btcPrice = liveSpotPrices.BTC || BASELINE_SPOT_PRICES.BTC || 92450;
        const prevAccountsSnapshot = localAccounts.map(a => ({ ...a }));
        const prevHoldingsSnapshot = localHoldings.map(h => ({ ...h }));
        const prevFiatPct = currentFiatPercent;
        const prevCryptoPct = currentCryptoPercent;

        let nextAccounts = localAccounts.map(a => ({ ...a }));
        let nextHoldings = localHoldings.map(h => ({ ...h }));

        if (direction === 'FIAT_TO_BTC') {
            if (selectedFiatAccountId !== 'ALL_PROPORTIONAL') {
                const targetIdx = nextAccounts.findIndex(a => a.id === selectedFiatAccountId);
                if (targetIdx !== -1 && (nextAccounts[targetIdx].balance || 0) >= usdAmount) {
                    nextAccounts[targetIdx].balance = Math.max(0, (nextAccounts[targetIdx].balance || 0) - usdAmount);
                } else {
                    const totalFiat = nextAccounts.reduce((s, a) => s + (a.balance || 0), 0);
                    nextAccounts = nextAccounts.map(a => ({
                        ...a,
                        balance: Math.max(0, (a.balance || 0) - (totalFiat > 0 ? usdAmount * ((a.balance || 0) / totalFiat) : 0))
                    }));
                }
            } else {
                const totalFiat = nextAccounts.reduce((s, a) => s + (a.balance || 0), 0);
                nextAccounts = nextAccounts.map(a => ({
                    ...a,
                    balance: Math.max(0, (a.balance || 0) - (totalFiat > 0 ? usdAmount * ((a.balance || 0) / totalFiat) : 0))
                }));
            }

            const btcDelta = usdAmount / btcPrice;
            const btcIdx = nextHoldings.findIndex(h => h.assetId.toLowerCase() === 'btc');
            if (btcIdx !== -1) {
                nextHoldings[btcIdx] = {
                    ...nextHoldings[btcIdx],
                    amount: nextHoldings[btcIdx].amount + btcDelta
                };
            } else {
                nextHoldings.push({ assetId: 'btc', amount: btcDelta, avgBuyPrice: btcPrice });
            }
        } else {
            const btcDelta = usdAmount / btcPrice;
            const btcIdx = nextHoldings.findIndex(h => h.assetId.toLowerCase() === 'btc');
            if (btcIdx !== -1) {
                nextHoldings[btcIdx] = {
                    ...nextHoldings[btcIdx],
                    amount: Math.max(0, nextHoldings[btcIdx].amount - btcDelta)
                };
            }

            if (selectedFiatAccountId !== 'ALL_PROPORTIONAL') {
                const targetIdx = nextAccounts.findIndex(a => a.id === selectedFiatAccountId);
                if (targetIdx !== -1) {
                    nextAccounts[targetIdx].balance = (nextAccounts[targetIdx].balance || 0) + usdAmount;
                } else if (nextAccounts.length > 0) {
                    nextAccounts[0].balance = (nextAccounts[0].balance || 0) + usdAmount;
                }
            } else {
                const totalFiat = nextAccounts.reduce((s, a) => s + (a.balance || 0), 0);
                nextAccounts = nextAccounts.map((a, idx) => ({
                    ...a,
                    balance: (a.balance || 0) + (totalFiat > 0 ? usdAmount * ((a.balance || 0) / totalFiat) : (idx === 0 ? usdAmount : 0))
                }));
            }
        }

        commitAccountsUpdate(nextAccounts);
        commitHoldingsUpdate(nextHoldings);

        const newFiatSum = nextAccounts.reduce((s, a) => s + (a.balance || 0), 0);
        const newCryptoSum = nextHoldings.reduce((s, h) => {
            const sym = h.assetId.toUpperCase();
            const p = sym === 'USDT' ? 1 : (liveSpotPrices[sym] || BASELINE_SPOT_PRICES[sym] || 1);
            return s + h.amount * p;
        }, 0);
        const newTot = newFiatSum + newCryptoSum;
        const nextFiatPct = newTot > 0 ? (newFiatSum / newTot) * 100 : 50;
        const nextCryptoPct = newTot > 0 ? (newCryptoSum / newTot) * 100 : 50;

        const txId = `BTC-SWAP-${Math.floor(100000 + Math.random() * 900000)}`;
        const eventId = `alloc_btc_${txId}_${Date.now()}`;
        processedEventIdsRef.current.add(eventId);

        const fromLabel = direction === 'FIAT_TO_BTC' ? selectedFiatAccountLabel : 'Bitcoin (BTC) Sovereign Vault';
        const toLabel = direction === 'FIAT_TO_BTC' ? `Bitcoin (BTC) Vault (+${(usdAmount / btcPrice).toFixed(5)} BTC)` : selectedFiatAccountLabel;

        emitAllocationShift({
            eventId,
            email: userEmail,
            accounts: nextAccounts,
            cryptoHoldings: nextHoldings,
            selectedProfileId,
            customCryptoPercent,
            isCustomMode,
            txRef: txId,
            amount: usdAmount,
            fromLabel,
            toLabel,
            reason: `Instant Bitcoin Swap (${direction === 'FIAT_TO_BTC' ? 'Fiat → BTC' : 'BTC → Fiat'})`
        });

        setSocketPushCount(c => c + 1);
        setLastSocketEventLabel('allocation:btc_swap');
        setLastPushTimestamp(new Date().toLocaleTimeString());

        const newTx: Transaction = {
            id: txId,
            accountId: nextAccounts[0]?.id || 'acc-1',
            sendAmount: usdAmount,
            receiveAmount: usdAmount,
            fee: 0,
            complianceFee: 0,
            exchangeRate: btcPrice,
            baseCurrency: 'USD',
            receiveCurrency: 'BTC',
            description: `Instant Bitcoin Swap: ${fromLabel} → ${toLabel} @ ${formatCurrency(btcPrice)}/BTC`,
            estimatedArrival: new Date(),
            type: direction === 'FIAT_TO_BTC' ? ('debit' as any) : ('credit' as any),
            status: TransactionStatus.FUNDS_ARRIVED,
            transferMethod: 'SOVEREIGN BTC SWAP RAIL',
            statusTimestamps: {
                [TransactionStatus.SUBMITTED]: new Date(),
                [TransactionStatus.FUNDS_ARRIVED]: new Date()
            },
            recipient: {
                id: 'btc-sovereign-vault',
                fullName: toLabel,
                accountNumber: 'bc1q•••9901',
                bankName: 'First Pacific Sovereign Bitcoin Vault',
                country: 'United States' as any,
                routingNumber: 'FPACUS33XXX',
                realDetails: {} as any
            }
        };

        if (setTransactions) {
            setTransactions(prev => [newTx, ...prev]);
        }
        db.createTransaction(newTx).catch(() => {});

        setLastExecutedRecord({
            txRef: txId,
            timestamp: new Date(),
            action: direction === 'FIAT_TO_BTC' ? 'BUY_CRYPTO' : 'SELL_CRYPTO',
            amount: usdAmount,
            fromLabel,
            toLabel,
            prevFiatPercent: prevFiatPct,
            prevCryptoPercent: prevCryptoPct,
            newFiatPercent: nextFiatPct,
            newCryptoPercent: nextCryptoPct,
            prevAccountsSnapshot,
            prevHoldingsSnapshot
        });
    };

    // D3 Visualization Render Logic
    useEffect(() => {
        if (!svgRef.current) return;

        const size = 256;
        const radius = size / 2 - 14;

        const svg = d3.select(svgRef.current);
        svg.selectAll('*').remove();

        svg.attr('width', size)
           .attr('height', size)
           .attr('viewBox', `0 0 ${size} ${size}`);

        const g = svg.append('g')
            .attr('transform', `translate(${size / 2}, ${size / 2})`);

        // Outer Ring: Target Profile Split
        const targetData = [
            { id: 'target-fiat', label: 'Target Fiat Reserve', category: 'Fiat Target', value: targetFiatValue, color: '#059669' },
            { id: 'target-crypto', label: 'Target Digital Vault', category: 'Crypto Target', value: targetCryptoValue, color: '#f59e0b' }
        ];

        const pieGenerator = d3.pie<any>()
            .value((d: any) => Math.max(0, d.value))
            .sort(null);

        // Inner Arc (Current Holdings Breakdown)
        const innerArc = d3.arc<any>()
            .innerRadius(radius * 0.56)
            .outerRadius(radius * 0.76)
            .cornerRadius(4)
            .padAngle(0.022);

        // Outer Arc (Target Profile Spectrum)
        const outerArc = d3.arc<any>()
            .innerRadius(radius * 0.82)
            .outerRadius(radius * 0.96)
            .cornerRadius(5)
            .padAngle(0.028);

        // 1. Render Outer Ring (Target Allocation)
        const targetArcs = pieGenerator(targetData);
        const outerG = g.append('g').attr('class', 'target-ring');

        outerG.selectAll('path')
            .data(targetArcs)
            .enter()
            .append('path')
            .attr('d', outerArc as any)
            .attr('fill', (d: any) => d.data.color)
            .attr('opacity', 0.88)
            .style('cursor', 'pointer')
            .on('mousemove', (event: MouseEvent, d: any) => {
                d3.select(event.currentTarget as SVGPathElement)
                    .transition().duration(150)
                    .attr('opacity', 1)
                    .attr('transform', 'scale(1.03)');

                const pct = portfolioTotal > 0 ? (d.data.value / portfolioTotal) * 100 : 0;
                setTooltipData({
                    x: event.clientX,
                    y: event.clientY,
                    label: d.data.label,
                    category: d.data.category,
                    value: d.data.value,
                    percent: pct,
                    color: d.data.color
                });
            })
            .on('mouseleave', (event: MouseEvent) => {
                d3.select(event.currentTarget as SVGPathElement)
                    .transition().duration(150)
                    .attr('opacity', 0.88)
                    .attr('transform', 'scale(1)');
                setTooltipData(null);
            });

        // 2. Render Inner Ring (Current Breakdown)
        const currentArcs = pieGenerator(breakdownItems);
        const innerG = g.append('g').attr('class', 'current-ring');

        innerG.selectAll('path')
            .data(currentArcs)
            .enter()
            .append('path')
            .attr('d', innerArc as any)
            .attr('fill', (d: any) => d.data.color)
            .attr('opacity', (d: any) => activeConstituentId && activeConstituentId !== d.data.id ? 0.45 : 1)
            .attr('transform', (d: any) => activeConstituentId === d.data.id ? 'scale(1.05)' : 'scale(1)')
            .style('cursor', 'pointer')
            .on('click', (_event: MouseEvent, d: any) => {
                setActiveConstituentId(prev => prev === d.data.id ? null : d.data.id);
            })
            .on('mousemove', (event: MouseEvent, d: any) => {
                d3.select(event.currentTarget as SVGPathElement)
                    .transition().duration(150)
                    .attr('transform', 'scale(1.05)');

                setTooltipData({
                    x: event.clientX,
                    y: event.clientY,
                    label: d.data.label,
                    category: `${d.data.category} Holding`,
                    value: d.data.value,
                    percent: d.data.percent,
                    color: d.data.color
                });
            })
            .on('mouseleave', (event: MouseEvent, d: any) => {
                d3.select(event.currentTarget as SVGPathElement)
                    .transition().duration(150)
                    .attr('transform', activeConstituentId === d.data.id ? 'scale(1.05)' : 'scale(1)');
                setTooltipData(null);
            });

    }, [breakdownItems, portfolioTotal, targetFiatValue, targetCryptoValue, activeConstituentId]);

    // Download Official PDF Receipt for Rebalance
    const handleDownloadReceipt = () => {
        const rec = lastExecutedRecord;
        const amount = rec ? rec.amount : rebalancePlan.amount;
        const toLabel = rec ? rec.toLabel : rebalancePlan.toLabel;
        const txId = rec ? rec.txRef : `REBAL-${Math.floor(100000 + Math.random() * 900000)}`;

        const mockTx: Transaction = {
            id: txId,
            accountId: localAccounts[0]?.id || 'acc-1',
            sendAmount: amount,
            receiveAmount: amount,
            fee: 0,
            complianceFee: 0,
            exchangeRate: 1,
            baseCurrency: 'USD',
            receiveCurrency: 'USD',
            description: 'Algorithmic Portfolio Rebalance',
            estimatedArrival: rec ? rec.timestamp : new Date(),
            type: 'debit' as any,
            status: TransactionStatus.FUNDS_ARRIVED,
            transferMethod: 'ALGORITHMIC REBALANCE RAIL',
            statusTimestamps: {
                [TransactionStatus.SUBMITTED]: rec ? rec.timestamp : new Date(),
                [TransactionStatus.FUNDS_ARRIVED]: rec ? rec.timestamp : new Date()
            },
            recipient: {
                id: 'rebal-vault',
                fullName: toLabel || 'First Pacific Digital Vault',
                accountNumber: '•••• 9901',
                bankName: 'First Pacific Sovereign Vault',
                country: 'United States' as any,
                routingNumber: 'FPACUS33XXX',
                realDetails: {} as any
            }
        };

        downloadTransactionPDFReceipt(mockTx, {
            issuerName: 'First Pacific Bank - Asset Allocation Intelligence',
            account: localAccounts[0]
        });
    };

    const btcAsset = effectiveAssets.find(a => a.symbol.toUpperCase() === 'BTC');
    const ethAsset = effectiveAssets.find(a => a.symbol.toUpperCase() === 'ETH');
    const solAsset = effectiveAssets.find(a => a.symbol.toUpperCase() === 'SOL');
    const btcHolding = localHoldings.find(h => h.assetId.toLowerCase() === 'btc');

    return (
        <div className={`bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-white/10 rounded-3xl p-6 sm:p-8 text-slate-900 dark:text-white shadow-xl relative overflow-visible ${className}`}>
            {/* Subtle Ambient Illumination */}
            <div className="absolute -top-28 -right-28 w-80 h-80 bg-amber-500/5 dark:bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute -bottom-28 -left-28 w-80 h-80 bg-emerald-500/5 dark:bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>

            {/* Header Section */}
            <div className="relative z-30 flex flex-col xl:flex-row xl:items-center justify-between gap-6 pb-6 border-b border-slate-200 dark:border-white/10">
                <div className="flex items-start sm:items-center gap-3.5">
                    <span className="p-3 bg-amber-500/10 dark:bg-amber-500/15 rounded-2xl text-amber-600 dark:text-amber-400 border border-amber-500/25 shrink-0">
                        <ChartBarIcon className="w-6 h-6" />
                    </span>
                    <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                                Asset Allocation Intelligence
                            </h2>

                            {/* Advanced Realistic Modern Premium Info Tooltip Trigger & Popover */}
                            <div
                                className="relative inline-flex items-center"
                                onMouseEnter={() => setIsLogicTooltipOpen(true)}
                                onMouseLeave={() => {
                                    if (!isLogicTooltipPinned) setIsLogicTooltipOpen(false);
                                }}
                            >
                                <button
                                    type="button"
                                    onClick={() => {
                                        const nextPin = !isLogicTooltipPinned;
                                        setIsLogicTooltipPinned(nextPin);
                                        setIsLogicTooltipOpen(nextPin);
                                    }}
                                    aria-label="Explain Real-Time Allocation Shift Logic"
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-semibold border transition-all cursor-pointer ${
                                        isLogicTooltipOpen || isLogicTooltipPinned
                                            ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-md shadow-amber-500/20'
                                            : 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30'
                                    }`}
                                >
                                    <span className="w-3.5 h-3.5 rounded-full bg-amber-500/20 border border-current flex items-center justify-center font-mono text-[10px] font-black leading-none">
                                        i
                                    </span>
                                    <span>Shift Logic</span>
                                </button>

                                {(isLogicTooltipOpen || isLogicTooltipPinned) && (
                                    <div
                                        className="absolute left-0 top-full mt-2.5 w-[340px] sm:w-[440px] z-50 rounded-2xl bg-slate-950/95 backdrop-blur-xl text-white border border-amber-500/35 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.85)] p-5 space-y-4 animate-in fade-in zoom-in-95 duration-150"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                                            <div className="flex items-center gap-2.5">
                                                <span className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
                                                    <SparklesIcon className="w-4 h-4" />
                                                </span>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <h4 className="text-xs font-black uppercase tracking-wider text-white">
                                                            Real-Time Allocation Shift Engine
                                                        </h4>
                                                        <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                                            LIVE TELEMETRY
                                                        </span>
                                                    </div>
                                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                                        Sovereign Quantitative Valuation & Multi-Rail Rebalance Protocol
                                                    </p>
                                                </div>
                                            </div>
                                            {isLogicTooltipPinned && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setIsLogicTooltipPinned(false);
                                                        setIsLogicTooltipOpen(false);
                                                    }}
                                                    className="text-slate-400 hover:text-white p-1 rounded-md bg-white/5 border border-white/10 cursor-pointer"
                                                    aria-label="Close methodology tooltip"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            )}
                                        </div>

                                        {/* Mathematical Formula & Live Variables */}
                                        <div className="space-y-2.5 text-xs">
                                            <div className="p-3 rounded-xl bg-slate-900/90 border border-white/10 space-y-1.5">
                                                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-amber-400 font-bold">
                                                    <span>1. Continuous Spot Re-Valuation</span>
                                                    <span>Event: allocation:price_update</span>
                                                </div>
                                                <p className="text-[11px] text-slate-300 leading-relaxed">
                                                    Every incoming Socket.IO spot tick recalculates Digital Vault capital <code className="text-amber-300 font-mono">V_crypto = Σ(Holdings_i × SpotPrice_i)</code> against Fiat Cash Reserves <code className="text-emerald-300 font-mono">V_fiat</code>:
                                                </p>
                                                <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
                                                    <div className="p-2 rounded-lg bg-slate-950 border border-emerald-500/20">
                                                        <span className="text-[9px] text-slate-400 block uppercase">Live Fiat Weight</span>
                                                        <span className="text-emerald-400 font-bold">
                                                            {currentFiatPercent.toFixed(2)}% ({formatCurrency(fiatTotal)})
                                                        </span>
                                                    </div>
                                                    <div className="p-2 rounded-lg bg-slate-950 border border-amber-500/20">
                                                        <span className="text-[9px] text-slate-400 block uppercase">Live Crypto Weight</span>
                                                        <span className="text-amber-400 font-bold">
                                                            {currentCryptoPercent.toFixed(2)}% ({formatCurrency(cryptoTotal)})
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="p-3 rounded-xl bg-slate-900/90 border border-white/10 space-y-1.5">
                                                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-bold">
                                                    <span>2. Drift Delta & Threshold Detection</span>
                                                    <span>ΔW = {driftPercentagePoints.toFixed(2)}%</span>
                                                </div>
                                                <p className="text-[11px] text-slate-300 leading-relaxed">
                                                    Portfolio Drift <code className="text-cyan-300 font-mono">ΔW = |W_crypto - W_target|</code> compares live exposure against your active target (<strong className="text-white">{activeTargetFiatPercent}% Fiat / {activeTargetCryptoPercent}% Crypto</strong>). Rebalancing unlocks when <code className="text-white font-mono">ΔW ≥ 0.15%</code> and <code className="text-white font-mono">|ΔCapital| &gt; $50</code>.
                                                </p>
                                                <div className="flex items-center justify-between text-[11px] font-mono pt-1 text-slate-300">
                                                    <span>Capital Shift Required:</span>
                                                    <span className={needsRebalance ? 'text-amber-400 font-bold' : 'text-emerald-400 font-bold'}>
                                                        {needsRebalance ? `${formatCurrency(rebalancePlan.amount)} (${rebalancePlan.action === 'BUY_CRYPTO' ? 'Fiat → Crypto' : 'Crypto → Fiat'})` : '0.00 (Optimal Alignment)'}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="p-3 rounded-xl bg-slate-900/90 border border-white/10 space-y-1">
                                                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
                                                    <span>3. Idempotent Socket Synchronization</span>
                                                    <span>Event: allocation:shift</span>
                                                </div>
                                                <p className="text-[11px] text-slate-300 leading-relaxed">
                                                    Executing a rebalance, constituent position shift, or Instant Bitcoin Swap dispatches an idempotent <code className="text-emerald-300 font-mono">eventId</code> packet via WebSockets, updating Firestore ledgers and Admin Sovereign views with zero latency.
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between pt-1 border-t border-white/10 text-[10px] font-mono text-slate-400">
                                            <span>Auto-Guardrail: {autoRebalanceEnabled ? 'ACTIVE (>2.0% Drift)' : 'MANUAL'}</span>
                                            <span>BTC Spot: {formatCurrency(btcAsset?.price || 92450)}</span>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={() => setIsLiveStreamActive(!isLiveStreamActive)}
                                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-md border transition-colors cursor-pointer ${
                                    isLiveStreamActive
                                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/10'
                                }`}
                                title="Toggle real-time Socket.IO market price & allocation subscription"
                            >
                                <span className={`w-1.5 h-1.5 rounded-full ${isLiveStreamActive && isSocketConnected ? 'bg-emerald-500 animate-pulse' : isLiveStreamActive ? 'bg-amber-500 animate-pulse' : 'bg-slate-400'}`} />
                                {isLiveStreamActive
                                    ? (isSocketConnected ? `Socket Push Live (${socketPushCount})` : 'Socket Syncing...')
                                    : 'Socket Stream Paused'}
                            </button>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                            Real-time Socket.IO price subscription, instant allocation shift broadcasting & automated ledger rebalancing
                        </p>
                    </div>
                </div>

                {/* Portfolio Executive Telemetry Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 dark:bg-slate-800/70 p-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10">
                    <div className="px-2">
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                            Total Portfolio Capital
                        </span>
                        <span className={`text-base sm:text-lg font-black font-mono tabular-nums transition-colors duration-300 ${
                            lastTickDirection === 'up'
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : lastTickDirection === 'down'
                                ? 'text-amber-700 dark:text-amber-300'
                                : 'text-slate-900 dark:text-white'
                        }`}>
                            {formatCurrency(portfolioTotal)}
                        </span>
                    </div>
                    <div className="px-2 sm:border-l border-slate-200 dark:border-white/10">
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                            Fiat Cash Reserves ({currentFiatPercent.toFixed(1)}%)
                        </span>
                        <span className="text-sm sm:text-base font-bold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
                            {formatCurrency(fiatTotal)}
                        </span>
                    </div>
                    <div className="px-2 sm:border-l border-slate-200 dark:border-white/10">
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                            Digital Vaults ({currentCryptoPercent.toFixed(1)}%)
                        </span>
                        <span className="text-sm sm:text-base font-bold text-amber-600 dark:text-amber-400 font-mono tabular-nums">
                            {formatCurrency(cryptoTotal)}
                        </span>
                    </div>
                </div>
            </div>

            {/* Live Socket Feed Ticker & Interactive Stress-Test Bar */}
            <div className="relative z-10 mt-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-white/10 text-xs">
                <div className="flex flex-wrap items-center gap-3.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Socket Spot Feed:
                    </span>
                    {btcAsset && (
                        <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                            <strong className="text-slate-900 dark:text-white">BTC</strong> {formatCurrency(btcAsset.price)}
                        </span>
                    )}
                    <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                    {ethAsset && (
                        <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                            <strong className="text-slate-900 dark:text-white">ETH</strong> {formatCurrency(ethAsset.price)}
                        </span>
                    )}
                    <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                    {solAsset && (
                        <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                            <strong className="text-slate-900 dark:text-white">SOL</strong> {formatCurrency(solAsset.price)}
                        </span>
                    )}
                    <span className="text-slate-300 dark:text-slate-700 hidden sm:inline" aria-hidden="true">·</span>
                    <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 hidden sm:inline">
                        Event: {lastSocketEventLabel} ({lastPushTimestamp})
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">
                        Push Socket Shock:
                    </span>
                    <button
                        type="button"
                        onClick={() => handleMarketShock(1.05)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 font-mono text-[11px] font-bold transition-colors cursor-pointer"
                    >
                        +5% Crypto Rally
                    </button>
                    <button
                        type="button"
                        onClick={() => handleMarketShock(0.95)}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/25 font-mono text-[11px] font-bold transition-colors cursor-pointer"
                    >
                        -5% Crypto Pullback
                    </button>
                    <button
                        type="button"
                        onClick={handleResetSimulation}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10 text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                        Reset
                    </button>
                </div>
            </div>

            {/* Real-Time Instant Bitcoin (BTC) Swap Desk Bar */}
            <div className="relative z-10 mt-3 p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-slate-50 to-emerald-500/10 dark:from-amber-500/15 dark:via-slate-800/70 dark:to-emerald-500/15 border border-amber-500/30 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 font-black font-mono text-sm flex items-center justify-center shadow-sm shrink-0">
                        ₿
                    </div>
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
                                Instant Sovereign Bitcoin (BTC) Swap Desk
                            </span>
                            <span className="text-[11px] font-mono font-bold text-amber-700 dark:text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded border border-amber-500/30">
                                Vault: {(btcHolding?.amount || 0).toFixed(4)} BTC ({formatCurrency((btcHolding?.amount || 0) * (btcAsset?.price || 92450))})
                            </span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                            Zero-fee institutional conversion between {selectedFiatAccountLabel} and Bitcoin Vault at live Socket.IO spot ({formatCurrency(btcAsset?.price || 92450)}/BTC)
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-lg bg-white dark:bg-slate-900 p-0.5 border border-slate-200 dark:border-white/10">
                        <button
                            type="button"
                            onClick={() => setBtcSwapDirection('FIAT_TO_BTC')}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                                btcSwapDirection === 'FIAT_TO_BTC'
                                    ? 'bg-amber-500 text-slate-950'
                                    : 'text-slate-600 dark:text-slate-400'
                            }`}
                        >
                            USD → BTC
                        </button>
                        <button
                            type="button"
                            onClick={() => setBtcSwapDirection('BTC_TO_FIAT')}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                                btcSwapDirection === 'BTC_TO_FIAT'
                                    ? 'bg-emerald-500 text-slate-950'
                                    : 'text-slate-600 dark:text-slate-400'
                            }`}
                        >
                            BTC → USD
                        </button>
                    </div>

                    {[1000, 5000, 10000, 25000].map((presetAmt) => (
                        <button
                            key={presetAmt}
                            type="button"
                            onClick={() => handleInstantBitcoinSwap(presetAmt, btcSwapDirection)}
                            className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 hover:bg-amber-500 hover:text-slate-950 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-white/15 font-mono text-[11px] font-bold transition-all cursor-pointer shadow-2xs"
                        >
                            Swap ${(presetAmt / 1000)}k
                        </button>
                    ))}

                    <div className="flex items-center gap-1.5">
                        <input
                            type="number"
                            min="100"
                            step="100"
                            value={customBtcSwapAmount}
                            onChange={(e) => setCustomBtcSwapAmount(e.target.value)}
                            className="w-24 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 rounded-lg px-2.5 py-1 text-xs font-mono font-bold text-slate-900 dark:text-white outline-none focus:border-amber-500"
                            placeholder="USD Amt"
                        />
                        <button
                            type="button"
                            onClick={() => handleInstantBitcoinSwap(Number(customBtcSwapAmount) || 0, btcSwapDirection)}
                            className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] uppercase tracking-wider transition-all cursor-pointer shadow-sm"
                        >
                            Execute BTC Swap
                        </button>
                    </div>
                </div>
            </div>

            {/* Main Content Grid */}
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
                
                {/* Left Column: Risk Profiles, Custom Spectrum & Routing Controls (5 cols) */}
                <div className="lg:col-span-5 space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-2">
                            <ArrowsRightLeftIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                            Target Risk Profiles
                        </h3>

                        <button
                            type="button"
                            onClick={() => {
                                const nextMode = !isCustomMode;
                                setIsCustomMode(nextMode);
                                const eventId = `alloc_mode_${Date.now()}`;
                                processedEventIdsRef.current.add(eventId);
                                emitAllocationShift({
                                    eventId,
                                    email: userEmail,
                                    isCustomMode: nextMode,
                                    customCryptoPercent,
                                    selectedProfileId
                                });
                            }}
                            className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all border cursor-pointer ${
                                isCustomMode 
                                    ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm' 
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                        >
                            {isCustomMode ? 'Custom Spectrum Active' : 'Customize Ratio'}
                        </button>
                    </div>

                    {!isCustomMode ? (
                        <div className="grid grid-cols-1 gap-3">
                            {RISK_PROFILES.map((profile) => {
                                const isSelected = selectedProfileId === profile.id;
                                return (
                                    <button
                                        key={profile.id}
                                        type="button"
                                        onClick={() => {
                                            setSelectedProfileId(profile.id);
                                            const eventId = `alloc_prof_${Date.now()}`;
                                            processedEventIdsRef.current.add(eventId);
                                            emitAllocationShift({
                                                eventId,
                                                email: userEmail,
                                                selectedProfileId: profile.id,
                                                isCustomMode: false
                                            });
                                        }}
                                        className={`p-4 rounded-2xl text-left transition-all border relative overflow-hidden cursor-pointer ${
                                            isSelected 
                                                ? 'bg-amber-50/50 dark:bg-slate-800/90 border-amber-500 dark:border-amber-400/80 shadow-md ring-1 ring-amber-500/25' 
                                                : 'bg-slate-50/80 dark:bg-slate-800/40 border-slate-200/90 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-100/70 dark:hover:bg-slate-800/70'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border shrink-0 ${profile.badgeColor}`}>
                                                    {profile.riskLevel}
                                                </span>
                                                <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                                    {profile.name}
                                                </h4>
                                            </div>
                                            <span className="text-xs font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200 shrink-0">
                                                {profile.fiatTargetPercent}% Fiat / {profile.cryptoTargetPercent}% Crypto
                                            </span>
                                        </div>

                                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                                            {profile.description}
                                        </p>

                                        {/* Proportional Split Bar */}
                                        <div className="mt-3 h-1.5 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden flex">
                                            <div
                                                className="bg-emerald-500 h-full transition-all duration-300"
                                                style={{ width: `${profile.fiatTargetPercent}%` }}
                                            />
                                            <div
                                                className="bg-amber-500 h-full transition-all duration-300"
                                                style={{ width: `${profile.cryptoTargetPercent}%` }}
                                            />
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    ) : (
                        /* Custom Allocation Slider Box */
                        <div className="bg-slate-50 dark:bg-slate-800/60 p-5 rounded-2xl border border-amber-500/40 space-y-5">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                                    Custom Allocation Spectrum
                                </span>
                                <span className="text-sm font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                                    {100 - customCryptoPercent}% Fiat / {customCryptoPercent}% Crypto
                                </span>
                            </div>

                            <div className="space-y-2.5">
                                <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    step="1"
                                    value={customCryptoPercent}
                                    onChange={(e) => {
                                        const nextVal = Number(e.target.value);
                                        setCustomCryptoPercent(nextVal);
                                        const eventId = `alloc_custom_${Date.now()}`;
                                        processedEventIdsRef.current.add(eventId);
                                        emitAllocationShift({
                                            eventId,
                                            email: userEmail,
                                            customCryptoPercent: nextVal,
                                            isCustomMode: true
                                        });
                                    }}
                                    className="w-full accent-amber-500 bg-slate-200 dark:bg-slate-700 h-2 rounded-lg cursor-pointer"
                                />
                                <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                                    <span>100% Cash</span>
                                    <span>50% / 50%</span>
                                    <span>100% Crypto</span>
                                </div>
                            </div>

                            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl text-xs border border-slate-200 dark:border-white/10 space-y-2.5">
                                <div className="flex justify-between items-center">
                                    <span className="text-slate-600 dark:text-slate-300 font-medium">Target Cash Reserve ({activeTargetFiatPercent}%):</span>
                                    <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">{formatCurrency(targetFiatValue)}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-slate-600 dark:text-slate-300 font-medium">Target Digital Vaults ({activeTargetCryptoPercent}%):</span>
                                    <span className="font-mono tabular-nums font-bold text-amber-600 dark:text-amber-400">{formatCurrency(targetCryptoValue)}</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Execution Routing & Auto-Guardrail Parameters */}
                    <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/90 dark:border-white/10 space-y-3.5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                                Execution Routing & Guardrail
                            </span>
                            <button
                                type="button"
                                onClick={() => setAutoRebalanceEnabled(!autoRebalanceEnabled)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                                    autoRebalanceEnabled
                                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/10'
                                }`}
                            >
                                {autoRebalanceEnabled ? 'Auto-Rebalance (>2% Drift): ON' : 'Auto-Rebalance: OFF'}
                            </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div>
                                <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                                    Fiat Settlement Account
                                </label>
                                <select
                                    value={selectedFiatAccountId}
                                    onChange={(e) => setSelectedFiatAccountId(e.target.value)}
                                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-amber-500"
                                >
                                    <option value="ALL_PROPORTIONAL">All Accounts (Proportional)</option>
                                    {localAccounts.map(acc => (
                                        <option key={acc.id} value={acc.id}>
                                            {acc.nickname || acc.type} ({formatCurrency(acc.balance || 0)})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                                    Digital Vault Routing
                                </label>
                                <select
                                    value={selectedCryptoRouting}
                                    onChange={(e) => setSelectedCryptoRouting(e.target.value as CryptoRoutingStrategy)}
                                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-amber-500"
                                >
                                    <option value="INSTITUTIONAL_BASKET">Core Basket (60% BTC / 30% ETH / 10% SOL)</option>
                                    <option value="PROPORTIONAL">Proportional to Current Vaults</option>
                                    <option value="btc">100% Bitcoin (BTC) Vault</option>
                                    <option value="eth">100% Ethereum (ETH) Vault</option>
                                    <option value="sol">100% Solana (SOL) Vault</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: D3 Donut Visualizer, Interactive Breakdown & Rebalance Engine (7 cols) */}
                <div className="lg:col-span-7 space-y-5">
                    
                    {/* D3 Canvas & Breakdown Card */}
                    <div className="bg-slate-50/90 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-200/90 dark:border-white/10">
                        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-200/80 dark:border-white/10">
                            <div className="flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
                                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                                    Inner Ring: Live Holdings ({currentFiatPercent.toFixed(1)}% / {currentCryptoPercent.toFixed(1)}%)
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span>
                                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                                    Outer Ring: Target ({activeTargetFiatPercent}% Fiat / {activeTargetCryptoPercent}% Crypto)
                                </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                            {/* D3 SVG Canvas with Crisp Theme-Aware Center Readout */}
                            <div
                                ref={containerRef}
                                className="md:col-span-6 flex items-center justify-center relative min-h-[256px]"
                            >
                                <svg ref={svgRef} className="overflow-visible"></svg>
                                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-6">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                        Fiat : Crypto
                                    </span>
                                    <span className="text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white leading-tight mt-0.5">
                                        {currentFiatPercent.toFixed(0)}% / {currentCryptoPercent.toFixed(0)}%
                                    </span>
                                    <span
                                        className={`text-[10px] font-mono tabular-nums font-bold mt-1 ${
                                            !needsRebalance
                                                ? 'text-emerald-600 dark:text-emerald-400'
                                                : 'text-amber-600 dark:text-amber-400'
                                        }`}
                                    >
                                        {!needsRebalance ? '✓ Aligned' : `${driftPercentagePoints.toFixed(1)}% Drift`}
                                    </span>
                                </div>
                            </div>

                            {/* Live Constituent Legend & Interactive Position Adjuster */}
                            <div className="md:col-span-6 space-y-2.5 max-h-[280px] overflow-y-auto pr-1 custom-scrollbar">
                                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                                    <span>Constituent Positions</span>
                                    <span className="text-[10px] font-normal text-slate-400">Click to adjust</span>
                                </div>
                                {breakdownItems.map((item) => {
                                    const isSelected = activeConstituentId === item.id;
                                    return (
                                        <div
                                            key={item.id}
                                            onClick={() => setActiveConstituentId(prev => prev === item.id ? null : item.id)}
                                            className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                                                isSelected
                                                    ? 'bg-amber-50/60 dark:bg-slate-800 border-amber-500/60 shadow-sm'
                                                    : 'bg-white dark:bg-slate-900/80 border-slate-200/70 dark:border-white/5 hover:border-slate-300 dark:hover:border-white/15'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <span
                                                        className="w-2.5 h-2.5 rounded-full shrink-0"
                                                        style={{ backgroundColor: item.color }}
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                                            {item.label}
                                                        </p>
                                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono tabular-nums">
                                                            {item.subLabel}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="text-right shrink-0">
                                                    <p className="text-xs font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                                                        {formatCurrency(item.value)}
                                                    </p>
                                                    <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                                                        {item.percent.toFixed(1)}%
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Interactive Real-Time Position Adjuster when clicked */}
                                            {isSelected && (
                                                <div
                                                    className="mt-2.5 pt-2 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                                        Push Position Shift:
                                                    </span>
                                                    <div className="flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleAdjustConstituent(item, -10000)}
                                                            className="px-2 py-0.5 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/25 font-mono text-[10px] font-bold cursor-pointer"
                                                        >
                                                            -$10k
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleAdjustConstituent(item, 10000)}
                                                            className="px-2 py-0.5 rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 font-mono text-[10px] font-bold cursor-pointer"
                                                        >
                                                            +$10k
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Hover Tooltip Overlay */}
                        {tooltipData && (
                            <div 
                                className="fixed z-50 bg-slate-900 text-white border border-white/15 p-3 rounded-xl shadow-2xl text-xs pointer-events-none transform -translate-x-1/2 -translate-y-full -mt-3 space-y-1 min-w-[190px]"
                                style={{ left: tooltipData.x, top: tooltipData.y }}
                            >
                                <div className="font-bold text-white flex items-center justify-between gap-3">
                                    <span className="flex items-center gap-1.5">
                                        <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: tooltipData.color }} />
                                        {tooltipData.label}
                                    </span>
                                    <span className="text-[10px] text-amber-400 uppercase font-mono">{tooltipData.category}</span>
                                </div>
                                <div className="text-slate-200 font-mono tabular-nums">
                                    {formatCurrency(tooltipData.value)} ({tooltipData.percent.toFixed(1)}% of total)
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Algorithmic Rebalancing Action Card */}
                    <div className="bg-slate-900 dark:bg-slate-950 p-5 sm:p-6 rounded-2xl border border-slate-800 dark:border-amber-500/30 space-y-4 shadow-xl text-white">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-start sm:items-center gap-3">
                                <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 shrink-0">
                                    <SparklesIcon className="w-5 h-5" />
                                </div>
                                <div>
                                    <h4 className="text-sm font-bold text-white">Algorithmic Rebalance Strategy</h4>
                                    <p className="text-xs text-slate-300 mt-0.5">{rebalancePlan.directionText}</p>
                                </div>
                            </div>

                            <span className={`text-xs font-bold px-3 py-1 rounded-lg border font-mono tabular-nums shrink-0 self-start sm:self-center ${
                                !needsRebalance 
                                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' 
                                    : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                            }`}>
                                {needsRebalance ? `Drift: ${formatCurrency(rebalancePlan.amount)}` : 'In Alignment'}
                            </span>
                        </div>

                        {needsRebalance ? (
                            <div className="space-y-3.5 pt-1">
                                <div className="p-3.5 bg-slate-800/90 rounded-xl border border-white/10 flex items-center justify-between gap-3 text-xs">
                                    <div className="space-y-0.5 min-w-0">
                                        <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Source Capital</span>
                                        <p className="font-bold text-white truncate">{rebalancePlan.fromLabel}</p>
                                    </div>

                                    <div className="p-2 bg-slate-700/80 rounded-full text-amber-400 shrink-0">
                                        <ArrowRightIcon className="w-4 h-4" />
                                    </div>

                                    <div className="space-y-0.5 text-right min-w-0">
                                        <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Destination Vault</span>
                                        <p className="font-bold text-emerald-400 truncate">{rebalancePlan.toLabel}</p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleExecuteRebalance}
                                    disabled={isExecuting}
                                    className="w-full py-3 px-4 bg-gradient-to-r from-amber-500 to-emerald-500 hover:from-amber-400 hover:to-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-70 cursor-pointer"
                                >
                                    {isExecuting ? (
                                        <>
                                            <ArrowPathIcon className="w-4 h-4 animate-spin" />
                                            Broadcasting Real-Time Socket Rebalance...
                                        </>
                                    ) : (
                                        <>
                                            <ZapIcon className="w-4 h-4" />
                                            Execute Rebalance ({formatCurrency(rebalancePlan.amount)})
                                        </>
                                    )}
                                </button>
                            </div>
                        ) : (
                            <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 flex items-center gap-2.5">
                                <ShieldCheckIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                                <span>
                                    Portfolio ratio ({currentFiatPercent.toFixed(1)}% Fiat / {currentCryptoPercent.toFixed(1)}% Crypto) is aligned with your {activeTargetFiatPercent}% / {activeTargetCryptoPercent}% target.
                                </span>
                            </div>
                        )}

                        {/* Persistent Receipt of Most Recent Real-Time Execution */}
                        {lastExecutedRecord && (
                            <div className="p-4 bg-emerald-950/90 border border-emerald-500/40 rounded-xl space-y-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs">
                                        <CheckCircleIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                                        Real-Time Rebalance Settled ({formatCurrency(lastExecutedRecord.amount)})
                                    </div>
                                    <span className="text-[11px] font-mono tabular-nums text-emerald-200/90">
                                        Ref: {lastExecutedRecord.txRef}
                                    </span>
                                </div>
                                <p className="text-xs text-slate-200">
                                    Shifted portfolio from{' '}
                                    <strong className="font-mono text-white">
                                        {lastExecutedRecord.prevFiatPercent.toFixed(1)}% Fiat / {lastExecutedRecord.prevCryptoPercent.toFixed(1)}% Crypto
                                    </strong>{' '}
                                    →{' '}
                                    <strong className="font-mono text-emerald-300">
                                        {lastExecutedRecord.newFiatPercent.toFixed(1)}% Fiat / {lastExecutedRecord.newCryptoPercent.toFixed(1)}% Crypto
                                    </strong>{' '}
                                    ({lastExecutedRecord.fromLabel} → {lastExecutedRecord.toLabel}).
                                </p>
                                <div className="pt-1 flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        onClick={handleDownloadReceipt}
                                        className="px-3.5 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-500/40 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                                    >
                                        <ArrowDownTrayIcon className="w-3.5 h-3.5" />
                                        Download Official PDF Receipt
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleUndoLastRebalance}
                                        className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 rounded-lg text-xs font-bold transition-all cursor-pointer"
                                    >
                                        Revert Rebalance
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                </div>
            </div>
        </div>
    );
};
