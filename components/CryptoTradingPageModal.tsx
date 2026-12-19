import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
    FINTECH_TRADING_PLANS, 
    FINTECH_PROFITABLE_SECTORS, 
    TradingPlan, 
    InvestmentSector, 
    UserActivePlan,
    UserSectorAllocation,
    calculatePlanReturns 
} from './cryptoTradingData';
import { RealisticCryptoCoin } from './RealisticCryptoCoin';
import { CryptoAsset, CryptoHolding, Account, AccountType, NotificationType } from '../types';
import { ProfitableSectorsSection } from './ProfitableSectorsSection';
import { TradeStatusHistory, recordNewCryptoTradeOrder, CryptoTradeOrder } from './TradeStatusHistory';
import { TradingPlansModal, getActiveTradingPlan, TradingPlanStrategy } from './TradingPlansModal';
import { 
    TrendingUp, 
    TrendingDown, 
    Shield, 
    Clock, 
    CheckCircle2, 
    ArrowUpRight, 
    ArrowDownRight, 
    Zap, 
    X, 
    Layers, 
    Calculator, 
    Activity, 
    Award, 
    Lock,
    ExternalLink,
    ChevronRight,
    DollarSign,
    Percent,
    Sparkles,
    Sliders,
    History,
    RefreshCw,
    Wallet,
    CreditCard,
    Check,
    Copy,
    Building2,
    Bell,
    BellRing
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
    CryptoPriceAlert, 
    SetPriceAlertModal, 
    PriceAlertsView, 
    playAlertChime 
} from './CryptoPriceAlertsManager';
import { CryptoWalletSignUpModal } from './CryptoWalletSignUpModal';

interface CryptoTradingPageModalProps {
    isOpen: boolean;
    onClose: () => void;
    onOpenAccount?: () => void;
    onLogin?: () => void;
    isAuthenticated?: boolean;
    checkingAccount?: Account;
    accounts?: Account[];
    onDepositFunds?: (amount: number) => void;
    cryptoAssets?: CryptoAsset[];
    holdings?: CryptoHolding[];
    setCryptoHoldings?: React.Dispatch<React.SetStateAction<CryptoHolding[]>>;
    onBuy?: (assetId: string, usdAmount: number, assetPrice: number) => boolean;
    onSell?: (assetId: string, cryptoAmount: number, assetPrice: number) => boolean;
    addNotification?: (type: NotificationType, title: string, message: string) => void;
}

type FundingSourceType = 'CHECKING' | 'PRIME_MARGIN' | 'RESERVES';

