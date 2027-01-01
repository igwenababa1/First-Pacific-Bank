import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import {
    Download,
    Share2,
    Check,
    Maximize2,
    Copy,
    ArrowUpRight,
    ArrowDownLeft,
    ShieldCheck,
    QrCode,
    Camera,
    X,
    ChevronRight,
    AlertCircle,
    FileText,
    Link2,
    CheckCircle2,
    Loader2,
    ClipboardPaste,
    Building2,
    Sparkles,
    Lock,
} from 'lucide-react';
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
import { BrandedQrCode, exportBrandedQrPng } from './qr/BrandedQrCode';
import {
    buildPaymentQrPayload,
    buildPayUrl,
    formatQrCurrency,
    getCurrencySymbol,
    parseBankingQr,
} from '../utils/bankingQrParser';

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
    recipientId: string;
    recipientName: string;
    recipientEmail?: string;
    accountNumber: string;
    routingNumber: string;
    swiftBic?: string;
    iban?: string;
    bankName: string;
    currency: string;
    amount?: number;
    description: string;
    formatLabel?: string;
    verificationBadge?: string;
    rail?: string;
    isInternal?: boolean;
}

const VERIFIED_PEER_CODES = [
    {
        name: 'Elena Vance',
        role: 'Personal Account',
        avatar: 'EV',
        amount: 60.0,
        currency: 'USD',
        description: 'Dinner split reimbursement',
        accountNumber: 'FPB-CHK-771120',
        routingNumber: '021000021',
        bankName: 'First Pacific Bank, N.A.',
        isPersonalPrimary: true,
    },
    {
        name: 'Sovereign Brews Co.',
        role: 'Merchant',
        avatar: 'SB',
        amount: 8.5,
        currency: 'USD',
        description: 'Espresso beans & pastry',
        accountNumber: 'FPB-MERCH-40012',
        routingNumber: '021000021',
        bankName: 'First Pacific Merchant Services',
        isPersonalPrimary: false,
    },
    {
        name: 'Alex Mercer',
        role: 'Verified Contact',
        avatar: 'AM',
        amount: 45.0,
        currency: 'USD',
        description: 'Shared utility & server bill',
        accountNumber: 'FPB-P2P-882211',
        routingNumber: '021000021',
        bankName: 'First Pacific Bank, N.A.',
        isPersonalPrimary: false,
    },
    {
        name: 'Esther Greenwood',
        role: 'Private Client',
        avatar: 'EG',
        amount: 320.0,
        currency: 'USD',
        description: 'Monthly studio retainer',
        accountNumber: 'FPB-P2P-990033',
        routingNumber: '021000021',
        bankName: 'First Pacific Private Banking',
        isPersonalPrimary: false,
    },
];

const SETTLEMENT_STEPS = [
    'Verifying recipient account',
    'Authorizing payment rail',
    'Confirming ledger settlement',
] as const;

