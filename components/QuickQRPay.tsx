import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import { useNavigate } from 'react-router-dom';
import html2canvas from 'html2canvas';
import { Download, Star, Share2, ExternalLink, Sparkles, Check, Smartphone, Maximize2 } from 'lucide-react';
import { 
    QrCodeIcon, 
    CheckCircleIcon, 
    ArrowPathIcon, 
    SpinnerIcon, 
    WalletIcon, 
    XIcon, 
    ArrowsRightLeftIcon,
    ChevronRightIcon,
    UserCircleIcon,
    CopyIcon,
    FingerprintIcon,
    LockClosedIcon,
    ShieldCheckIcon,
    ExclamationCircleIcon
} from './Icons.tsx';
import { QrScanner } from './QrScanner.tsx';
import { QrSuccessOverlay } from './QrSuccessOverlay';
import { QrContactPrompt } from './QrContactPrompt';
import { Account, AccountType, Recipient } from '../types';
import { db } from '../services/database';
import {
    BrandedQrInvoiceCard,
    QrInvoiceCustomizerControls,
    QrInvoiceBrandingConfig,
    createDefaultBrandingConfig,
    exportBrandedQrInvoicePdf,
    exportBrandedQrInvoicePng,
} from './QrInvoiceStudio';
import { CelebrationConfetti } from './CelebrationConfetti';
import { triggerTransferSuccessHaptic } from '../utils/haptics';
import { CurrencyFlightTransferVisual } from './CurrencyFlightTransferVisual';

interface QuickQRPayProps {
    accounts: Account[];
    createTransaction: (tx: any) => Promise<any>;
    userProfile: {
        name: string;
        email: string;
        phone?: string;
    };
    addNotification: (type: any, title: string, message: string, linkTo?: any, metadata?: any) => void;
    onContactSupport?: (transactionIdOrContext?: string) => void;
    recipients?: Recipient[];
    onAddRecipient?: (recipient: Recipient) => void;
    onDeleteRecipient?: (id: string) => void;
}

interface P2PPayload {
    type: 'p2p';
    version?: string;
    isPersonalPrimary?: boolean;
    primaryAccountId?: string;
    senderAccountType?: string;
    recipientId: string;
    recipientName: string;
    recipientEmail?: string;
    accountNumber: string;
    routingNumber: string;
    bankName: string;
    accountType?: string;
    amount?: number;
    description: string;
    instantSettlement?: boolean;
    createdAt?: string;
}

const VERIFIED_PEER_CODES = [
    {
        name: "Elena Vance (Personal Primary Node)",
        avatar: "EV",
        color: "from-amber-500 to-yellow-500",
        amount: 60.00,
        description: "Personal P2P Inbound Clearance",
        accountNumber: "FPB-CHK-771120",
        routingNumber: "021000021",
        bankName: "First Pacific Bank Credit Union",
        isPersonalPrimary: true
    },
    {
        name: "Alex Mercer (Elite Web3 Peer)",
        avatar: "AM",
        color: "from-purple-500 to-indigo-500",
        amount: 45.00,
        description: "Rent splitting & server sync node",
        accountNumber: "FPB-P2P-882211",
        routingNumber: "021000021",
        bankName: "First Pacific Labs Direct Node",
        isPersonalPrimary: false
    },
    {
        name: "Sovereign Brews Co.",
        avatar: "SB",
        color: "from-amber-500 to-orange-500",
        amount: 8.50,
        description: "Craft Espresso Beans & Roast Clearance",
        accountNumber: "FPB-MERCH-40012",
        routingNumber: "021000021",
        bankName: "First Pacific Merchant Ledger",
        isPersonalPrimary: false
    },
    {
        name: "Esther Greenwood (Co-founder)",
        avatar: "EG",
        color: "from-teal-500 to-emerald-500",
        amount: 320.00,
        description: "Incubator Shared Retainer Sync",
        accountNumber: "FPB-P2P-990033",
        routingNumber: "021000021",
        bankName: "First Pacific Private Wealth Desk",
        isPersonalPrimary: false
    }
];

