import React, { useState, useEffect, useMemo } from 'react';
import {
    Bitcoin,
    CreditCard,
    Headphones,
    Image as ImageIcon,
    Video,
    Sparkles,
    ShieldCheck,
    Sliders,
    ArrowLeftRight,
    CheckCircle2,
    Send,
    Award,
    Play,
    Pause,
    RefreshCw,
    Lock,
    Unlock,
    Globe,
    Zap,
    Building2,
    UserCheck,
    Layers,
    TrendingUp,
    Check,
    AlertCircle,
    Eye
} from 'lucide-react';
import { socket } from '../services/socket';
import { db, UserRecord } from '../services/database';
import { Transaction, TransactionStatus } from '../types';
import { VirtualBankWalletCommandCenter } from './VirtualBankWalletCommandCenter';
import { AdminGlobalDesignStudio } from './AdminGlobalDesignStudio';
import { PAYMENT_RAIL_OPTIONS, BANKING_FEATURE_OPTIONS } from './AdminUserInspectorModal';

interface AdminPremiumBankingSuiteProps {
    allUsers: UserRecord[];
    allTransactions: Transaction[];
    systemOptions: any;
    onSaveSystemOptions: (nextOpts: any) => Promise<void>;
    onRefreshData: () => void;
    addToast: (type: 'success' | 'info' | 'warning' | 'error', title: string, message: string) => void;
    adminEmail: string;
    initialSection?: 'all' | 'design_studio' | 'virtual_wallet' | 'bitcoin' | 'cards' | 'care' | 'media' | 'management';
}

interface CardDesignTemplate {
    id: string;
    name: string;
    tier: string;
    network: 'VISA INFINITE' | 'MASTERCARD WORLD ELITE' | 'SOVEREIGN BTC RAIL';
    gradient: string;
    accentColor: string;
    metalFinish: string;
    dailyLimit: number;
    cashbackBtc: string;
    badgeText: string;
    bgPattern: string;
}

interface BankingBackgroundPreset {
    id: string;
    title: string;
    location: string;
    category: string;
    imageUrl: string;
    overlayColor: string;
    accentHex: string;
}

interface BankingStickerBadge {
    id: string;
    label: string;
    code: string;
    description: string;
    colorClass: string;
    iconType: 'crown' | 'shield' | 'btc' | 'globe' | 'zap' | 'award';
}

interface CustomerCareTicket {
    id: string;
    clientName: string;
    clientEmail: string;
    clientAvatar: string;
    subject: string;
    category: 'Wire Clearance' | 'Bitcoin Swap' | 'Private Metal Card' | 'VIP Concierge' | 'KYC Verification';
    priority: 'CRITICAL' | 'VIP_PLATINUM' | 'HIGH' | 'STANDARD';
    status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
    lastMessage: string;
    updatedAt: string;
    assignedOfficer: string;
    replies: { sender: string; text: string; time: string }[];
}

const CARD_DESIGNS: CardDesignTemplate[] = [
    {
        id: 'obsidian-centurion',
        name: 'Obsidian Sovereign Metal',
        tier: 'PRIVATE WEALTH CENTURION',
        network: 'VISA INFINITE',
        gradient: 'from-slate-950 via-zinc-900 to-slate-950',
        accentColor: 'text-amber-400',
        metalFinish: 'Brushed Tungsten & 24K Gold Inlay',
        dailyLimit: 500000,
        cashbackBtc: '3.5% Instant BTC Rewards',
        badgeText: 'BY INVITATION ONLY',
        bgPattern: 'radial-gradient(circle at 85% 20%, rgba(245, 158, 11, 0.22), transparent 55%)'
    },
    {
        id: 'bitcoin-titanium',
        name: 'Bitcoin Lightning Titanium',
        tier: 'CRYPTO SOVEREIGN RESERVE',
        network: 'SOVEREIGN BTC RAIL',
        gradient: 'from-amber-950 via-slate-950 to-orange-950',
        accentColor: 'text-orange-400',
        metalFinish: 'Anodized Titanium Orange-Gold',
        dailyLimit: 250000,
        cashbackBtc: '5.0% Native Satoshis Back',
        badgeText: 'ZERO-FEE BTC SWAP',
        bgPattern: 'radial-gradient(circle at 80% 25%, rgba(249, 115, 22, 0.28), transparent 60%)'
    },
    {
        id: 'emerald-diplomatic',
        name: 'Emerald Diplomatic Infinite',
        tier: 'GLOBAL TREASURY & DIPLOMATIC',
        network: 'MASTERCARD WORLD ELITE',
        gradient: 'from-emerald-950 via-slate-950 to-teal-950',
        accentColor: 'text-emerald-400',
        metalFinish: 'PVD Emerald Mirror Steel',
        dailyLimit: 350000,
        cashbackBtc: '2.5% Multi-Currency Yield',
        badgeText: 'GLOBAL LOUNGE & JET',
        bgPattern: 'radial-gradient(circle at 80% 20%, rgba(16, 185, 129, 0.25), transparent 55%)'
    },
    {
        id: 'platinum-corporate',
        name: 'Platinum Institutional Founders',
        tier: 'EXECUTIVE COMMERCIAL',
        network: 'VISA INFINITE',
        gradient: 'from-slate-800 via-slate-900 to-zinc-950',
        accentColor: 'text-sky-300',
        metalFinish: 'Laser-Etched Aerospace Platinum',
        dailyLimit: 1000000,
        cashbackBtc: '2.0% Treasury Rebate',
        badgeText: 'INSTITUTIONAL RAIL',
        bgPattern: 'radial-gradient(circle at 85% 15%, rgba(56, 189, 248, 0.22), transparent 55%)'
    }
];

const BANKING_BACKGROUNDS: BankingBackgroundPreset[] = [
    {
        id: 'zurich-vault',
        title: 'Zurich Sovereign Bullion Vault',
        location: 'Paradeplatz, Zurich · Switzerland',
        category: 'Private Custody Architecture',
        imageUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80',
        overlayColor: 'from-slate-950/90 via-slate-950/70 to-amber-950/40',
        accentHex: '#f59e0b'
    },
    {
        id: 'manhattan-treasury',
        title: 'Manhattan Institutional Trading Atrium',
        location: 'Wall Street, New York · USA',
        category: 'Capital Markets Desk',
        imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
        overlayColor: 'from-slate-950/90 via-slate-900/75 to-sky-950/40',
        accentHex: '#0ea5e9'
    },
    {
        id: 'singapore-wealth',
        title: 'Marina Bay Sovereign Wealth Lounge',
        location: 'Marina Bay Financial Centre · Singapore',
        category: 'APAC Private Banking',
        imageUrl: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=80',
        overlayColor: 'from-slate-950/90 via-emerald-950/70 to-slate-950/80',
        accentHex: '#10b981'
    },
    {
        id: 'geneva-obsidian',
        title: 'Geneva Alpine Private Reserve',
        location: 'Rue du Rhône, Geneva · Switzerland',
        category: 'Ultra-High-Net-Worth Suite',
        imageUrl: 'https://images.unsplash.com/photo-1554469384-e58fac16e23a?auto=format&fit=crop&w=1200&q=80',
        overlayColor: 'from-zinc-950/95 via-slate-900/80 to-purple-950/40',
        accentHex: '#a855f7'
    }
];

const BANKING_STICKERS: BankingStickerBadge[] = [
    {
        id: 'sovereign-verified',
        label: 'Sovereign Verified Seal',
        code: 'SOV-VERIFIED-2026',
        description: 'Official Tier-1 Biometric & Diplomatic KYC Clearance Seal',
        colorClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
        iconType: 'shield'
    },
    {
        id: 'btc-whale-vault',
        label: 'Bitcoin Sovereign Pioneer',
        code: 'BTC-VAULT-ELITE',
        description: 'Zero-fee institutional Bitcoin swap & cold-custody privilege',
        colorClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
        iconType: 'btc'
    },
    {
        id: 'private-wealth-crown',
        label: 'Private Wealth Centurion',
        code: 'UHNW-CROWN-TIER',
        description: 'Dedicated 24/7 Swiss & US private banker concierge access',
        colorClass: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
        iconType: 'crown'
    },
    {
        id: 'iso20022-swift',
        label: 'ISO-20022 Instant Wire Pass',
        code: 'FEDWIRE-PRIORITY',
        description: 'Pre-cleared instant settlement on Fedwire, SWIFT gpi & SEPA',
        colorClass: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
        iconType: 'globe'
    },
    {
        id: 'fdic-sipc-insured',
        label: 'Multi-Bank Insured Vault',
        code: 'INSURED-$25M-SWEEP',
        description: 'Extended institutional sweep coverage across sovereign reserves',
        colorClass: 'bg-teal-500/15 text-teal-300 border-teal-500/40',
        iconType: 'award'
    },
    {
        id: 'lightning-settlement',
        label: 'Quantum Instant Rail',
        code: 'RT-SETTLE-ZERO',
        description: 'Sub-second cross-border FX and crypto-fiat atomic swaps',
        colorClass: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
        iconType: 'zap'
    }
];