export const QuickQRPay: React.FC<QuickQRPayProps> = ({
    accounts,
    createTransaction,
    userProfile,
    addNotification,
    onContactSupport,
    recipients = [],
    onAddRecipient,
    onDeleteRecipient,
}) => {
    const navigate = useNavigate();
    const toastTimerRef = useRef<number | null>(null);

    const internalAccounts = useMemo(
        () => accounts.filter((acc) => acc.type !== AccountType.EXTERNAL_LINKED),
        [accounts]
    );
    const hasAccounts = internalAccounts.length > 0;

    // Primary Tab
    const [activeTab, setActiveTab] = useState<'receive' | 'send'>('receive');

    // Primary Inbound Account
    const [primaryAccountId, setPrimaryAccountId] = useState<string>(() => {
        try {
            const saved = localStorage.getItem('fpb_primary_account_id');
            if (saved && accounts.some((a) => a.id === saved && a.type !== AccountType.EXTERNAL_LINKED)) {
                return saved;
            }
        } catch {
            // ignore storage errors
        }
        const checking = accounts.find(
            (a) =>
                a.type !== AccountType.EXTERNAL_LINKED &&
                (a.type === AccountType.CHECKING ||
                    (a.nickname && a.nickname.toLowerCase().includes('checking')))
        );
        return checking?.id || accounts.find((a) => a.type !== AccountType.EXTERNAL_LINKED)?.id || '';
    });

    const primaryAccount = useMemo<Account | null>(() => {
        if (!hasAccounts) return null;
        return (
            internalAccounts.find((a) => a.id === primaryAccountId) ||
            internalAccounts.find((a) => a.type === AccountType.CHECKING) ||
            internalAccounts[0] ||
            null
        );
    }, [internalAccounts, hasAccounts, primaryAccountId]);

    // Receive sub-mode
    const [receiveMode, setReceiveMode] = useState<'personal-primary' | 'custom' | 'branded-invoice'>('personal-primary');
    const [personalAmount, setPersonalAmount] = useState<string>('');
    const [personalMemo, setPersonalMemo] = useState<string>('');
    const [showStandMode, setShowStandMode] = useState(false);
    const [isChangingPrimary, setIsChangingPrimary] = useState(false);

    // Custom & Branded Invoice state
    const [receiveAccountId, setReceiveAccountId] = useState<string>(internalAccounts[0]?.id || '');
    const receiveAccount = useMemo<Account | null>(() => {
        if (!hasAccounts) return null;
        return internalAccounts.find((a) => a.id === receiveAccountId) || internalAccounts[0] || null;
    }, [internalAccounts, hasAccounts, receiveAccountId]);

    const [receiveAmount, setReceiveAmount] = useState<string>('');
    const [receiveDesc, setReceiveDesc] = useState<string>('Payment Request');
    const [invoiceBranding, setInvoiceBranding] = useState<QrInvoiceBrandingConfig>(() =>
        createDefaultBrandingConfig(userProfile?.name || 'First Pacific Account Holder')
    );

    // Export / copy feedback
    const [copiedState, setCopiedState] = useState<'none' | 'payload' | 'link'>('none');
    const [isExportingPng, setIsExportingPng] = useState(false);
    const [isExportingPdf, setIsExportingPdf] = useState(false);
    const [showGeneratePreviewModal, setShowGeneratePreviewModal] = useState(false);

    // Send / Scan state
    const [isScanning, setIsScanning] = useState(false);
    const [p2pPayload, setP2PPayload] = useState<P2PPayload | null>(null);
    const [selectedDebtorAccountId, setSelectedDebtorAccountId] = useState<string>(internalAccounts[0]?.id || '');
    const selectedDebtorAccount = useMemo<Account | null>(() => {
        if (!hasAccounts) return null;
        return internalAccounts.find((a) => a.id === selectedDebtorAccountId) || internalAccounts[0] || null;
    }, [internalAccounts, hasAccounts, selectedDebtorAccountId]);

    const [amountOverride, setAmountOverride] = useState<string>('');
    const [clearanceStep, setClearanceStep] = useState<'idle' | 'input' | 'processing' | 'success' | 'error'>('idle');
    const [settlementStageIdx, setSettlementStageIdx] = useState(0);
    const [clearanceMessage, setClearanceMessage] = useState<string>('');
    const [settledReference, setSettledReference] = useState<string>('');
    const [settledAmount, setSettledAmount] = useState<number>(0);

    // Manual string input
    const [rawPayloadInput, setRawPayloadInput] = useState('');
    const [toast, setToast] = useState<{ text: string; tone: 'neutral' | 'success' | 'error' } | null>(null);

    useEffect(() => {
        if (hasAccounts) {
            if (!receiveAccountId || !internalAccounts.some((a) => a.id === receiveAccountId)) {
                setReceiveAccountId(internalAccounts[0].id);
            }
            if (!selectedDebtorAccountId || !internalAccounts.some((a) => a.id === selectedDebtorAccountId)) {
                setSelectedDebtorAccountId(internalAccounts[0].id);
            }
            if (!primaryAccountId || !internalAccounts.some((a) => a.id === primaryAccountId)) {
                setPrimaryAccountId(internalAccounts[0].id);
            }
        }
    }, [internalAccounts, hasAccounts, receiveAccountId, selectedDebtorAccountId, primaryAccountId]);

    useEffect(() => {
        return () => {
            if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        };
    }, []);

    const showToast = (text: string, tone: 'neutral' | 'success' | 'error' = 'neutral') => {
        setToast({ text, tone });
        if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
    };

    const handleReportIssue = (extraContext?: string) => {
        const contextStr =
            extraContext ||
            (p2pPayload
                ? `QR Pay issue with ${p2pPayload.recipientName} (${p2pPayload.accountNumber || 'P2P'})`
                : 'QR Pay & Scanner Assistance');
        if (onContactSupport) {
            onContactSupport(contextStr);
        } else {
            navigate('/support');
        }
    };

    const handleSetPrimaryAccount = (accId: string) => {
        setPrimaryAccountId(accId);
        try {
            localStorage.setItem('fpb_primary_account_id', accId);
        } catch {
            // ignore storage errors
        }
        setIsChangingPrimary(false);
        const targetAcc = internalAccounts.find((a) => a.id === accId);
        showToast(`Primary deposit account set to ${targetAcc?.nickname || targetAcc?.type || 'Account'}`, 'success');
        addNotification(
            'info',
            'Primary QR Account Updated',
            `Your personal payment QR now deposits into ${targetAcc?.nickname || targetAcc?.type} (•••• ${targetAcc?.accountNumber.slice(-4)}).`
        );
    };

    // Build standardized FPB_P2P_V2 payloads
    const activeAccountForCard = receiveMode === 'personal-primary' ? primaryAccount : receiveAccount;
    const activeAmountStr = receiveMode === 'personal-primary' ? personalAmount : receiveAmount;
    const parsedActiveAmount = useMemo(() => {
        const n = parseFloat(activeAmountStr);
        return Number.isFinite(n) && n > 0 ? n : undefined;
    }, [activeAmountStr]);

    const activeDescForCard =
        receiveMode === 'personal-primary'
            ? personalMemo.trim() || `Direct deposit to ${userProfile.name}`
            : receiveDesc.trim() || 'Payment Request';

    const activeRecipientLabel =
        receiveMode === 'branded-invoice'
            ? invoiceBranding.clientOrBillerName || userProfile.name
            : userProfile.name;

    const activeQRString = useMemo(() => {
        if (!activeAccountForCard) return '';
        return buildPaymentQrPayload({
            recipientName: activeRecipientLabel,
            recipientEmail: userProfile.email || db.getCurrentUserEmail() || undefined,
            accountNumber: activeAccountForCard.accountNumber,
            routingNumber: activeAccountForCard.routingNumber || '021000021',
            bankName: 'First Pacific Bank, N.A.',
            currency: 'USD',
            amount: parsedActiveAmount,
            description: activeDescForCard,
            isPersonalPrimary: receiveMode === 'personal-primary',
            primaryAccountId: receiveMode === 'personal-primary' ? activeAccountForCard.id : undefined,
            invoiceNumber: receiveMode === 'branded-invoice' ? invoiceBranding.invoiceNumber : undefined,
            bankDivision: receiveMode === 'branded-invoice' ? invoiceBranding.divisionLabel : undefined,
            bankSealAttached: receiveMode === 'branded-invoice' ? invoiceBranding.attachBankSeal : undefined,
            sealInscription:
                receiveMode === 'branded-invoice' && invoiceBranding.attachBankSeal
                    ? invoiceBranding.sealInscription
                    : undefined,
        });
    }, [
        activeAccountForCard,
        activeRecipientLabel,
        userProfile.email,
        parsedActiveAmount,
        activeDescForCard,
        receiveMode,
        invoiceBranding,
    ]);

    const activePayLink = useMemo(() => {
        if (!activeQRString) return '';
        return buildPayUrl(activeQRString);
    }, [activeQRString]);

    const handleCopyPayload = async () => {
        if (!activeQRString) {
            showToast('Open an account first to generate a QR payload.', 'error');
            return;
        }
        try {
            await navigator.clipboard.writeText(activeQRString);
            setCopiedState('payload');
            showToast('Payment QR payload copied', 'success');
            window.setTimeout(() => setCopiedState('none'), 2200);
        } catch {
            showToast('Unable to access clipboard.', 'error');
        }
    };

    const handleCopyPayLink = async () => {
        if (!activePayLink) {
            showToast('Open an account first to generate a payment link.', 'error');
            return;
        }
        try {
            await navigator.clipboard.writeText(activePayLink);
            setCopiedState('link');
            showToast('Decodable payment link copied', 'success');
            window.setTimeout(() => setCopiedState('none'), 2200);
        } catch {
            showToast('Unable to access clipboard.', 'error');
        }
    };

    const handleNativeShare = async () => {
        if (!activePayLink) return;
        const shareTitle = `Pay ${activeRecipientLabel} — First Pacific Bank`;
        const shareText = parsedActiveAmount
            ? `Pay ${formatQrCurrency(parsedActiveAmount, 'USD')} to ${activeRecipientLabel}: ${activeDescForCard}`
            : `Send a payment to ${activeRecipientLabel} via First Pacific Bank.`;

        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
            try {
                await navigator.share({ title: shareTitle, text: shareText, url: activePayLink });
                return;
            } catch (err: any) {
                if (err?.name === 'AbortError') return;
            }
        }
        await handleCopyPayLink();
    };

    const handleDownloadQRCard = async () => {
        if (!activeAccountForCard || !activeQRString) {
            showToast('No active account available to export.', 'error');
            return;
        }
        setIsExportingPng(true);
        try {
            if (receiveMode === 'branded-invoice') {
                await exportBrandedQrInvoicePng(
                    'qr-share-card',
                    `${invoiceBranding.invoiceNumber}_FirstPacificBank.png`,
                    invoiceBranding.theme
                );
                showToast('Branded QR invoice PNG downloaded', 'success');
                return;
            }
            const safeName = (userProfile.name || 'Account').replace(/[^a-zA-Z0-9]+/g, '_');
            await exportBrandedQrPng({
                qrPayload: activeQRString,
                recipientName: activeRecipientLabel,
                accountNumber: activeAccountForCard.accountNumber,
                routingNumber: activeAccountForCard.routingNumber || '021000021',
                bankName: 'First Pacific Bank, N.A.',
                amount: parsedActiveAmount,
                currency: 'USD',
                memo: activeDescForCard,
                filename:
                    receiveMode === 'personal-primary'
                        ? `FPB_Personal_QR_${safeName}.png`
                        : `FPB_Request_QR_${safeName}.png`,
            });
            showToast('High-resolution QR card saved as PNG', 'success');
        } catch (err) {
            console.error('Failed to export QR PNG:', err);
            showToast('Unable to export PNG card. Please try again.', 'error');
        } finally {
            setIsExportingPng(false);
        }
    };

    const handleDownloadBrandedPdf = async () => {
        if (!activeAccountForCard || !activeQRString) {
            showToast('No active account available to export.', 'error');
            return;
        }
        try {
            setIsExportingPdf(true);
            await exportBrandedQrInvoicePdf({
                qrPayload: activeQRString,
                recipientName: userProfile.name,
                account: activeAccountForCard,
                amount: activeAmountStr,
                memo: activeDescForCard,
                branding: invoiceBranding,
            });
            showToast('Certified QR invoice PDF downloaded', 'success');
        } catch (err) {
            console.error('Failed to export branded QR invoice PDF:', err);
            showToast('Unable to generate PDF invoice. Please try again.', 'error');
        } finally {
            setIsExportingPdf(false);
        }
    };

    // Universal banking QR parser (EPC/SEPA, /pay?req=, JSON, payment URIs, delimited, IBAN)
    const handleQrScanComplete = (scannedData: string) => {
        const trimmed = (scannedData || '').trim();
        if (!trimmed) {
            showToast('Scanned code was empty.', 'error');
            return;
        }

        const parsed = parseBankingQr(trimmed);
        if (!parsed.isValid || !parsed.accountNumber) {
            showToast('Unrecognized payment QR code format. Try a banking QR or link.', 'error');
            return;
        }

        const payload: P2PPayload = {
            type: 'p2p',
            recipientId: `peer_${parsed.accountNumber.replace(/[^a-zA-Z0-9]/g, '').slice(-8)}`,
            recipientName: parsed.recipientName || 'Verified Beneficiary',
            recipientEmail: parsed.recipientEmail,
            accountNumber: parsed.accountNumber,
            routingNumber: parsed.routingNumber || '021000021',
            swiftBic: parsed.swiftBic,
            iban: parsed.iban,
            bankName: parsed.bankName || 'First Pacific Bank, N.A.',
            currency: parsed.currency || 'USD',
            amount: parsed.amount,
            description: parsed.purpose || 'Direct QR payment',
            formatLabel: parsed.formatLabel,
            verificationBadge: parsed.verificationBadge,
            rail: parsed.rail,
            isInternal: parsed.isInternal,
        };

        setP2PPayload(payload);
        setAmountOverride(parsed.amount && parsed.amount > 0 ? parsed.amount.toFixed(2) : '');
        setIsScanning(false);
        setClearanceStep('input');
        showToast(`Verified ${parsed.recipientName} (${parsed.formatLabel})`, 'success');
    };

    const handleInjectPreset = (preset: (typeof VERIFIED_PEER_CODES)[number]) => {
        const payload: P2PPayload = {
            type: 'p2p',
            isPersonalPrimary: preset.isPersonalPrimary,
            recipientId: `peer_${preset.avatar}`,
            recipientName: preset.name,
            accountNumber: preset.accountNumber,
            routingNumber: preset.routingNumber,
            bankName: preset.bankName,
            currency: preset.currency,
            amount: preset.amount,
            description: preset.description,
            formatLabel: 'First Pacific P2P',
            verificationBadge: 'Verified Directory Account',
            rail: 'FedWire',
            isInternal: true,
        };
        setP2PPayload(payload);
        setAmountOverride(preset.amount.toFixed(2));
        setIsScanning(false);
        setClearanceStep('input');
    };

    const handlePasteFromClipboard = async () => {
        try {
            const text = await navigator.clipboard.readText();
            if (!text.trim()) {
                showToast('Clipboard is empty.', 'neutral');
                return;
            }
            setRawPayloadInput(text.trim());
            handleQrScanComplete(text.trim());
        } catch {
            showToast('Clipboard permission denied. Paste manually below.', 'error');
        }
    };

    const handleClearTransfer = async () => {
        if (!p2pPayload) return;

        if (!selectedDebtorAccount) {
            setClearanceMessage('You need an active checking or savings account before sending a QR payment.');
            setClearanceStep('error');
            return;
        }

        const sendAmt = parseFloat(amountOverride);
        if (!Number.isFinite(sendAmt) || sendAmt <= 0) {
            showToast('Enter a valid payment amount greater than $0.00.', 'error');
            return;
        }

        if (selectedDebtorAccount.balance < sendAmt) {
            setClearanceMessage(
                `Insufficient funds in ${selectedDebtorAccount.nickname || selectedDebtorAccount.type}. Available balance is ${formatQrCurrency(selectedDebtorAccount.balance, 'USD')}.`
            );
            setClearanceStep('error');
            return;
        }

        setClearanceStep('processing');
        setSettlementStageIdx(0);

        const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

        try {
            await wait(320);
            setSettlementStageIdx(1);
            await wait(340);

            const paymentTx = {
                accountId: selectedDebtorAccount.id,
                recipient: {
                    fullName: p2pPayload.recipientName,
                    accountNumber: p2pPayload.accountNumber,
                    routingNumber: p2pPayload.routingNumber,
                    bankName: p2pPayload.bankName,
                    email: p2pPayload.recipientEmail,
                },
                sendAmount: sendAmt,
                receiveAmount: sendAmt,
                fee: 0,
                exchangeRate: 1,
                estimatedArrival: new Date(),
                description: `QR Pay · ${p2pPayload.description}`,
                category: 'Transfer',
            };

            const result = await createTransaction(paymentTx);
            if (!result) {
                throw new Error('The transfer could not be completed. Please review your account status and try again.');
            }

            setSettlementStageIdx(2);
            await wait(240);

            const refId = result.id || `FPB-QR-${Date.now().toString().slice(-8)}`;
            setSettledReference(refId);
            setSettledAmount(sendAmt);

            // Auto-save recipient to contacts if missing
            try {
                const ownerEmail = userProfile.email || db.getCurrentUserEmail() || '';
                const existing = recipients.find(
                    (r) =>
                        (r.accountNumber && r.accountNumber === p2pPayload.accountNumber) ||
                        (r.realDetails?.accountNumber && r.realDetails.accountNumber === p2pPayload.accountNumber) ||
                        r.fullName?.toLowerCase().trim() === p2pPayload.recipientName.toLowerCase().trim()
                );
                if (!existing && ownerEmail) {
                    const newRec: Recipient = {
                        id: `rec_qr_${Date.now()}`,
                        userId: ownerEmail,
                        fullName: p2pPayload.recipientName,
                        bankName: p2pPayload.bankName || 'First Pacific Bank, N.A.',
                        accountNumber: p2pPayload.accountNumber,
                        country: { code: 'US', name: 'United States', currency: p2pPayload.currency || 'USD', symbol: getCurrencySymbol(p2pPayload.currency) },
                        realDetails: {
                            accountNumber: p2pPayload.accountNumber,
                            routingNumber: p2pPayload.routingNumber || '021000021',
                            swiftBic: p2pPayload.swiftBic || 'FPACUS33XXX',
                            iban: p2pPayload.iban,
                        },
                        recipientType: 'bank',
                        category: 'Business',
                        trustScore: 99,
                        lastPaymentDate: new Date(),
                        email: p2pPayload.recipientEmail,
                    };
                    await db.saveRecipient(newRec);
                    if (onAddRecipient) onAddRecipient(newRec);
                } else if (existing) {
                    await db.updateRecipient(existing.id, { lastPaymentDate: new Date() });
                }
            } catch (recErr) {
                console.warn('[QuickQRPay] Recipient save note:', recErr);
            }

            setClearanceStep('success');
            triggerTransferSuccessHaptic(85);
            addNotification(
                'transfer' as any,
                'QR Payment Sent',
                `${formatQrCurrency(sendAmt, p2pPayload.currency)} sent to ${p2pPayload.recipientName}.`,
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
                        minute: '2-digit',
                    }),
                    transactionId: refId,
                }
            );
        } catch (err: any) {
            console.error('QR settlement error:', err);
            setClearanceMessage(
                err?.message || 'Unable to complete this QR payment. Please check your balance and try again.'
            );
            setClearanceStep('error');
        }
    };

    const resetScanner = () => {
        setClearanceStep('idle');
        setP2PPayload(null);
        setAmountOverride('');
        setClearanceMessage('');
        setSettlementStageIdx(0);
    };

    return (
        <div className="max-w-5xl mx-auto space-y-6 pb-20 animate-fade-in">
            {/* Minimal Institutional Header */}
            <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-5">
                <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-slate-900 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                        <QrCode className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-2xl sm:text-[26px] font-semibold text-slate-900 dark:text-white tracking-tight">
                            QR Payments
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            Scan to pay instantly, receive funds directly, or issue printable payment invoices.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => handleReportIssue()}
                        className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                        <AlertCircle className="w-3.5 h-3.5 text-slate-400" />
                        <span>Help</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/history')}
                        className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                        History
                    </button>
                </div>
            </header>

            {/* Primary Receive / Send Segmented Control */}
            <div className="inline-flex p-1 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-white/10">
                <button
                    type="button"
                    onClick={() => setActiveTab('receive')}
                    className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all flex items-center gap-2 cursor-pointer ${
                        activeTab === 'receive'
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200/80 dark:ring-white/10'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                >
                    <ArrowDownLeft className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Receive</span>
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('send')}
                    className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all flex items-center gap-2 cursor-pointer ${
                        activeTab === 'send'
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200/80 dark:ring-white/10'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                >
                    <ArrowUpRight className="w-4 h-4 text-slate-700 dark:text-slate-300" />
                    <span>Scan &amp; Pay</span>
                </button>
            </div>

            {/* Subtle Toast */}
            <AnimatePresence>
                {toast && (
                    <motion.div
                        initial={{ opacity: 0, y: 16, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 12, scale: 0.98 }}
                        className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[120] px-4 py-2.5 rounded-full text-xs font-medium shadow-lg border flex items-center gap-2 ${
                            toast.tone === 'error'
                                ? 'bg-red-600 text-white border-red-500'
                                : toast.tone === 'success'
                                ? 'bg-slate-900 dark:bg-emerald-600 text-white border-slate-800 dark:border-emerald-500'
                                : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-white/10'
                        }`}
                    >
                        {toast.tone === 'success' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 dark:text-white" />}
                        {toast.tone === 'error' && <AlertCircle className="w-3.5 h-3.5 text-white" />}
                        <span>{toast.text}</span>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* RECEIVE TAB */}
            {activeTab === 'receive' && (
                <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
                >
                    {/* Left Configuration Panel */}
                    <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 space-y-5 shadow-xs">
                        {/* Sub-mode switcher */}
                        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-950/60 border border-slate-200/70 dark:border-white/10 rounded-xl">
                            {(
                                [
                                    { id: 'personal-primary', label: 'Personal QR' },
                                    { id: 'custom', label: 'Request' },
                                    { id: 'branded-invoice', label: 'Invoice PDF' },
                                ] as const
                            ).map((mode) => (
                                <button
                                    key={mode.id}
                                    id={`qr-mode-${mode.id}-btn`}
                                    type="button"
                                    onClick={() => setReceiveMode(mode.id)}
                                    className={`py-2 px-3 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                                        receiveMode === mode.id
                                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs ring-1 ring-slate-200/80 dark:ring-white/10'
                                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    {mode.label}
                                </button>
                            ))}
                        </div>

                        {!hasAccounts ? (
                            <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-white/10 text-center space-y-2">
                                <Building2 className="w-7 h-7 text-slate-400 mx-auto" />
                                <p className="text-sm font-medium text-slate-900 dark:text-white">No receiving account yet</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                                    Once your checking or savings account is opened, your personal payment QR will appear here automatically.
                                </p>
                            </div>
                        ) : receiveMode === 'branded-invoice' ? (
                            <QrInvoiceCustomizerControls
                                branding={invoiceBranding}
                                onChange={setInvoiceBranding}
                                accounts={internalAccounts}
                                selectedAccountId={receiveAccount?.id || ''}
                                onSelectAccount={(accId) => setReceiveAccountId(accId)}
                                amount={receiveAmount}
                                onAmountChange={setReceiveAmount}
                                memo={receiveDesc}
                                onMemoChange={setReceiveDesc}
                            />
                        ) : receiveMode === 'personal-primary' ? (
                            <div className="space-y-4">
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Deposit account
                                        </label>
                                        {internalAccounts.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() => setIsChangingPrimary((v) => !v)}
                                                className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                                            >
                                                {isChangingPrimary ? 'Done' : 'Change'}
                                            </button>
                                        )}
                                    </div>

                                    {!isChangingPrimary ? (
                                        <div className="px-4 py-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-white/10 flex items-center justify-between">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                                    <Building2 className="w-4 h-4" />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                                        {primaryAccount?.nickname || primaryAccount?.type}
                                                    </p>
                                                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                                                        •••• {primaryAccount?.accountNumber?.slice(-4)} ·{' '}
                                                        {formatQrCurrency(primaryAccount?.balance || 0, 'USD')}
                                                    </p>
                                                </div>
                                            </div>
                                            <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium border border-emerald-200/70 dark:border-emerald-500/20">
                                                Primary
                                            </span>
                                        </div>
                                    ) : (
                                        <div className="space-y-1.5 p-2 rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-white/10">
                                            {internalAccounts.map((acc) => (
                                                <button
                                                    key={acc.id}
                                                    type="button"
                                                    onClick={() => handleSetPrimaryAccount(acc.id)}
                                                    className="w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-white dark:hover:bg-slate-800 transition-colors flex items-center justify-between cursor-pointer"
                                                >
                                                    <div>
                                                        <p className="text-sm font-medium text-slate-900 dark:text-white">
                                                            {acc.nickname || acc.type}
                                                        </p>
                                                        <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                                                            •••• {acc.accountNumber.slice(-4)} · {formatQrCurrency(acc.balance, 'USD')}
                                                        </p>
                                                    </div>
                                                    {acc.id === primaryAccount?.id && (
                                                        <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                                    )}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                            Amount <span className="text-slate-400 font-normal">(optional)</span>
                                        </label>
                                        <div className="relative">
                                            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-medium">$</span>
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                placeholder="Any amount"
                                                value={personalAmount}
                                                onChange={(e) => setPersonalAmount(e.target.value)}
                                                className="w-full pl-8 pr-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white font-mono tabular-nums outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                            Note <span className="text-slate-400 font-normal">(optional)</span>
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Lunch split"
                                            value={personalMemo}
                                            onChange={(e) => setPersonalMemo(e.target.value)}
                                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                                        />
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-2 pt-1">
                                    <button
                                        type="button"
                                        onClick={handleCopyPayLink}
                                        className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
                                    >
                                        {copiedState === 'link' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Link2 className="w-3.5 h-3.5" />}
                                        <span>{copiedState === 'link' ? 'Link copied' : 'Copy link'}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleNativeShare}
                                        className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
                                    >
                                        <Share2 className="w-3.5 h-3.5" />
                                        <span>Share</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowStandMode(true)}
                                        className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
                                    >
                                        <Maximize2 className="w-3.5 h-3.5" />
                                        <span>Fullscreen</span>
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                        Receiving account
                                    </label>
                                    <select
                                        value={receiveAccount?.id || ''}
                                        onChange={(e) => setReceiveAccountId(e.target.value)}
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                                    >
                                        {internalAccounts.map((acc) => (
                                            <option key={acc.id} value={acc.id}>
                                                {acc.nickname || acc.type} (•••• {acc.accountNumber.slice(-4)}) —{' '}
                                                {formatQrCurrency(acc.balance, 'USD')}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                        Requested amount (USD) <span className="text-slate-400 font-normal">(optional)</span>
                                    </label>
                                    <div className="relative">
                                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-medium">$</span>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            placeholder="0.00"
                                            value={receiveAmount}
                                            onChange={(e) => setReceiveAmount(e.target.value)}
                                            className="w-full pl-8 pr-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white font-mono tabular-nums outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                                        />
                                    </div>
                                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                                        {['10', '25', '50', '100', '250', '500'].map((val) => (
                                            <button
                                                key={val}
                                                type="button"
                                                onClick={() => setReceiveAmount(val)}
                                                className={`px-3 py-1.5 rounded-lg text-xs font-medium font-mono tabular-nums border transition-colors cursor-pointer ${
                                                    receiveAmount === val
                                                        ? 'bg-slate-900 dark:bg-emerald-600 text-white border-slate-900 dark:border-emerald-600'
                                                        : 'bg-white dark:bg-slate-950/50 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-slate-800'
                                                }`}
                                            >
                                                ${val}
                                            </button>
                                        ))}
                                        {receiveAmount && (
                                            <button
                                                type="button"
                                                onClick={() => setReceiveAmount('')}
                                                className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-red-600 transition-colors cursor-pointer"
                                            >
                                                Clear
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                        Memo / Reference
                                    </label>
                                    <input
                                        type="text"
                                        value={receiveDesc}
                                        onChange={(e) => setReceiveDesc(e.target.value)}
                                        placeholder="e.g. Consulting invoice #1042"
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                                    />
                                </div>
                            </div>
                        )}

                        <div className="flex items-start gap-2.5 pt-3 border-t border-slate-100 dark:border-white/10 text-xs text-slate-500 dark:text-slate-400">
                            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            <span>
                                Encodes standard routing details in a high-error-correction QR code. No passwords, card numbers, or private keys are shared.
                            </span>
                        </div>
                    </div>

                    {/* Right Live QR Card Preview */}
                    <div className="lg:col-span-5 flex flex-col items-center">
                        {receiveMode === 'branded-invoice' && activeAccountForCard ? (
                            <div className="w-full flex flex-col items-center space-y-4">
                                <BrandedQrInvoiceCard
                                    cardId="qr-share-card"
                                    qrValue={activeQRString}
                                    recipientName={userProfile.name}
                                    account={activeAccountForCard}
                                    amount={activeAmountStr}
                                    memo={activeDescForCard}
                                    branding={invoiceBranding}
                                />

                                <div className="w-full max-w-[400px] grid grid-cols-3 gap-2">
                                    <button
                                        type="button"
                                        onClick={handleCopyPayload}
                                        className="py-2.5 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
                                    >
                                        {copiedState === 'payload' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                        <span>{copiedState === 'payload' ? 'Copied' : 'Payload'}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleDownloadQRCard}
                                        disabled={isExportingPng}
                                        className="py-2.5 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                                    >
                                        {isExportingPng ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                                        <span>PNG</span>
                                    </button>
                                    <button
                                        id="download-branded-qr-invoice-pdf-btn"
                                        type="button"
                                        onClick={handleDownloadBrandedPdf}
                                        disabled={isExportingPdf}
                                        className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                                    >
                                        {isExportingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
                                        <span>PDF</span>
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="w-full max-w-[360px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 shadow-sm flex flex-col items-center text-center space-y-4">
                                <div className="w-full flex items-center justify-between text-xs">
                                    <span className="font-semibold text-slate-900 dark:text-white tracking-tight">
                                        First Pacific Bank
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-medium">
                                        {receiveMode === 'personal-primary' ? 'Personal' : 'Request'}
                                    </span>
                                </div>

                                <div>
                                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                                        {activeRecipientLabel}
                                    </h3>
                                    {parsedActiveAmount ? (
                                        <p className="text-xl font-semibold font-mono text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
                                            {formatQrCurrency(parsedActiveAmount, 'USD')}
                                        </p>
                                    ) : (
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                            Sender enters amount when scanning
                                        </p>
                                    )}
                                </div>

                                {/* Strict #FFFFFF quiet-zone frame in both light and dark modes */}
                                {activeAccountForCard ? (
                                    <BrandedQrCode
                                        value={activeQRString}
                                        size={196}
                                        showEmblem={true}
                                        showFooter={true}
                                        footerLabel="Scan to pay · Verified"
                                        onClick={() => setShowStandMode(true)}
                                        title="Click to open fullscreen counter mode"
                                    />
                                ) : (
                                    <div className="w-[228px] h-[228px] rounded-3xl bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-200 dark:border-white/10 flex flex-col items-center justify-center gap-2 text-slate-400">
                                        <QrCode className="w-8 h-8" />
                                        <span className="text-xs">No active account</span>
                                    </div>
                                )}

                                {activeAccountForCard && (
                                    <div className="w-full rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-white/10 px-4 py-3 text-xs space-y-1.5">
                                        <div className="flex justify-between">
                                            <span className="text-slate-500 dark:text-slate-400">Account</span>
                                            <span className="font-mono font-medium text-slate-900 dark:text-white tabular-nums">
                                                •••• {activeAccountForCard.accountNumber.slice(-4)}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-slate-500 dark:text-slate-400">Routing</span>
                                            <span className="font-mono font-medium text-slate-900 dark:text-white tabular-nums">
                                                {activeAccountForCard.routingNumber || '021000021'}
                                            </span>
                                        </div>
                                        {activeDescForCard && (
                                            <div className="flex justify-between gap-4">
                                                <span className="text-slate-500 dark:text-slate-400 shrink-0">Memo</span>
                                                <span className="text-slate-800 dark:text-slate-200 truncate">
                                                    {activeDescForCard}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div className="w-full grid grid-cols-2 gap-2 pt-1">
                                    <button
                                        type="button"
                                        onClick={handleCopyPayload}
                                        disabled={!activeAccountForCard}
                                        className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                                    >
                                        {copiedState === 'payload' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                        <span>{copiedState === 'payload' ? 'Copied' : 'Copy data'}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleDownloadQRCard}
                                        disabled={!activeAccountForCard || isExportingPng}
                                        className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                                    >
                                        {isExportingPng ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                                        <span>Save PNG</span>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </motion.div>
            )}

            {/* SEND / SCAN TAB */}
            {activeTab === 'send' && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                    {clearanceStep === 'idle' && (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                            {/* Optical Scanner Card */}
                            <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 space-y-5 shadow-xs">
                                <div className="flex items-center justify-between gap-3">
                                    <div>
                                        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                                            Scan payment QR
                                        </h2>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                            Supports First Pacific, EPC/SEPA, IBAN, and payment links.
                                        </p>
                                    </div>
                                    {isScanning && (
                                        <button
                                            type="button"
                                            onClick={() => setIsScanning(false)}
                                            className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                                        >
                                            Close
                                        </button>
                                    )}
                                </div>

                                {isScanning ? (
                                    <div className="w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 bg-slate-950 aspect-[4/5] max-h-[440px] relative">
                                        <QrScanner
                                            hapticsEnabled={true}
                                            onScan={handleQrScanComplete}
                                            onClose={() => setIsScanning(false)}
                                            onContactSupport={handleReportIssue}
                                        />
                                    </div>
                                ) : (
                                    <div className="rounded-2xl border border-dashed border-slate-200 dark:border-white/15 bg-slate-50/70 dark:bg-slate-950/40 p-8 text-center space-y-4">
                                        <div className="w-14 h-14 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 flex items-center justify-center mx-auto shadow-xs">
                                            <Camera className="w-6 h-6 text-slate-700 dark:text-slate-200" />
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-sm font-medium text-slate-900 dark:text-white">
                                                Camera ready to scan
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                                                Open the optical scanner to scan with your camera, upload an image, or paste a payment code.
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                                            <button
                                                type="button"
                                                onClick={() => setIsScanning(true)}
                                                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-medium transition-colors flex items-center gap-2 cursor-pointer"
                                            >
                                                <Camera className="w-4 h-4" />
                                                <span>Open scanner</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handlePasteFromClipboard}
                                                className="px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
                                            >
                                                <ClipboardPaste className="w-4 h-4" />
                                                <span>Paste code</span>
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Manual code parser */}
                                <details className="group border-t border-slate-100 dark:border-white/10 pt-4">
                                    <summary className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer flex items-center justify-between list-none">
                                        <span>Enter payment link or payload manually</span>
                                        <ChevronRight className="w-4 h-4 transition-transform group-open:rotate-90" />
                                    </summary>
                                    <div className="pt-3 space-y-2.5">
                                        <textarea
                                            value={rawPayloadInput}
                                            onChange={(e) => setRawPayloadInput(e.target.value)}
                                            rows={3}
                                            placeholder="Paste a /pay?req= link, JSON payload, EPC/SEPA string, or IBAN..."
                                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-white/10 text-xs font-mono text-slate-900 dark:text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 resize-none"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => handleQrScanComplete(rawPayloadInput)}
                                            disabled={!rawPayloadInput.trim()}
                                            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-medium transition-colors disabled:opacity-40 cursor-pointer"
                                        >
                                            Parse &amp; continue
                                        </button>
                                    </div>
                                </details>
                            </div>

                            {/* Verified Quick Pay Directory */}
                            <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xs">
                                <div>
                                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                                        Verified directory
                                    </h2>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                        Quick-select a verified contact or merchant to preview QR settlement.
                                    </p>
                                </div>

                                <div className="divide-y divide-slate-100 dark:divide-white/10 border border-slate-200/80 dark:border-white/10 rounded-2xl overflow-hidden">
                                    {VERIFIED_PEER_CODES.map((preset) => (
                                        <button
                                            key={preset.accountNumber}
                                            type="button"
                                            onClick={() => handleInjectPreset(preset)}
                                            className="w-full px-4 py-3.5 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors flex items-center justify-between gap-3 text-left cursor-pointer"
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center justify-center shrink-0">
                                                    {preset.avatar}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                                        {preset.name}
                                                    </p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                                        {preset.role} · {preset.description}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <span className="text-xs font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                                                    {formatQrCurrency(preset.amount, preset.currency)}
                                                </span>
                                                <ChevronRight className="w-4 h-4 text-slate-400" />
                                            </div>
                                        </button>
                                    ))}
                                </div>

                                <div className="flex items-center gap-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
                                    <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                    <span>All QR transfers are protected by duplicate-payment verification for 60 minutes.</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* REVIEW & CONFIRM PAYMENT */}
                    {clearanceStep === 'input' && p2pPayload && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="max-w-xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-7 shadow-sm space-y-5"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium border border-emerald-200/70 dark:border-emerald-500/20 mb-2">
                                        <ShieldCheck className="w-3.5 h-3.5" />
                                        {p2pPayload.verificationBadge || 'Verified QR recipient'}
                                    </span>
                                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                                        {p2pPayload.recipientName}
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {p2pPayload.bankName} · {p2pPayload.formatLabel || 'Bank QR'}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={resetScanner}
                                    className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 flex items-center justify-center cursor-pointer"
                                    aria-label="Cancel payment"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            {/* Recipient metadata */}
                            <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-white/10 p-4 space-y-2 text-xs">
                                <div className="flex justify-between gap-4">
                                    <span className="text-slate-500 dark:text-slate-400">Account</span>
                                    <span className="font-mono font-medium text-slate-900 dark:text-white tabular-nums">
                                        {p2pPayload.iban ? p2pPayload.iban : `•••• ${p2pPayload.accountNumber.slice(-4)}`}
                                    </span>
                                </div>
                                {p2pPayload.routingNumber && !p2pPayload.iban && (
                                    <div className="flex justify-between gap-4">
                                        <span className="text-slate-500 dark:text-slate-400">Routing</span>
                                        <span className="font-mono font-medium text-slate-900 dark:text-white tabular-nums">
                                            {p2pPayload.routingNumber}
                                        </span>
                                    </div>
                                )}
                                <div className="flex justify-between gap-4">
                                    <span className="text-slate-500 dark:text-slate-400">Reference</span>
                                    <span className="text-slate-800 dark:text-slate-200 truncate">{p2pPayload.description}</span>
                                </div>
                                <div className="flex justify-between gap-4">
                                    <span className="text-slate-500 dark:text-slate-400">Transfer fee</span>
                                    <span className="font-medium text-emerald-700 dark:text-emerald-400">$0.00</span>
                                </div>
                            </div>

                            {/* Editable amount */}
                            <div>
                                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                    Amount ({p2pPayload.currency || 'USD'})
                                </label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">
                                        {getCurrencySymbol(p2pPayload.currency)}
                                    </span>
                                    <input
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        value={amountOverride}
                                        onChange={(e) => setAmountOverride(e.target.value)}
                                        placeholder="0.00"
                                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-white/15 text-lg font-mono font-semibold text-slate-900 dark:text-white tabular-nums outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15"
                                    />
                                </div>
                            </div>

                            {/* Pay from selector */}
                            <div>
                                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                    Pay from
                                </label>
                                {hasAccounts ? (
                                    <select
                                        value={selectedDebtorAccount?.id || ''}
                                        onChange={(e) => setSelectedDebtorAccountId(e.target.value)}
                                        className="w-full px-3.5 py-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15"
                                    >
                                        {internalAccounts.map((acc) => (
                                            <option key={acc.id} value={acc.id}>
                                                {acc.nickname || acc.type} (•••• {acc.accountNumber.slice(-4)}) —{' '}
                                                {formatQrCurrency(acc.balance, 'USD')}
                                            </option>
                                        ))}
                                    </select>
                                ) : (
                                    <p className="text-xs text-red-600 dark:text-red-400">
                                        No active funding account available.
                                    </p>
                                )}
                            </div>

                            <div className="flex gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={resetScanner}
                                    className="flex-1 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium transition-colors cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleClearTransfer}
                                    disabled={!hasAccounts}
                                    className="flex-[1.5] py-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                                >
                                    <Lock className="w-4 h-4" />
                                    <span>
                                        Pay{' '}
                                        {parseFloat(amountOverride) > 0
                                            ? formatQrCurrency(parseFloat(amountOverride), p2pPayload.currency)
                                            : 'now'}
                                    </span>
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {/* FAST 3-STEP SETTLEMENT */}
                    {clearanceStep === 'processing' && p2pPayload && (
                        <div className="max-w-xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
                            <CurrencyFlightTransferVisual
                                senderName={selectedDebtorAccount?.nickname || selectedDebtorAccount?.type || 'Account'}
                                senderMask={
                                    selectedDebtorAccount?.accountNumber
                                        ? `•••• ${selectedDebtorAccount.accountNumber.slice(-4)}`
                                        : undefined
                                }
                                senderCurrency="USD"
                                receiverName={p2pPayload.recipientName}
                                receiverBank={p2pPayload.bankName}
                                receiverMask={`•••• ${p2pPayload.accountNumber.slice(-4)}`}
                                receiverCurrency={p2pPayload.currency || 'USD'}
                                amount={parseFloat(amountOverride) || 0}
                                rail={p2pPayload.rail || 'First Pacific QR'}
                                status="sending"
                                variant="compact"
                            />

                            <div className="space-y-3 pt-2">
                                {SETTLEMENT_STEPS.map((label, idx) => {
                                    const done = idx < settlementStageIdx;
                                    const active = idx === settlementStageIdx;
                                    return (
                                        <div key={label} className="flex items-center gap-3 text-sm">
                                            {done ? (
                                                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                            ) : active ? (
                                                <Loader2 className="w-4 h-4 text-slate-900 dark:text-white animate-spin shrink-0" />
                                            ) : (
                                                <span className="w-4 h-4 rounded-full border border-slate-300 dark:border-slate-600 shrink-0" />
                                            )}
                                            <span
                                                className={
                                                    done || active
                                                        ? 'text-slate-900 dark:text-white font-medium'
                                                        : 'text-slate-400 dark:text-slate-500'
                                                }
                                            >
                                                {label}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* SINGLE CLEAN SETTLED RECEIPT */}
                    {clearanceStep === 'success' && p2pPayload && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="max-w-xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-sm text-center space-y-5"
                        >
                            <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                                <Check className="w-6 h-6" strokeWidth={2.5} />
                            </div>

                            <div>
                                <h3 className="text-xl font-semibold text-slate-900 dark:text-white">Payment sent</h3>
                                <p className="text-2xl font-semibold font-mono text-slate-900 dark:text-white tabular-nums mt-1">
                                    {formatQrCurrency(settledAmount, p2pPayload.currency)}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                    Sent to {p2pPayload.recipientName} · Reference {settledReference}
                                </p>
                            </div>

                            <div className="text-left">
                                <CurrencyFlightTransferVisual
                                    senderName={selectedDebtorAccount?.nickname || selectedDebtorAccount?.type || 'Account'}
                                    senderMask={
                                        selectedDebtorAccount?.accountNumber
                                            ? `•••• ${selectedDebtorAccount.accountNumber.slice(-4)}`
                                            : undefined
                                    }
                                    senderCurrency="USD"
                                    receiverName={p2pPayload.recipientName}
                                    receiverBank={p2pPayload.bankName}
                                    receiverMask={`•••• ${p2pPayload.accountNumber.slice(-4)}`}
                                    receiverCurrency={p2pPayload.currency || 'USD'}
                                    amount={settledAmount}
                                    rail={p2pPayload.rail || 'First Pacific QR'}
                                    status="completed"
                                    variant="compact"
                                />
                            </div>

                            <QrContactPrompt
                                payload={{
                                    recipientName: p2pPayload.recipientName,
                                    accountNumber: p2pPayload.accountNumber,
                                    bankName: p2pPayload.bankName,
                                    routingNumber: p2pPayload.routingNumber,
                                    email: p2pPayload.recipientEmail,
                                    amount: settledAmount,
                                    description: p2pPayload.description,
                                }}
                                recipients={recipients}
                                onSaveRecipient={onAddRecipient}
                                onDeleteRecipient={onDeleteRecipient}
                                autoSaveOnMount={true}
                            />

                            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={resetScanner}
                                    className="flex-1 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium transition-colors cursor-pointer"
                                >
                                    Scan another
                                </button>
                                <button
                                    type="button"
                                    onClick={() => navigate('/dashboard')}
                                    className="flex-1 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-sm font-medium transition-colors cursor-pointer"
                                >
                                    Back to dashboard
                                </button>
                            </div>
                        </motion.div>
                    )}

                    <CelebrationConfetti active={clearanceStep === 'success'} />

                    {/* ERROR STATE */}
                    {clearanceStep === 'error' && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="max-w-lg mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-7 shadow-sm text-center space-y-4"
                        >
                            <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
                                <AlertCircle className="w-6 h-6" />
                            </div>
                            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                                Payment could not be completed
                            </h3>
                            <p className="text-sm text-slate-600 dark:text-slate-300 bg-red-50/70 dark:bg-red-500/10 border border-red-200/70 dark:border-red-500/20 rounded-2xl p-4">
                                {clearanceMessage || 'Please check your balance and recipient details, then try again.'}
                            </p>
                            <div className="flex gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={resetScanner}
                                    className="flex-1 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-sm font-medium transition-colors cursor-pointer"
                                >
                                    Try again
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleReportIssue(clearanceMessage)}
                                    className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium transition-colors cursor-pointer"
                                >
                                    Get help
                                </button>
                            </div>
                        </motion.div>
                    )}
                </motion.div>
            )}

            {/* Minimal Counter Stand Mode Fullscreen Overlay */}
            <AnimatePresence>
                {showStandMode && activeAccountForCard && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[150] bg-white dark:bg-slate-950 flex flex-col items-center justify-center p-6"
                    >
                        <button
                            type="button"
                            onClick={() => setShowStandMode(false)}
                            className="absolute top-6 right-6 w-11 h-11 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
                            aria-label="Exit fullscreen mode"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <div className="max-w-sm w-full flex flex-col items-center text-center space-y-5">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
                                    First Pacific Bank
                                </p>
                                <h2 className="text-2xl font-semibold text-slate-900 dark:text-white mt-1">
                                    {activeRecipientLabel}
                                </h2>
                                {parsedActiveAmount ? (
                                    <p className="text-3xl font-semibold font-mono text-slate-900 dark:text-white tabular-nums mt-2">
                                        {formatQrCurrency(parsedActiveAmount, 'USD')}
                                    </p>
                                ) : (
                                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                        Scan with your camera or banking app to pay
                                    </p>
                                )}
                            </div>

                            <BrandedQrCode
                                value={activeQRString}
                                size={276}
                                showEmblem={true}
                                showFooter={true}
                                footerLabel="First Pacific · Verified account"
                            />

                            <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                                Account •••• {activeAccountForCard.accountNumber.slice(-4)} · Routing{' '}
                                {activeAccountForCard.routingNumber || '021000021'}
                            </p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Optional Generate Receipt Preview */}
            {showGeneratePreviewModal && activeAccountForCard && (
                <QrSuccessOverlay
                    isOpen={showGeneratePreviewModal}
                    type="generate"
                    payload={{
                        recipientName: activeRecipientLabel,
                        accountNumber: activeAccountForCard.accountNumber,
                        bankName: 'First Pacific Bank, N.A.',
                        amount: parsedActiveAmount,
                        description: activeDescForCard,
                        routingNumber: activeAccountForCard.routingNumber || '021000021',
                    }}
                    onClose={() => setShowGeneratePreviewModal(false)}
                    onDownloadReceipt={() =>
                        receiveMode === 'branded-invoice' ? handleDownloadBrandedPdf() : handleDownloadQRCard()
                    }
                />
            )}
        </div>
    );
};