export const QuickQRPay: React.FC<QuickQRPayProps> = ({ 
    accounts, 
    createTransaction, 
    userProfile, 
    addNotification,
    onContactSupport,
    recipients = [],
    onAddRecipient,
    onDeleteRecipient
}) => {
    const navigate = useNavigate();

    const handleReportIssue = (extraContext?: string) => {
        const contextStr = extraContext || (p2pPayload 
            ? `QR Pay issue with ${p2pPayload.recipientName} (${p2pPayload.accountNumber || 'P2P'})`
            : 'QR Scanner Interface Issue');
        if (onContactSupport) {
            onContactSupport(contextStr);
        } else {
            navigate('/support');
        }
    };
    
    // Primary Tab Selection
    const [activeTab, setActiveTab] = useState<'receive' | 'send'>('receive');
    
    // Filter accounts to active ones with positive balances
    const internalAccounts = accounts.filter(acc => acc.type !== AccountType.EXTERNAL_LINKED);

    // Primary Account Determination and Selection
    const [primaryAccountId, setPrimaryAccountId] = useState<string>(() => {
        const saved = localStorage.getItem('fpb_primary_account_id');
        if (saved && accounts.some(a => a.id === saved)) return saved;
        const checking = accounts.find(a => 
            a.type === AccountType.CHECKING || 
            (a.nickname && a.nickname.toLowerCase().includes('checking'))
        );
        return checking?.id || accounts[0]?.id || '';
    });

    const primaryAccount = useMemo(() => {
        return accounts.find(a => a.id === primaryAccountId) || 
               accounts.find(a => a.type === AccountType.CHECKING) || 
               accounts[0] || 
               ({} as Account);
    }, [accounts, primaryAccountId]);

    // Receive sub-mode: 'personal-primary' (Personal Primary Payment QR), 'custom' (Ad-Hoc Request), or 'branded-invoice' (First Pacific Bank Branded Invoice + Bank Seal)
    const [receiveMode, setReceiveMode] = useState<'personal-primary' | 'custom' | 'branded-invoice'>('personal-primary');
    const [personalAmount, setPersonalAmount] = useState<string>('');
    const [personalMemo, setPersonalMemo] = useState<string>('');
    const [showStandMode, setShowStandMode] = useState(false);
    const [linkCopied, setLinkCopied] = useState(false);
    const [isChangingPrimary, setIsChangingPrimary] = useState(false);

    // state for P2P Generation (RECEIVE FUNDS - Custom & Branded Invoice)
    const [receiveAccount, setReceiveAccount] = useState<Account>(accounts[0] || {} as Account);
    const [receiveAmount, setReceiveAmount] = useState<string>('');
    const [receiveDesc, setReceiveDesc] = useState<string>('P2P Instant Request');
    const [generatorCopied, setGeneratorCopied] = useState(false);
    const [showQrSuccessModal, setShowQrSuccessModal] = useState(false);
    const [invoiceBranding, setInvoiceBranding] = useState<QrInvoiceBrandingConfig>(() =>
        createDefaultBrandingConfig(userProfile?.name || 'Authorized Treasury Desk')
    );
    const [isExportingPdf, setIsExportingPdf] = useState(false);

    // state for P2P Clearance (SEND FUNDS)
    const [isScanning, setIsScanning] = useState(false);
    const [p2pPayload, setP2PPayload] = useState<P2PPayload | null>(null);
    const [selectedDebtorAccount, setSelectedDebtorAccount] = useState<Account>(accounts[0] || {} as Account);
    const [clearanceStep, setClearanceStep] = useState<'idle' | 'input' | 'processing' | 'success' | 'error'>('idle');
    const [clearanceMessage, setClearanceMessage] = useState<string>('');
    const [blockchainLogs, setBlockchainLogs] = useState<string[]>([]);
    const [simulationTarget, setSimulationTarget] = useState<string>('');
    
    // Raw JSON input fallback
    const [rawPayloadInput, setRawPayloadInput] = useState('');
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    useEffect(() => {
        if (accounts.length > 0) {
            if (!receiveAccount.id) setReceiveAccount(accounts[0]);
            if (!selectedDebtorAccount.id) setSelectedDebtorAccount(accounts[0]);
            if (!primaryAccountId) setPrimaryAccountId(accounts[0].id);
        }
    }, [accounts, receiveAccount.id, selectedDebtorAccount.id, primaryAccountId]);

    const showToast = (msg: string) => {
        setToastMessage(msg);
        setTimeout(() => setToastMessage(null), 3000);
    };

    const handleSetPrimaryAccount = (accId: string) => {
        setPrimaryAccountId(accId);
        localStorage.setItem('fpb_primary_account_id', accId);
        setIsChangingPrimary(false);
        const targetAcc = accounts.find(a => a.id === accId);
        showToast(`⭐ Primary Inbound Account linked to ${targetAcc?.nickname || targetAcc?.type || 'Account'}`);
        if (addNotification) {
            addNotification(
                'info',
                '⭐ Primary Inbound Account Updated',
                `Your personal payment QR now deposits directly into ${targetAcc?.nickname || targetAcc?.type} (****${targetAcc?.accountNumber.slice(-4)}).`
            );
        }
    };

    // Construct Personal Primary QR string
    const generatedPersonalQRString = useMemo(() => {
        return JSON.stringify({
            type: 'p2p',
            version: '2.0',
            isPersonalPrimary: true,
            primaryAccountId: primaryAccount.id,
            recipientId: 'user_active_' + userProfile.email,
            recipientName: userProfile.name,
            recipientEmail: userProfile.email,
            accountNumber: primaryAccount.accountNumber,
            routingNumber: primaryAccount.routingNumber || '021000021',
            bankName: 'First Pacific Bank Credit Union',
            accountType: primaryAccount.nickname || primaryAccount.type,
            amount: personalAmount ? parseFloat(personalAmount) : undefined,
            description: personalMemo || `Personal P2P inbound to ${userProfile.name}`,
            instantSettlement: true,
            createdAt: new Date().toISOString()
        });
    }, [primaryAccount, userProfile, personalAmount, personalMemo]);

    // Construct custom request / branded invoice QR data
    const generatedQRString = useMemo(() => {
        return JSON.stringify({
            type: 'p2p',
            invoiceNumber: receiveMode === 'branded-invoice' ? invoiceBranding.invoiceNumber : undefined,
            bankDivision: receiveMode === 'branded-invoice' ? invoiceBranding.divisionLabel : undefined,
            bankSealAttached: receiveMode === 'branded-invoice' ? invoiceBranding.attachBankSeal : undefined,
            sealInscription: receiveMode === 'branded-invoice' && invoiceBranding.attachBankSeal ? invoiceBranding.sealInscription : undefined,
            recipientId: 'user_active_' + userProfile.email,
            recipientName: receiveMode === 'branded-invoice' ? (invoiceBranding.clientOrBillerName || userProfile.name) : userProfile.name,
            recipientEmail: userProfile.email,
            accountNumber: receiveAccount.accountNumber,
            routingNumber: receiveAccount.routingNumber || '021000021',
            bankName: 'First Pacific Bank Credit Union',
            amount: receiveAmount ? parseFloat(receiveAmount) : undefined,
            description: receiveDesc
        });
    }, [userProfile, receiveAccount, receiveAmount, receiveDesc, receiveMode, invoiceBranding]);

    // Active strings and accounts based on receive mode
    const activeQRString = receiveMode === 'personal-primary' ? generatedPersonalQRString : generatedQRString;
    const activeAccountForCard = receiveMode === 'personal-primary' ? primaryAccount : receiveAccount;
    const activeAmountForCard = receiveMode === 'personal-primary' ? personalAmount : receiveAmount;
    const activeDescForCard = receiveMode === 'personal-primary' ? (personalMemo || `Personal Inbound to ${userProfile.name}`) : receiveDesc;

    const triggerCopyKey = () => {
        navigator.clipboard.writeText(activeQRString);
        setGeneratorCopied(true);
        setShowQrSuccessModal(true);
        showToast("QR Payment Payload Copied & Verified!");
        setTimeout(() => setGeneratorCopied(false), 2000);
    };

    const triggerCopyPersonalLink = () => {
        const amtParam = activeAmountForCard ? `&amt=${activeAmountForCard}` : '';
        const payLink = `${window.location.origin}/#/transfer?p2p=true&recipient=${encodeURIComponent(userProfile.name)}&acc=${activeAccountForCard.accountNumber}&type=primary${amtParam}`;
        navigator.clipboard.writeText(payLink);
        setLinkCopied(true);
        showToast("Personal P2P Direct Pay Link copied to clipboard!");
        setTimeout(() => setLinkCopied(false), 2500);
    };

    const handleDownloadQRCard = async () => {
        const cardElement = document.getElementById('qr-share-card');
        if (!cardElement) {
            showToast("Error locating QR Card element");
            return;
        }
        
        try {
            showToast("Generating shareable QR invoice image...");
            if (receiveMode === 'branded-invoice') {
                await exportBrandedQrInvoicePng(
                    'qr-share-card',
                    `${invoiceBranding.invoiceNumber}_FirstPacificBank.png`,
                    invoiceBranding.theme
                );
                showToast(
                    invoiceBranding.attachBankSeal
                        ? `Branded QR Invoice PNG downloaded with Digital Bank Seal (${invoiceBranding.sealInscription})!`
                        : "Branded QR Invoice PNG downloaded!"
                );
                return;
            }
            // Use html2canvas to capture the styled card
            const canvas = await html2canvas(cardElement, {
                backgroundColor: '#252729',
                scale: 3, // Very sharp 3x scale resolution
                logging: false,
                useCORS: true
            });
            
            const dataUrl = canvas.toDataURL('image/png');
            const link = document.createElement('a');
            const filename = receiveMode === 'personal-primary'
                ? `${userProfile.name.replace(/\s+/g, '_')}_Primary_P2P_QR.png`
                : `${userProfile.name.replace(/\s+/g, '_')}_FPB_QR_Deposit.png`;
            link.download = filename;
            link.href = dataUrl;
            link.click();
            showToast(receiveMode === 'personal-primary' ? "Personal Primary P2P QR downloaded!" : "P2P QR Deposit Card downloaded!");
        } catch (err) {
            console.error("Failed to generate shareable QR card image:", err);
            showToast("Failed to generate QR image. Please try again.");
        }
    };

    const handleDownloadBrandedPdf = async () => {
        try {
            setIsExportingPdf(true);
            showToast("Generating First Pacific Bank Certified QR Invoice PDF...");
            await exportBrandedQrInvoicePdf({
                qrPayload: activeQRString,
                recipientName: userProfile.name,
                account: activeAccountForCard,
                amount: activeAmountForCard,
                memo: activeDescForCard,
                branding: invoiceBranding,
            });
            showToast(
                invoiceBranding.attachBankSeal
                    ? `Certified PDF Invoice downloaded with Digital Bank Seal Stamp!`
                    : `First Pacific Bank QR Invoice PDF downloaded!`
            );
        } catch (err) {
            console.error("Failed to export branded QR invoice PDF:", err);
            showToast("Unable to generate PDF invoice. Please try again.");
        } finally {
            setIsExportingPdf(false);
        }
    };

    // Analyze scanned data
    const handleQrScanComplete = (scannedData: string) => {
        try {
            let data: P2PPayload;
            if (scannedData.startsWith('{')) {
                data = JSON.parse(scannedData) as P2PPayload;
            } else {
                // Fallback parsing simple formats or plain values
                const parts = scannedData.split(' // ');
                data = {
                    type: 'p2p',
                    recipientId: 'peer_' + Date.now(),
                    recipientName: parts[0] || "External Sovereign Account",
                    accountNumber: parts[1] || "ACC-" + Math.floor(Math.random() * 900000 + 100000),
                    routingNumber: "021000021",
                    bankName: "Global Settlement Network",
                    amount: parts[2] ? parseFloat(parts[2]) : undefined,
                    description: parts[3] || "Immediate Peer Exchange"
                };
            }

            if (data.type === 'p2p' || !data.type) {
                // Pre-fill fields and prompt user
                setP2PPayload(data);
                setIsScanning(false);
                setClearanceStep('input');
                showToast(`Scanned payment request from ${data.recipientName}`);
            } else {
                throw new Error("Invalid payload type");
            }
        } catch (e) {
            console.error("QR Parse failure", e);
            showToast("Invalid QR format. Use peer-to-peer codes and try again.");
        }
    };

    const handleInjectPreset = (preset: typeof VERIFIED_PEER_CODES[0]) => {
        const data: P2PPayload = {
            type: 'p2p',
            isPersonalPrimary: preset.isPersonalPrimary,
            recipientId: 'peer_' + preset.avatar,
            recipientName: preset.name,
            accountNumber: preset.accountNumber,
            routingNumber: preset.routingNumber,
            bankName: preset.bankName,
            amount: preset.amount,
            description: preset.description
        };
        setP2PPayload(data);
        setIsScanning(false);
        setClearanceStep('input');
        if (preset.isPersonalPrimary) {
            showToast(`⭐ Scanned Personal Primary QR from ${preset.name} (Direct Settlement)`);
        } else {
            showToast(`Loaded payment request for ${preset.name}`);
        }
    };

    const handleInjectCustom = (e: React.FormEvent) => {
        e.preventDefault();
        const amt = parseFloat(simulationTarget);
        if (isNaN(amt) || amt <= 0) {
            showToast("Please enter a valid simulated amount");
            return;
        }

        const data: P2PPayload = {
            type: 'p2p',
            recipientId: 'simulated_peer_' + Date.now().toString().slice(-4),
            recipientName: "Custom Simulated Receiver",
            accountNumber: "FPB-P2P-" + Math.floor(100000 + Math.random() * 900000),
            routingNumber: "021000021",
            bankName: "First Pacific Interledger Desk",
            amount: amt,
            description: "Simulated Sandboxed Peer Sync"
        };
        setP2PPayload(data);
        setClearanceStep('input');
        showToast("Simulated payload injected!");
    };

    // Execute direct transfer authorization sequence
    const handleClearTransfer = async () => {
        if (!p2pPayload) return;
        const sendAmt = p2pPayload.amount || 0;

        if (sendAmt <= 0) {
            showToast("Please specify a valid payment amount first.");
            return;
        }

        if (selectedDebtorAccount.balance < sendAmt) {
            setClearanceMessage(`Insufficient funds in selected account (${selectedDebtorAccount.nickname || selectedDebtorAccount.type})`);
            setClearanceStep('error');
            return;
        }

        // Start premium cryptographic ledger workflow
        setClearanceStep('processing');
        setBlockchainLogs([]);
        
        const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

        try {
            const logs = [
                "🔐 [SEC_INIT] Establishing secure TLS 1.3 cryptographic handshake with peer...",
                "🔑 [SIGN_AUTH] Validating peer's asymmetric public keys and routing status...",
                "🛡️ [LEDGER_LOCK] Parsing Double-Spend Prevention shields dynamically...",
                "🌐 [CONSENSUS] Reaching First Pacific real-time peer authorization consensus...",
                "🚀 [SETTLE] Committing single-hop zero-gas liquidity clearance..."
            ];

            for (let i = 0; i < logs.length; i++) {
                setBlockchainLogs(prev => [...prev, logs[i]]);
                await delay(800);
            }

            // Create actual transaction object
            const paymentTx = {
                accountId: selectedDebtorAccount.id,
                recipient: {
                    fullName: p2pPayload.recipientName,
                    accountNumber: p2pPayload.accountNumber,
                    routingNumber: p2pPayload.routingNumber,
                    bankName: p2pPayload.bankName,
                },
                sendAmount: sendAmt,
                receiveAmount: sendAmt,
                fee: 0,
                exchangeRate: 1,
                estimatedArrival: new Date(),
                description: `P2P Direct Swap // ${p2pPayload.description}`,
                category: 'Transfer'
            };

            const result = await createTransaction(paymentTx);
            if (result) {
                // Auto-save recipient to user contacts if not already present
                try {
                    const existing = recipients.find(r => 
                        (r.accountNumber && r.accountNumber.includes(p2pPayload.accountNumber)) ||
                        (r.realDetails?.accountNumber && r.realDetails.accountNumber.includes(p2pPayload.accountNumber)) ||
                        r.fullName?.toLowerCase().trim() === p2pPayload.recipientName.toLowerCase().trim()
                    );
                    if (!existing) {
                        const newRec: Recipient = {
                            id: `rec_qr_${Date.now()}`,
                            userId: db.getCurrentUserEmail() || 'user@firstpacific.com',
                            fullName: p2pPayload.recipientName,
                            bankName: p2pPayload.bankName || 'First Pacific Clearing Node',
                            accountNumber: p2pPayload.accountNumber,
                            country: { code: 'US', name: 'United States', currency: 'USD', symbol: '$' },
                            realDetails: {
                                accountNumber: p2pPayload.accountNumber,
                                routingNumber: p2pPayload.routingNumber || '021000021',
                                swiftBic: 'FPBUS33'
                            },
                            recipientType: 'bank',
                            category: 'Business',
                            trustScore: 99,
                            lastPaymentDate: new Date(),
                            email: p2pPayload.recipientEmail
                        };
                        await db.saveRecipient(newRec);
                        if (onAddRecipient) {
                            onAddRecipient(newRec);
                        }
                    } else {
                        await db.updateRecipient(existing.id, { lastPaymentDate: new Date() });
                    }
                } catch (recErr) {
                    console.warn('[QuickQRPay] Recipient auto-save note:', recErr);
                }

                setClearanceStep('success');
                triggerTransferSuccessHaptic(85);
                addNotification(
                    'transfer' as any,
                    '⚡ P2P QR Pay Settlement Succeeded',
                    `Direct clearance of $${sendAmt.toFixed(2)} dispatched securely to ${p2pPayload.recipientName}.`,
                    undefined,
                    {
                        isQrPay: true,
                        merchantName: p2pPayload.recipientName,
                        amount: sendAmt,
                        date: new Date().toLocaleDateString('en-US', { 
                            year: 'numeric', 
                            month: 'long', 
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                        }),
                        transactionId: result.id || `TXN-${Math.floor(Math.random() * 900000 + 100000)}`
                    }
                );
            } else {
                throw new Error("Local engine declined payment transaction.");
            }

        } catch (err: any) {
            console.error("Direct payment sync error", err);
            setClearanceMessage(err.message || "Cryptographic routing or balance checkout failed.");
            setClearanceStep('error');
        }
    };

    return (
        <div className="max-w-6xl mx-auto space-y-8 animate-fade-in pb-24">
            
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-white/10 pb-6">
                <div>
                    <h1 className="text-3xl font-black text-[#0F172A] dark:text-white tracking-tight uppercase flex items-center gap-3">
                        <span className="p-2 bg-primary/10 rounded-2xl border border-primary/20">
                            <QrCodeIcon className="w-8 h-8 text-primary animate-pulse" />
                        </span>
                        Quick QR Pay
                    </h1>
                    <p className="text-sm text-[#0F172A] dark:text-white mt-2 font-bold">
                        Instant zero-latency peer-to-peer settlement via decentralized direct ledgers.
                    </p>
                </div>
                
                {/* Secondary Actions */}
                <div className="flex gap-2.5 items-center">
                    <button 
                        onClick={() => handleReportIssue()}
                        className="px-4 py-3 text-xs font-black uppercase tracking-wider text-amber-700 dark:text-amber-300 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 rounded-2xl transition-all flex items-center gap-2"
                        title="Report issue with QR transaction"
                    >
                        <ExclamationCircleIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        Report Issue
                    </button>
                    <button 
                        onClick={() => navigate('/history')}
                        className="px-5 py-3 text-xs font-black uppercase tracking-wider text-[#0F172A] dark:text-white bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl hover:border-emerald-500/40 transition-all shadow-sm"
                    >
                        Ledger History
                    </button>
                    <button 
                        onClick={() => navigate('/dashboard')}
                        className="px-5 py-3 text-xs font-black uppercase tracking-wider bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl transition-all shadow-md"
                    >
                        Terminal Dashboard
                    </button>
                </div>
            </div>

            {/* Custom Interactive Toasts */}
            <AnimatePresence>
                {toastMessage && (
                    <motion.div 
                        initial={{ opacity: 0, y: 50, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 30, scale: 0.95 }}
                        className="fixed bottom-8 right-8 z-[200] max-w-sm px-5 py-4 bg-slate-50 dark:bg-slate-900 border border-primary/40 rounded-3xl shadow-[0_4px_30px_rgba(14,197,242,0.15)] flex items-center gap-3.5 "
                    >
                        <div className="p-1 bg-primary/20 rounded-lg border border-primary/30 text-primary">
                            <CheckCircleIcon className="w-4 h-4" />
                        </div>
                        <p className="text-xs font-semibold text-[#1E293B]">{toastMessage}</p>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Mode Switcher Tabs */}
            <div className="flex justify-center">
                <div className="bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-1.5 rounded-2xl inline-flex gap-1.5 shadow-inner">
                    <button 
                        onClick={() => { setActiveTab('send'); setClearanceStep('idle'); }}
                        className={`px-8 py-3.5 rounded-xl xs:text-xs text-sm font-black uppercase tracking-wider transition-all duration-300 flex items-center gap-2.5 ${
                            activeTab === 'send' 
                            ? 'bg-[#0b101c] dark:bg-slate-900 text-primary dark:text-white border border-slate-200 dark:border-white/10 shadow-md shadow-black/10' 
                            : 'text-[#0F172A] dark:text-white hover:text-[#1E293B] dark:hover:text-[#1E293B]'
                        }`}
                    >
                        <UserCircleIcon className="w-4 h-4" />
                        Scan & Pay Peer
                    </button>
                    <button 
                        onClick={() => setActiveTab('receive')}
                        className={`px-8 py-3.5 rounded-xl xs:text-xs text-sm font-black uppercase tracking-wider transition-all duration-300 flex items-center gap-2.5 ${
                            activeTab === 'receive' 
                            ? 'bg-[#0b101c] dark:bg-slate-900 text-primary dark:text-white border border-slate-200 dark:border-white/10 shadow-md shadow-black/10' 
                            : 'text-[#0F172A] dark:text-white hover:text-[#1E293B] dark:hover:text-[#1E293B]'
                        }`}
                    >
                        <QrCodeIcon className="w-4 h-4" />
                        My P2P Code (Receive)
                    </button>
                </div>
            </div>

            {/* Central Workstations */}
            <div className="grid grid-cols-1 gap-8">
                
                {activeTab === 'receive' ? (
                    // Workstation 1: RECEIVE PAYMENT CODE GENERATOR
                    <motion.div 
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
                    >
                        <div className="lg:col-span-7 bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-[2.5rem] p-8 space-y-6 shadow-xl flex flex-col justify-between">
                            <div>
                                <h3 className="text-xl font-black text-[#0F172A] dark:text-white uppercase tracking-tight mb-2">Create Payment Request QR</h3>
                                <p className="text-sm text-[#0F172A] dark:text-white">Configure parameters to live-generate an addressable P2P ledger QR code.</p>
                            </div>

                            <div className="flex gap-2 p-1.5 bg-[#E6E6EE] dark:bg-slate-900 border border-[#D8D8E2] dark:border-white/10 rounded-2xl mb-2">
                                <button 
                                    onClick={() => setReceiveMode('personal-primary')}
                                    className={`flex-1 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                                        receiveMode === 'personal-primary' 
                                        ? 'bg-[#252729] text-[#F0F0F0] shadow-sm'
                                        : 'text-[#252729] hover:text-black dark:text-slate-400 dark:hover:text-white'
                                    }`}
                                >
                                    Personal Primary
                                </button>
                                <button 
                                    onClick={() => setReceiveMode('custom')}
                                    className={`flex-1 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                                        receiveMode === 'custom' 
                                        ? 'bg-[#252729] text-[#F0F0F0] shadow-sm'
                                        : 'text-[#252729] hover:text-black dark:text-slate-400 dark:hover:text-white'
                                    }`}
                                >
                                    Custom QR Request
                                </button>
                                <button 
                                    id="qr-mode-branded-invoice-btn"
                                    onClick={() => setReceiveMode('branded-invoice')}
                                    className={`flex-1 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                                        receiveMode === 'branded-invoice' 
                                        ? 'bg-[#252729] text-[#96B3CA] shadow-sm border border-[#96B3CA]/40'
                                        : 'text-[#252729] hover:text-black dark:text-slate-400 dark:hover:text-white'
                                    }`}
                                >
                                    Branded QR Invoice
                                </button>
                            </div>

                            {receiveMode === 'branded-invoice' ? (
                                <div className="animate-fade-in">
                                    <QrInvoiceCustomizerControls
                                        branding={invoiceBranding}
                                        onChange={setInvoiceBranding}
                                        accounts={internalAccounts}
                                        selectedAccountId={receiveAccount.id || internalAccounts[0]?.id || ''}
                                        onSelectAccount={(accId) => {
                                            const found = internalAccounts.find((a) => a.id === accId);
                                            if (found) setReceiveAccount(found);
                                        }}
                                        amount={receiveAmount}
                                        onAmountChange={setReceiveAmount}
                                        memo={receiveDesc}
                                        onMemoChange={setReceiveDesc}
                                    />
                                </div>
                            ) : receiveMode === 'personal-primary' ? (
                                <div className="space-y-4 animate-fade-in">
                                    <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-start gap-3">
                                        <Sparkles className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                                        <div>
                                            <h4 className="text-[11px] font-black uppercase tracking-wider text-emerald-500 mb-1">Your Personal Payment Link</h4>
                                            <p className="text-xs text-slate-600 dark:text-slate-300">This is your persistent receiving QR. Friends can scan this anytime to send you funds. It is permanently linked to your primary account.</p>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-[10px] font-black text-[#0F172A] dark:text-slate-400 uppercase tracking-widest mb-2 flex justify-between">
                                            <span>PRIMARY SETTLEMENT ACCOUNT</span>
                                            <button 
                                                onClick={() => setIsChangingPrimary(!isChangingPrimary)}
                                                className="text-primary hover:underline font-mono"
                                            >
                                                Change
                                            </button>
                                        </label>
                                        
                                        {!isChangingPrimary ? (
                                            <div className="w-full px-5 py-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-full bg-[#0b101c] text-white flex items-center justify-center border border-slate-700">
                                                        <Check className="w-4 h-4 text-emerald-400" />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-bold text-[#0F172A] dark:text-white">{primaryAccount?.nickname || primaryAccount?.type}</p>
                                                        <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">****{primaryAccount?.accountNumber?.slice(-4)}</p>
                                                    </div>
                                                </div>
                                                <span className="px-2 py-1 bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[9px] font-black uppercase tracking-wider rounded-lg border border-emerald-500/20">Active</span>
                                            </div>
                                        ) : (
                                            <div className="space-y-2 p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl">
                                                {internalAccounts.map(acc => (
                                                    <button
                                                        key={acc.id}
                                                        onClick={() => handleSetPrimaryAccount(acc.id)}
                                                        className="w-full text-left px-4 py-3 rounded-xl hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-white/10 transition-all flex items-center justify-between group"
                                                    >
                                                        <div>
                                                            <p className="text-sm font-bold text-[#0F172A] dark:text-white group-hover:text-primary transition-colors">{acc.nickname || acc.type}</p>
                                                            <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">****{acc.accountNumber.slice(-4)}</p>
                                                        </div>
                                                        {acc.id === primaryAccountId && (
                                                            <Check className="w-4 h-4 text-emerald-500" />
                                                        )}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-[10px] font-black text-[#0F172A] dark:text-slate-400 uppercase tracking-widest mb-2 flex justify-between">
                                            <span>DEFAULT AMOUNT (USD)</span>
                                            <span className="font-mono text-slate-400">Optional</span>
                                        </label>
                                        <div className="relative">
                                            <span className="absolute left-5 top-1/2 -translate-y-1/2 text-[#0F172A] dark:text-white text-sm font-bold">$</span>
                                            <input 
                                                type="number"
                                                placeholder="0.00"
                                                value={personalAmount}
                                                onChange={(e) => setPersonalAmount(e.target.value)}
                                                className="w-full pl-9 pr-5 py-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm text-[#0F172A] dark:text-white outline-none focus:border-primary/50 transition-colors font-mono"
                                            />
                                        </div>
                                    </div>
                                    
                                    <div className="flex gap-2 pt-2">
                                        <button 
                                            onClick={triggerCopyPersonalLink}
                                            className="flex-1 py-3 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-[#0F172A] dark:text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all border border-slate-200 dark:border-white/10 flex items-center justify-center gap-2"
                                        >
                                            <Share2 className="w-4 h-4" />
                                            {linkCopied ? "Copied!" : "Copy Pay Link"}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-4 animate-fade-in">
                                    {/* Receiving Account Picker */}
                                    <div>
                                        <label className="block text-[10px] font-black text-[#0F172A] dark:text-slate-400 uppercase tracking-widest mb-2 flex justify-between">
                                            <span>RECEIVING ACCOUNT</span>
                                            <span className="text-[#0F172A] dark:text-slate-400 font-mono">Available Liquidity</span>
                                        </label>
                                        <select 
                                            value={receiveAccount.id} 
                                            onChange={(e) => setReceiveAccount(internalAccounts.find(a => a.id === e.target.value) || internalAccounts[0])}
                                            className="w-full px-5 py-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm text-[#0F172A] dark:text-white outline-none focus:border-primary/50 transition-colors"
                                        >
                                            {internalAccounts.map(acc => (
                                                <option key={acc.id} value={acc.id}>
                                                    {acc.nickname || acc.type} (****{acc.accountNumber.slice(-4)}) — {acc.balance.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Custom Requested Amount */}
                                    <div>
                                        <label className="block text-[10px] font-black text-[#0F172A] dark:text-slate-400 uppercase tracking-widest mb-2 flex justify-between">
                                            <span>REQUEST BUDGET (USD)</span>
                                            <span className="text-[#0F172A] dark:text-slate-400 font-mono">Optional</span>
                                        </label>
                                        <div className="relative">
                                            <span className="absolute left-5 top-1/2 -translate-y-1/2 text-[#0F172A] dark:text-white text-sm font-bold">$</span>
                                            <input 
                                                type="number"
                                                placeholder="e.g. 50.00 (leave blank for donor's choice)"
                                                value={receiveAmount}
                                                onChange={(e) => setReceiveAmount(e.target.value)}
                                                className="w-full pl-9 pr-5 py-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm text-[#0F172A] dark:text-white outline-none focus:border-primary/50 transition-colors font-mono"
                                            />
                                        </div>
                                        
                                        {/* Fast Amount Presets */}
                                        <div className="flex flex-wrap gap-2 mt-3">
                                            {['10', '25', '50', '100', '250', '500'].map(val => (
                                                <button 
                                                    key={val}
                                                    onClick={() => setReceiveAmount(val)}
                                                    className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border transition-all ${
                                                        receiveAmount === val 
                                                        ? 'bg-primary/20 border-primary text-primary' 
                                                        : 'bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-[#0F172A] dark:text-white border-slate-200 dark:border-white/10'
                                                    }`}
                                                >
                                                    + ${val}
                                                </button>
                                            ))}
                                            {receiveAmount && (
                                                <button 
                                                    onClick={() => setReceiveAmount('')}
                                                    className="px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider text-red-500 bg-red-500/10 border border-red-500/20 hover:bg-red-500 hover:text-white transition-all"
                                                >
                                                    Clear
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Custom Note Description */}
                                    <div>
                                        <label className="block text-[10px] font-black text-[#0F172A] dark:text-slate-400 uppercase tracking-widest mb-2">LEDGER MEMO / REASON</label>
                                        <input 
                                            type="text"
                                            value={receiveDesc}
                                            onChange={(e) => setReceiveDesc(e.target.value)}
                                            placeholder="e.g. Office Dinner Split"
                                            className="w-full px-5 py-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm text-[#0F172A] dark:text-white outline-none focus:border-primary/50 transition-colors"
                                            required
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="p-4 bg-primary/5 border border-primary/20 rounded-2xl flex gap-3 mt-6">
                                <ShieldCheckIcon className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                                <p className="text-xs text-[#0F172A] dark:text-slate-300 leading-relaxed">
                                    This QR code encodes your identity hash and securely references ledger endpoints. No banking keys are exposed.
                                </p>
                            </div>
                        </div>

                        {/* Right Preview Card */}
                        <div className="lg:col-span-5 flex flex-col items-center justify-center p-2">
                            {receiveMode === 'branded-invoice' ? (
                                <>
                                    <BrandedQrInvoiceCard
                                        cardId="qr-share-card"
                                        qrValue={activeQRString}
                                        recipientName={userProfile.name}
                                        account={activeAccountForCard}
                                        amount={activeAmountForCard}
                                        memo={activeDescForCard}
                                        branding={invoiceBranding}
                                    />

                                    <p className="text-xs text-[#545657] dark:text-[#96B3CA] max-w-sm text-center font-semibold my-4">
                                        {invoiceBranding.attachBankSeal
                                            ? `Live preview includes First Pacific Bank branding and your attached Digital Bank Seal (${invoiceBranding.sealInscription}).`
                                            : 'Live preview with custom First Pacific Bank branding. Enable the Digital Bank Seal toggle to attach an official stamp.'}
                                    </p>

                                    <div className="w-full max-w-[400px] grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                        <button 
                                            onClick={triggerCopyKey}
                                            className="py-3.5 px-3 bg-[#F0F0F0] hover:bg-[#E6E6EE] border border-[#D8D8E2] dark:bg-[#252729] dark:border-[#545657] dark:hover:bg-[#1D1F21] text-[#252729] dark:text-[#F0F0F0] font-black text-[11px] uppercase tracking-wider rounded-2xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                        >
                                            <CopyIcon className="w-4 h-4" />
                                            <span>{generatorCopied ? "Copied!" : "Payload"}</span>
                                        </button>
                                        <button 
                                            onClick={handleDownloadQRCard}
                                            className="py-3.5 px-3 bg-[#96B3CA] hover:bg-[#82a3bd] text-[#252729] font-black text-[11px] uppercase tracking-wider rounded-2xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                                        >
                                            <Download className="w-4 h-4" />
                                            <span>Save PNG</span>
                                        </button>
                                        <button 
                                            id="download-branded-qr-invoice-pdf-btn"
                                            onClick={handleDownloadBrandedPdf}
                                            disabled={isExportingPdf}
                                            className="py-3.5 px-3 bg-[#252729] hover:bg-black text-[#F0F0F0] font-black text-[11px] uppercase tracking-wider rounded-2xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md disabled:opacity-60"
                                        >
                                            {isExportingPdf ? <SpinnerIcon className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4 text-[#96B3CA]" />}
                                            <span>Save PDF</span>
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <>
                                    {/* Capturable QR Share Card */}
                                    <div 
                                        id="qr-share-card" 
                                        className="relative p-6 bg-[#252729] border border-[#545657] rounded-[2.5rem] flex flex-col items-center space-y-6 w-full max-w-[340px] shadow-[0_20px_50px_rgba(37,39,41,0.35)] text-center overflow-hidden"
                                    >
                                        {/* Background glowing gradients */}
                                        <div className="absolute -top-10 -right-10 w-40 h-40 bg-[#96B3CA]/15 rounded-full blur-3xl pointer-events-none" />
                                        <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-[#CDD1F6]/10 rounded-full blur-3xl pointer-events-none" />
                                        
                                        {/* Card Header */}
                                        <div className="w-full border-b border-white/10 pb-4 flex items-center justify-between z-10">
                                            <div className="flex items-center gap-2">
                                                <div className="p-1.5 bg-[#96B3CA]/15 rounded-xl border border-[#96B3CA]/30">
                                                    <QrCodeIcon className="w-4 h-4 text-[#96B3CA]" />
                                                </div>
                                                <span className="text-[10px] font-black uppercase tracking-[0.15em] text-[#F0F0F0]">First Pacific Bank</span>
                                            </div>
                                            <span className="px-2 py-0.5 rounded-md text-[8px] font-mono font-black text-[#252729] bg-[#96B3CA] uppercase tracking-widest">
                                                SECURE DEPOSIT
                                            </span>
                                        </div>

                                        {/* User Details */}
                                        <div className="z-10">
                                            <h4 className="text-base font-black text-[#F0F0F0] leading-tight uppercase">{userProfile.name}</h4>
                                            <p className="text-[10px] text-[#96B3CA] font-semibold mt-1 uppercase tracking-widest">Instant Peer Clearing Node</p>
                                        </div>

                                        {/* QR Render Frame */}
                                        <div className="relative p-4 bg-white rounded-3xl max-w-[200px] aspect-square flex items-center justify-center shadow-lg border border-[#D8D8E2] z-10">
                                            <QRCodeSVG 
                                                value={activeQRString}
                                                size={160}
                                                level="H"
                                                includeMargin={false}
                                                fgColor="#252729"
                                            />
                                            {/* Overlay Logo */}
                                            <div className="absolute inset-0 m-auto w-10 h-10 bg-[#252729] border-2 border-white rounded-lg flex items-center justify-center shadow-md">
                                                <span className="text-[10px] font-black text-[#F0F0F0]">FPB</span>
                                            </div>
                                        </div>

                                        {/* Bank metadata routing & account details */}
                                        <div className="w-full bg-[#1D1F21] border border-white/10 rounded-2xl p-3 text-left space-y-1.5 z-10 font-mono text-[10px] tabular-nums">
                                            <div className="flex justify-between">
                                                <span className="text-[#96B3CA]">ROUTING</span>
                                                <span className="text-[#F0F0F0] font-bold">{activeAccountForCard.routingNumber || '021000021'}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-[#96B3CA]">ACCOUNT</span>
                                                <span className="text-[#F0F0F0] font-bold">{activeAccountForCard.accountNumber}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-[#96B3CA]">CLEARANCE</span>
                                                <span className="text-[#CDD1F6] font-bold">{activeAccountForCard.nickname || activeAccountForCard.type}</span>
                                            </div>
                                        </div>

                                        {activeAmountForCard && (
                                            <div className="w-full bg-[#1D1F21] border border-[#96B3CA]/30 rounded-2xl py-2 px-4 z-10">
                                                <span className="text-[9px] font-black text-[#96B3CA] uppercase tracking-widest">Amount Requested</span>
                                                <p className="text-lg font-black text-[#CDD1F6] font-mono mt-0.5 tabular-nums">
                                                    $ {parseFloat(activeAmountForCard).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                </p>
                                            </div>
                                        )}

                                        <div className="text-[8px] text-[#96B3CA] font-bold z-10 leading-relaxed uppercase tracking-wider">
                                            Scanned via Ledger QR Pay Scanner • Zero-Gas Settlement
                                        </div>
                                    </div>

                                    <p className="text-xs text-[#545657] dark:text-[#96B3CA] max-w-xs font-semibold text-center my-4">
                                        Dynamic card containing routing coordinates. Switch to Branded QR Invoice above to customize branding and attach a Digital Bank Seal.
                                    </p>

                                    <div className="w-full max-w-[340px] flex gap-3">
                                        <button 
                                            onClick={triggerCopyKey}
                                            className="flex-1 py-3.5 bg-[#F0F0F0] hover:bg-[#E6E6EE] border border-[#D8D8E2] active:scale-[0.98] text-[#252729] font-black text-xs uppercase tracking-wider rounded-2xl transition-all flex items-center justify-center gap-2 dark:bg-[#252729] dark:text-[#F0F0F0] dark:border-[#545657]"
                                        >
                                            <CopyIcon className="w-4 h-4" />
                                            <span>{generatorCopied ? "Copied!" : "Copy Payload"}</span>
                                        </button>
                                        <button 
                                            onClick={handleDownloadQRCard}
                                            className="flex-1 py-3.5 bg-[#252729] hover:bg-black shadow-lg active:scale-[0.98] text-[#F0F0F0] font-black text-xs uppercase tracking-wider rounded-2xl transition-all flex items-center justify-center gap-2"
                                        >
                                            <Download className="w-4 h-4 text-[#96B3CA]" />
                                            <span>Download Image</span>
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </motion.div>
                ) : (
                    // Workstation 2: P2P TRANSFER WORKFLOW (SEND FUNDS)
                    <motion.div 
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-8"
                    >
                        {clearanceStep === 'idle' && (
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                                
                                {/* Video Scanner Column */}
                                <div className="lg:col-span-6 bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-[2.5rem] p-8 flex flex-col justify-between shadow-xl min-h-[480px]">
                                    <div>
                                        <div className="flex items-center justify-between gap-4 mb-4">
                                            <h3 className="text-xl font-black text-[#0F172A] dark:text-white uppercase tracking-tight">Camera scan</h3>
                                            {isScanning && (
                                                <button 
                                                    onClick={() => setIsScanning(false)}
                                                    className="px-4 py-2 text-xs font-black text-red-500 bg-red-400 hover:bg-red-400 border border-red-500/20 rounded-xl transition-all"
                                                >
                                                    Shutdown Camera
                                                </button>
                                            )}
                                        </div>
                                        <p className="text-sm text-[#0F172A] dark:text-white mb-6">Initialize camera capture to lock onto a peer's dynamic ledger QR code.</p>
                                    </div>

                                    <div className="flex-1 flex flex-col items-center justify-center">
                                        {isScanning ? (
                                            <div className="w-full max-w-sm rounded-[2rem] overflow-hidden aspect-square border border-slate-300 dark:border-white/15 bg-slate-100 relative shadow-inner">
                                                <QrScanner 
                                                    hapticsEnabled={true}
                                                    onScan={handleQrScanComplete}
                                                    onClose={() => setIsScanning(false)}
                                                />
                                            </div>
                                        ) : (
                                            <div className="text-center p-8 border-2 border-dashed border-slate-200 dark:border-white/10 rounded-[2rem] bg-slate-50 dark:bg-slate-900 w-full max-w-md mx-auto relative group">
                                                <div className="p-4 bg-primary/10 rounded-full border border-primary/20 w-16 h-16 flex items-center justify-center mx-auto mb-4 group-hover:scale-105 transition-transform">
                                                    <QrCodeIcon className="w-8 h-8 text-primary" />
                                                </div>
                                                <h4 className="text-sm font-black text-[#1E293B] dark:text-slate-100 uppercase tracking-widest">Awaiting Video Link</h4>
                                                <p className="text-xs text-[#0F172A] dark:text-white mt-2 mb-6 max-w-xs mx-auto">
                                                    Camera requires permissions. Point lens at generated QR code to read parameters instantly.
                                                </p>
                                                <button 
                                                    onClick={() => setIsScanning(true)}
                                                    className="w-full md:w-auto px-8 py-4 bg-primary hover:bg-primary-hover text-slate-950 font-black text-xs uppercase tracking-widest rounded-2xl transition-all shadow-lg shadow-primary/10 hover:scale-[1.02]"
                                                >
                                                    Initialize Web Camera
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    <div className="text-center mt-4">
                                        <span className="text-[10px] text-[#0F172A] font-mono font-bold uppercase tracking-widest">
                                            W3C Camera API Integration
                                        </span>
                                    </div>
                                </div>

                                {/* Simulation & Fallback Control Column */}
                                <div className="lg:col-span-6 bg-slate-100 border border-slate-200 dark:border-white/10 rounded-[2.5rem] p-8 flex flex-col justify-between shadow-2xl">
                                    <div>
                                        <h3 className="text-xl font-black text-white uppercase tracking-tight mb-2">Verified Peer Hub</h3>
                                        <p className="text-sm text-[#0F172A] mb-6">Instantly clear payments to verified institutional peers, personal nodes, or merchants.</p>
                                    </div>

                                    {/* Presets list */}
                                    <div className="space-y-4">
                                        <span className="block text-[10px] font-black text-[#0F172A] uppercase tracking-widest">VERIFIED REGISTERED RECIPIENTS</span>
                                        <div className="grid grid-cols-1 gap-2.5">
                                            {VERIFIED_PEER_CODES.map((preset, idx) => (
                                                <button
                                                    key={idx}
                                                    onClick={() => handleInjectPreset(preset)}
                                                    className="w-full p-4 bg-white[0.02] hover:bg-white[0.05] border border-slate-200 dark:border-white/10 hover:border-slate-200 dark:border-white/10 rounded-2xl transition-all text-left flex items-center justify-between group active:scale-[0.99] dark:bg-slate-800"
                                                >
                                                    <div className="flex items-center gap-3.5">
                                                        <div className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${preset.color} flex items-center justify-center font-black text-slate-950 text-xs shadow-md shadow-black/20`}>
                                                            {preset.avatar}
                                                        </div>
                                                        <div>
                                                            <h4 className="text-xs font-black text-white uppercase tracking-tight">{preset.name}</h4>
                                                            <p className="text-[11px] text-[#0F172A] truncate max-w-[210px] font-bold mt-0.5">{preset.description}</p>
                                                        </div>
                                                    </div>
                                                    <div className="text-right flex items-center gap-2">
                                                        <span className="text-xs font-bold font-mono text-primary">${preset.amount.toFixed(2)}</span>
                                                        <ChevronRightIcon className="w-4 h-4 text-[#0F172A] group-hover:translate-x-0.5 transition-transform" />
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Simulated sandbox custom payload code injector */}
                                    <div className="border-t border-slate-200 dark:border-white/10 pt-6 mt-6">
                                        <span className="block text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest mb-3">CUSTOM INJECT SIMULATED AMNT SCAN</span>
                                        <form onSubmit={handleInjectCustom} className="flex gap-2.5">
                                            <div className="relative flex-1">
                                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300">$</span>
                                                <input 
                                                    type="number"
                                                    value={simulationTarget}
                                                    onChange={e => setSimulationTarget(e.target.value)}
                                                    placeholder="0.00"
                                                    className="w-full pl-8 pr-4 py-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500/50 font-mono"
                                                    required
                                                />
                                            </div>
                                            <button 
                                                type="submit"
                                                className="px-5 py-3.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all border border-slate-200 dark:border-white/10"
                                            >
                                                Inject scan
                                            </button>
                                        </form>
                                    </div>

                                    {/* Direct Payload string input paste */}
                                    <div className="border-t border-slate-200 dark:border-white/10 pt-5 mt-5">
                                        <details className="group">
                                            <summary className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest cursor-pointer hover:text-slate-950 dark:hover:text-white transition-colors flex items-center justify-between">
                                                <span>or manual payload string parser</span>
                                                <span className="font-mono text-[9px] group-open:rotate-90 transition-transform">▸</span>
                                            </summary>
                                            <div className="pt-3 space-y-2">
                                                <textarea 
                                                    value={rawPayloadInput}
                                                    onChange={e => setRawPayloadInput(e.target.value)}
                                                    placeholder='Paste P2P payload JSON string here...'
                                                    className="w-full p-3 h-20 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl text-[11px] font-mono text-slate-900 dark:text-white outline-none focus:border-emerald-500/50"
                                                />
                                                <button 
                                                    type="button"
                                                    onClick={() => handleQrScanComplete(rawPayloadInput)}
                                                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-sm"
                                                >
                                                    Parse String
                                                </button>
                                            </div>
                                        </details>
                                    </div>
                                </div>

                            </div>
                        )}

                        {/* Interactive Clear Checkout Form */}
                        {clearanceStep === 'input' && p2pPayload && (
                            <motion.div 
                                initial={{ opacity: 0, scale: 0.98 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="bg-white dark:bg-[#0b101d] border border-slate-200 dark:border-white/10 rounded-[2.5rem] p-8 shadow-2xl relative max-w-2xl mx-auto"
                            >
                                <button 
                                    onClick={() => { setClearanceStep('idle'); setP2PPayload(null); }}
                                    className="absolute right-6 top-6 p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-full text-slate-700 dark:text-slate-200 transition-colors"
                                >
                                    <XIcon className="w-5 h-5" />
                                </button>

                                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-200 dark:border-white/10">
                                    <div className="p-2 bg-emerald-500/15 rounded-xl border border-emerald-500/30">
                                        <QrCodeIcon className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">Direct Ledger Checkout</h3>
                                        <p className="text-[10px] text-teal-700 dark:text-teal-400 font-mono uppercase mt-0.5 tracking-wider">Settlement Node: FPB-CLEAR-P2P</p>
                                    </div>
                                </div>

                                <div className="space-y-6">
                                    {/* Payee detail summary card */}
                                    <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-white/10 space-y-4">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono font-bold uppercase tracking-widest">RECIPIENT PEER</span>
                                                    {p2pPayload.isPersonalPrimary && (
                                                        <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 flex items-center gap-1">
                                                            <Check className="w-3 h-3" />
                                                            Primary Verified
                                                        </span>
                                                    )}
                                                </div>
                                                <h4 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-tight mt-1">{p2pPayload.recipientName}</h4>
                                                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{p2pPayload.bankName} // {p2pPayload.accountNumber}</p>
                                            </div>
                                            <div className="text-right">
                                                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono font-bold uppercase tracking-widest block">SETTLEMENT AMOUNT</span>
                                                {p2pPayload.amount !== undefined ? (
                                                    <span className="text-xl font-black text-emerald-700 dark:text-emerald-400 font-mono tabular-nums block mt-1">${p2pPayload.amount.toFixed(2)}</span>
                                                ) : (
                                                    <div className="mt-2 text-right">
                                                        <span className="text-[10px] text-amber-700 dark:text-amber-300 bg-amber-500/15 border border-amber-500/25 px-2 py-1 rounded-lg uppercase font-bold tracking-wider">VARIABLE INBOUND</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        
                                        <div className="border-t border-slate-200 dark:border-white/10 pt-3.5 flex justify-between items-center text-xs">
                                            <span className="text-slate-600 dark:text-slate-400 font-bold">Clearance Memo:</span>
                                            <span className="text-slate-900 dark:text-white font-bold">{p2pPayload.description}</span>
                                        </div>

                                        {p2pPayload.amount === undefined && (
                                            <div className="border-t border-slate-200 dark:border-white/10 pt-4 space-y-2">
                                                <label className="block text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest">ENTER SETTLEMENT INT AMOUNT</label>
                                                <div className="relative">
                                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 dark:text-slate-400 font-mono text-xs">$</span>
                                                    <input 
                                                        type="number"
                                                        placeholder="0.00"
                                                        onChange={(e) => setP2PPayload({...p2pPayload, amount: parseFloat(e.target.value) || 0})}
                                                        className="w-full pl-8 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl text-sm text-slate-900 dark:text-white font-mono outline-none focus:border-emerald-500/50"
                                                        required
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Source funding selection */}
                                    <div>
                                        <label className="block text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest mb-2 flex justify-between">
                                            <span>DEBITING SOURCE ACCOUNT</span>
                                            <span className="text-slate-500 dark:text-slate-400 font-mono">Select Active Ledger</span>
                                        </label>
                                        <select 
                                            value={selectedDebtorAccount.id} 
                                            onChange={(e) => setSelectedDebtorAccount(internalAccounts.find(a => a.id === e.target.value) || internalAccounts[0])}
                                            className="w-full px-5 py-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500/50 transition-colors"
                                        >
                                            {internalAccounts.map(acc => (
                                                <option key={acc.id} value={acc.id}>
                                                    {acc.nickname || acc.type} (****{acc.accountNumber.slice(-4)}) — Cr: {acc.balance.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Network disclaimers */}
                                    <div className="p-4 bg-emerald-500/15 rounded-2xl border border-emerald-500/25 flex gap-3 text-xs leading-relaxed text-slate-900 dark:text-slate-100">
                                        <ShieldCheckIcon className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                                        <p>
                                            <strong>Zero-Gas P2P Clearing Route:</strong> This transfer settles immediately through First Pacific&apos;s cryptographic ledger clearing desks. Core fees: <strong>$0.00</strong>. Clearance window: <strong>&lt; 80ms</strong>.
                                        </p>
                                    </div>

                                    {/* Core Action Button */}
                                    <div className="pt-4 flex gap-4">
                                        <button 
                                            type="button"
                                            onClick={() => { setClearanceStep('idle'); setP2PPayload(null); }}
                                            className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-black text-xs uppercase tracking-widest rounded-2xl transition-all border border-slate-200 dark:border-white/15"
                                        >
                                            Abort Clearance
                                        </button>
                                        <button 
                                            type="button"
                                            onClick={handleClearTransfer}
                                            className="flex-1 py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-widest rounded-2xl transition-all shadow-lg flex items-center justify-center gap-2"
                                        >
                                            <FingerprintIcon className="w-4 h-4" />
                                            Authorize Settlement
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {/* Interactive Cryptographic processing handshake */}
                        {clearanceStep === 'processing' && (
                            <div className="bg-white dark:bg-[#0b101c] border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl max-w-xl mx-auto flex flex-col items-stretch justify-center space-y-5">
                                <CurrencyFlightTransferVisual
                                    senderName={selectedDebtorAccount?.nickname || selectedDebtorAccount?.type || 'Source Ledger'}
                                    senderMask={selectedDebtorAccount?.accountNumber ? `•••• ${selectedDebtorAccount.accountNumber.slice(-4)}` : undefined}
                                    senderCurrency="USD"
                                    receiverName={p2pPayload?.recipientName || 'Peer Recipient'}
                                    receiverBank={p2pPayload?.bankName}
                                    receiverMask={p2pPayload?.accountNumber ? `•••• ${p2pPayload.accountNumber.slice(-4)}` : undefined}
                                    receiverCurrency="USD"
                                    amount={p2pPayload?.amount || 0}
                                    rail="First Pacific Peer QR Rail"
                                    status="sending"
                                    variant="compact"
                                />

                                <div className="w-full text-left bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-white/10 p-4 rounded-xl max-h-[160px] overflow-y-auto custom-scrollbar font-mono text-[10px] space-y-1.5 whitespace-pre-wrap text-emerald-700 dark:text-emerald-400">
                                    {blockchainLogs.map((log, idx) => (
                                        <motion.div 
                                            key={idx}
                                            initial={{ opacity: 0, x: -5 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            className="text-emerald-700 dark:text-emerald-400 font-mono"
                                        >
                                            {log}
                                        </motion.div>
                                    ))}
                                    <div className="text-emerald-600 dark:text-emerald-300 font-mono">Clearing sync-buffer validation active...</div>
                                </div>
                            </div>
                        )}

                        {/* Direct Settlement Success State */}
                        {clearanceStep === 'success' && p2pPayload && (
                            <motion.div 
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="bg-white dark:bg-[#0b101d] border border-emerald-500/20 rounded-3xl p-6 sm:p-8 shadow-2xl max-w-xl mx-auto text-center space-y-5"
                            >
                                <div className="p-3 bg-emerald-500/15 border border-emerald-500/20 rounded-full inline-flex text-emerald-700 dark:text-emerald-300 mx-auto">
                                    <CheckCircleIcon className="w-10 h-10" />
                                </div>

                                <div className="space-y-1">
                                    <h3 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight font-serif">Clearance Settled</h3>
                                    <p className="text-xs text-emerald-700 dark:text-emerald-400 font-mono tracking-wider uppercase">Peer Ledger Entry Committed</p>
                                </div>

                                <div className="text-left">
                                    <CurrencyFlightTransferVisual
                                        senderName={selectedDebtorAccount?.nickname || selectedDebtorAccount?.type || 'Source Ledger'}
                                        senderMask={selectedDebtorAccount?.accountNumber ? `•••• ${selectedDebtorAccount.accountNumber.slice(-4)}` : undefined}
                                        senderCurrency="USD"
                                        receiverName={p2pPayload.recipientName || 'Peer Recipient'}
                                        receiverBank={p2pPayload.bankName}
                                        receiverMask={p2pPayload.accountNumber ? `•••• ${p2pPayload.accountNumber.slice(-4)}` : undefined}
                                        receiverCurrency="USD"
                                        amount={p2pPayload.amount || 0}
                                        rail="First Pacific Peer QR Rail"
                                        status="completed"
                                        variant="compact"
                                    />
                                </div>

                                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 space-y-2 text-xs">
                                    <div className="flex justify-between">
                                        <span className="text-slate-500 dark:text-slate-400">Ledger Hash:</span>
                                        <span className="text-slate-900 dark:text-white font-mono">0x{Math.random().toString(16).slice(2, 10)}...{Math.random().toString(16).slice(2, 6)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500 dark:text-slate-400">Debited From:</span>
                                        <span className="text-slate-900 dark:text-white">{selectedDebtorAccount.nickname || selectedDebtorAccount.type}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500 dark:text-slate-400">Credited To Peer:</span>
                                        <span className="text-slate-900 dark:text-white font-bold">{p2pPayload.recipientName}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500 dark:text-slate-400">Total Liquid Transfer:</span>
                                        <span className="text-emerald-700 dark:text-emerald-400 font-black font-mono tabular-nums">${(p2pPayload.amount || 0).toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500 dark:text-slate-400">Clearing Network Cost:</span>
                                        <span className="text-emerald-700 dark:text-emerald-400 font-bold font-mono">$0.00</span>
                                    </div>
                                </div>

                                {/* Save Recipient to Contacts Prompt Card */}
                                <QrContactPrompt
                                    payload={{
                                        recipientName: p2pPayload.recipientName,
                                        accountNumber: p2pPayload.accountNumber,
                                        bankName: p2pPayload.bankName,
                                        routingNumber: p2pPayload.routingNumber,
                                        email: p2pPayload.recipientEmail,
                                        amount: p2pPayload.amount,
                                        description: p2pPayload.description
                                    }}
                                    recipients={recipients}
                                    onSaveRecipient={onAddRecipient}
                                    onDeleteRecipient={onDeleteRecipient}
                                    autoSaveOnMount={true}
                                />

                                <div className="pt-4 flex gap-3">
                                    <button 
                                        type="button"
                                        onClick={() => { setClearanceStep('idle'); setP2PPayload(null); }}
                                        className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-black text-xs uppercase tracking-widest rounded-xl transition-all border border-slate-200 dark:border-white/10"
                                    >
                                        Scan Another
                                    </button>
                                    <button 
                                        type="button"
                                        onClick={() => navigate('/dashboard')}
                                        className="flex-1 py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-all"
                                    >
                                        Main Terminal
                                    </button>
                                </div>
                            </motion.div>
                        )}
                        <CelebrationConfetti active={clearanceStep === 'success'} />

                        {/* Interactive Settle Error State */}
                        {clearanceStep === 'error' && (
                            <motion.div 
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="bg-white dark:bg-[#0b101c] border border-red-500/20 rounded-[2.5rem] p-8 shadow-2xl max-w-lg mx-auto text-center space-y-6 animate-fade-in"
                            >
                                <div className="p-4 bg-red-500/15 border border-red-500/20 rounded-full inline-flex text-red-700 dark:text-red-300 mb-2">
                                    <XIcon className="w-10 h-10" />
                                </div>
                                
                                <div className="space-y-1">
                                    <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Clearance Refused / Held</h3>
                                    <p className="text-xs text-red-700 dark:text-red-400 font-mono tracking-widest uppercase">PROTOCOL SAFETY VIOLATION</p>
                                </div>

                                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed bg-red-500/5 border border-red-500/15 p-4 rounded-xl">
                                    {clearanceMessage || "The core settlement routing desk reported a double spend error, compliance block, or negative balance limit overflow check failure."}
                                </p>

                                <div className="pt-4 flex gap-3">
                                    <button 
                                        type="button"
                                        onClick={() => { setClearanceStep('idle'); setP2PPayload(null); }}
                                        className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-black text-xs uppercase tracking-widest rounded-xl transition-all border border-slate-200 dark:border-white/10"
                                    >
                                        Reload Terminal
                                    </button>
                                </div>
                            </motion.div>
                        )}

                    </motion.div>
                )}
            </div>

            {/* Explanatory Info Card segment */}
            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-[2.5rem] p-8 shadow-md">
                <div className="flex gap-4 items-start">
                    <div className="p-3 bg-primary/10 rounded-2xl border border-primary/20 text-primary shrink-0 mt-1">
                        <LockClosedIcon className="w-6 h-6" />
                    </div>
                    <div>
                        <h4 className="text-base font-black text-[#0F172A] dark:text-white uppercase tracking-tight">First Pacific Cryptographic Interledger Ledger</h4>
                        <p className="text-xs text-[#0F172A] dark:text-white mt-2 leading-relaxed">
                            Peer-to-peer transfers bypass standard Federal ACH clearings and wire queue latencies entirely. When you initiate or retrieve transactions through Quick QR barcodes, First Pacific instantly maps ledger sync references and balances the credit books. Both nodes maintain an immutable entry signature. High value transactions (&ge; $5,000) are audited under standard compliance rule vectors.
                        </p>
                    </div>
                </div>
            </div>

            {/* Generated QR Code Success Overlay */}
            <QrSuccessOverlay
                isOpen={showQrSuccessModal}
                type="generate"
                payload={{
                    recipientName: receiveMode === 'branded-invoice' ? (invoiceBranding.clientOrBillerName || userProfile.name) : userProfile.name,
                    accountNumber: receiveAccount.accountNumber,
                    bankName: `First Pacific Bank · ${invoiceBranding.divisionLabel}`,
                    amount: receiveAmount ? parseFloat(receiveAmount) : undefined,
                    description: receiveDesc || 'P2P Dynamic Liquidity Request',
                    routingNumber: receiveAccount.routingNumber || '021000021',
                    referenceId: invoiceBranding.invoiceNumber,
                }}
                onClose={() => setShowQrSuccessModal(false)}
                onDownloadReceipt={() => (receiveMode === 'branded-invoice' ? handleDownloadBrandedPdf() : handleDownloadQRCard())}
            />

            {/* Transfer Execution Success Overlay */}
            {p2pPayload && (
                <QrSuccessOverlay
                    isOpen={clearanceStep === 'success'}
                    type="scan"
                    payload={{
                        recipientName: p2pPayload.recipientName,
                        accountNumber: p2pPayload.accountNumber,
                        bankName: p2pPayload.bankName,
                        amount: p2pPayload.amount,
                        description: p2pPayload.description,
                        routingNumber: p2pPayload.routingNumber,
                        email: p2pPayload.recipientEmail,
                        referenceId: `FPB-QR-${Math.floor(100000000 + Math.random() * 900000000)}`
                    }}
                    recipients={recipients}
                    onSaveRecipient={onAddRecipient}
                    onDeleteRecipient={onDeleteRecipient}
                    onClose={() => setClearanceStep('idle')}
                    onDownloadReceipt={() => handleDownloadQRCard()}
                />
            )}

            {/* Floating 'Report Issue' Button for QR Scanner Interface */}
            <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleReportIssue()}
                className="fixed bottom-6 right-6 z-40 px-4.5 py-3.5 bg-slate-50 hover:bg-slate-50 border border-amber-500/40 hover:border-amber-400 text-amber-400 font-black text-xs uppercase tracking-wider rounded-2xl shadow-[0_8px_30px_rgba(245,158,11,0.25)]  flex items-center gap-2.5 transition-all group cursor-pointer dark:bg-slate-900"
                title="Report issue with QR scanning or payment"
            >
                <div className="p-1.5 bg-amber-500 rounded-xl group-hover:bg-amber-500 transition-colors">
                    <ExclamationCircleIcon className="w-4 h-4 text-amber-400" />
                </div>
                <span>Report Issue</span>
            </motion.button>

        </div>
    );
};