export const CryptoTradingPageModal: React.FC<CryptoTradingPageModalProps> = ({
    isOpen,
    onClose,
    onOpenAccount,
    onLogin,
    isAuthenticated = true,
    checkingAccount,
    accounts = [],
    onDepositFunds,
    cryptoAssets = [],
    holdings = [],
    setCryptoHoldings,
    onBuy,
    onSell,
    addNotification
}) => {
    const [activeTab, setActiveTab] = useState<'TERMINAL' | 'PLANS' | 'SECTORS' | 'HISTORY' | 'ALERTS'>('TERMINAL');
    const [selectedCoin, setSelectedCoin] = useState<string>('BTC');
    const [orderSide, setOrderSide] = useState<'BUY' | 'SELL'>('BUY');
    const [orderType, setOrderType] = useState<'MARKET' | 'LIMIT'>('MARKET');
    const [orderAmount, setOrderAmount] = useState<string>('500');
    const [fundingSource, setFundingSource] = useState<FundingSourceType>('CHECKING');
    const [selectedTimeframe, setSelectedTimeframe] = useState<'1H' | '4H' | '1D' | '1W'>('1D');
    const [isWalletModalOpen, setIsWalletModalOpen] = useState<boolean>(false);

    const activeCoinHolding = useMemo(() => {
        return holdings.find(h => 
            h.assetId.toLowerCase() === selectedCoin.toLowerCase() || 
            h.assetId.toUpperCase() === selectedCoin.toUpperCase()
        );
    }, [holdings, selectedCoin]);
    
    // Default base coins
    const [coinsData, setCoinsData] = useState<{ [symbol: string]: { price: number; change24h: number; high24h: number; low24h: number; vol: string } }>({
        BTC: { price: 91420.50, change24h: 3.82, high24h: 92450.00, low24h: 88900.00, vol: '42.8B' },
        ETH: { price: 3410.25, change24h: 4.15, high24h: 3490.00, low24h: 3280.00, vol: '21.4B' },
        SOL: { price: 184.60, change24h: 7.92, high24h: 189.20, low24h: 171.10, vol: '8.6B' },
        USDT: { price: 1.00, change24h: 0.01, high24h: 1.002, low24h: 0.999, vol: '64.1B' },
        BNB: { price: 612.40, change24h: 2.10, high24h: 622.00, low24h: 598.00, vol: '3.2B' },
        AVAX: { price: 34.80, change24h: -1.45, high24h: 36.20, low24h: 33.90, vol: '1.4B' }
    });

    const [priceFlash, setPriceFlash] = useState<{ [symbol: string]: 'UP' | 'DOWN' }>({});

    // Live High-Frequency Price Ticker Simulation
    useEffect(() => {
        const interval = setInterval(() => {
            setCoinsData(prev => {
                const next = { ...prev };
                const symbols = Object.keys(next);
                const sym = symbols[Math.floor(Math.random() * symbols.length)];
                const current = next[sym];
                if (!current) return prev;

                // Subtle micro fluctuation
                const pct = (Math.random() - 0.48) * 0.0025;
                const newPrice = Number((current.price * (1 + pct)).toFixed(sym === 'USDT' ? 4 : 2));
                const isUp = newPrice >= current.price;

                setPriceFlash(f => ({ ...f, [sym]: isUp ? 'UP' : 'DOWN' }));
                setTimeout(() => {
                    setPriceFlash(f => {
                        const copy = { ...f };
                        delete copy[sym];
                        return copy;
                    });
                }, 700);

                next[sym] = {
                    ...current,
                    price: newPrice,
                    change24h: Number((current.change24h + (pct * 10)).toFixed(2)),
                    high24h: Math.max(current.high24h, newPrice),
                    low24h: Math.min(current.low24h, newPrice)
                };
                return next;
            });
        }, 1800);

        return () => clearInterval(interval);
    }, []);

    // High-Fidelity Market Data States & Live Tape
    const [isMarketDataLoading, setIsMarketDataLoading] = useState<boolean>(false);
    const [marketDataSubTab, setMarketDataSubTab] = useState<'ORDERBOOK' | 'TRADES'>('ORDERBOOK');
    const [recentTapeTrades, setRecentTapeTrades] = useState<Array<{ id: string; time: string; price: number; amount: number; side: 'BUY' | 'SELL' }>>([]);

    // Trigger subtle high-fidelity loading state when coin or timeframe shifts
    useEffect(() => {
        setIsMarketDataLoading(true);
        const timer = setTimeout(() => {
            setIsMarketDataLoading(false);
        }, 260);
        return () => clearTimeout(timer);
    }, [selectedCoin, selectedTimeframe]);

    // Live matched trades tape seed & stream
    useEffect(() => {
        const basePrice = coinsData[selectedCoin]?.price || 50000;
        const initialTrades = Array.from({ length: 6 }).map((_, i) => {
            const side: 'BUY' | 'SELL' = Math.random() > 0.48 ? 'BUY' : 'SELL';
            const priceVariance = (Math.random() - 0.5) * 0.0025;
            const tradePrice = Number((basePrice * (1 + priceVariance)).toFixed(selectedCoin === 'USDT' ? 4 : 2));
            const amount = Number((Math.random() * (selectedCoin === 'BTC' ? 1.4 : selectedCoin === 'ETH' ? 5.2 : 32) + 0.04).toFixed(3));
            const d = new Date(Date.now() - (i * 2400) - Math.floor(Math.random() * 1200));
            const time = d.toLocaleTimeString('en-US', { hour12: false }) + '.' + String(d.getMilliseconds()).padStart(3, '0').slice(0, 2);
            return {
                id: `trade-${Date.now()}-${i}-${Math.random()}`,
                time,
                price: tradePrice,
                amount,
                side
            };
        });
        setRecentTapeTrades(initialTrades);
    }, [selectedCoin]);

    // Real-time tape ticker interval
    useEffect(() => {
        const interval = setInterval(() => {
            const basePrice = coinsData[selectedCoin]?.price || 50000;
            const side: 'BUY' | 'SELL' = Math.random() > 0.5 ? 'BUY' : 'SELL';
            const priceVariance = (Math.random() - 0.48) * 0.0016;
            const tradePrice = Number((basePrice * (1 + priceVariance)).toFixed(selectedCoin === 'USDT' ? 4 : 2));
            const amount = Number((Math.random() * (selectedCoin === 'BTC' ? 1.2 : selectedCoin === 'ETH' ? 4.0 : 25) + 0.02).toFixed(3));
            const d = new Date();
            const time = d.toLocaleTimeString('en-US', { hour12: false }) + '.' + String(d.getMilliseconds()).padStart(3, '0').slice(0, 2);

            setRecentTapeTrades(prev => [
                {
                    id: `trade-${Date.now()}-${Math.random()}`,
                    time,
                    price: tradePrice,
                    amount,
                    side
                },
                ...prev.slice(0, 11)
            ]);
        }, 2800);
        return () => clearInterval(interval);
    }, [selectedCoin, coinsData]);

    // Price Alert Feature States
    const [isPriceAlertModalOpen, setIsPriceAlertModalOpen] = useState<boolean>(false);
    const [alerts, setAlerts] = useState<CryptoPriceAlert[]>(() => {
        const saved = localStorage.getItem('fintech_crypto_price_alerts');
        if (saved) {
            try { return JSON.parse(saved); } catch (e) { return []; }
        }
        return [
            {
                id: 'alert-btc-resistance',
                pair: 'BTC/USD',
                symbol: 'BTC',
                targetPrice: 93500.00,
                condition: 'ABOVE',
                createdAt: new Date(Date.now() - 3600000).toISOString(),
                triggered: false,
                note: 'BTC Major Resistance Target',
                soundEnabled: true,
                active: true
            },
            {
                id: 'alert-eth-support',
                pair: 'ETH/USD',
                symbol: 'ETH',
                targetPrice: 3350.00,
                condition: 'BELOW',
                createdAt: new Date(Date.now() - 7200000).toISOString(),
                triggered: false,
                note: 'ETH Support Accumulation Dip',
                soundEnabled: true,
                active: true
            },
            {
                id: 'alert-sol-breakout',
                pair: 'SOL/USD',
                symbol: 'SOL',
                targetPrice: 195.00,
                condition: 'ABOVE',
                createdAt: new Date(Date.now() - 1800000).toISOString(),
                triggered: false,
                note: 'Solana High-Velocity Target',
                soundEnabled: true,
                active: true
            }
        ];
    });

    // Save alerts to localStorage
    useEffect(() => {
        localStorage.setItem('fintech_crypto_price_alerts', JSON.stringify(alerts));
    }, [alerts]);

    // Execution states for real-time trade execution
    const [isExecutingOrder, setIsExecutingOrder] = useState<boolean>(false);
    const [executionPhase, setExecutionPhase] = useState<string>('');
    const [executedSlip, setExecutedSlip] = useState<CryptoTradeOrder | null>(null);
    const [isLoginPromptOpen, setIsLoginPromptOpen] = useState<boolean>(false);
    const [copiedHash, setCopiedHash] = useState<boolean>(false);

    // Strategy Modal state
    const [isTradingStrategiesModalOpen, setIsTradingStrategiesModalOpen] = useState<boolean>(false);
    const [activeStrategyPlan, setActiveStrategyPlan] = useState<TradingPlanStrategy>(() => getActiveTradingPlan());

    // Trading Plans state
    const [selectedPlanId, setSelectedPlanId] = useState<'plan-a' | 'plan-b' | 'plan-c'>('plan-a');
    const [planDepositAmount, setPlanDepositAmount] = useState<number>(1000);
    const [activeUserPlans, setActiveUserPlans] = useState<UserActivePlan[]>(() => {
        const saved = localStorage.getItem('fintech_user_trading_plans');
        if (saved) {
            try { return JSON.parse(saved); } catch (e) { return []; }
        }
        return [
            {
                id: 'plan-act-1',
                planId: 'plan-a',
                planName: 'Plan A (Starter Growth)',
                depositAmount: 2500,
                dailyRoi: 0.03,
                durationDays: 6,
                startDate: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
                endDate: new Date(Date.now() + 4 * 24 * 3600 * 1000).toISOString(),
                earnedSoFar: 150,
                totalExpectedProfit: 450,
                status: 'ACTIVE'
            }
        ];
    });

    // Sectors state
    const [selectedSector, setSelectedSector] = useState<InvestmentSector | null>(null);
    const [sectorAllocationInput, setSectorAllocationInput] = useState<number>(1500);
    const [userSectorAllocations, setUserSectorAllocations] = useState<UserSectorAllocation[]>(() => {
        const saved = localStorage.getItem('fintech_user_sector_allocations');
        if (saved) {
            try { return JSON.parse(saved); } catch (e) { return []; }
        }
        return [
            {
                id: 'alloc-1',
                sectorId: 'crypto-trading-mining',
                sectorTitle: 'Cryptocurrency Trading & Mining',
                amount: 5000,
                allocatedAt: new Date(Date.now() - 14 * 24 * 3600 * 1000).toISOString(),
                accruedEarnings: 385,
                annualizedYield: 34.2
            }
        ];
    });

    // Save plans to localStorage
    useEffect(() => {
        localStorage.setItem('fintech_user_trading_plans', JSON.stringify(activeUserPlans));
    }, [activeUserPlans]);

    // Save sectors to localStorage
    useEffect(() => {
        localStorage.setItem('fintech_user_sector_allocations', JSON.stringify(userSectorAllocations));
    }, [userSectorAllocations]);

    // High-Frequency Real-Time Price Alert Target Evaluation
    useEffect(() => {
        alerts.forEach(alert => {
            if (!alert.active || alert.triggered) return;
            const cData = coinsData[alert.symbol];
            if (!cData) return;
            const currentPrice = cData.price;

            let isHit = false;
            if (alert.condition === 'ABOVE' && currentPrice >= alert.targetPrice) {
                isHit = true;
            } else if (alert.condition === 'BELOW' && currentPrice <= alert.targetPrice) {
                isHit = true;
            }

            if (isHit) {
                setAlerts(prev => prev.map(a => a.id === alert.id ? {
                    ...a,
                    triggered: true,
                    triggeredAt: new Date().toISOString(),
                    triggeredPrice: currentPrice
                } : a));

                if (addNotification) {
                    addNotification(
                        NotificationType.ALERT,
                        `🎯 Price Alert Hit: ${alert.pair}`,
                        `${alert.symbol} has reached $${currentPrice.toLocaleString(undefined, { minimumFractionDigits: alert.symbol === 'USDT' ? 4 : 2 })} (${alert.condition === 'ABOVE' ? '≥' : '≤'} $${alert.targetPrice.toLocaleString(undefined, { minimumFractionDigits: alert.symbol === 'USDT' ? 4 : 2 })}). ${alert.note ? `Note: "${alert.note}"` : ''}`
                    );
                }

                if (alert.soundEnabled) {
                    playAlertChime();
                }
            }
        });
    }, [coinsData, alerts, addNotification]);

    const handleSaveAlert = (newAlertData: Omit<CryptoPriceAlert, 'id' | 'createdAt' | 'triggered'>) => {
        const newAlert: CryptoPriceAlert = {
            ...newAlertData,
            id: `alert-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
            createdAt: new Date().toISOString(),
            triggered: false
        };
        setAlerts(prev => [newAlert, ...prev]);

        if (addNotification) {
            addNotification(
                NotificationType.ALERT,
                `🔔 Price Alert Armed: ${newAlert.pair}`,
                `Monitoring ${newAlert.symbol} for ${newAlert.condition === 'ABOVE' ? '≥' : '≤'} $${newAlert.targetPrice.toLocaleString()}. You will receive an instant notification upon hit.`
            );
        }
    };

    const handleToggleActive = (id: string) => {
        setAlerts(prev => prev.map(a => a.id === id ? { ...a, active: !a.active } : a));
    };

    const handleDeleteAlert = (id: string) => {
        setAlerts(prev => prev.filter(a => a.id !== id));
    };

    const handleRearmAlert = (id: string) => {
        setAlerts(prev => prev.map(a => a.id === id ? {
            ...a,
            triggered: false,
            active: true,
            triggeredAt: undefined,
            triggeredPrice: undefined
        } : a));
        if (addNotification) {
            const al = alerts.find(a => a.id === id);
            if (al) {
                addNotification(
                    NotificationType.ALERT,
                    `🔔 Alert Re-Armed: ${al.pair}`,
                    `Target price alert reactivated for $${al.targetPrice.toLocaleString()}.`
                );
            }
        }
    };

    const handleTestNotification = (pair: string, price: number) => {
        if (addNotification) {
            addNotification(
                NotificationType.ALERT,
                `🎯 [Test] Price Target Hit: ${pair}`,
                `${pair.split('/')[0]} triggered test price alert at $${price.toLocaleString(undefined, { minimumFractionDigits: 2 })}. High-frequency price alerts are fully operational.`
            );
        }
    };

    const activeCheckingBalance = checkingAccount?.balance || accounts.find(a => a.type === AccountType.CHECKING || String(a.type).toLowerCase().includes('checking'))?.balance || 0;
    const activeReservesBalance = accounts.find(a => a.type === AccountType.SAVINGS || String(a.type).toLowerCase().includes('saving'))?.balance || 0;
    const primeMarginLine = 100000.00; // Institutional $100,000 credit line

    const availableFunding = useMemo(() => {
        if (fundingSource === 'CHECKING') return activeCheckingBalance;
        if (fundingSource === 'PRIME_MARGIN') return primeMarginLine;
        return activeReservesBalance;
    }, [fundingSource, activeCheckingBalance, activeReservesBalance]);

    const currentCoinData = useMemo(() => {
        const liveAsset = cryptoAssets.find(a => a.symbol.toUpperCase() === selectedCoin.toUpperCase());
        const ticker = coinsData[selectedCoin.toUpperCase()] || coinsData['BTC'];
        
        return {
            symbol: selectedCoin.toUpperCase(),
            name: selectedCoin === 'BTC' ? 'Bitcoin' : selectedCoin === 'ETH' ? 'Ethereum' : selectedCoin === 'SOL' ? 'Solana' : selectedCoin === 'USDT' ? 'Tether USD' : selectedCoin === 'BNB' ? 'BNB Chain' : selectedCoin,
            price: liveAsset ? liveAsset.price : ticker.price,
            change24h: liveAsset ? liveAsset.change24h : ticker.change24h,
            high24h: ticker.high24h,
            low24h: ticker.low24h,
            vol: ticker.vol
        };
    }, [cryptoAssets, selectedCoin, coinsData]);

    // Simulated Dynamic Order Book with live price alignment
    const orderBookBids = useMemo(() => [
        { price: currentCoinData.price * 0.9994, amount: 1.48, total: 1.48 },
        { price: currentCoinData.price * 0.9987, amount: 2.92, total: 4.40 },
        { price: currentCoinData.price * 0.9979, amount: 4.15, total: 8.55 },
        { price: currentCoinData.price * 0.9971, amount: 6.60, total: 15.15 },
        { price: currentCoinData.price * 0.9962, amount: 8.35, total: 23.50 },
    ], [currentCoinData.price]);

    const orderBookAsks = useMemo(() => [
        { price: currentCoinData.price * 1.0006, amount: 1.20, total: 1.20 },
        { price: currentCoinData.price * 1.0014, amount: 2.45, total: 3.65 },
        { price: currentCoinData.price * 1.0021, amount: 3.95, total: 7.60 },
        { price: currentCoinData.price * 1.0030, amount: 5.85, total: 13.45 },
        { price: currentCoinData.price * 1.0041, amount: 7.70, total: 21.15 },
    ], [currentCoinData.price]);

    const liveSpread = useMemo(() => {
        const bestAsk = orderBookAsks[0]?.price || currentCoinData.price;
        const bestBid = orderBookBids[0]?.price || currentCoinData.price;
        const diff = Math.max(0.01, bestAsk - bestBid);
        const diffPct = (diff / currentCoinData.price) * 100;
        return {
            diff: diff.toFixed(currentCoinData.symbol === 'USDT' ? 4 : 2),
            diffPct: diffPct.toFixed(3)
        };
    }, [orderBookAsks, orderBookBids, currentCoinData.price, currentCoinData.symbol]);

    if (!isOpen) return null;

    const activePlan = FINTECH_TRADING_PLANS.find(p => p.id === selectedPlanId) || FINTECH_TRADING_PLANS[0];
    const planReturns = calculatePlanReturns(activePlan, planDepositAmount);

    // Instant Liquidity Injector to eliminate balance roadblocks
    const handleInstantDeposit = (amt: number = 10000) => {
        if (onDepositFunds) {
            onDepositFunds(amt);
        } else if (checkingAccount) {
            checkingAccount.balance = (checkingAccount.balance || 0) + amt;
        }
        if (addNotification) {
            addNotification(
                NotificationType.TRANSACTION,
                'Instant Liquidity Line Deposited',
                `+$${amt.toLocaleString()} added to Private Wealth Checking. Instant trading capital ready.`
            );
        }
    };

    // REAL-TIME HIGH-FREQUENCY EXECUTION
    const handleExecuteOrder = (e: React.FormEvent) => {
        e.preventDefault();
        const amt = parseFloat(orderAmount);
        if (isNaN(amt) || amt <= 0) return;

        // Check authentication
        if (!isAuthenticated) {
            setIsLoginPromptOpen(true);
            return;
        }

        // Check balances
        if (orderSide === 'BUY') {
            if (fundingSource === 'CHECKING' && amt > activeCheckingBalance) {
                // If checking balance is not enough, offer Prime Margin or prompt instant funding
                if (activeCheckingBalance === 0) {
                    setFundingSource('PRIME_MARGIN');
                    if (addNotification) {
                        addNotification(
                            NotificationType.SECURITY,
                            'Prime Institutional Margin Routed',
                            'Checking account had $0 balance. Automatically switched to FPB Prime Liquidity Margin ($100k line) for immediate zero-latency execution.'
                        );
                    }
                } else {
                    if (addNotification) {
                        addNotification(
                            NotificationType.ALERT,
                            'Insufficient Checking Funds',
                            `You need $${amt.toLocaleString()} but only have $${activeCheckingBalance.toLocaleString()} in checking. Switch to Prime Margin Line or click "+ $10,000 Instant Deposit".`
                        );
                    }
                    return;
                }
            }
        } else if (orderSide === 'SELL') {
            const cryptoQty = amt / currentCoinData.price;
            const existingCrypto = holdings.find(h => h.assetId.toLowerCase() === currentCoinData.symbol.toLowerCase());
            const availableCrypto = existingCrypto?.amount || 0;
            if (cryptoQty > availableCrypto && fundingSource !== 'PRIME_MARGIN') {
                if (addNotification) {
                    addNotification(
                        NotificationType.ALERT,
                        'Insufficient Crypto Balance',
                        `You need ${cryptoQty.toFixed(6)} ${currentCoinData.symbol} to sell $${amt.toLocaleString()}. Available: ${availableCrypto.toFixed(6)}.`
                    );
                }
                return;
            }
        }

        // Begin High-Frequency Real-Time Execution Sequence
        setIsExecutingOrder(true);
        setExecutionPhase('Routing to FPB DEX & Tier-1 Liquidity Pools...');

        setTimeout(() => {
            setExecutionPhase('Matching with Coinbase Prime & Kraken OTC Dark Pools...');
        }, 300);

        setTimeout(() => {
            setExecutionPhase(`Locking Block Fill at $${currentCoinData.price.toLocaleString()} (0.00% Slippage)...`);
        }, 650);

        setTimeout(() => {
            // Settle trade
            const cryptoUnits = Number((amt / currentCoinData.price).toFixed(6));

            if (orderSide === 'BUY' && onBuy) {
                onBuy(currentCoinData.symbol.toLowerCase(), amt, currentCoinData.price);
            } else if (orderSide === 'SELL' && onSell) {
                onSell(currentCoinData.symbol.toLowerCase(), cryptoUnits, currentCoinData.price);
            }

            // Record into realistic order pipeline
            const newOrder = recordNewCryptoTradeOrder({
                symbol: currentCoinData.symbol,
                coinName: currentCoinData.name,
                side: orderSide,
                amountCrypto: cryptoUnits,
                amountUsd: amt,
                executionPrice: currentCoinData.price,
                routingVenue: 'FPB Smart Dark Pool Matching Engine (Tier-1 LP)'
            });

            setIsExecutingOrder(false);
            setExecutionPhase('');
            setExecutedSlip(newOrder);

            if (addNotification) {
                addNotification(
                    NotificationType.CRYPTO,
                    `Trade Executed: ${orderSide} ${currentCoinData.symbol}`,
                    `Block fill confirmed: ${cryptoUnits} ${currentCoinData.symbol} for $${amt.toLocaleString()} at $${currentCoinData.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}.`
                );
            }
        }, 1100);
    };

    // SUBSCRIBE & INVEST IN PLAN A (STARTER GROWTH) OR OTHER PLANS
    const handleSubscribePlan = (plan: TradingPlan, amount: number) => {
        // Enforce user login requirement
        if (!isAuthenticated) {
            setIsLoginPromptOpen(true);
            return;
        }

        if (amount < plan.minDeposit || (plan.maxDeposit && amount > plan.maxDeposit)) {
            if (addNotification) {
                addNotification(
                    NotificationType.ALERT,
                    'Invalid Plan Deposit',
                    `Deposit for ${plan.name} must be between $${plan.minDeposit.toLocaleString()} and ${plan.maxDeposit ? `$${plan.maxDeposit.toLocaleString()}` : 'unlimited'}.`
                );
            }
            return;
        }

        const newActivePlan: UserActivePlan = {
            id: `plan-${Date.now()}`,
            planId: plan.id,
            planName: plan.name,
            depositAmount: amount,
            dailyRoi: plan.dailyRoi,
            durationDays: plan.durationDays,
            startDate: new Date().toISOString(),
            endDate: new Date(Date.now() + plan.durationDays * 24 * 3600 * 1000).toISOString(),
            earnedSoFar: 0,
            totalExpectedProfit: amount * plan.dailyRoi * plan.durationDays,
            status: 'ACTIVE'
        };

        setActiveUserPlans(prev => [newActivePlan, ...prev]);

        if (addNotification) {
            addNotification(
                NotificationType.CRYPTO,
                'Trading Plan Activated!',
                `Enrolled in ${plan.name} with $${amount.toLocaleString()}. Payouts will trigger every 24 hours at ${(plan.dailyRoi * 100).toFixed(0)}% daily.`
            );
        }
    };

    const handleAllocateSector = (sector: InvestmentSector, amount: number) => {
        if (!isAuthenticated) {
            setIsLoginPromptOpen(true);
            return;
        }

        if (amount < sector.minAllocation) {
            if (addNotification) {
                addNotification(NotificationType.ALERT, 'Minimum Allocation Required', `Minimum allocation for ${sector.title} is $${sector.minAllocation.toLocaleString()}.`);
            }
            return;
        }

        const newAlloc: UserSectorAllocation = {
            id: `sec-${Date.now()}`,
            sectorId: sector.id,
            sectorTitle: sector.title,
            amount,
            allocatedAt: new Date().toISOString(),
            accruedEarnings: 0,
            annualizedYield: sector.quarterlyYield * 4
        };

        setUserSectorAllocations(prev => [newAlloc, ...prev]);
        setSelectedSector(null);

        if (addNotification) {
            addNotification(
                NotificationType.CRYPTO,
                'Sector Capital Allocated',
                `Successfully allocated $${amount.toLocaleString()} into ${sector.title}. Expected returns: ${sector.expectedRoi}.`
            );
        }
    };

    return (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto animate-fade-in font-sans">
            <div className="bg-[#0b111e] border border-white/10 rounded-[2.5rem] w-full max-w-7xl max-h-[94vh] flex flex-col shadow-2xl relative overflow-hidden text-white my-auto">
                
                {/* Modal Top Header Bar */}
                <div className="p-6 border-b border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 relative z-20">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-primary/20 rounded-2xl border border-primary/30 text-primary shadow-[0_0_20px_rgba(14,197,242,0.3)]">
                            <Zap className="w-6 h-6" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                    Ultra-Low Latency Engine
                                </span>
                                <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                    0.4ms Gateway
                                </span>
                            </div>
                            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white flex items-center gap-3">
                                High-Frequency Crypto Trading & Plan Terminal
                            </h2>
                        </div>
                    </div>

                    {/* Navigation Tabs */}
                    <div className="flex items-center gap-2 flex-wrap">
                        <div className="flex p-1 bg-slate-900/80 rounded-2xl border border-white/10">
                            <button
                                onClick={() => setActiveTab('TERMINAL')}
                                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
                                    activeTab === 'TERMINAL' ? 'bg-primary text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                <Activity className="w-3.5 h-3.5" />
                                Spot Terminal
                            </button>
                            <button
                                onClick={() => setActiveTab('PLANS')}
                                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
                                    activeTab === 'PLANS' ? 'bg-primary text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                <Award className="w-3.5 h-3.5" />
                                Trading Plans
                            </button>
                            <button
                                onClick={() => setActiveTab('SECTORS')}
                                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
                                    activeTab === 'SECTORS' ? 'bg-primary text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                <Layers className="w-3.5 h-3.5" />
                                Profitable Sectors
                            </button>
                            <button
                                onClick={() => setActiveTab('HISTORY')}
                                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
                                    activeTab === 'HISTORY' ? 'bg-primary text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                <History className="w-3.5 h-3.5" />
                                Order Pipeline
                            </button>
                            <button
                                onClick={() => setActiveTab('ALERTS')}
                                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
                                    activeTab === 'ALERTS' ? 'bg-amber-400 text-slate-950 shadow-md font-black' : 'text-amber-300/80 hover:text-amber-200'
                                }`}
                            >
                                <BellRing className="w-3.5 h-3.5" />
                                <span>Price Alerts</span>
                                {alerts.filter(a => a.active && !a.triggered).length > 0 && (
                                    <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-mono font-black ${
                                        activeTab === 'ALERTS' ? 'bg-slate-950 text-amber-400' : 'bg-amber-400 text-slate-950'
                                    }`}>
                                        {alerts.filter(a => a.active && !a.triggered).length}
                                    </span>
                                )}
                            </button>
                        </div>

                        <button
                            onClick={onClose}
                            className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-white/10 transition-all cursor-pointer"
                            title="Close Terminal"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Main Content Body */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-8 custom-scrollbar">

                    {/* TAB 1: SPOT TRADING TERMINAL */}
                    {activeTab === 'TERMINAL' && (
                        <div className="space-y-6">
                            {/* Coin Selector Bar with Live Ticking Feed & Staggered Motion */}
                            <motion.div 
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.35, ease: 'easeOut' }}
                                className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3"
                            >
                                {Object.keys(coinsData).map((sym, idx) => {
                                    const cData = coinsData[sym];
                                    const isSelected = selectedCoin.toUpperCase() === sym;
                                    const flash = priceFlash[sym];
                                    const isPositive = cData.change24h >= 0;

                                    return (
                                        <motion.button
                                            key={sym}
                                            type="button"
                                            initial={{ opacity: 0, y: 8 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ duration: 0.25, delay: idx * 0.04 }}
                                            whileHover={{ scale: 1.02 }}
                                            whileTap={{ scale: 0.98 }}
                                            onClick={() => setSelectedCoin(sym)}
                                            className={`p-3 rounded-2xl border text-left transition-all duration-200 cursor-pointer relative overflow-hidden ${
                                                isSelected
                                                    ? 'bg-slate-900 border-primary shadow-[0_0_20px_rgba(14,197,242,0.25)] ring-1 ring-primary'
                                                    : 'bg-slate-950/60 border-white/5 hover:border-white/20'
                                            } ${
                                                flash === 'UP' ? 'bg-emerald-500/10 ring-1 ring-emerald-500/50' : flash === 'DOWN' ? 'bg-rose-500/10 ring-1 ring-rose-500/50' : ''
                                            }`}
                                        >
                                            <div className="flex items-center justify-between mb-1">
                                                <div className="flex items-center gap-2">
                                                    <RealisticCryptoCoin symbol={sym} size="sm" />
                                                    <span className="font-mono font-black text-xs text-white">{sym}/USD</span>
                                                </div>
                                                <span className={`text-[9px] font-mono font-bold flex items-center ${
                                                    isPositive ? 'text-emerald-400' : 'text-rose-400'
                                                }`}>
                                                    {isPositive ? '+' : ''}{cData.change24h}%
                                                </span>
                                            </div>
                                            <div className="font-mono font-bold text-sm text-white">
                                                ${cData.price.toLocaleString(undefined, { minimumFractionDigits: sym === 'USDT' ? 4 : 2 })}
                                            </div>
                                        </motion.button>
                                    );
                                })}
                            </motion.div>

                            {/* Real-Time Telemetry & Matching Engine Gateway Status Ribbon */}
                            <div className="p-2.5 rounded-2xl bg-[#080d19] border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-mono">
                                <div className="flex items-center gap-2 text-slate-300">
                                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                                    <span className="text-emerald-400 font-bold uppercase tracking-wider text-[11px]">L2 Gateway: Active</span>
                                    <span className="text-slate-600">|</span>
                                    <span className="text-[11px] text-slate-300">Latency: <strong className="text-white">0.38ms</strong></span>
                                    <span className="text-slate-600">|</span>
                                    <span className="text-[11px] text-slate-300">Spread: <strong className="text-primary">${liveSpread.diff}</strong> ({liveSpread.diffPct}%)</span>
                                </div>

                                <div className="flex items-center gap-3">
                                    {isMarketDataLoading ? (
                                        <div className="flex items-center gap-1.5 text-primary text-[11px] animate-pulse">
                                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                            <span>Syncing L2 Depth Snapshot...</span>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2 text-[10px] text-slate-400">
                                            <span className="px-2 py-0.5 rounded bg-slate-900 border border-white/10 text-slate-300">
                                                Order Routing: Direct Cross-Venue
                                            </span>
                                            <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
                                                Dark Pool 100%
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Main Trading Stage Grid */}
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                                
                                {/* Left: Dynamic Real-Time Chart & Order Book Depth */}
                                <motion.div 
                                    initial={{ opacity: 0, y: 16 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.35, delay: 0.08 }}
                                    className="lg:col-span-8 bg-slate-950/90 border border-white/10 rounded-3xl p-6 space-y-6 flex flex-col justify-between shadow-2xl relative"
                                >
                                    {/* Chart Header Info */}
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
                                        <div className="flex items-center gap-4">
                                            <div className="p-3 bg-slate-900 rounded-2xl border border-white/10 shadow-inner">
                                                <RealisticCryptoCoin symbol={selectedCoin} size="md" />
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <h3 className="text-xl font-black uppercase text-white tracking-tight">
                                                        {currentCoinData.name} ({currentCoinData.symbol}/USD)
                                                    </h3>
                                                    <span className="px-2 py-0.5 rounded text-[8px] font-mono font-black uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                                        Direct Dark Pool Match
                                                    </span>
                                                </div>
                                                <div className="flex items-baseline gap-3 mt-1">
                                                    <span className={`text-3xl font-black font-mono tracking-tight transition-colors duration-300 ${
                                                        priceFlash[currentCoinData.symbol] === 'UP' ? 'text-emerald-400' :
                                                        priceFlash[currentCoinData.symbol] === 'DOWN' ? 'text-rose-400' : 'text-white'
                                                    }`}>
                                                        ${currentCoinData.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </span>
                                                    <span className={`text-xs font-mono font-bold flex items-center gap-0.5 ${
                                                        currentCoinData.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                                    }`}>
                                                        {currentCoinData.change24h >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                                                        {currentCoinData.change24h >= 0 ? '+' : ''}{currentCoinData.change24h}%
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Timeframe Controls & Quick Price Alert Trigger */}
                                        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
                                            <div className="flex items-center gap-1.5 p-1 bg-slate-900 rounded-xl border border-white/10">
                                                {(['1H', '4H', '1D', '1W'] as const).map(tf => (
                                                    <button
                                                        key={tf}
                                                        type="button"
                                                        onClick={() => setSelectedTimeframe(tf)}
                                                        className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                                                            selectedTimeframe === tf
                                                                ? 'bg-primary text-slate-950 shadow'
                                                                : 'text-slate-400 hover:text-white'
                                                        }`}
                                                    >
                                                        {tf}
                                                    </button>
                                                ))}
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => setIsPriceAlertModalOpen(true)}
                                                className="px-3.5 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400 text-amber-300 hover:text-slate-950 border border-amber-400/30 text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                                                title={`Set Custom Price Alert for ${selectedCoin}/USD`}
                                            >
                                                <BellRing className="w-3.5 h-3.5 shrink-0" />
                                                <span>Set Alert</span>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Active Price Alerts Ribbon for Selected Asset */}
                                    {alerts.filter(a => a.symbol === selectedCoin && a.active && !a.triggered).length > 0 && (
                                        <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-2xl bg-amber-400/10 border border-amber-400/25 text-xs font-mono">
                                            <div className="flex items-center gap-1.5 text-amber-300 font-bold shrink-0">
                                                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                                                <BellRing className="w-3.5 h-3.5" />
                                                <span>Active Alerts ({selectedCoin}):</span>
                                            </div>
                                            {alerts.filter(a => a.symbol === selectedCoin && a.active && !a.triggered).map(al => {
                                                const diffPct = ((al.targetPrice - currentCoinData.price) / currentCoinData.price) * 100;
                                                return (
                                                    <div key={al.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900 border border-white/10 text-white text-[11px]">
                                                        <span className="text-amber-400 font-bold">{al.condition === 'ABOVE' ? '≥' : '≤'}</span>
                                                        <span>${al.targetPrice.toLocaleString(undefined, { minimumFractionDigits: al.symbol === 'USDT' ? 4 : 2 })}</span>
                                                        <span className={`text-[10px] ${diffPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                            ({diffPct >= 0 ? '+' : ''}{diffPct.toFixed(1)}%)
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteAlert(al.id)}
                                                            className="text-slate-400 hover:text-rose-400 ml-1 cursor-pointer"
                                                            title="Remove alert"
                                                        >
                                                            ×
                                                        </button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {/* 24h Visual Range Bar & Market Highs */}
                                    <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-white/5 space-y-2">
                                        <div className="flex justify-between items-center text-[10px] font-mono text-slate-300">
                                            <span>24h Low: <strong className="text-white">${currentCoinData.low24h.toLocaleString()}</strong></span>
                                            <span className="text-slate-400 font-semibold">24h Price Range Position</span>
                                            <span>24h High: <strong className="text-white">${currentCoinData.high24h.toLocaleString()}</strong></span>
                                        </div>
                                        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden relative">
                                            {(() => {
                                                const range = currentCoinData.high24h - currentCoinData.low24h;
                                                const pos = range > 0 ? Math.min(100, Math.max(0, ((currentCoinData.price - currentCoinData.low24h) / range) * 100)) : 50;
                                                return (
                                                    <div 
                                                        className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 rounded-full transition-all duration-500 relative"
                                                        style={{ width: `${Math.max(8, pos)}%` }}
                                                    />
                                                );
                                            })()}
                                        </div>
                                        <div className="flex justify-between text-[9px] font-mono text-slate-400 pt-0.5">
                                            <span>24h Vol: <strong className="text-primary">{currentCoinData.vol}</strong></span>
                                            <span>Matching VWAP: <strong className="text-white">${(currentCoinData.price * 0.9997).toFixed(2)}</strong></span>
                                            <span>L2 Spread: <strong className="text-emerald-400">${liveSpread.diff}</strong></span>
                                        </div>
                                    </div>

                                    {/* Responsive Interactive SVG Chart Canvas with High-Fidelity Loading State */}
                                    <div className="relative w-full h-64 sm:h-72 bg-slate-950 rounded-2xl border border-white/5 p-4 flex flex-col justify-between overflow-hidden">
                                        {/* Loading Shimmer Overlay */}
                                        {isMarketDataLoading && (
                                            <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs z-20 flex flex-col items-center justify-center space-y-2">
                                                <RefreshCw className="w-6 h-6 text-primary animate-spin" />
                                                <span className="text-xs font-mono text-slate-200 tracking-wider font-bold">
                                                    Fetching Candlesticks & Depth Feed...
                                                </span>
                                            </div>
                                        )}

                                        <div className="flex justify-between items-center text-[10px] font-mono text-slate-300">
                                            <div className="flex items-center gap-3">
                                                <span>24h High: <strong className="text-white">${currentCoinData.high24h.toLocaleString()}</strong></span>
                                                <span>24h Low: <strong className="text-white">${currentCoinData.low24h.toLocaleString()}</strong></span>
                                                <span>24h Vol: <strong className="text-primary">{currentCoinData.vol}</strong></span>
                                            </div>
                                            <span className="text-emerald-400 flex items-center gap-1 font-bold">
                                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                                                Live L2 Feed
                                            </span>
                                        </div>

                                        <svg viewBox="0 0 600 200" className="w-full h-44 overflow-visible" preserveAspectRatio="none">
                                            <defs>
                                                <linearGradient id="chartGradientGlow" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="0%" stopColor="#0ec5f2" stopOpacity="0.38" />
                                                    <stop offset="100%" stopColor="#0ec5f2" stopOpacity="0.0" />
                                                </linearGradient>
                                            </defs>
                                            {/* Reference Grid lines */}
                                            <line x1="0" y1="40" x2="600" y2="40" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
                                            <line x1="0" y1="90" x2="600" y2="90" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
                                            <line x1="0" y1="140" x2="600" y2="140" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />

                                            {/* Filled Area */}
                                            <polygon
                                                points="0,170 50,155 100,160 150,130 200,138 250,110 300,120 350,85 400,92 450,70 500,75 550,45 600,35 600,200 0,200"
                                                fill="url(#chartGradientGlow)"
                                            />
                                            {/* Stroke Line */}
                                            <polyline
                                                points="0,170 50,155 100,160 150,130 200,138 250,110 300,120 350,85 400,92 450,70 500,75 550,45 600,35"
                                                fill="none"
                                                stroke="#0ec5f2"
                                                strokeWidth="2.5"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                        </svg>

                                        <div className="flex justify-between text-[9px] font-mono text-slate-400 pt-2 border-t border-white/5">
                                            <span>00:00 UTC</span>
                                            <span>06:00 UTC</span>
                                            <span>12:00 UTC</span>
                                            <span>18:00 UTC</span>
                                            <span className="text-emerald-400 font-bold tracking-wider">REAL-TIME MILLISECOND MATCHING</span>
                                        </div>
                                    </div>

                                    {/* Dual View: L2 Order Book Depth vs Live Matched Trades Tape */}
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between border-b border-white/10 pb-2">
                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setMarketDataSubTab('ORDERBOOK')}
                                                    className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer ${
                                                        marketDataSubTab === 'ORDERBOOK'
                                                            ? 'bg-slate-800 text-primary border border-primary/40 shadow'
                                                            : 'text-slate-400 hover:text-white'
                                                    }`}
                                                >
                                                    L2 Order Book Depth
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setMarketDataSubTab('TRADES')}
                                                    className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                                        marketDataSubTab === 'TRADES'
                                                            ? 'bg-slate-800 text-emerald-400 border border-emerald-500/40 shadow'
                                                            : 'text-slate-400 hover:text-white'
                                                    }`}
                                                >
                                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                                                    <span>Live Matched Tape ({recentTapeTrades.length})</span>
                                                </button>
                                            </div>
                                            <span className="text-[10px] font-mono text-slate-400 hidden sm:inline-block">
                                                Depth Spread: <strong className="text-emerald-400">${liveSpread.diff}</strong>
                                            </span>
                                        </div>

                                        {marketDataSubTab === 'ORDERBOOK' ? (
                                            <motion.div 
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ duration: 0.3 }}
                                                className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                                            >
                                                {/* Bids Column */}
                                                <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-white/5 space-y-2">
                                                    <div className="flex justify-between items-center text-[10px] font-mono font-bold text-emerald-400 uppercase">
                                                        <span>Bids (Buyers)</span>
                                                        <span className="text-slate-300 font-semibold">Cumulative Total</span>
                                                    </div>
                                                    <div className="space-y-1.5">
                                                        {orderBookBids.slice(0, 4).map((b, i) => {
                                                            const depthPct = Math.min(100, Math.round((b.total / 24) * 100));
                                                            return (
                                                                <motion.div 
                                                                    initial={{ opacity: 0, x: -10 }}
                                                                    animate={{ opacity: 1, x: 0 }}
                                                                    transition={{ duration: 0.2, delay: i * 0.05 }}
                                                                    key={i} 
                                                                    className="flex justify-between text-[11px] font-mono py-1.5 px-2.5 rounded bg-emerald-500/10 border border-emerald-500/20 relative overflow-hidden"
                                                                >
                                                                    <div 
                                                                        className="absolute inset-y-0 left-0 bg-emerald-500/15 pointer-events-none transition-all duration-300"
                                                                        style={{ width: `${depthPct}%` }}
                                                                    />
                                                                    <span className="text-emerald-400 font-bold relative z-10">${b.price.toFixed(2)}</span>
                                                                    <span className="text-slate-200 relative z-10">{b.amount} {selectedCoin} <span className="text-slate-400 text-[10px]">({b.total.toFixed(2)})</span></span>
                                                                </motion.div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>

                                                {/* Asks Column */}
                                                <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-white/5 space-y-2">
                                                    <div className="flex justify-between items-center text-[10px] font-mono font-bold text-rose-400 uppercase">
                                                        <span>Asks (Sellers)</span>
                                                        <span className="text-slate-300 font-semibold">Cumulative Total</span>
                                                    </div>
                                                    <div className="space-y-1.5">
                                                        {orderBookAsks.slice(0, 4).map((a, i) => {
                                                            const depthPct = Math.min(100, Math.round((a.total / 24) * 100));
                                                            return (
                                                                <motion.div 
                                                                    initial={{ opacity: 0, x: 10 }}
                                                                    animate={{ opacity: 1, x: 0 }}
                                                                    transition={{ duration: 0.2, delay: i * 0.05 }}
                                                                    key={i} 
                                                                    className="flex justify-between text-[11px] font-mono py-1.5 px-2.5 rounded bg-rose-500/10 border border-rose-500/20 relative overflow-hidden"
                                                                >
                                                                    <div 
                                                                        className="absolute inset-y-0 right-0 bg-rose-500/15 pointer-events-none transition-all duration-300"
                                                                        style={{ width: `${depthPct}%` }}
                                                                    />
                                                                    <span className="text-rose-400 font-bold relative z-10">${a.price.toFixed(2)}</span>
                                                                    <span className="text-slate-200 relative z-10">{a.amount} {selectedCoin} <span className="text-slate-400 text-[10px]">({a.total.toFixed(2)})</span></span>
                                                                </motion.div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            </motion.div>
                                        ) : (
                                            /* Live Tape Trades Stream */
                                            <motion.div 
                                                initial={{ opacity: 0, scale: 0.98 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                transition={{ duration: 0.3 }}
                                                className="p-3.5 rounded-2xl bg-slate-900/80 border border-white/5 space-y-2"
                                            >
                                                <div className="flex justify-between items-center text-[10px] font-mono font-bold uppercase text-slate-300 px-2 pb-1 border-b border-white/5">
                                                    <span>Time (UTC)</span>
                                                    <span>Action / Side</span>
                                                    <span>Execution Price</span>
                                                    <span>Filled Size</span>
                                                </div>
                                                <div className="space-y-1 max-h-48 overflow-y-auto custom-scrollbar">
                                                    <AnimatePresence initial={false}>
                                                        {recentTapeTrades.map((t, index) => (
                                                            <motion.div 
                                                                initial={{ opacity: 0, x: -10 }}
                                                                animate={{ opacity: 1, x: 0 }}
                                                                transition={{ duration: 0.2, delay: index * 0.02 }}
                                                                key={t.id}
                                                                className="flex justify-between items-center text-[11px] font-mono py-1 px-2 rounded hover:bg-white/5 transition-colors"
                                                            >
                                                                <span className="text-slate-400 text-[10px]">{t.time}</span>
                                                                <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                                                                    t.side === 'BUY' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                                                }`}>
                                                                    {t.side}
                                                                </span>
                                                                <span className={`font-bold ${t.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                                    ${t.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                                                </span>
                                                                <span className="text-slate-200">
                                                                    {t.amount} {selectedCoin}
                                                                </span>
                                                            </motion.div>
                                                        ))}
                                                    </AnimatePresence>
                                                </div>
                                            </motion.div>
                                        )}
                                    </div>
                                </motion.div>

                                {/* Right: Institutional Order Execution Panel */}
                                <motion.div 
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ duration: 0.35, delay: 0.12 }}
                                    className="lg:col-span-4 bg-slate-950/95 border border-white/10 rounded-3xl p-6 flex flex-col justify-between shadow-2xl relative"
                                >
                                    <div>
                                        <div className="flex items-center justify-between mb-4">
                                            <h4 className="text-xs font-black uppercase tracking-wider text-slate-200 flex items-center gap-2">
                                                <Zap className="w-4 h-4 text-primary" />
                                                Institutional Order Ticket
                                            </h4>
                                            <span className="px-2 py-0.5 rounded text-[9px] font-mono text-emerald-400 bg-emerald-500/20 border border-emerald-500/30">
                                                0.00% Slippage
                                            </span>
                                        </div>

                                        {/* Buy / Sell Action Switcher */}
                                        <div className="grid grid-cols-2 p-1 bg-slate-900 rounded-xl border border-white/10 mb-4">
                                            <button
                                                type="button"
                                                onClick={() => setOrderSide('BUY')}
                                                className={`py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${
                                                    orderSide === 'BUY'
                                                        ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                                                        : 'text-slate-400 hover:text-white'
                                                }`}
                                            >
                                                Buy {selectedCoin}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setOrderSide('SELL')}
                                                className={`py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${
                                                    orderSide === 'SELL'
                                                        ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20'
                                                        : 'text-slate-400 hover:text-white'
                                                }`}
                                            >
                                                Sell {selectedCoin}
                                            </button>
                                        </div>

                                        {/* Funding Source Selector */}
                                        <div className="mb-4 p-3 rounded-2xl bg-slate-900 border border-white/10 space-y-2">
                                            <div className="flex justify-between items-center text-[10px] font-mono uppercase text-slate-400">
                                                <span>Funding Source</span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleInstantDeposit(10000)}
                                                    className="text-primary hover:underline font-bold flex items-center gap-1"
                                                >
                                                    <Sparkles className="w-3 h-3" />
                                                    <span>+$10k Liquidity</span>
                                                </button>
                                            </div>

                                            <div className="grid grid-cols-2 gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => setFundingSource('CHECKING')}
                                                    className={`p-2 rounded-xl text-left border transition-all ${
                                                        fundingSource === 'CHECKING'
                                                            ? 'bg-primary/20 border-primary text-white'
                                                            : 'bg-slate-950 border-white/5 text-slate-400 hover:text-white'
                                                    }`}
                                                >
                                                    <div className="text-[9px] font-mono uppercase text-slate-400">Checking</div>
                                                    <div className="font-mono font-bold text-xs truncate">
                                                        ${activeCheckingBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                                    </div>
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => setFundingSource('PRIME_MARGIN')}
                                                    className={`p-2 rounded-xl text-left border transition-all ${
                                                        fundingSource === 'PRIME_MARGIN'
                                                            ? 'bg-emerald-500/20 border-emerald-500 text-white'
                                                            : 'bg-slate-950 border-white/5 text-slate-400 hover:text-white'
                                                    }`}
                                                >
                                                    <div className="text-[9px] font-mono uppercase text-emerald-400">Prime Margin Line</div>
                                                    <div className="font-mono font-bold text-xs truncate">
                                                        $100,000.00
                                                    </div>
                                                </button>
                                            </div>
                                        </div>

                                        {/* Order Form */}
                                        <form onSubmit={handleExecuteOrder} className="space-y-4">
                                            <div>
                                                <div className="flex justify-between items-end mb-1">
                                                    <label className="text-[10px] font-black uppercase text-slate-400">
                                                        Order Amount (USD)
                                                    </label>
                                                    <span className="text-[10px] font-mono text-slate-400">
                                                        Avail: <strong className="text-white">${availableFunding.toLocaleString()}</strong>
                                                    </span>
                                                </div>
                                                <div className="relative">
                                                    <input
                                                        type="number"
                                                        value={orderAmount}
                                                        onChange={e => setOrderAmount(e.target.value)}
                                                        className="w-full bg-slate-900 border border-white/10 rounded-xl px-4 py-3 text-base font-mono font-bold text-white focus:outline-none focus:border-primary shadow-inner"
                                                        placeholder="Amount in USD"
                                                    />
                                                    <span className="absolute right-3 top-3.5 text-xs font-mono text-slate-400 font-bold">USD</span>
                                                </div>
                                            </div>

                                            {/* Quick Amount Chips */}
                                            <div className="grid grid-cols-4 gap-2">
                                                {['250', '500', '2500', '10000'].map(val => (
                                                    <button
                                                        key={val}
                                                        type="button"
                                                        onClick={() => setOrderAmount(val)}
                                                        className={`py-1.5 rounded-lg border text-[10px] font-mono font-bold transition-all ${
                                                            orderAmount === val
                                                                ? 'bg-primary text-slate-950 border-primary'
                                                                : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/30'
                                                        }`}
                                                    >
                                                        ${val}
                                                    </button>
                                                ))}
                                            </div>

                                            {/* Trade Order Fill Details */}
                                            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-white/10 space-y-2 text-[11px] font-mono text-slate-400">
                                                <div className="flex justify-between items-center pb-1.5 border-b border-white/5">
                                                    <span className="flex items-center gap-1.5">
                                                        <Wallet className="w-3.5 h-3.5 text-cyan-400" />
                                                        <span>Settlement Wallet:</span>
                                                    </span>
                                                    {activeCoinHolding?.walletAddress ? (
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="text-cyan-400 font-bold font-mono text-[11px] truncate max-w-[130px]" title={activeCoinHolding.walletAddress}>
                                                                {activeCoinHolding.walletAddress.substring(0, 6)}...{activeCoinHolding.walletAddress.substring(activeCoinHolding.walletAddress.length - 4)}
                                                            </span>
                                                            <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase ${
                                                                activeCoinHolding.walletType === 'external' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                                            }`}>
                                                                {activeCoinHolding.walletType === 'external' ? 'Ext' : 'Vault'}
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => setIsWalletModalOpen(true)}
                                                            className="text-cyan-400 hover:text-cyan-300 underline font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                                                        >
                                                            + Link / Generate Wallet
                                                        </button>
                                                    )}
                                                </div>
                                                <div className="flex justify-between">
                                                    <span>Est. Crypto Units:</span>
                                                    <strong className="text-white">
                                                        {(parseFloat(orderAmount || '0') / currentCoinData.price).toFixed(6)} {selectedCoin}
                                                    </strong>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span>Spot Fill Price:</span>
                                                    <strong className="text-slate-200">
                                                        ${currentCoinData.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                                    </strong>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span>Routing Venue:</span>
                                                    <strong className="text-primary">Tier-1 Institutional DEX</strong>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span>Execution Fee:</span>
                                                    <strong className="text-emerald-400">$0.00 (Zero Slippage Tier)</strong>
                                                </div>
                                            </div>

                                            {/* Interactive Multi-Phase Execution Button */}
                                            <button
                                                type="submit"
                                                disabled={isExecutingOrder}
                                                className={`w-full py-4 rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-xl flex items-center justify-center gap-2 cursor-pointer ${
                                                    isExecutingOrder
                                                        ? 'bg-amber-500 text-slate-950 animate-pulse'
                                                        : orderSide === 'BUY'
                                                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/25 hover:shadow-emerald-500/40'
                                                        : 'bg-rose-500 hover:bg-rose-400 text-white shadow-rose-500/25 hover:shadow-rose-500/40'
                                                }`}
                                            >
                                                {isExecutingOrder ? (
                                                    <>
                                                        <RefreshCw className="w-4 h-4 animate-spin" />
                                                        <span>{executionPhase || 'Executing Live Trade...'}</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Zap className="w-4 h-4" />
                                                        <span>Execute {orderSide} Order ({selectedCoin})</span>
                                                    </>
                                                )}
                                            </button>
                                        </form>
                                    </div>

                                    {/* Security Certification Footnote */}
                                    <div className="pt-4 border-t border-white/10 mt-4 text-[10px] text-slate-400 flex items-center gap-2">
                                        <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
                                        <span>Instant finality via FPB MPC Cold Vault Settlement.</span>
                                    </div>
                                </motion.div>
                            </div>
                        </div>
                    )}

                    {/* TAB 2: TRADING PLANS (PLAN A, PLAN B, PLAN C) */}
                    {activeTab === 'PLANS' && (
                        <div className="space-y-8">
                            {/* Strategy Engine Banner */}
                            <div className="p-6 rounded-3xl bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950/40 border border-primary/20 flex flex-col md:flex-row items-center justify-between gap-6">
                                <div className="space-y-2 text-center md:text-left">
                                    <div className="flex items-center justify-center md:justify-start gap-2">
                                        <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                            Automated Yield Engine
                                        </span>
                                        <span className="text-[10px] font-mono text-slate-400">
                                            Active Strategy: <strong className="text-white">{activeStrategyPlan.name} (+{activeStrategyPlan.dailyYieldAdjustment}%/day)</strong>
                                        </span>
                                    </div>
                                    <h4 className="text-lg font-black uppercase text-white tracking-tight">
                                        Automated Quantitative Strategy (Plan A / Starter Growth)
                                    </h4>
                                    <p className="text-xs text-slate-400 max-w-xl">
                                        Deploy capital to algorithmic trading engines executing high-frequency statistical arbitrage and dark pool liquidity routing with daily 24h compounding.
                                    </p>
                                </div>
                                <button
                                    onClick={() => setIsTradingStrategiesModalOpen(true)}
                                    className="px-5 py-3 rounded-xl bg-primary hover:bg-primary/90 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-primary/20 flex items-center gap-2 shrink-0 transition-all cursor-pointer"
                                >
                                    <Sliders className="w-4 h-4" />
                                    Configure Strategies
                                </button>
                            </div>

                            <div className="text-center max-w-2xl mx-auto">
                                <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-primary/20 text-primary border border-primary/30">
                                    Institutional Trading Plans
                                </span>
                                <h3 className="text-2xl sm:text-3xl font-black uppercase text-white mt-2">
                                    Automated 6-Day High-Yield Trading Plans
                                </h3>
                                <p className="text-xs text-slate-400 mt-1 font-light">
                                    High-frequency trading engines deploying multi-exchange arbitrage with 24-hour compounding distributions.
                                </p>
                            </div>

                            {/* Plan Cards Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {FINTECH_TRADING_PLANS.map(plan => {
                                    const isSelected = selectedPlanId === plan.id;
                                    const dailyRoiFormatted = (plan.dailyRoi * 100).toFixed(0);
                                    const totalRoiFormatted = (plan.dailyRoi * plan.durationDays * 100).toFixed(0);

                                    return (
                                        <div
                                            key={plan.id}
                                            className={`rounded-3xl p-6 sm:p-8 border relative flex flex-col justify-between transition-all duration-300 ${
                                                isSelected
                                                    ? 'bg-slate-900 border-primary ring-1 ring-primary shadow-[0_0_30px_rgba(14,197,242,0.2)]'
                                                    : 'bg-slate-950/70 border-white/10 hover:border-white/20'
                                            }`}
                                        >
                                            {plan.badge && (
                                                <span className="absolute top-4 right-4 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-primary/20 text-primary border border-primary/30">
                                                    {plan.badge}
                                                </span>
                                            )}

                                            <div>
                                                <div className="text-xs font-mono text-slate-400 uppercase tracking-widest mb-1">
                                                    {plan.tier} Tier
                                                </div>
                                                <h4 className="text-xl font-black text-white uppercase tracking-tight mb-4">
                                                    {plan.name}
                                                </h4>

                                                {/* Big ROI Number */}
                                                <div className="mb-6 p-4 rounded-2xl bg-slate-900/90 border border-white/5">
                                                    <div className="text-4xl font-black font-mono text-primary leading-none">
                                                        {dailyRoiFormatted}% <span className="text-xs uppercase text-slate-400 font-normal">Daily</span>
                                                    </div>
                                                    <div className="text-xs font-mono text-emerald-400 mt-2 font-bold">
                                                        Total Net ROI: +{totalRoiFormatted}% in {plan.durationDays} Days
                                                    </div>
                                                </div>

                                                <div className="space-y-2 text-xs font-mono mb-6">
                                                    <div className="flex justify-between py-1.5 border-b border-white/5">
                                                        <span className="text-slate-400">Min Deposit:</span>
                                                        <strong className="text-white">${plan.minDeposit.toLocaleString()}.00</strong>
                                                    </div>
                                                    <div className="flex justify-between py-1.5 border-b border-white/5">
                                                        <span className="text-slate-400">Max Deposit:</span>
                                                        <strong className="text-white">
                                                            {plan.maxDeposit ? `$${plan.maxDeposit.toLocaleString()}.00` : 'Unlimited'}
                                                        </strong>
                                                    </div>
                                                    <div className="flex justify-between py-1.5 border-b border-white/5">
                                                        <span className="text-slate-400">Term Duration:</span>
                                                        <strong className="text-white">{plan.durationDays} Days</strong>
                                                    </div>
                                                    <div className="flex justify-between py-1.5 border-b border-white/5">
                                                        <span className="text-slate-400">Payout Interval:</span>
                                                        <strong className="text-emerald-400">Every 24 Hours</strong>
                                                    </div>
                                                    <div className="flex justify-between py-1.5 border-b border-white/5">
                                                        <span className="text-slate-400">Principal Return:</span>
                                                        <strong className="text-emerald-400">Yes (100% Capital Back)</strong>
                                                    </div>
                                                </div>

                                                {/* Feature Checklist */}
                                                <div className="space-y-2 mb-6">
                                                    {plan.features.slice(0, 4).map((f, i) => (
                                                        <div key={i} className="flex items-center gap-2 text-[11px] text-slate-300">
                                                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                                            <span>{f}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <button
                                                    onClick={() => {
                                                        setSelectedPlanId(plan.id);
                                                        setPlanDepositAmount(plan.minDeposit);
                                                    }}
                                                    className={`w-full py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer ${
                                                        isSelected
                                                            ? 'bg-primary text-slate-950 shadow-lg shadow-primary/20'
                                                            : 'bg-slate-800 hover:bg-slate-700 text-white'
                                                    }`}
                                                >
                                                    {isSelected ? 'Selected For Calculator' : 'Select Plan'}
                                                </button>
                                                <button
                                                    onClick={() => handleSubscribePlan(plan, plan.minDeposit)}
                                                    className="w-full py-2.5 rounded-xl font-black text-xs uppercase tracking-wider bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5"
                                                >
                                                    <Zap className="w-3.5 h-3.5" />
                                                    <span>Subscribe & Invest in {plan.name}</span>
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Interactive Plan Profit Calculator */}
                            <div className="bg-slate-950/80 border border-white/10 rounded-3xl p-6 sm:p-8">
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="p-2.5 bg-primary/20 rounded-xl text-primary">
                                        <Calculator className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h4 className="text-lg font-black uppercase text-white tracking-tight">
                                            Interactive Plan Profit Calculator: {activePlan.name}
                                        </h4>
                                        <p className="text-xs text-slate-400">
                                            Calculate your exact daily and net returns before activating your 6-day automated term.
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                                    <div className="lg:col-span-6 space-y-4">
                                        <div>
                                            <div className="flex justify-between text-xs font-mono text-slate-300 mb-2">
                                                <span>Deposit Amount:</span>
                                                <strong className="text-primary text-base">${planDepositAmount.toLocaleString()}</strong>
                                            </div>
                                            <input
                                                type="range"
                                                min={activePlan.minDeposit}
                                                max={activePlan.maxDeposit || 100000}
                                                step={100}
                                                value={planDepositAmount}
                                                onChange={e => setPlanDepositAmount(parseFloat(e.target.value))}
                                                className="w-full accent-primary h-2 bg-slate-800 rounded-lg cursor-pointer"
                                            />
                                            <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                                                <span>Min: ${activePlan.minDeposit.toLocaleString()}</span>
                                                <span>Max: {activePlan.maxDeposit ? `$${activePlan.maxDeposit.toLocaleString()}` : 'No Limit'}</span>
                                            </div>
                                        </div>

                                        <div className="flex gap-2">
                                            {[activePlan.minDeposit, 5000, 10000, 25000].map(v => (
                                                <button
                                                    key={v}
                                                    type="button"
                                                    onClick={() => setPlanDepositAmount(v)}
                                                    className="px-3 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-[10px] font-mono text-slate-300 hover:border-primary"
                                                >
                                                    ${v.toLocaleString()}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Projected Yield Cards */}
                                    <div className="lg:col-span-6 grid grid-cols-3 gap-3">
                                        <div className="p-4 rounded-2xl bg-slate-900 border border-white/5 text-center">
                                            <div className="text-[9px] font-mono text-slate-400 uppercase">Daily Payout</div>
                                            <div className="text-lg sm:text-xl font-black font-mono text-emerald-400 mt-1">
                                                +${planReturns.dailyProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                            </div>
                                            <div className="text-[9px] font-mono text-slate-500 mt-1">Every 24 Hours</div>
                                        </div>

                                        <div className="p-4 rounded-2xl bg-slate-900 border border-white/5 text-center">
                                            <div className="text-[9px] font-mono text-slate-400 uppercase">Total Net Profit</div>
                                            <div className="text-lg sm:text-xl font-black font-mono text-primary mt-1">
                                                +${planReturns.totalProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                            </div>
                                            <div className="text-[9px] font-mono text-slate-500 mt-1">Over 6 Days</div>
                                        </div>

                                        <div className="p-4 rounded-2xl bg-slate-900 border border-white/5 text-center">
                                            <div className="text-[9px] font-mono text-slate-400 uppercase">Total Payout</div>
                                            <div className="text-lg sm:text-xl font-black font-mono text-white mt-1">
                                                ${planReturns.totalGrossReturn.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                            </div>
                                            <div className="text-[9px] font-mono text-emerald-400 mt-1">Principal + ROI</div>
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                                    <div className="text-xs text-slate-400">
                                        Principal returned automatically after 6-day epoch. Zero lockup penalty on accrued daily earnings.
                                    </div>
                                    <button
                                        onClick={() => handleSubscribePlan(activePlan, planDepositAmount)}
                                        className="w-full sm:w-auto px-8 py-3.5 bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-primary/20 transition-all cursor-pointer flex items-center justify-center gap-2"
                                    >
                                        <Zap className="w-4 h-4" />
                                        <span>Invest ${planDepositAmount.toLocaleString()} In {activePlan.name}</span>
                                    </button>
                                </div>
                            </div>

                            {/* Active User Trading Plans List */}
                            {activeUserPlans.length > 0 && (
                                <div className="space-y-4">
                                    <h4 className="text-sm font-black uppercase tracking-wider text-slate-300">
                                        Your Active Automated Trading Plans ({activeUserPlans.length})
                                    </h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {activeUserPlans.map(up => (
                                            <div key={up.id} className="p-5 rounded-2xl bg-slate-950 border border-white/10 space-y-3">
                                                <div className="flex justify-between items-center">
                                                    <span className="text-xs font-black uppercase text-white">{up.planName}</span>
                                                    <span className="px-2 py-0.5 rounded text-[8px] font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                                        ACTIVE EPOCH
                                                    </span>
                                                </div>
                                                <div className="grid grid-cols-3 gap-2 text-[10px] font-mono">
                                                    <div>
                                                        <span className="text-slate-500 block">Deposit:</span>
                                                        <strong className="text-white">${up.depositAmount.toLocaleString()}</strong>
                                                    </div>
                                                    <div>
                                                        <span className="text-slate-500 block">Daily Yield:</span>
                                                        <strong className="text-emerald-400">{(up.dailyRoi * 100).toFixed(0)}% / Day</strong>
                                                    </div>
                                                    <div>
                                                        <span className="text-slate-500 block">Target Profit:</span>
                                                        <strong className="text-primary">+${up.totalExpectedProfit.toLocaleString()}</strong>
                                                    </div>
                                                </div>
                                                {/* Progress Bar */}
                                                <div>
                                                    <div className="flex justify-between text-[9px] font-mono text-slate-400 mb-1">
                                                        <span>Progress (6-Day Term)</span>
                                                        <span>Cycle Active</span>
                                                    </div>
                                                    <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                                                        <div className="h-full bg-primary w-2/3 animate-pulse"></div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* TAB 3: PROFITABLE INVESTMENT SECTORS */}
                    {activeTab === 'SECTORS' && (
                        <div className="space-y-10">
                            <ProfitableSectorsSection 
                                onOpenTradeCoin={(sym) => {
                                    setSelectedCoin(sym);
                                    setActiveTab('TERMINAL');
                                }}
                                addNotification={addNotification}
                            />

                            <div className="text-center max-w-2xl mx-auto pt-6 border-t border-white/10">
                                <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                    Global Strategic Capital Allocation
                                </span>
                                <h3 className="text-2xl sm:text-3xl font-black uppercase text-white mt-2">
                                    Strategic Physical & Commodity Assets
                                </h3>
                                <p className="text-xs text-slate-400 mt-1 font-light">
                                    Institutional multi-asset diversification across high-yield global physical commodities, energy, technology, and real-world assets.
                                </p>
                            </div>

                            {/* 6 Sectors Cards Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {FINTECH_PROFITABLE_SECTORS.map(sec => (
                                    <div
                                        key={sec.id}
                                        className="rounded-3xl border border-white/10 bg-slate-950/80 overflow-hidden flex flex-col justify-between hover:border-white/25 transition-all group"
                                    >
                                        <div className="h-44 relative overflow-hidden">
                                            <img
                                                src={sec.heroImage}
                                                alt={sec.title}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                                            />
                                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent"></div>
                                            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[9px] font-mono font-bold uppercase bg-slate-950/80 border border-white/10 text-white backdrop-blur-md">
                                                {sec.category}
                                            </span>
                                            <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 backdrop-blur-md">
                                                {sec.expectedRoi}
                                            </span>
                                        </div>

                                        <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                                            <div>
                                                <div className="flex items-center gap-2 mb-2">
                                                    <span className="text-xl">{sec.icon}</span>
                                                    <h4 className="text-base font-black text-white uppercase tracking-tight">
                                                        {sec.title}
                                                    </h4>
                                                </div>
                                                <p className="text-xs text-slate-400 leading-relaxed">
                                                    {sec.description}
                                                </p>
                                            </div>

                                            <div className="space-y-1.5 pt-2 border-t border-white/5">
                                                {sec.keyHighlights.map((h, i) => (
                                                    <div key={i} className="flex items-center gap-2 text-[10px] text-slate-300">
                                                        <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                                                        <span>{h}</span>
                                                    </div>
                                                ))}
                                            </div>

                                            <div className="pt-4 border-t border-white/10 flex items-center justify-between">
                                                <div className="text-[10px] font-mono text-slate-400">
                                                    Min: <strong className="text-white">${sec.minAllocation.toLocaleString()}</strong>
                                                </div>
                                                <button
                                                    onClick={() => {
                                                        setSelectedSector(sec);
                                                        setSectorAllocationInput(sec.minAllocation);
                                                    }}
                                                    className="px-4 py-2 rounded-xl bg-primary/20 hover:bg-primary text-primary hover:text-slate-950 font-black text-[10px] uppercase tracking-wider border border-primary/30 transition-all cursor-pointer"
                                                >
                                                    Allocate Capital
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* TAB 4: ORDER PIPELINE (TRADE STATUS HISTORY) */}
                    {activeTab === 'HISTORY' && (
                        <div className="space-y-6">
                            <TradeStatusHistory addNotification={addNotification} />
                        </div>
                    )}

                    {/* TAB 5: CUSTOM REAL-TIME PRICE ALERTS RADAR */}
                    {activeTab === 'ALERTS' && (
                        <PriceAlertsView
                            alerts={alerts}
                            availableCoins={coinsData}
                            onOpenCreateModal={() => setIsPriceAlertModalOpen(true)}
                            onToggleActive={handleToggleActive}
                            onDeleteAlert={handleDeleteAlert}
                            onRearmAlert={handleRearmAlert}
                            onTestNotification={handleTestNotification}
                        />
                    )}

                </div>

                {/* INSTITUTIONAL TRADE EXECUTION CONFIRMATION RECEIPT MODAL */}
                {executedSlip && (
                    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
                        <div className="bg-[#0f172a] border border-emerald-500/40 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-[0_0_50px_rgba(16,185,129,0.3)] space-y-6 relative overflow-hidden">
                            {/* Decorative ambient ring */}
                            <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

                            <div className="flex items-center justify-between pb-4 border-b border-white/10">
                                <div className="flex items-center gap-3">
                                    <div className="p-3 bg-emerald-500/20 text-emerald-400 rounded-2xl border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.4)]">
                                        <CheckCircle2 className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="px-2 py-0.5 rounded text-[8px] font-mono font-bold uppercase bg-emerald-500/20 text-emerald-400">
                                                Order Filled & Settled
                                            </span>
                                            <span className="text-[10px] font-mono text-slate-400">
                                                {executedSlip.id}
                                            </span>
                                        </div>
                                        <h3 className="text-xl font-black uppercase text-white tracking-tight">
                                            Execution Receipt
                                        </h3>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setExecutedSlip(null)}
                                    className="p-2 rounded-xl bg-slate-900 text-slate-400 hover:text-white"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            {/* Trade Spec Grid */}
                            <div className="space-y-3 font-mono text-xs">
                                <div className="p-4 rounded-2xl bg-slate-900/90 border border-white/10 flex justify-between items-center">
                                    <div className="flex items-center gap-3">
                                        <RealisticCryptoCoin symbol={executedSlip.symbol} size="md" />
                                        <div>
                                            <div className="text-xs font-bold text-slate-400 uppercase">
                                                {executedSlip.side} Executed
                                            </div>
                                            <div className="text-base font-black text-white">
                                                {executedSlip.amountCrypto} {executedSlip.symbol}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-xs font-bold text-slate-400 uppercase">Total Value</div>
                                        <div className="text-base font-black text-emerald-400">
                                            ${executedSlip.amountUsd.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="p-3 rounded-xl bg-slate-900 border border-white/5">
                                        <span className="text-[10px] text-slate-400 block uppercase">Execution Price</span>
                                        <strong className="text-white text-sm">
                                            ${executedSlip.executionPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                        </strong>
                                    </div>
                                    <div className="p-3 rounded-xl bg-slate-900 border border-white/5">
                                        <span className="text-[10px] text-slate-400 block uppercase">Slippage</span>
                                        <strong className="text-emerald-400 text-sm">0.00% (Block Lock)</strong>
                                    </div>
                                    <div className="p-3 rounded-xl bg-slate-900 border border-white/5">
                                        <span className="text-[10px] text-slate-400 block uppercase">Routing Venue</span>
                                        <strong className="text-slate-200 text-xs truncate block">
                                            Coinbase Prime OTC
                                        </strong>
                                    </div>
                                    <div className="p-3 rounded-xl bg-slate-900 border border-white/5">
                                        <span className="text-[10px] text-slate-400 block uppercase">Trading Fee</span>
                                        <strong className="text-emerald-400 text-xs">$0.00 (Zero-Fee)</strong>
                                    </div>
                                    <div className="p-3 rounded-xl bg-slate-900 border border-white/5 col-span-2">
                                        <span className="text-[10px] text-slate-400 block uppercase">Settlement Custody Wallet ID</span>
                                        <div className="flex items-center justify-between gap-2 mt-0.5">
                                            <strong className="text-cyan-400 text-xs font-mono truncate block">
                                                {activeCoinHolding?.walletAddress || `bc1q9x0z${executedSlip.symbol.toLowerCase()}institutionalsegregatedvault01`}
                                            </strong>
                                            <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase shrink-0 ${
                                                activeCoinHolding?.walletType === 'external' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                            }`}>
                                                {activeCoinHolding?.walletType === 'external' ? 'Linked External' : 'MPC Vault'}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Transaction Hash */}
                                <div className="p-3 rounded-xl bg-slate-950 border border-white/10 flex items-center justify-between">
                                    <div>
                                        <span className="text-[9px] uppercase text-slate-500 block">Ledger TX Hash</span>
                                        <span className="text-[10px] text-primary">{executedSlip.txHash}</span>
                                    </div>
                                    <button
                                        onClick={() => {
                                            navigator.clipboard.writeText(executedSlip.txHash);
                                            setCopiedHash(true);
                                            setTimeout(() => setCopiedHash(false), 1500);
                                        }}
                                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white"
                                        title="Copy TX Hash"
                                    >
                                        {copiedHash ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                    </button>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="flex gap-3 pt-2">
                                <button
                                    onClick={() => {
                                        setExecutedSlip(null);
                                        setActiveTab('HISTORY');
                                    }}
                                    className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2"
                                >
                                    <History className="w-4 h-4" />
                                    <span>View in Order Pipeline</span>
                                </button>
                                <button
                                    onClick={() => setExecutedSlip(null)}
                                    className="flex-1 py-3 rounded-xl bg-primary hover:bg-primary/90 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-primary/20 transition-all cursor-pointer"
                                >
                                    Trade Again
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* LOGIN REQUIRED MODAL (When unauthenticated user attempts trading or plan subscription) */}
                {isLoginPromptOpen && (
                    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
                        <div className="bg-[#0f172a] border border-amber-500/40 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6 text-center">
                            <div className="w-16 h-16 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto shadow-lg">
                                <Lock className="w-8 h-8" />
                            </div>

                            <div>
                                <span className="text-[10px] font-mono uppercase text-amber-400 font-bold tracking-widest">
                                    Institutional Authentication Required
                                </span>
                                <h3 className="text-xl font-black uppercase text-white mt-1">
                                    Authenticate With Bank Login
                                </h3>
                                <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                                    To execute live cryptocurrency trades or subscribe to automated institutional growth plans, you must be securely signed in to your First Pacific Bank session.
                                </p>
                            </div>

                            <div className="p-4 rounded-2xl bg-slate-900 border border-white/5 space-y-2 text-left text-xs font-mono text-slate-300">
                                <div className="flex items-center gap-2">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                                    <span>Protected by 256-bit MPC Vault Security</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                                    <span>Zero-latency dark pool capital routing</span>
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setIsLoginPromptOpen(false)}
                                    className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-black text-xs uppercase tracking-wider"
                                >
                                    Dismiss
                                </button>
                                <button
                                    onClick={() => {
                                        setIsLoginPromptOpen(false);
                                        onClose();
                                        if (onLogin) onLogin();
                                    }}
                                    className="flex-1 py-3 rounded-xl bg-primary hover:bg-primary/90 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-primary/20 cursor-pointer"
                                >
                                    Proceed to Bank Login
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Strategy Plans Modal */}
                <TradingPlansModal
                    isOpen={isTradingStrategiesModalOpen}
                    onClose={() => {
                        setIsTradingStrategiesModalOpen(false);
                        setActiveStrategyPlan(getActiveTradingPlan());
                    }}
                    addNotification={addNotification}
                />

                {/* Modal for Sector Allocation */}
                {selectedSector && (
                    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
                        <div className="bg-[#0f172a] border border-white/15 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6">
                            <div className="flex justify-between items-start">
                                <div>
                                    <span className="text-[10px] font-mono uppercase text-primary font-bold">Deploy Capital</span>
                                    <h4 className="text-lg font-black uppercase text-white">{selectedSector.title}</h4>
                                </div>
                                <button onClick={() => setSelectedSector(null)} className="text-slate-400 hover:text-white">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div>
                                <label className="text-xs font-mono uppercase text-slate-300 block mb-2">
                                    Allocation Amount (Min: ${selectedSector.minAllocation.toLocaleString()})
                                </label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        min={selectedSector.minAllocation}
                                        value={sectorAllocationInput}
                                        onChange={e => setSectorAllocationInput(parseFloat(e.target.value) || 0)}
                                        className="w-full bg-slate-900 border border-white/10 rounded-xl px-4 py-3 text-sm font-mono font-bold text-white focus:outline-none focus:border-primary"
                                    />
                                    <span className="absolute right-3 top-3 text-xs font-mono text-slate-500">USD</span>
                                </div>
                            </div>

                            <div className="p-4 rounded-xl bg-slate-900 border border-white/5 space-y-2 text-xs font-mono">
                                <div className="flex justify-between text-slate-400">
                                    <span>Target Annualized Yield:</span>
                                    <strong className="text-emerald-400">{selectedSector.expectedRoi}</strong>
                                </div>
                                <div className="flex justify-between text-slate-400">
                                    <span>Estimated Annual Payout:</span>
                                    <strong className="text-primary">
                                        +${((sectorAllocationInput * selectedSector.quarterlyYield * 4) / 100).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                                    </strong>
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setSelectedSector(null)}
                                    className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-black uppercase tracking-wider"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={() => handleAllocateSector(selectedSector, sectorAllocationInput)}
                                    className="flex-1 py-3 rounded-xl bg-primary hover:bg-primary/90 text-slate-950 text-xs font-black uppercase tracking-wider shadow-lg shadow-primary/20 cursor-pointer"
                                >
                                    Confirm Allocation
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* REAL-TIME HIGH-FREQUENCY PRICE ALERT CREATION MODAL */}
                <SetPriceAlertModal
                    isOpen={isPriceAlertModalOpen}
                    onClose={() => setIsPriceAlertModalOpen(false)}
                    selectedSymbol={selectedCoin}
                    currentPrice={currentCoinData.price}
                    availableCoins={coinsData}
                    onSaveAlert={handleSaveAlert}
                    onTestNotification={handleTestNotification}
                />

                {/* CRYPTO WALLET SIGN UP & LINK MODAL */}
                {setCryptoHoldings && (
                    <CryptoWalletSignUpModal
                        isOpen={isWalletModalOpen}
                        onClose={() => setIsWalletModalOpen(false)}
                        cryptoAssets={cryptoAssets}
                        holdings={holdings}
                        setCryptoHoldings={setCryptoHoldings}
                        addNotification={addNotification}
                    />
                )}

            </div>
        </div>
    );
};