const VIDEO_BRIEFINGS = [
    {
        id: 'vid-btc-custody',
        title: 'Sovereign Bitcoin Multi-Sig Cold Vault & Instant Swap Architecture',
        duration: '03:45',
        presenter: 'Chief Digital Asset Officer · Zurich & New York',
        thumbnail: 'https://images.unsplash.com/photo-1621761191319-c6fb62004040?auto=format&fit=crop&w=900&q=80',
        tag: 'LIVE CRYPTO RAIL BRIEFING',
        metrics: '99.999% Cold Reserve · <40ms Atomic Swap'
    },
    {
        id: 'vid-metal-cards',
        title: 'Bespoke Tungsten & 24K Gold Card Manufacturing & Global Concierge',
        duration: '02:30',
        presenter: 'Head of Private Client Services',
        thumbnail: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=900&q=80',
        tag: 'PRIVATE CARD STUDIO',
        metrics: '195 Countries · Instant Apple/Google Pay Provisioning'
    },
    {
        id: 'vid-fedwire-swift',
        title: 'Real-Time ISO-20022 Fedwire & SWIFT gpi Liquidity Telemetry',
        duration: '04:12',
        presenter: 'Managing Director, Global Treasury',
        thumbnail: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80',
        tag: 'TREASURY OPERATIONS',
        metrics: '$4.8B Daily Liquidity · Real-Time Socket Sync'
    }
];

export const AdminPremiumBankingSuite: React.FC<AdminPremiumBankingSuiteProps> = ({
    allUsers,
    allTransactions,
    systemOptions,
    onSaveSystemOptions,
    onRefreshData,
    addToast,
    adminEmail,
    initialSection = 'all'
}) => {
    const [activeSection, setActiveSection] = useState<'all' | 'design_studio' | 'virtual_wallet' | 'bitcoin' | 'cards' | 'care' | 'media' | 'management'>(initialSection);

    useEffect(() => {
        setActiveSection(initialSection);
    }, [initialSection]);

    // 1. Live Bitcoin Swap Desk State
    const [btcSpotPrice, setBtcSpotPrice] = useState<number>(92450);
    const [ethSpotPrice, setEthSpotPrice] = useState<number>(3180);
    const [solSpotPrice, setSolSpotPrice] = useState<number>(194.5);
    const [swapTargetEmail, setSwapTargetEmail] = useState<string>('');
    const [swapDirection, setSwapDirection] = useState<'USD_TO_BTC' | 'BTC_TO_USD'>('USD_TO_BTC');
    const [swapUsdAmount, setSwapUsdAmount] = useState<string>('10000');
    const [isSwappingBtc, setIsSwappingBtc] = useState<boolean>(false);
    const [recentBtcSwaps, setRecentBtcSwaps] = useState<Array<{
        id: string;
        email: string;
        direction: 'USD_TO_BTC' | 'BTC_TO_USD';
        usdAmount: number;
        btcAmount: number;
        spotPrice: number;
        timestamp: string;
    }>>([
        {
            id: 'BTC-SWAP-884920',
            email: 'Sovereign Treasury Reserve',
            direction: 'USD_TO_BTC',
            usdAmount: 125000,
            btcAmount: 1.35208,
            spotPrice: 92450,
            timestamp: new Date(Date.now() - 180000).toLocaleTimeString()
        },
        {
            id: 'BTC-SWAP-884319',
            email: 'Private Wealth Desk',
            direction: 'BTC_TO_USD',
            usdAmount: 45000,
            btcAmount: 0.48675,
            spotPrice: 92450,
            timestamp: new Date(Date.now() - 540000).toLocaleTimeString()
        }
    ]);

    // 2. Card Studio State
    const [selectedCardDesignId, setSelectedCardDesignId] = useState<string>(CARD_DESIGNS[0].id);
    const [isCardFlipped, setIsCardFlipped] = useState<boolean>(false);
    const [cardRecipientEmail, setCardRecipientEmail] = useState<string>('');
    const [customCardholderName, setCustomCardholderName] = useState<string>('ALEXANDER V. STERLING');
    const [cardFrozenState, setCardFrozenState] = useState<boolean>(false);
    const [contactlessEnabled, setContactlessEnabled] = useState<boolean>(true);
    const [cryptoAutoSpendEnabled, setCryptoAutoSpendEnabled] = useState<boolean>(true);

    // 3. Customer Care Center State
    const [careTickets, setCareTickets] = useState<CustomerCareTicket[]>([
        {
            id: 'CARE-9901',
            clientName: 'Evelyn Vance-Rothschild',
            clientEmail: 'evelyn.vance@firstpacific.com',
            clientAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=240&q=80',
            subject: 'Instant $250,000 USD to Bitcoin Vault Conversion & Cold Custody Confirmation',
            category: 'Bitcoin Swap',
            priority: 'VIP_PLATINUM',
            status: 'OPEN',
            lastMessage: 'Please confirm once my $250k treasury swap into BTC is settled into my hardware-backed vault.',
            updatedAt: 'Just now',
            assignedOfficer: 'Senior Private Banker · Zurich',
            replies: [
                {
                    sender: 'Client',
                    text: 'Please confirm once my $250k treasury swap into BTC is settled into my hardware-backed vault.',
                    time: '2 mins ago'
                }
            ]
        },
        {
            id: 'CARE-9894',
            clientName: 'Marcus Sterling III',
            clientEmail: 'm.sterling@sterlingcapital.io',
            clientAvatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=240&q=80',
            subject: 'Obsidian Sovereign Metal Card Courier Dispatch to Monaco Residence',
            category: 'Private Metal Card',
            priority: 'HIGH',
            status: 'IN_PROGRESS',
            lastMessage: 'Requesting DHL Diplomatic Express tracking for my replacement 24K Gold inlay card.',
            updatedAt: '6 mins ago',
            assignedOfficer: 'Executive Card Concierge',
            replies: [
                {
                    sender: 'Client',
                    text: 'Requesting DHL Diplomatic Express tracking for my replacement 24K Gold inlay card.',
                    time: '6 mins ago'
                }
            ]
        },
        {
            id: 'CARE-9882',
            clientName: 'Dr. Helena Chen',
            clientEmail: 'h.chen@pacificbiotech.org',
            clientAvatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=240&q=80',
            subject: 'ISO-20022 High-Value Fedwire Clearance Override ($1.2M Acquisition)',
            category: 'Wire Clearance',
            priority: 'CRITICAL',
            status: 'OPEN',
            lastMessage: 'Uploaded signed board resolution and invoice for immediate Fedwire release.',
            updatedAt: '14 mins ago',
            assignedOfficer: 'Sovereign Compliance Desk',
            replies: [
                {
                    sender: 'Client',
                    text: 'Uploaded signed board resolution and invoice for immediate Fedwire release.',
                    time: '14 mins ago'
                }
            ]
        }
    ]);
    const [selectedTicketId, setSelectedTicketId] = useState<string>('CARE-9901');
    const [conciergeReplyText, setConciergeReplyText] = useState<string>('');

    // 4. Stickers, Photos, Videos & Backgrounds State
    const [selectedBackgroundId, setSelectedBackgroundId] = useState<string>(
        systemOptions?.activeBankingBackgroundId || BANKING_BACKGROUNDS[0].id
    );
    const [selectedStickerId, setSelectedStickerId] = useState<string>(BANKING_STICKERS[0].id);
    const [appliedClientStickers, setAppliedClientStickers] = useState<Record<string, string[]>>({});
    const [activeVideoId, setActiveVideoId] = useState<string | null>(null);

    // 5. General Management Controls
    const [mgmtConfig, setMgmtConfig] = useState({
        instantBtcSwapEnabled: true,
        fedwireAutoClearanceUnder50k: true,
        vipConciergeLiveVideo: true,
        metalCardInstantVirtualProvision: true,
        sovereignYieldApy: '5.25',
        btcCustodyFeeBps: '0'
    });

    // Default user selection when users load
    useEffect(() => {
        if (allUsers.length > 0) {
            if (!swapTargetEmail) {
                setSwapTargetEmail(allUsers[0].email);
            }
            if (!cardRecipientEmail) {
                setCardRecipientEmail(allUsers[0].email);
                setCustomCardholderName((allUsers[0].profile?.name || 'ALEXANDER V. STERLING').toUpperCase());
            }
        }
    }, [allUsers, swapTargetEmail, cardRecipientEmail]);

    // Real-time Socket.IO subscriptions for spot prices, BTC swaps, customer care, and suite sync
    useEffect(() => {
        const handlePriceUpdate = (payload: any) => {
            if (payload?.crypto) {
                if (typeof payload.crypto.BTC === 'number') setBtcSpotPrice(payload.crypto.BTC);
                if (typeof payload.crypto.ETH === 'number') setEthSpotPrice(payload.crypto.ETH);
                if (typeof payload.crypto.SOL === 'number') setSolSpotPrice(payload.crypto.SOL);
            }
        };

        const handleBtcSwapSettled = (data: any) => {
            if (!data) return;
            setRecentBtcSwaps(prev => {
                if (prev.some(item => item.id === data.id)) return prev;
                return [
                    {
                        id: data.id || `BTC-SWAP-${Date.now()}`,
                        email: data.email || 'Client Vault',
                        direction: data.direction || 'USD_TO_BTC',
                        usdAmount: Number(data.usdAmount || 0),
                        btcAmount: Number(data.btcAmount || 0),
                        spotPrice: Number(data.spotPrice || btcSpotPrice),
                        timestamp: new Date().toLocaleTimeString()
                    },
                    ...prev.slice(0, 9)
                ];
            });
        };

        const handleCustomerCareUpdated = (data: any) => {
            if (!data?.ticketId) return;
            setCareTickets(prev =>
                prev.map(t =>
                    t.id === data.ticketId
                        ? {
                              ...t,
                              status: data.status || t.status,
                              lastMessage: data.replyText || t.lastMessage,
                              updatedAt: 'Live via Socket',
                              replies: data.replyText
                                  ? [...t.replies, { sender: data.officer || 'Admin Concierge', text: data.replyText, time: 'Just now' }]
                                  : t.replies
                          }
                        : t
                )
            );
        };

        const handleSuiteSynced = (data: any) => {
            if (data?.type === 'BACKGROUND_CHANGED' && data.backgroundId) {
                setSelectedBackgroundId(data.backgroundId);
            }
            if (data?.type === 'STICKER_APPLIED' && data.email && data.stickerId) {
                setAppliedClientStickers(prev => ({
                    ...prev,
                    [data.email]: Array.from(new Set([...(prev[data.email] || []), data.stickerId]))
                }));
            }
        };

        socket.on('allocation:price_update', handlePriceUpdate);
        socket.on('market_tick', handlePriceUpdate);
        socket.on('admin:bitcoin_swap_settled', handleBtcSwapSettled);
        socket.on('admin:customer_care_updated', handleCustomerCareUpdated);
        socket.on('admin:banking_suite_synced', handleSuiteSynced);

        return () => {
            socket.off('allocation:price_update', handlePriceUpdate);
            socket.off('market_tick', handlePriceUpdate);
            socket.off('admin:bitcoin_swap_settled', handleBtcSwapSettled);
            socket.off('admin:customer_care_updated', handleCustomerCareUpdated);
            socket.off('admin:banking_suite_synced', handleSuiteSynced);
        };
    }, [btcSpotPrice]);

    const selectedCardDesign = useMemo(
        () => CARD_DESIGNS.find(c => c.id === selectedCardDesignId) || CARD_DESIGNS[0],
        [selectedCardDesignId]
    );

    const activeBackgroundPreset = useMemo(
        () => BANKING_BACKGROUNDS.find(b => b.id === selectedBackgroundId) || BANKING_BACKGROUNDS[0],
        [selectedBackgroundId]
    );

    const activeTicket = useMemo(
        () => careTickets.find(t => t.id === selectedTicketId) || careTickets[0],
        [careTickets, selectedTicketId]
    );

    const parsedSwapUsd = Math.max(0, Number(swapUsdAmount) || 0);
    const calculatedBtcOut = btcSpotPrice > 0 ? parsedSwapUsd / btcSpotPrice : 0;

    // Handler: Execute Real-Time Bitcoin Swap for Selected Client or Treasury
    const handleExecuteAdminBitcoinSwap = async (overrideUsd?: number) => {
        const usdVal = overrideUsd !== undefined ? overrideUsd : parsedSwapUsd;
        if (usdVal <= 0) return;

        setIsSwappingBtc(true);
        try {
            const btcVal = usdVal / btcSpotPrice;
            const swapId = `BTC-SWAP-${Math.floor(100000 + Math.random() * 900000)}`;
            const targetEmail = swapTargetEmail || allUsers[0]?.email || 'treasury@firstpacific.com';

            // Update client fiat account in real-time if user exists
            const userAccounts = await db.getAccounts(targetEmail);
            let updatedAccounts = userAccounts || [];
            if (updatedAccounts.length > 0) {
                const firstAcc = { ...updatedAccounts[0] };
                if (swapDirection === 'USD_TO_BTC') {
                    firstAcc.balance = Math.max(0, Number(firstAcc.balance || 0) - usdVal);
                } else {
                    firstAcc.balance = Number(firstAcc.balance || 0) + usdVal;
                }
                updatedAccounts = [firstAcc, ...updatedAccounts.slice(1)];
                await db.saveAccounts(targetEmail, updatedAccounts);
            }

            // Create official transaction record
            const newTx: Transaction = {
                id: swapId,
                accountId: updatedAccounts[0]?.id || targetEmail,
                sendAmount: usdVal,
                receiveAmount: usdVal,
                fee: 0,
                complianceFee: 0,
                exchangeRate: btcSpotPrice,
                baseCurrency: 'USD',
                receiveCurrency: 'BTC',
                description: `Admin Sovereign Bitcoin Swap (${swapDirection === 'USD_TO_BTC' ? 'USD → BTC' : 'BTC → USD'}): ${btcVal.toFixed(5)} BTC @ $${btcSpotPrice.toLocaleString()}`,
                estimatedArrival: new Date(),
                type: swapDirection === 'USD_TO_BTC' ? ('debit' as any) : ('credit' as any),
                status: TransactionStatus.COMPLETED,
                transferMethod: 'SOVEREIGN BITCOIN SWAP DESK',
                statusTimestamps: {
                    [TransactionStatus.SUBMITTED]: new Date(),
                    [TransactionStatus.COMPLETED]: new Date()
                },
                recipient: {
                    id: 'btc-sovereign-vault',
                    fullName: swapDirection === 'USD_TO_BTC' ? `Bitcoin Vault (${btcVal.toFixed(5)} BTC)` : `${targetEmail} USD Account`,
                    accountNumber: 'bc1q•••9901',
                    bankName: 'First Pacific Sovereign Bitcoin Custody',
                    country: 'United States' as any,
                    routingNumber: 'FPBKUS33',
                    realDetails: {} as any
                }
            };
            await db.createTransaction(newTx);

            // Emit real-time socket events to synchronize both Admin and Client AssetAllocationIntelligence
            socket.emit('admin:bitcoin_swap', {
                id: swapId,
                email: targetEmail,
                direction: swapDirection,
                usdAmount: usdVal,
                btcAmount: btcVal,
                spotPrice: btcSpotPrice
            });

            socket.emit('allocation:shift', {
                eventId: `admin_btc_${swapId}`,
                email: targetEmail,
                accounts: updatedAccounts.length > 0 ? updatedAccounts : undefined,
                txRef: swapId,
                amount: usdVal,
                fromLabel: swapDirection === 'USD_TO_BTC' ? 'USD Treasury Reserve' : 'Bitcoin Sovereign Vault',
                toLabel: swapDirection === 'USD_TO_BTC' ? `Bitcoin Vault (+${btcVal.toFixed(5)} BTC)` : 'USD Treasury Reserve',
                reason: `Executive Bitcoin Swap (${swapDirection === 'USD_TO_BTC' ? 'USD → BTC' : 'BTC → USD'})`
            });

            setRecentBtcSwaps(prev => [
                {
                    id: swapId,
                    email: targetEmail,
                    direction: swapDirection,
                    usdAmount: usdVal,
                    btcAmount: btcVal,
                    spotPrice: btcSpotPrice,
                    timestamp: new Date().toLocaleTimeString()
                },
                ...prev.slice(0, 9)
            ]);

            onRefreshData();
            addToast(
                'success',
                'Real-Time Bitcoin Swap Settled',
                `Swapped $${usdVal.toLocaleString()} (${btcVal.toFixed(5)} BTC) @ $${btcSpotPrice.toLocaleString()}/BTC for ${targetEmail}`
            );
        } catch (err: any) {
            addToast('error', 'Bitcoin Swap Error', err?.message || 'Unable to settle Bitcoin swap');
        } finally {
            setIsSwappingBtc(false);
        }
    };

    // Handler: Issue Bespoke Metal Card in Real Time
    const handleIssueMetalCard = async () => {
        const target = cardRecipientEmail || allUsers[0]?.email || 'client@firstpacific.com';
        socket.emit('admin:banking_suite_event', {
            category: 'Card Studio',
            type: 'CARD_ISSUED',
            email: target,
            cardId: selectedCardDesign.id,
            cardName: selectedCardDesign.name,
            summary: `Issued ${selectedCardDesign.name} (${selectedCardDesign.tier}) to ${customCardholderName} (${target})`
        });

        addToast(
            'success',
            'Sovereign Metal Card Provisioned',
            `${selectedCardDesign.name} issued to ${customCardholderName} (${target}) with $${selectedCardDesign.dailyLimit.toLocaleString()} daily limit.`
        );
    };

    // Handler: Apply Official Bank Sticker / Verification Badge
    const handleApplyStickerToClient = (sticker: BankingStickerBadge) => {
        const target = cardRecipientEmail || swapTargetEmail || allUsers[0]?.email || 'client@firstpacific.com';
        setAppliedClientStickers(prev => ({
            ...prev,
            [target]: Array.from(new Set([...(prev[target] || []), sticker.id]))
        }));

        socket.emit('admin:banking_suite_event', {
            category: 'Sovereign Stickers & Seals',
            type: 'STICKER_APPLIED',
            email: target,
            stickerId: sticker.id,
            summary: `Applied official "${sticker.label}" [${sticker.code}] seal to ${target}`
        });

        addToast(
            'success',
            'Official Banking Seal Applied',
            `Attached [${sticker.code}] ${sticker.label} to ${target} in real time.`
        );
    };

    // Handler: Activate Banking Background Globally
    const handleSelectBankingBackground = async (preset: BankingBackgroundPreset) => {
        setSelectedBackgroundId(preset.id);
        const nextOpts = {
            ...(systemOptions || {}),
            activeBankingBackgroundId: preset.id,
            activeBankingBackgroundUrl: preset.imageUrl,
            activeBankingBackgroundTitle: preset.title
        };
        try {
            await onSaveSystemOptions(nextOpts);
        } catch {
            // fallback if save fails
        }
        socket.emit('admin:banking_suite_event', {
            category: 'Banking Backgrounds',
            type: 'BACKGROUND_CHANGED',
            backgroundId: preset.id,
            summary: `Activated "${preset.title}" (${preset.location}) banking background theme`
        });
        addToast(
            'info',
            'Banking Background Activated',
            `Applied "${preset.title}" architectural theme across client & executive portals.`
        );
    };

    // Handler: Customer Care Concierge Reply
    const handleSendConciergeReply = (cannedText?: string) => {
        const textToSend = (cannedText ?? conciergeReplyText).trim();
        if (!textToSend || !activeTicket) return;

        setCareTickets(prev =>
            prev.map(t =>
                t.id === activeTicket.id
                    ? {
                          ...t,
                          status: 'RESOLVED',
                          lastMessage: textToSend,
                          updatedAt: 'Just now · Live Socket',
                          replies: [
                              ...t.replies,
                              {
                                  sender: `Executive Concierge (${adminEmail})`,
                                  text: textToSend,
                                  time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                              }
                          ]
                      }
                    : t
            )
        );

        socket.emit('admin:customer_care_dispatch', {
            ticketId: activeTicket.id,
            clientEmail: activeTicket.clientEmail,
            subject: activeTicket.subject,
            priority: activeTicket.priority,
            status: 'RESOLVED',
            replyText: textToSend,
            officer: adminEmail
        });

        if (!cannedText) setConciergeReplyText('');
        addToast(
            'success',
            'Concierge Dispatch Delivered',
            `Real-time response pushed to ${activeTicket.clientName} (${activeTicket.id}).`
        );
    };

    return (
        <div className="space-y-6">
            {/* Top Executive Banner with Live Architectural Banking Background */}
            <div className="relative rounded-3xl overflow-hidden border border-slate-200 dark:border-white/10 shadow-2xl">
                <img
                    src={activeBackgroundPreset.imageUrl}
                    alt={activeBackgroundPreset.title}
                    className="absolute inset-0 w-full h-full object-cover opacity-35"
                />
                <div className={`absolute inset-0 bg-gradient-to-r ${activeBackgroundPreset.overlayColor}`} />

                <div className="relative z-10 p-6 sm:p-8 flex flex-col xl:flex-row xl:items-center justify-between gap-6 text-white">
                    <div className="space-y-2 max-w-3xl">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-[10px] font-mono font-black uppercase tracking-widest bg-amber-500 text-slate-950">
                                <Sparkles className="w-3.5 h-3.5" />
                                MODERN PRIVATE BANKING COMMAND SUITE
                            </span>
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                                REAL-TIME SOCKET.IO SYNC
                            </span>
                            <span className="text-[11px] font-mono text-slate-300">
                                Theme: {activeBackgroundPreset.title}
                            </span>
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                            Sovereign Bitcoin Swap Desk, Metal Card Studio, Customer Care & Media Hub
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed">
                            Execute zero-latency USD ↔ Bitcoin conversions, issue custom tungsten/gold debit & credit cards, apply holographic verification stickers, manage live VIP customer care tickets, and control global banking backgrounds in real time.
                        </p>
                    </div>

                    {/* Live Crypto & Treasury Telemetry */}
                    <div className="grid grid-cols-3 gap-3 bg-slate-950/80 backdrop-blur-md p-4 rounded-2xl border border-white/15 shrink-0">
                        <div className="px-2">
                            <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 block font-bold">
                                BTC / USD Spot
                            </span>
                            <span className="text-base sm:text-lg font-black font-mono tabular-nums text-white">
                                ${btcSpotPrice.toLocaleString()}
                            </span>
                        </div>
                        <div className="px-2 border-l border-white/10">
                            <span className="text-[10px] font-mono uppercase tracking-wider text-sky-400 block font-bold">
                                ETH / USD Spot
                            </span>
                            <span className="text-base sm:text-lg font-black font-mono tabular-nums text-white">
                                ${ethSpotPrice.toLocaleString()}
                            </span>
                        </div>
                        <div className="px-2 border-l border-white/10">
                            <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 block font-bold">
                                Open VIP Care
                            </span>
                            <span className="text-base sm:text-lg font-black font-mono tabular-nums text-emerald-400">
                                {careTickets.filter(t => t.status !== 'RESOLVED').length} Active
                            </span>
                        </div>
                    </div>
                </div>

                {/* Quick Module Filter Bar */}
                <div className="relative z-10 px-6 sm:px-8 pb-5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4 bg-slate-950/50 backdrop-blur-md">
                    {[
                        { id: 'all', label: 'All Executive Modules', icon: Layers },
                        { id: 'design_studio', label: 'Fronts, Styles, Effects & Bank Features', icon: Sparkles },
                        { id: 'virtual_wallet', label: 'Virtual Accounts & External Cards', icon: Building2 },
                        { id: 'bitcoin', label: 'Bitcoin (BTC) Swap Desk', icon: Bitcoin },
                        { id: 'cards', label: 'Metal Cards & Stickers', icon: CreditCard },
                        { id: 'care', label: 'Customer Care Concierge', icon: Headphones },
                        { id: 'media', label: 'Photos, Videos & Backgrounds', icon: ImageIcon },
                        { id: 'management', label: 'General Management', icon: Sliders }
                    ].map(tab => {
                        const IconComp = tab.icon;
                        const active = activeSection === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveSection(tab.id as any)}
                                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                    active
                                        ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/25'
                                        : 'bg-white/10 hover:bg-white/20 text-white border border-white/10'
                                }`}
                            >
                                <IconComp className="w-3.5 h-3.5" />
                                <span>{tab.label}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* MODULE 0A: GLOBAL FRONTS, STYLES, EFFECTS, BOLDNESS & TINY, BACKGROUNDS & ULTRA-MODERN BANK FEATURES */}
            {(activeSection === 'all' || activeSection === 'design_studio' || activeSection === 'management') && (
                <AdminGlobalDesignStudio
                    systemOptions={systemOptions}
                    onSaveSystemOptions={onSaveSystemOptions}
                    addToast={addToast}
                    adminEmail={adminEmail}
                />
            )}

            {/* MODULE 0B: REAL-TIME VIRTUAL BANK ACCOUNTS & MULTI-BANK EXTERNAL CARD WALLET */}
            {(activeSection === 'all' || activeSection === 'virtual_wallet') && (
                <VirtualBankWalletCommandCenter
                    userEmail={allUsers[0]?.email || 'info@lawrenceconsultantsorg.org'}
                    userName={allUsers[0]?.profile?.name || (allUsers[0] as any)?.name || 'Samuel Z. Russo'}
                    mode="admin"
                    onAccountsUpdated={() => onRefreshData()}
                    onTransactionCreated={() => onRefreshData()}
                />
            )}

            {/* MODULE 1: SOVEREIGN BITCOIN (BTC) SWAP & TREASURY CONVERSION DESK */}
            {(activeSection === 'all' || activeSection === 'bitcoin') && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-5">
                        <div className="flex items-center gap-3.5">
                            <div className="w-12 h-12 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-2xl shadow-lg shadow-amber-500/20">
                                ₿
                            </div>
                            <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">
                                        Real-Time Sovereign Bitcoin (BTC) Swap & Liquidity Desk
                                    </h3>
                                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                                        ATOMIC SETTLEMENT · 0.00% FEE
                                    </span>
                                </div>
                                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                                    Instantly convert client fiat balances or bank treasury reserves into physical-backed Bitcoin (BTC) with live Socket.IO synchronization.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    const boosted = Math.round(btcSpotPrice * 1.035);
                                    setBtcSpotPrice(boosted);
                                    socket.emit('allocation:market_shock', { factor: 1.035 });
                                    addToast('info', 'Live BTC Tick Broadcasted', `Broadcasted +3.5% Bitcoin price tick ($${boosted.toLocaleString()}) across all connected sockets.`);
                                }}
                                className="px-3 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-bold font-mono cursor-pointer"
                            >
                                +3.5% BTC Rally Tick
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    const dipped = Math.round(btcSpotPrice * 0.965);
                                    setBtcSpotPrice(dipped);
                                    socket.emit('allocation:market_shock', { factor: 0.965 });
                                    addToast('warning', 'Live BTC Pullback Broadcasted', `Broadcasted -3.5% Bitcoin price tick ($${dipped.toLocaleString()}) across all connected sockets.`);
                                }}
                                className="px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/30 text-xs font-bold font-mono cursor-pointer"
                            >
                                -3.5% BTC Pullback Tick
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* Left 7 Cols: Interactive Swap Execution Console */}
                        <div className="lg:col-span-7 bg-slate-50 dark:bg-slate-800/60 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-white/10 space-y-5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1.5">
                                        Target Client / Treasury Account
                                    </label>
                                    <select
                                        value={swapTargetEmail}
                                        onChange={(e) => setSwapTargetEmail(e.target.value)}
                                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-white/15 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                                    >
                                        {allUsers.map((u) => (
                                            <option key={u.email} value={u.email}>
                                                {u.profile?.name || u.email} ({u.email})
                                            </option>
                                        ))}
                                        <option value="treasury@firstpacific.com">
                                            First Pacific Sovereign Treasury Reserve
                                        </option>
                                    </select>
                                </div>

                                <div>
                                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1.5">
                                        Conversion Direction
                                    </label>
                                    <div className="grid grid-cols-2 gap-2 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-300 dark:border-white/15">
                                        <button
                                            type="button"
                                            onClick={() => setSwapDirection('USD_TO_BTC')}
                                            className={`py-2 px-3 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                                                swapDirection === 'USD_TO_BTC'
                                                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                                                    : 'text-slate-600 dark:text-slate-400'
                                            }`}
                                        >
                                            USD → Bitcoin
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setSwapDirection('BTC_TO_USD')}
                                            className={`py-2 px-3 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                                                swapDirection === 'BTC_TO_USD'
                                                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                                                    : 'text-slate-600 dark:text-slate-400'
                                            }`}
                                        >
                                            Bitcoin → USD
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Preset Instant Swap Buttons */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="font-bold text-slate-700 dark:text-slate-300">
                                        1-Click Institutional Swap Blocks:
                                    </span>
                                    <span className="font-mono text-amber-600 dark:text-amber-400 font-bold">
                                        1 BTC = ${btcSpotPrice.toLocaleString()} USD
                                    </span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                                    {[2500, 10000, 25000, 50000, 100000].map((amt) => (
                                        <button
                                            key={amt}
                                            type="button"
                                            onClick={() => {
                                                setSwapUsdAmount(String(amt));
                                                handleExecuteAdminBitcoinSwap(amt);
                                            }}
                                            className="py-2.5 px-3 rounded-xl bg-white dark:bg-slate-900 hover:bg-amber-500 hover:text-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-white/15 font-mono text-xs font-black transition-all cursor-pointer shadow-2xs"
                                        >
                                            ${(amt / 1000).toLocaleString()}k Swap
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Custom Amount & Live Conversion Preview */}
                            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="flex-1">
                                    <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                                        Custom USD Notional Value
                                    </label>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="text-lg font-black font-mono text-slate-400">$</span>
                                        <input
                                            type="number"
                                            value={swapUsdAmount}
                                            onChange={(e) => setSwapUsdAmount(e.target.value)}
                                            className="w-full text-xl font-black font-mono text-slate-900 dark:text-white bg-transparent outline-none"
                                            placeholder="10000"
                                        />
                                    </div>
                                </div>

                                <ArrowLeftRight className="w-5 h-5 text-amber-500 shrink-0 hidden sm:block" />

                                <div className="sm:text-right">
                                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                                        Settled Bitcoin Equivalent
                                    </span>
                                    <span className="text-xl font-black font-mono text-amber-600 dark:text-amber-400">
                                        {calculatedBtcOut.toFixed(6)} BTC
                                    </span>
                                </div>
                            </div>

                            <button
                                type="button"
                                disabled={isSwappingBtc}
                                onClick={() => handleExecuteAdminBitcoinSwap()}
                                className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-emerald-500 hover:from-amber-400 hover:to-emerald-400 text-slate-950 font-black text-xs uppercase tracking-widest shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
                            >
                                <Bitcoin className="w-4 h-4" />
                                {isSwappingBtc
                                    ? 'Settling Atomic Bitcoin Swap on Socket Ledger...'
                                    : `Execute Real-Time ${swapDirection === 'USD_TO_BTC' ? 'USD → Bitcoin' : 'Bitcoin → USD'} Swap ($${parsedSwapUsd.toLocaleString()} / ${calculatedBtcOut.toFixed(5)} BTC)`}
                            </button>
                        </div>

                        {/* Right 5 Cols: Real-Time Bitcoin Swap Ledger Stream */}
                        <div className="lg:col-span-5 bg-slate-950 text-white p-5 sm:p-6 rounded-2xl border border-amber-500/30 space-y-4">
                            <div className="flex items-center justify-between border-b border-white/10 pb-3">
                                <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                                    <h4 className="text-xs font-black uppercase tracking-wider text-amber-400 font-mono">
                                        Live BTC Swap Settlement Tape
                                    </h4>
                                </div>
                                <span className="text-[10px] font-mono text-slate-400">
                                    {recentBtcSwaps.length} Settled
                                </span>
                            </div>

                            <div className="space-y-2.5 max-h-[270px] overflow-y-auto pr-1 custom-scrollbar">
                                {recentBtcSwaps.map((sw) => (
                                    <div
                                        key={sw.id}
                                        className="p-3 rounded-xl bg-slate-900/90 border border-white/10 flex items-center justify-between gap-3 text-xs"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-black ${
                                                    sw.direction === 'USD_TO_BTC'
                                                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                                }`}>
                                                    {sw.direction === 'USD_TO_BTC' ? 'BUY BTC' : 'SELL BTC'}
                                                </span>
                                                <span className="font-mono text-[11px] font-bold text-white truncate">
                                                    {sw.email}
                                                </span>
                                            </div>
                                            <p className="text-[10px] font-mono text-slate-400 mt-1">
                                                Ref: {sw.id} · Spot ${sw.spotPrice.toLocaleString()} · {sw.timestamp}
                                            </p>
                                        </div>
                                        <div className="text-right shrink-0 font-mono">
                                            <p className="text-xs font-black text-amber-400">
                                                {sw.btcAmount.toFixed(5)} BTC
                                            </p>
                                            <p className="text-[11px] text-slate-300">
                                                ${sw.usdAmount.toLocaleString()}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* MODULE 2: SOVEREIGN METAL CARDS STUDIO & OFFICIAL BANKING STICKERS / SEALS */}
            {(activeSection === 'all' || activeSection === 'cards') && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                    {/* Interactive 3D Metal Card Configurator & Issuance (7 Cols) */}
                    <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 rounded-2xl bg-primary/10 text-primary border border-primary/20">
                                    <CreditCard className="w-6 h-6" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">
                                        Bespoke Metal Card Images & Issuance Studio
                                    </h3>
                                    <p className="text-xs text-slate-600 dark:text-slate-400">
                                        Interactive physical & virtual card artwork with instant client provisioning
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsCardFlipped(!isCardFlipped)}
                                className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-white/10 cursor-pointer"
                            >
                                {isCardFlipped ? 'Show Front Artwork' : 'Flip to Security Back'}
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                            {/* Realistic High-Craft Metal Card Preview */}
                            <div className="md:col-span-7">
                                <div
                                    onClick={() => setIsCardFlipped(!isCardFlipped)}
                                    style={{ backgroundImage: selectedCardDesign.bgPattern }}
                                    className={`relative aspect-[1.586/1] w-full rounded-3xl p-6 bg-gradient-to-br ${selectedCardDesign.gradient} text-white shadow-2xl border border-white/20 flex flex-col justify-between overflow-hidden cursor-pointer select-none transition-all duration-300 hover:scale-[1.01]`}
                                >
                                    {!isCardFlipped ? (
                                        <>
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-slate-300 block">
                                                        FIRST PACIFIC SOVEREIGN BANK
                                                    </span>
                                                    <span className={`text-xs font-black uppercase tracking-widest ${selectedCardDesign.accentColor}`}>
                                                        {selectedCardDesign.tier}
                                                    </span>
                                                </div>
                                                <span className="px-2.5 py-1 rounded-md bg-white/10 backdrop-blur-md border border-white/20 text-[9px] font-mono font-black uppercase tracking-wider">
                                                    {selectedCardDesign.badgeText}
                                                </span>
                                            </div>

                                            {/* Metallic EMV Chip + Contactless */}
                                            <div className="flex items-center justify-between my-2">
                                                <div className="w-12 h-9 rounded-lg bg-gradient-to-br from-amber-200 via-yellow-400 to-amber-600 border border-amber-100/60 shadow-inner flex items-center justify-center">
                                                    <div className="w-8 h-5 border border-slate-900/30 rounded-xs grid grid-cols-2 gap-0.5 p-0.5">
                                                        <div className="border border-slate-900/25" />
                                                        <div className="border border-slate-900/25" />
                                                    </div>
                                                </div>
                                                <div className="text-right font-mono">
                                                    <span className="text-[10px] text-slate-300 block">{selectedCardDesign.metalFinish}</span>
                                                    <span className={`text-[11px] font-bold ${selectedCardDesign.accentColor}`}>
                                                        {selectedCardDesign.cashbackBtc}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <p className="text-base sm:text-lg font-mono font-black tracking-[0.22em] text-white">
                                                    4929  ••••  ••••  8842
                                                </p>
                                                <div className="flex items-end justify-between">
                                                    <div>
                                                        <span className="text-[8px] font-mono uppercase text-slate-400 block">
                                                            CARDHOLDER / ENTITY
                                                        </span>
                                                        <span className="text-xs font-black tracking-widest uppercase text-white">
                                                            {customCardholderName || 'ALEXANDER V. STERLING'}
                                                        </span>
                                                    </div>
                                                    <div className="text-right">
                                                        <span className="text-[8px] font-mono uppercase text-slate-400 block">
                                                            VALID THRU · 08/30
                                                        </span>
                                                        <span className="text-xs font-black tracking-wider text-white">
                                                            {selectedCardDesign.network}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="flex flex-col justify-between h-full">
                                            <div className="w-full h-10 bg-black/80 -mx-6 mt-1" />
                                            <div className="flex items-center justify-between gap-4 bg-white/10 p-3 rounded-xl border border-white/15 font-mono">
                                                <div>
                                                    <span className="text-[9px] text-slate-300 block uppercase">Holographic CVV2</span>
                                                    <span className="text-sm font-black text-amber-300">948 · DYNAMIC</span>
                                                </div>
                                                <div className="text-right">
                                                    <span className="text-[9px] text-slate-300 block uppercase">Routing / SWIFT</span>
                                                    <span className="text-xs font-bold text-white">021000021 · FPBKUS33</span>
                                                </div>
                                            </div>
                                            <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
                                                <span>24/7 Private Desk: +1 (800) 555-0199</span>
                                                <span className="text-emerald-400 font-bold">SOVEREIGN HOLOGRAM SEAL ✓</span>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Card Tier Selector & Live Controls */}
                            <div className="md:col-span-5 space-y-3">
                                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                                    Select Card Artwork Tier
                                </label>
                                <div className="space-y-2">
                                    {CARD_DESIGNS.map((card) => (
                                        <button
                                            key={card.id}
                                            type="button"
                                            onClick={() => setSelectedCardDesignId(card.id)}
                                            className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                                                selectedCardDesignId === card.id
                                                    ? 'bg-amber-500/10 border-amber-500 text-slate-900 dark:text-white font-bold'
                                                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                                            }`}
                                        >
                                            <div>
                                                <p className="text-xs font-bold">{card.name}</p>
                                                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                                                    Limit: ${card.dailyLimit.toLocaleString()}/day
                                                </p>
                                            </div>
                                            <span className="text-[10px] font-mono font-bold text-amber-600 dark:text-amber-400">
                                                Select
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Cardholder Assignment & Real-Time Security Toggles */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-white/10">
                            <div>
                                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
                                    Assign Client Profile
                                </label>
                                <select
                                    value={cardRecipientEmail}
                                    onChange={(e) => {
                                        setCardRecipientEmail(e.target.value);
                                        const found = allUsers.find(u => u.email === e.target.value);
                                        if (found?.profile?.name) {
                                            setCustomCardholderName(found.profile.name.toUpperCase());
                                        }
                                    }}
                                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/15 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                                >
                                    {allUsers.map(u => (
                                        <option key={u.email} value={u.email}>
                                            {u.profile?.name || u.email}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
                                    Laser-Engraved Name
                                </label>
                                <input
                                    type="text"
                                    value={customCardholderName}
                                    onChange={(e) => setCustomCardholderName(e.target.value.toUpperCase())}
                                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/15 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white"
                                />
                            </div>
                            <div className="flex items-end">
                                <button
                                    type="button"
                                    onClick={handleIssueMetalCard}
                                    className="w-full py-2.5 px-4 rounded-xl bg-primary hover:opacity-95 text-white font-black text-xs uppercase tracking-wider shadow-md cursor-pointer"
                                >
                                    Issue Metal Card Live
                                </button>
                            </div>
                        </div>

                        {/* Interactive Card Feature Buttons */}
                        <div className="flex flex-wrap items-center gap-2.5">
                            <button
                                type="button"
                                onClick={() => {
                                    setCardFrozenState(!cardFrozenState);
                                    addToast(
                                        cardFrozenState ? 'success' : 'warning',
                                        cardFrozenState ? 'Card Unfrozen' : 'Card Frozen Instantly',
                                        `Real-time authorization lock ${cardFrozenState ? 'lifted' : 'engaged'} for ${customCardholderName}.`
                                    );
                                }}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                                    cardFrozenState
                                        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10'
                                }`}
                            >
                                {cardFrozenState ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                                {cardFrozenState ? 'Card Frozen (Click to Unlock)' : 'Freeze Card Rails'}
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setCryptoAutoSpendEnabled(!cryptoAutoSpendEnabled);
                                    addToast('info', 'BTC Auto-Spend Updated', `Bitcoin-to-Fiat POS auto-settlement ${!cryptoAutoSpendEnabled ? 'ENABLED' : 'DISABLED'}.`);
                                }}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                                    cryptoAutoSpendEnabled
                                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/10'
                                }`}
                            >
                                <Bitcoin className="w-3.5 h-3.5" />
                                BTC POS Auto-Spend: {cryptoAutoSpendEnabled ? 'ON' : 'OFF'}
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setContactlessEnabled(!contactlessEnabled);
                                    addToast('info', 'NFC Tap-to-Pay Updated', `Apple Pay / Google Pay NFC token ${!contactlessEnabled ? 'ACTIVE' : 'PAUSED'}.`);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-bold cursor-pointer"
                            >
                                NFC & Biometric Pay: {contactlessEnabled ? 'ACTIVE' : 'PAUSED'}
                            </button>
                        </div>
                    </div>

                    {/* Official Bank Stickers, Holographic Seals & Icons Dispatcher (5 Cols) */}
                    <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
                        <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                                    <Award className="w-6 h-6" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">
                                        Sovereign Stickers, Seals & Icons
                                    </h3>
                                    <p className="text-xs text-slate-600 dark:text-slate-400">
                                        Stamp official verification stickers onto client accounts in real time
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {BANKING_STICKERS.map((sticker) => {
                                const target = cardRecipientEmail || swapTargetEmail || allUsers[0]?.email || 'client@firstpacific.com';
                                const isApplied = (appliedClientStickers[target] || []).includes(sticker.id);
                                return (
                                    <div
                                        key={sticker.id}
                                        onClick={() => {
                                            setSelectedStickerId(sticker.id);
                                            handleApplyStickerToClient(sticker);
                                        }}
                                        className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                                            selectedStickerId === sticker.id
                                                ? 'bg-slate-900 text-white border-amber-500 shadow-lg'
                                                : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-white/10 hover:border-amber-500/50'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-black border ${sticker.colorClass}`}>
                                                {sticker.code}
                                            </span>
                                            {isApplied && (
                                                <span className="text-[10px] font-mono font-bold text-emerald-400 flex items-center gap-1">
                                                    <Check className="w-3 h-3" /> Stamped
                                                </span>
                                            )}
                                        </div>
                                        <div>
                                            <h4 className={`text-xs font-black ${selectedStickerId === sticker.id ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                                                {sticker.label}
                                            </h4>
                                            <p className={`text-[11px] mt-0.5 leading-snug ${selectedStickerId === sticker.id ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}`}>
                                                {sticker.description}
                                            </p>
                                        </div>
                                        <div className="pt-1 flex items-center justify-between text-[10px] font-mono text-amber-500 font-bold">
                                            <span>Click to Stamp Client</span>
                                            <span>→</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            {/* MODULE 3: CUSTOMER CARE CENTER & PRIVATE BANKING CONCIERGE DESK */}
            {(activeSection === 'all' || activeSection === 'care') && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-4">
                        <div className="flex items-center gap-3">
                            <div className="p-3 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                <Headphones className="w-6 h-6" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">
                                        24/7 Customer Care Center & VIP Private Concierge
                                    </h3>
                                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                                        LIVE SOCKET DESK
                                    </span>
                                </div>
                                <p className="text-xs text-slate-600 dark:text-slate-400">
                                    Direct real-time client communication, wire clearance assistance, and Bitcoin custody support
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        {/* Ticket Queue (5 Cols) */}
                        <div className="lg:col-span-5 space-y-3">
                            {careTickets.map((ticket) => {
                                const isSelected = ticket.id === selectedTicketId;
                                return (
                                    <div
                                        key={ticket.id}
                                        onClick={() => setSelectedTicketId(ticket.id)}
                                        className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                                            isSelected
                                                ? 'bg-slate-900 text-white border-amber-500 shadow-lg'
                                                : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-white/10 hover:border-slate-300'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-center gap-3">
                                                <img
                                                    src={ticket.clientAvatar}
                                                    alt={ticket.clientName}
                                                    className="w-10 h-10 rounded-xl object-cover border border-amber-500/40 shrink-0"
                                                />
                                                <div>
                                                    <h4 className={`text-xs font-black ${isSelected ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                                                        {ticket.clientName}
                                                    </h4>
                                                    <p className="text-[10px] font-mono text-amber-500">
                                                        {ticket.id} · {ticket.category}
                                                    </p>
                                                </div>
                                            </div>
                                            <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-black uppercase ${
                                                ticket.status === 'RESOLVED'
                                                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                                    : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                            }`}>
                                                {ticket.status}
                                            </span>
                                        </div>
                                        <p className={`text-xs font-bold mt-2.5 ${isSelected ? 'text-slate-100' : 'text-slate-800 dark:text-slate-200'}`}>
                                            {ticket.subject}
                                        </p>
                                        <p className={`text-[11px] mt-1 line-clamp-2 ${isSelected ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}`}>
                                            "{ticket.lastMessage}"
                                        </p>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Live Concierge Conversation & Instant Resolution Actions (7 Cols) */}
                        {activeTicket && (
                            <div className="lg:col-span-7 bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-white/10 flex flex-col justify-between space-y-4">
                                <div className="space-y-4">
                                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-3">
                                        <div className="flex items-center gap-3">
                                            <img
                                                src={activeTicket.clientAvatar}
                                                alt={activeTicket.clientName}
                                                className="w-12 h-12 rounded-2xl object-cover border-2 border-amber-500"
                                            />
                                            <div>
                                                <h4 className="text-sm font-black text-slate-900 dark:text-white">
                                                    {activeTicket.clientName} ({activeTicket.clientEmail})
                                                </h4>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                                                    Assigned: {activeTicket.assignedOfficer} · Priority: {activeTicket.priority}
                                                </p>
                                            </div>
                                        </div>
                                        <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                                            {activeTicket.updatedAt}
                                        </span>
                                    </div>

                                    {/* Message Thread */}
                                    <div className="space-y-2.5 max-h-[200px] overflow-y-auto pr-1">
                                        {activeTicket.replies.map((rep, idx) => (
                                            <div
                                                key={idx}
                                                className={`p-3.5 rounded-2xl text-xs ${
                                                    rep.sender === 'Client'
                                                        ? 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200'
                                                        : 'bg-emerald-950/90 text-emerald-100 border border-emerald-500/30 ml-6'
                                                }`}
                                            >
                                                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1">
                                                    <span className="font-bold text-amber-400">{rep.sender}</span>
                                                    <span>{rep.time}</span>
                                                </div>
                                                <p className="leading-relaxed">{rep.text}</p>
                                            </div>
                                        ))}
                                    </div>

                                    {/* 1-Click Canned Executive Concierge Responses */}
                                    <div className="space-y-1.5">
                                        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 block font-bold">
                                            1-Click Instant Concierge Resolutions:
                                        </span>
                                        <div className="flex flex-wrap gap-2">
                                            {[
                                                'Your Bitcoin swap has been settled in Cold Vault Custody with zero fee.',
                                                'Fedwire ISO-20022 override approved; funds released for immediate clearing.',
                                                'Your Obsidian Sovereign Metal Card has been dispatched via DHL Diplomatic Express.'
                                            ].map((canned, i) => (
                                                <button
                                                    key={i}
                                                    type="button"
                                                    onClick={() => handleSendConciergeReply(canned)}
                                                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-amber-500 hover:text-slate-950 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/15 text-[11px] font-semibold transition-all cursor-pointer"
                                                >
                                                    ⚡ "{canned.slice(0, 48)}..."
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
                                    <input
                                        type="text"
                                        value={conciergeReplyText}
                                        onChange={(e) => setConciergeReplyText(e.target.value)}
                                        placeholder="Type live executive response to push to client dashboard..."
                                        className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-white/15 rounded-xl px-4 py-2.5 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => handleSendConciergeReply()}
                                        className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shrink-0"
                                    >
                                        <Send className="w-3.5 h-3.5" />
                                        Dispatch Live
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* MODULE 4: BANKING BACKGROUNDS, ARCHITECTURAL PHOTOS & EXECUTIVE VIDEO BRIEFINGS */}
            {(activeSection === 'all' || activeSection === 'media') && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                    {/* Architectural Banking Backgrounds & Photos (7 Cols) */}
                    <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
                        <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 rounded-2xl bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30">
                                    <ImageIcon className="w-6 h-6" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">
                                        Banking Backgrounds & Institutional Photo Gallery
                                    </h3>
                                    <p className="text-xs text-slate-600 dark:text-slate-400">
                                        Select and broadcast high-definition private banking architectural canvas themes
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {BANKING_BACKGROUNDS.map((bg) => {
                                const isCurrent = bg.id === selectedBackgroundId;
                                return (
                                    <div
                                        key={bg.id}
                                        onClick={() => handleSelectBankingBackground(bg)}
                                        className={`group relative rounded-2xl overflow-hidden border-2 transition-all cursor-pointer aspect-[16/10] flex flex-col justify-end p-4 ${
                                            isCurrent ? 'border-amber-500 shadow-xl' : 'border-transparent hover:border-white/30'
                                        }`}
                                    >
                                        <img
                                            src={bg.imageUrl}
                                            alt={bg.title}
                                            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-transparent" />
                                        <div className="relative z-10 text-white">
                                            <div className="flex items-center justify-between gap-2 mb-1">
                                                <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-bold">
                                                    {bg.category}
                                                </span>
                                                {isCurrent && (
                                                    <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[9px] font-mono font-black uppercase">
                                                        ACTIVE THEME
                                                    </span>
                                                )}
                                            </div>
                                            <h4 className="text-sm font-black">{bg.title}</h4>
                                            <p className="text-[11px] text-slate-300 font-mono">{bg.location}</p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Executive Video Briefings & Vault Tours (5 Cols) */}
                    <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
                        <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 rounded-2xl bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/30">
                                    <Video className="w-6 h-6" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">
                                        Executive Video Briefings & Media
                                    </h3>
                                    <p className="text-xs text-slate-600 dark:text-slate-400">
                                        Interactive institutional video streams & client portal broadcasts
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3.5">
                            {VIDEO_BRIEFINGS.map((vid) => {
                                const isPlaying = activeVideoId === vid.id;
                                return (
                                    <div
                                        key={vid.id}
                                        className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-white/10 space-y-3"
                                    >
                                        <div className="flex items-center gap-3.5">
                                            <div
                                                onClick={() => setActiveVideoId(isPlaying ? null : vid.id)}
                                                className="relative w-28 h-20 rounded-xl overflow-hidden shrink-0 cursor-pointer group"
                                            >
                                                <img
                                                    src={vid.thumbnail}
                                                    alt={vid.title}
                                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                                />
                                                <div className="absolute inset-0 bg-slate-950/50 flex items-center justify-center">
                                                    <div className="w-8 h-8 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center shadow-md">
                                                        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <span className="text-[9px] font-mono font-black uppercase px-2 py-0.5 rounded bg-purple-500/15 text-purple-600 dark:text-purple-300 border border-purple-500/30">
                                                    {vid.tag} · {vid.duration}
                                                </span>
                                                <h4 className="text-xs font-black text-slate-900 dark:text-white mt-1 line-clamp-2">
                                                    {vid.title}
                                                </h4>
                                                <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                                                    {vid.metrics}
                                                </p>
                                            </div>
                                        </div>

                                        {isPlaying && (
                                            <div className="p-3 rounded-xl bg-slate-950 text-white border border-amber-500/40 space-y-2">
                                                <div className="flex items-center justify-between text-[10px] font-mono text-amber-400">
                                                    <span>▶ STREAMING HD ENCRYPTED FEED</span>
                                                    <span>{vid.presenter}</span>
                                                </div>
                                                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                                    <div className="w-2/3 h-full bg-gradient-to-r from-amber-500 to-emerald-400 animate-pulse" />
                                                </div>
                                                <div className="flex justify-between items-center pt-1">
                                                    <span className="text-[10px] text-slate-400 font-mono">Audio: Dolby Institutional 48kHz</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            socket.emit('admin:banking_suite_event', {
                                                                category: 'Video Briefing',
                                                                type: 'VIDEO_PUSHED',
                                                                summary: `Broadcasted "${vid.title}" video briefing to active client dashboards`
                                                            });
                                                            addToast('success', 'Video Briefing Broadcasted', `Pinned "${vid.title}" to client Wealth Portals.`);
                                                        }}
                                                        className="px-2.5 py-1 rounded bg-amber-500 text-slate-950 text-[10px] font-black uppercase cursor-pointer"
                                                    >
                                                        Push to Client Portals
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            {/* MODULE 5: GENERAL MANAGEMENT & INSTITUTIONAL RAIL GOVERNANCE */}
            {(activeSection === 'all' || activeSection === 'management') && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                                <Sliders className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">
                                    General Management & Real-Time Institutional Rail Governance
                                </h3>
                                <p className="text-xs text-slate-600 dark:text-slate-400">
                                    Control global settlement rails, sovereign APY yields, and automated Bitcoin liquidity parameters
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={async () => {
                                await onSaveSystemOptions({
                                    ...(systemOptions || {}),
                                    generalManagement: mgmtConfig
                                });
                                socket.emit('admin:banking_suite_event', {
                                    category: 'General Management',
                                    type: 'MGMT_SAVED',
                                    summary: `Synchronized General Management policy (APY ${mgmtConfig.sovereignYieldApy}%, Instant BTC Swap ${mgmtConfig.instantBtcSwapEnabled ? 'ON' : 'OFF'})`
                                });
                                addToast('success', 'General Management Synchronized', 'All banking governance policies broadcasted in real time.');
                            }}
                            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer shadow-md"
                        >
                            Commit & Broadcast Policies
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {[
                            {
                                key: 'instantBtcSwapEnabled',
                                title: 'Instant Bitcoin Swap Rail',
                                desc: 'Allow 24/7 atomic USD ↔ BTC swaps across client and admin desks'
                            },
                            {
                                key: 'fedwireAutoClearanceUnder50k',
                                title: 'Fedwire Auto-Clearance (<$50k)',
                                desc: 'Automatically settle verified KYC domestic wires under $50,000'
                            },
                            {
                                key: 'vipConciergeLiveVideo',
                                title: 'VIP Private Banker Concierge',
                                desc: 'Enable priority live concierge routing for Verified & Centurion clients'
                            },
                            {
                                key: 'metalCardInstantVirtualProvision',
                                title: 'Instant Virtual Metal Card',
                                desc: 'Provision Apple Pay & Google Pay credentials immediately upon issuance'
                            }
                        ].map((item) => {
                            const enabled = Boolean((mgmtConfig as any)[item.key]);
                            return (
                                <div
                                    key={item.key}
                                    onClick={() => {
                                        const nextVal = !enabled;
                                        setMgmtConfig(prev => ({ ...prev, [item.key]: nextVal }));
                                        addToast('info', item.title, `${item.title} ${nextVal ? 'ENABLED' : 'DISABLED'} in real time.`);
                                    }}
                                    className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                                        enabled
                                            ? 'bg-emerald-500/5 border-emerald-500/30'
                                            : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-white/10'
                                    }`}
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-black text-slate-900 dark:text-white">{item.title}</span>
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-black ${
                                            enabled ? 'bg-emerald-500 text-slate-950' : 'bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                                        }`}>
                                            {enabled ? 'ACTIVE' : 'PAUSED'}
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                                        {item.desc}
                                    </p>
                                </div>
                            );
                        })}
                    </div>

                    {/* GLOBAL FEATURE & RAIL KILL-SWITCHES */}
                    <div className="pt-5 border-t border-slate-200 dark:border-white/10 space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight">
                                    Global Feature, Module & Registration Switches
                                </h4>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Instantly disable or enable individual rails, banking modules, signups, or all client functions across the entire platform.
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={async () => {
                                        const nextOpts = {
                                            ...(systemOptions || {}),
                                            maintenanceMode: true,
                                            allowNewRegistrations: false,
                                            globalDisabledPaymentMethods: PAYMENT_RAIL_OPTIONS.map(p => p.id),
                                            globalDisabledFeatures: ['ALL', ...BANKING_FEATURE_OPTIONS.map(f => f.id)],
                                        };
                                        await onSaveSystemOptions(nextOpts);
                                        addToast('warning', 'Global Lockdown Active', 'All platform features, signups, and payment rails disabled globally.');
                                    }}
                                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
                                >
                                    Disable Everything Globally
                                </button>
                                <button
                                    type="button"
                                    onClick={async () => {
                                        const nextOpts = {
                                            ...(systemOptions || {}),
                                            maintenanceMode: false,
                                            allowNewRegistrations: true,
                                            globalDisabledPaymentMethods: [],
                                            globalDisabledFeatures: [],
                                        };
                                        await onSaveSystemOptions(nextOpts);
                                        addToast('success', 'All Platform Features Enabled', 'Maintenance lifted; all rails, modules, and registrations restored.');
                                    }}
                                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
                                >
                                    Enable Everything Globally
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={async () => {
                                    const nextVal = !systemOptions?.maintenanceMode;
                                    await onSaveSystemOptions({ ...(systemOptions || {}), maintenanceMode: nextVal });
                                    addToast('info', 'Maintenance Mode', `Platform Maintenance Mode ${nextVal ? 'ENABLED' : 'DISABLED'}.`);
                                }}
                                className={`p-3.5 rounded-xl border text-left flex items-center justify-between cursor-pointer ${
                                    systemOptions?.maintenanceMode
                                        ? 'bg-rose-500/10 border-rose-500/30'
                                        : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-white/10'
                                }`}
                            >
                                <div>
                                    <div className="text-xs font-black text-slate-900 dark:text-white">Platform Maintenance Mode</div>
                                    <div className="text-[11px] text-slate-500">Blocks non-admin client operations & writes</div>
                                </div>
                                <span className={`px-2.5 py-1 rounded text-[10px] font-mono font-black ${
                                    systemOptions?.maintenanceMode ? 'bg-rose-600 text-white' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                }`}>
                                    {systemOptions?.maintenanceMode ? 'ACTIVE' : 'OFF'}
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={async () => {
                                    const current = systemOptions?.allowNewRegistrations !== false;
                                    await onSaveSystemOptions({ ...(systemOptions || {}), allowNewRegistrations: !current });
                                    addToast('info', 'Public Registrations', `New Account Registrations ${!current ? 'ENABLED' : 'DISABLED'}.`);
                                }}
                                className={`p-3.5 rounded-xl border text-left flex items-center justify-between cursor-pointer ${
                                    systemOptions?.allowNewRegistrations === false
                                        ? 'bg-rose-500/10 border-rose-500/30'
                                        : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-white/10'
                                }`}
                            >
                                <div>
                                    <div className="text-xs font-black text-slate-900 dark:text-white">Public Account Registrations</div>
                                    <div className="text-[11px] text-slate-500">Allow new public clients to register</div>
                                </div>
                                <span className={`px-2.5 py-1 rounded text-[10px] font-mono font-black ${
                                    systemOptions?.allowNewRegistrations === false ? 'bg-rose-600 text-white' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                }`}>
                                    {systemOptions?.allowNewRegistrations === false ? 'DISABLED' : 'ENABLED'}
                                </span>
                            </button>
                        </div>

                        <div>
                            <h5 className="text-[11px] font-black uppercase tracking-wider text-slate-500 mb-2">Global Payment Rails</h5>
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                                {PAYMENT_RAIL_OPTIONS.map((rail) => {
                                    const list: string[] = systemOptions?.globalDisabledPaymentMethods || [];
                                    const disabled = list.includes(rail.id);
                                    return (
                                        <button
                                            key={rail.id}
                                            type="button"
                                            onClick={async () => {
                                                const nextList = disabled ? list.filter(x => x !== rail.id) : [...list, rail.id];
                                                await onSaveSystemOptions({ ...(systemOptions || {}), globalDisabledPaymentMethods: nextList });
                                                addToast('info', rail.label, `${rail.label} ${disabled ? 'ENABLED' : 'DISABLED'} globally.`);
                                            }}
                                            className={`p-2.5 rounded-xl border text-left flex items-center justify-between text-xs font-bold cursor-pointer ${
                                                disabled
                                                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
                                                    : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200'
                                            }`}
                                        >
                                            <span className="truncate pr-1">{rail.label}</span>
                                            <span className="text-[9px] font-mono uppercase">{disabled ? 'OFF' : 'ON'}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div>
                            <h5 className="text-[11px] font-black uppercase tracking-wider text-slate-500 mb-2">Global Banking Modules</h5>
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                                {BANKING_FEATURE_OPTIONS.map((feat) => {
                                    const list: string[] = systemOptions?.globalDisabledFeatures || [];
                                    const disabled = list.includes('ALL') || list.includes(feat.id);
                                    return (
                                        <button
                                            key={feat.id}
                                            type="button"
                                            onClick={async () => {
                                                const cleaned = list.filter(x => x !== 'ALL');
                                                const nextList = cleaned.includes(feat.id) ? cleaned.filter(x => x !== feat.id) : [...cleaned, feat.id];
                                                await onSaveSystemOptions({ ...(systemOptions || {}), globalDisabledFeatures: nextList });
                                                addToast('info', feat.label, `${feat.label} ${disabled ? 'ENABLED' : 'DISABLED'} globally.`);
                                            }}
                                            className={`p-2.5 rounded-xl border text-left flex items-center justify-between text-xs font-bold cursor-pointer ${
                                                disabled
                                                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
                                                    : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200'
                                            }`}
                                        >
                                            <span className="truncate pr-1">{feat.label}</span>
                                            <span className="text-[9px] font-mono uppercase">{disabled ? 'OFF' : 'ON'}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
