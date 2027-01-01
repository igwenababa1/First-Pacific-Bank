import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import {
    X,
    QrCode,
    Copy,
    Check,
    Share2,
    Building2,
    Globe,
    FileText,
    Download,
    ShieldCheck,
    Printer,
    Zap,
    Clock,
    Stamp,
    RefreshCw,
    Link2,
} from 'lucide-react';
import { QrSuccessOverlay, QrSuccessPayload } from './QrSuccessOverlay';
import { triggerSuccessHaptic, triggerHaptic } from '../utils/haptics';
import { USER_PROFILE } from './constants';
import { UserProfile, Account, AccountType } from '../types';
import {
    buildPaymentQrPayload,
    buildPayUrl,
    formatQrCurrency,
    getCurrencySymbol,
} from '../utils/bankingQrParser';
import { BrandedQrCode, exportBrandedQrPng } from './qr/BrandedQrCode';
import {
    AttachedDigitalBankSeal,
    BankSealStyle,
    BANK_DIVISIONS,
    SEAL_INSCRIPTIONS,
    exportBrandedQrInvoicePdf,
} from './QrInvoiceStudio';

export interface ReceiveMoneyModalProps {
    onClose: () => void;
    accountNumber: string;
    routingNumber?: string;
    iban?: string;
    swiftBic?: string;
    userProfile?: UserProfile;
    accounts?: Account[];
    onSimulateInboundPayment?: (tx: any) => Promise<any> | void;
}

type ModalTab = 'generator' | 'coordinates' | 'print_sign' | 'letter';
type Currency = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'JPY' | 'AED' | 'CHF' | 'SGD' | 'USDC';
type NetworkType = 'fednow' | 'wire' | 'swift' | 'crypto';

const CURRENCIES: { id: Currency; label: string }[] = [
    { id: 'USD', label: 'US Dollar' },
    { id: 'EUR', label: 'Euro' },
    { id: 'GBP', label: 'British Pound' },
    { id: 'CAD', label: 'Canadian Dollar' },
    { id: 'AUD', label: 'Australian Dollar' },
    { id: 'JPY', label: 'Japanese Yen' },
    { id: 'CHF', label: 'Swiss Franc' },
    { id: 'SGD', label: 'Singapore Dollar' },
    { id: 'AED', label: 'UAE Dirham' },
    { id: 'USDC', label: 'USD Coin' },
];

export const ReceiveMoneyModal: React.FC<ReceiveMoneyModalProps> = ({
    onClose,
    accountNumber: initialAccountNumber,
    routingNumber: initialRoutingNumber = '121000358',
    iban = 'US89FPAC121000358009842',
    swiftBic = 'FPACUS33XXX',
    userProfile,
    accounts = [],
    onSimulateInboundPayment,
}) => {
    const [activeTab, setActiveTab] = useState<ModalTab>('generator');

    const internalAccounts = useMemo(
        () =>
            accounts.length > 0
                ? accounts.filter((a) => a.type !== AccountType.EXTERNAL_LINKED)
                : [
                      {
                          id: 'acc_default',
                          accountNumber: initialAccountNumber,
                          routingNumber: initialRoutingNumber,
                          nickname: 'First Pacific Checking',
                          type: AccountType.CHECKING,
                          balance: 0,
                          currency: 'USD',
                          features: [],
                      } as Account,
                  ],
        [accounts, initialAccountNumber, initialRoutingNumber]
    );

    const [selectedAccountId, setSelectedAccountId] = useState<string>(
        internalAccounts[0]?.id || 'acc_default'
    );
    const selectedAccount =
        internalAccounts.find((a) => a.id === selectedAccountId) || internalAccounts[0];

    const [currency, setCurrency] = useState<Currency>('USD');
    const [requestAmount, setRequestAmount] = useState<string>('');
    const [requestMemo, setRequestMemo] = useState<string>('');
    const [networkType, setNetworkType] = useState<NetworkType>('fednow');

    const [includeLogoInQR, setIncludeLogoInQR] = useState<boolean>(true);
    const [isDynamicExpiry, setIsDynamicExpiry] = useState<boolean>(false);
    const [expirySeconds, setExpirySeconds] = useState<number>(900);
    const [attachBankSeal, setAttachBankSeal] = useState<boolean>(false);
    const [sealStyle, setSealStyle] = useState<BankSealStyle>('gold_notary');
    const [sealInscription, setSealInscription] = useState<string>(SEAL_INSCRIPTIONS[0]);
    const [bankDivision, setBankDivision] = useState<string>(BANK_DIVISIONS[0]);

    const [copiedField, setCopiedField] = useState<string | null>(null);
    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
    const [isDownloadingImage, setIsDownloadingImage] = useState(false);
    const [showSuccessOverlay, setShowSuccessOverlay] = useState(false);
    const [successPayload, setSuccessPayload] = useState<QrSuccessPayload | null>(null);

    const [isSimulatingScan, setIsSimulatingScan] = useState(false);
    const [simulationPhase, setSimulationPhase] = useState<'idle' | 'verifying' | 'settling'>('idle');

    useEffect(() => {
        if (!isDynamicExpiry) return;
        const timer = setInterval(() => {
            setExpirySeconds((prev) => (prev > 1 ? prev - 1 : 900));
        }, 1000);
        return () => clearInterval(timer);
    }, [isDynamicExpiry]);

    const formatExpiryTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    const handleCopy = (text: string, fieldKey: string) => {
        navigator.clipboard.writeText(text);
        triggerSuccessHaptic();
        setCopiedField(fieldKey);
        setTimeout(() => setCopiedField((c) => (c === fieldKey ? null : c)), 2000);
    };

    const holderName = userProfile?.name || USER_PROFILE.name;
    const holderEmail = userProfile?.email || USER_PROFILE.email;
    const acctNo = selectedAccount.fullAccountNumber || selectedAccount.accountNumber || initialAccountNumber;
    const routeNo = selectedAccount.routingNumber || initialRoutingNumber;
    const numericAmount = parseFloat(requestAmount) || 0;
    const formattedAmountStr =
        numericAmount > 0 ? formatQrCurrency(numericAmount, currency) : '';

    const qrPayloadString = useMemo(
        () =>
            buildPaymentQrPayload({
                recipientName: holderName,
                recipientEmail: holderEmail,
                accountNumber: acctNo,
                routingNumber: routeNo,
                swiftBic,
                iban,
                bankName: 'First Pacific Bank, N.A.',
                currency,
                amount: numericAmount > 0 ? numericAmount : undefined,
                description: requestMemo.trim() || 'Direct Account Transfer',
                network: networkType,
                bankDivision,
                bankSealAttached: attachBankSeal,
                sealInscription: attachBankSeal ? sealInscription : undefined,
                expiryToken: isDynamicExpiry ? `EXP-${Date.now() + expirySeconds * 1000}` : undefined,
            }),
        [
            holderName,
            holderEmail,
            acctNo,
            routeNo,
            swiftBic,
            iban,
            currency,
            numericAmount,
            requestMemo,
            networkType,
            bankDivision,
            attachBankSeal,
            sealInscription,
            isDynamicExpiry,
        ]
    );

    const payUrlLink = useMemo(() => buildPayUrl(qrPayloadString), [qrPayloadString]);

    const handleDownloadQRCard = async () => {
        setIsDownloadingImage(true);
        triggerHaptic(20);
        try {
            await exportBrandedQrPng({
                qrPayload: qrPayloadString,
                recipientName: holderName,
                accountNumber: acctNo,
                routingNumber: routeNo,
                bankName: 'First Pacific Bank, N.A.',
                amount: numericAmount > 0 ? numericAmount : undefined,
                currency,
                memo: requestMemo.trim() || undefined,
            });
            triggerSuccessHaptic();
        } catch (err) {
            console.error('[ReceiveMoneyModal] PNG export error:', err);
        } finally {
            setIsDownloadingImage(false);
        }
    };

    const handleDownloadPdfInvoice = async () => {
        setIsGeneratingPdf(true);
        try {
            await exportBrandedQrInvoicePdf({
                qrPayload: qrPayloadString,
                recipientName: holderName,
                account: selectedAccount,
                amount: numericAmount > 0 ? numericAmount : undefined,
                memo: requestMemo.trim() || 'Direct Account Transfer',
                branding: {
                    theme: 'heritage',
                    divisionLabel: bankDivision,
                    invoiceNumber: `FPB-INV-${(acctNo || '0000').slice(-4)}`,
                    clientOrBillerName: holderName,
                    paymentTerms: 'Due on Receipt',
                    signatoryName: holderName,
                    showMicroSecurityBorder: true,
                    showRoutingCoordinates: true,
                    attachBankSeal,
                    sealStyle,
                    sealPlacement: 'bottom_right',
                    sealInscription,
                },
            });
            triggerSuccessHaptic();
        } finally {
            setIsGeneratingPdf(false);
        }
    };

    const handleDownloadPdfLetter = () => {
        setIsGeneratingPdf(true);
        triggerHaptic(20);
        setTimeout(() => {
            const letterElem = document.getElementById('official-bank-letter');
            if (letterElem && typeof html2canvas !== 'undefined' && typeof jsPDF !== 'undefined') {
                html2canvas(letterElem, {
                    scale: 2,
                    useCORS: true,
                    logging: false,
                    backgroundColor: '#ffffff',
                })
                    .then((canvas: HTMLCanvasElement) => {
                        const imgData = canvas.toDataURL('image/png');
                        const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: 'letter' });
                        const pdfWidth = pdf.internal.pageSize.getWidth();
                        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
                        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
                        pdf.save(`FPB_Account_Verification_${(acctNo || '0000').slice(-4)}.pdf`);
                        triggerSuccessHaptic();
                    })
                    .catch((err) => console.error('PDF generation error:', err))
                    .finally(() => setIsGeneratingPdf(false));
            } else {
                setIsGeneratingPdf(false);
            }
        }, 250);
    };

    const handleShare = async () => {
        const shareData = {
            title: 'First Pacific Bank Payment Request',
            text:
                numericAmount > 0
                    ? `Payment request for ${formattedAmountStr} to ${holderName}.`
                    : `Send funds directly to ${holderName} via First Pacific Bank.`,
            url: payUrlLink,
        };
        if (navigator.share) {
            try {
                await navigator.share(shareData);
                return;
            } catch {
                return;
            }
        }
        handleCopy(payUrlLink, 'link');
    };

    const handleSimulateInboundScan = async () => {
        setIsSimulatingScan(true);
        setSimulationPhase('verifying');
        triggerHaptic(20);
        await new Promise((r) => setTimeout(r, 450));
        setSimulationPhase('settling');
        await new Promise((r) => setTimeout(r, 450));

        const simAmount = numericAmount > 0 ? numericAmount : 150.0;
        const simTx = {
            id: `tx_qr_in_${Date.now()}`,
            accountId: selectedAccountId,
            type: 'INCOMING_TRANSFER',
            sendAmount: simAmount,
            receiveAmount: simAmount,
            amount: simAmount,
            description: `QR Deposit: ${requestMemo.trim() || 'Inbound Peer Payment'}`,
            timestamp: new Date().toISOString(),
            status: 'COMPLETED',
            recipientName: holderName,
            senderName: 'Verified Peer Sender',
            category: 'TRANSFER',
        };

        if (onSimulateInboundPayment) {
            await onSimulateInboundPayment(simTx);
        }

        triggerSuccessHaptic();
        setSuccessPayload({
            recipientName: holderName,
            accountNumber: acctNo,
            bankName: 'First Pacific Bank, N.A.',
            amount: simAmount,
            currency,
            description: requestMemo.trim() || 'Inbound QR Payment',
            routingNumber: routeNo,
            swiftBic,
            referenceId: `FEDNOW-${Math.floor(10000000 + Math.random() * 90000000)}`,
        });

        setIsSimulatingScan(false);
        setSimulationPhase('idle');
        setShowSuccessOverlay(true);
    };

    const tabs: { id: ModalTab; label: string; icon: React.FC<{ className?: string }> }[] = [
        { id: 'generator', label: 'QR code', icon: QrCode },
        { id: 'coordinates', label: 'Wire details', icon: Building2 },
        { id: 'print_sign', label: 'Counter sign', icon: Printer },
        { id: 'letter', label: 'Bank letter', icon: FileText },
    ];

    return (
        <>
            {/* Offscreen Official Verification Letter for PDF capture */}
            <div style={{ position: 'absolute', top: '-10000px', left: '-10000px' }}>
                <div
                    id="official-bank-letter"
                    data-keep-light="true"
                    className="w-[800px] h-[1050px] bg-white text-slate-900 p-16 font-serif relative"
                    style={{ backgroundColor: '#FFFFFF', color: '#0F172A' }}
                >
                    <div className="flex justify-between items-start border-b-2 border-slate-900 pb-8 mb-8">
                        <div>
                            <h1 className="text-2xl font-bold tracking-widest text-slate-900 uppercase">
                                First Pacific Bank
                            </h1>
                            <p className="text-xs font-sans tracking-[0.25em] text-slate-600 uppercase mt-1">
                                Treasury Services
                            </p>
                        </div>
                        <div className="text-right text-xs text-slate-600 font-sans leading-relaxed">
                            <p className="font-bold text-slate-900">45 Rockefeller Plaza</p>
                            <p>New York, NY 10111</p>
                            <p>clearance@firstpacific.bank</p>
                        </div>
                    </div>

                    <div className="space-y-6 font-sans text-sm leading-relaxed text-slate-800">
                        <div className="flex justify-between font-mono text-xs border-b border-slate-200 pb-4">
                            <p>
                                <strong>DATE:</strong>{' '}
                                {new Date().toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric',
                                })}
                            </p>
                            <p>
                                <strong>REF:</strong> VOD-FPB-{(acctNo || '0000').slice(-4)}
                            </p>
                        </div>
                        <p className="pt-4">To Whom It May Concern,</p>
                        <p>
                            This letter confirms that <strong>{holderName}</strong> maintains an active
                            account in good standing with First Pacific Bank, N.A.
                        </p>
                        <div className="bg-slate-50 border border-slate-200 p-6 rounded-2xl my-6">
                            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-900 mb-4 border-b border-slate-200 pb-2">
                                Account Specifications
                            </h3>
                            <div className="grid grid-cols-2 gap-y-4 gap-x-8 text-xs">
                                <div>
                                    <p className="text-[10px] text-slate-500 uppercase">Account Holder</p>
                                    <p className="font-bold text-slate-900">{holderName}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-slate-500 uppercase">Account Type</p>
                                    <p className="font-bold text-slate-900">
                                        {selectedAccount.nickname || 'First Pacific Checking'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-slate-500 uppercase">Account Number</p>
                                    <p className="font-mono font-bold text-slate-900">{acctNo}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-slate-500 uppercase">ABA Routing</p>
                                    <p className="font-mono font-bold text-slate-900">{routeNo}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-slate-500 uppercase">SWIFT / BIC</p>
                                    <p className="font-mono font-bold text-slate-900">{swiftBic}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-slate-500 uppercase">IBAN</p>
                                    <p className="font-mono font-bold text-slate-900">{iban}</p>
                                </div>
                            </div>
                        </div>
                        <div className="pt-10 flex justify-between items-end">
                            <div>
                                <p className="font-serif italic text-2xl text-slate-900">
                                    Jonathan P. Sterling
                                </p>
                                <div className="border-t border-slate-400 pt-2 w-56 mt-2">
                                    <p className="font-bold text-xs">Jonathan P. Sterling</p>
                                    <p className="text-[10px] text-slate-600">
                                        Chief Risk Officer, Treasury Clearing
                                    </p>
                                </div>
                            </div>
                            <div className="border-2 border-slate-300 rounded-full w-28 h-28 flex flex-col items-center justify-center text-center p-2 opacity-85 -rotate-6">
                                <p className="text-[9px] font-black uppercase text-slate-800">FPB SEAL</p>
                                <p className="text-[8px] font-mono text-slate-500">
                                    {new Date().getFullYear()}
                                </p>
                                <p className="text-[8px] font-bold text-emerald-700 mt-1">VERIFIED</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal Backdrop */}
            <div
                className="fixed inset-0 bg-slate-950/60 backdrop-blur-md z-[200] flex items-center justify-center p-3 sm:p-6"
                onClick={onClose}
            >
                <motion.div
                    initial={{ opacity: 0, scale: 0.96, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: 12 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    onClick={(e) => e.stopPropagation()}
                    className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 w-full max-w-4xl rounded-3xl shadow-[0_24px_64px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col max-h-[92vh]"
                >
                    {/* Header */}
                    <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
                        <div>
                            <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
                                Receive money
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                QR code, payment link, wire details, and counter sign
                            </p>
                        </div>

                        <div className="flex items-center gap-2 order-3 sm:order-2 w-full sm:w-auto overflow-x-auto">
                            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 gap-0.5">
                                {tabs.map((tab) => {
                                    const Icon = tab.icon;
                                    const active = activeTab === tab.id;
                                    return (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            onClick={() => {
                                                setActiveTab(tab.id);
                                                triggerHaptic(8);
                                            }}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                                                active
                                                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                            }`}
                                        >
                                            <Icon className="w-3.5 h-3.5" />
                                            <span>{tab.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close"
                            className="order-2 sm:order-3 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto custom-scrollbar p-5 sm:p-7">
                        {activeTab === 'generator' && (
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
                                {/* Left Controls */}
                                <div className="lg:col-span-7 space-y-5">
                                    {/* Account */}
                                    <div>
                                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                                            Receiving account
                                        </label>
                                        <select
                                            value={selectedAccountId}
                                            onChange={(e) => setSelectedAccountId(e.target.value)}
                                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-white outline-none"
                                        >
                                            {internalAccounts.map((acc) => (
                                                <option key={acc.id} value={acc.id}>
                                                    {acc.nickname || acc.type} (••••{acc.accountNumber?.slice(-4)}) — $
                                                    {(acc.balance || 0).toLocaleString('en-US', {
                                                        minimumFractionDigits: 2,
                                                        maximumFractionDigits: 2,
                                                    })}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Currency & Amount */}
                                    <div className="space-y-2.5">
                                        <div className="flex items-center justify-between">
                                            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                                                Request amount (optional)
                                            </label>
                                            {requestAmount && (
                                                <button
                                                    type="button"
                                                    onClick={() => setRequestAmount('')}
                                                    className="text-[11px] font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                                                >
                                                    Clear
                                                </button>
                                            )}
                                        </div>

                                        <div className="flex gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
                                            {CURRENCIES.map((c) => (
                                                <button
                                                    key={c.id}
                                                    type="button"
                                                    onClick={() => setCurrency(c.id)}
                                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border shrink-0 transition-colors cursor-pointer ${
                                                        currency === c.id
                                                            ? 'bg-slate-900 text-white border-slate-900 dark:bg-emerald-500 dark:text-slate-950 dark:border-emerald-500'
                                                            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                                                    }`}
                                                >
                                                    {c.id}
                                                </button>
                                            ))}
                                        </div>

                                        <div className="relative flex items-center rounded-xl border border-slate-200 dark:border-slate-700 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/15 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5">
                                            <span className="text-base font-mono font-semibold text-slate-400 mr-2">
                                                {getCurrencySymbol(currency).trim()}
                                            </span>
                                            <input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                value={requestAmount}
                                                onChange={(e) => setRequestAmount(e.target.value)}
                                                placeholder="0.00 (leave blank for open amount)"
                                                className="w-full bg-transparent text-base font-mono font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 placeholder:font-sans placeholder:font-normal placeholder:text-sm outline-none"
                                            />
                                        </div>

                                        <div className="flex flex-wrap gap-1.5">
                                            {['25', '50', '100', '250', '500', '1000'].map((val) => (
                                                <button
                                                    key={val}
                                                    type="button"
                                                    onClick={() => setRequestAmount(val)}
                                                    className={`px-3 py-1 rounded-lg text-[11px] font-mono font-medium border transition-colors cursor-pointer ${
                                                        requestAmount === val
                                                            ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-500/40'
                                                            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                                    }`}
                                                >
                                                    {getCurrencySymbol(currency).trim()}
                                                    {val}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Memo */}
                                    <div>
                                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                                            Memo / reference (optional)
                                        </label>
                                        <input
                                            type="text"
                                            maxLength={80}
                                            value={requestMemo}
                                            onChange={(e) => setRequestMemo(e.target.value)}
                                            placeholder="e.g. Invoice #1089 or dinner split"
                                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 outline-none"
                                        />
                                    </div>

                                    {/* Network */}
                                    <div>
                                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                                            Settlement rail
                                        </label>
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                            {[
                                                { id: 'fednow' as NetworkType, label: 'FedNow', sub: 'Instant' },
                                                { id: 'wire' as NetworkType, label: 'Fedwire', sub: 'Same day' },
                                                { id: 'swift' as NetworkType, label: 'SWIFT', sub: 'Global' },
                                                { id: 'crypto' as NetworkType, label: 'USDC', sub: 'On-chain' },
                                            ].map((net) => (
                                                <button
                                                    key={net.id}
                                                    type="button"
                                                    onClick={() => setNetworkType(net.id)}
                                                    className={`px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                                                        networkType === net.id
                                                            ? 'bg-slate-900 text-white border-slate-900 dark:bg-emerald-500/15 dark:text-white dark:border-emerald-500/50'
                                                            : 'bg-white dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                                    }`}
                                                >
                                                    <span className="text-xs font-semibold block">{net.label}</span>
                                                    <span className="text-[10px] opacity-70 block">{net.sub}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Minimal Options */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                        <button
                                            type="button"
                                            onClick={() => setIncludeLogoInQR((v) => !v)}
                                            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 flex items-center justify-between text-left cursor-pointer"
                                        >
                                            <span className="flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200">
                                                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                                Bank crest
                                            </span>
                                            <span
                                                className={`w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center ${
                                                    includeLogoInQR ? 'bg-emerald-600 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
                                                }`}
                                            >
                                                <span className="w-3.5 h-3.5 rounded-full bg-white shadow-sm" />
                                            </span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setIsDynamicExpiry((v) => !v)}
                                            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 flex items-center justify-between text-left cursor-pointer"
                                        >
                                            <span className="flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200">
                                                <Clock className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                                                15-min expiry
                                            </span>
                                            <span
                                                className={`w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center ${
                                                    isDynamicExpiry ? 'bg-emerald-600 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
                                                }`}
                                            >
                                                <span className="w-3.5 h-3.5 rounded-full bg-white shadow-sm" />
                                            </span>
                                        </button>
                                    </div>

                                    {/* Optional PDF Seal Controls */}
                                    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-2.5">
                                        <div className="flex items-center justify-between">
                                            <span className="flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200">
                                                <Stamp className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                                                Attach bank seal on PDF invoice
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setAttachBankSeal((v) => !v)}
                                                aria-pressed={attachBankSeal}
                                                className={`w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center cursor-pointer ${
                                                    attachBankSeal ? 'bg-emerald-600 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
                                                }`}
                                            >
                                                <span className="w-3.5 h-3.5 rounded-full bg-white shadow-sm" />
                                            </button>
                                        </div>
                                        {attachBankSeal && (
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                                <select
                                                    value={bankDivision}
                                                    onChange={(e) => setBankDivision(e.target.value)}
                                                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-800 dark:text-slate-200 outline-none"
                                                >
                                                    {BANK_DIVISIONS.map((div) => (
                                                        <option key={div} value={div}>
                                                            {div}
                                                        </option>
                                                    ))}
                                                </select>
                                                <select
                                                    value={sealStyle}
                                                    onChange={(e) => setSealStyle(e.target.value as BankSealStyle)}
                                                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-800 dark:text-slate-200 outline-none"
                                                >
                                                    <option value="gold_notary">Treasury Seal</option>
                                                    <option value="fedwire_stamp">Clearing Stamp</option>
                                                    <option value="dual_official">Dual Seal</option>
                                                </select>
                                                <select
                                                    value={sealInscription}
                                                    onChange={(e) => setSealInscription(e.target.value)}
                                                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-800 dark:text-slate-200 outline-none"
                                                >
                                                    {SEAL_INSCRIPTIONS.map((ins) => (
                                                        <option key={ins} value={ins}>
                                                            {ins}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Right Live QR Preview */}
                                <div className="lg:col-span-5 flex flex-col items-center">
                                    <div className="w-full max-w-[330px] rounded-3xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 p-6 flex flex-col items-center text-center space-y-4">
                                        <div>
                                            <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                                {holderName}
                                            </p>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                                {selectedAccount.nickname || selectedAccount.type} · ••••{(acctNo || '0000').slice(-4)}
                                            </p>
                                        </div>

                                        <BrandedQrCode
                                            value={qrPayloadString}
                                            size={186}
                                            showEmblem={includeLogoInQR}
                                            showFooter
                                            footerLabel={`${networkType.toUpperCase()} · Verified`}
                                            title="Click to copy payment payload"
                                            onClick={() => handleCopy(qrPayloadString, 'qr')}
                                        />

                                        {numericAmount > 0 && (
                                            <div className="px-4 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-sm font-mono font-semibold text-emerald-800 dark:text-emerald-300 tabular-nums">
                                                {formattedAmountStr}
                                            </div>
                                        )}

                                        {isDynamicExpiry && (
                                            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-amber-700 dark:text-amber-400">
                                                <Clock className="w-3.5 h-3.5" />
                                                Expires in {formatExpiryTime(expirySeconds)}
                                            </div>
                                        )}

                                        {attachBankSeal && (
                                            <div className="pt-1 flex justify-center">
                                                <AttachedDigitalBankSeal
                                                    style={sealStyle}
                                                    inscription={sealInscription}
                                                    invoiceNumber={`FPB-${(acctNo || '0000').slice(-4)}`}
                                                    compact
                                                />
                                            </div>
                                        )}

                                        <div className="w-full grid grid-cols-2 gap-2 pt-1">
                                            <button
                                                type="button"
                                                onClick={() => handleCopy(payUrlLink, 'link')}
                                                className="py-2.5 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                                            >
                                                {copiedField === 'link' ? (
                                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                                ) : (
                                                    <Link2 className="w-3.5 h-3.5 text-slate-500" />
                                                )}
                                                <span>{copiedField === 'link' ? 'Copied' : 'Copy link'}</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleShare}
                                                className="py-2.5 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                                            >
                                                <Share2 className="w-3.5 h-3.5 text-slate-500" />
                                                <span>Share</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleDownloadQRCard}
                                                disabled={isDownloadingImage}
                                                className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
                                            >
                                                <Download className="w-3.5 h-3.5" />
                                                <span>{isDownloadingImage ? 'Saving…' : 'Save PNG'}</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleDownloadPdfInvoice}
                                                disabled={isGeneratingPdf}
                                                className="py-2.5 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
                                            >
                                                <FileText className="w-3.5 h-3.5 text-slate-500" />
                                                <span>{isGeneratingPdf ? 'PDF…' : 'Invoice PDF'}</span>
                                            </button>
                                        </div>

                                        {onSimulateInboundPayment && (
                                            <button
                                                type="button"
                                                onClick={handleSimulateInboundScan}
                                                disabled={isSimulatingScan}
                                                className="w-full py-2 rounded-xl text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                            >
                                                <Zap className="w-3.5 h-3.5" />
                                                <span>Simulate inbound test payment</span>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'coordinates' && (
                            <div className="max-w-2xl mx-auto space-y-5">
                                <div>
                                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                                        Domestic &amp; international wire details
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                        Share these coordinates for direct deposit, ACH, or wire transfers.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <CoordinateRow
                                        label="Beneficiary name"
                                        value={holderName}
                                        onCopy={() => handleCopy(holderName, 'name')}
                                        copied={copiedField === 'name'}
                                    />
                                    <CoordinateRow
                                        label="Institution"
                                        value="First Pacific Bank, N.A."
                                        onCopy={() => handleCopy('First Pacific Bank, N.A.', 'bank')}
                                        copied={copiedField === 'bank'}
                                    />
                                    <CoordinateRow
                                        label="Account number"
                                        value={acctNo}
                                        onCopy={() => handleCopy(acctNo, 'acc')}
                                        copied={copiedField === 'acc'}
                                        isMono
                                    />
                                    <CoordinateRow
                                        label="ABA routing (ACH / Fedwire)"
                                        value={routeNo}
                                        onCopy={() => handleCopy(routeNo, 'route')}
                                        copied={copiedField === 'route'}
                                        isMono
                                    />
                                    <CoordinateRow
                                        label="SWIFT / BIC"
                                        value={swiftBic}
                                        onCopy={() => handleCopy(swiftBic, 'swift')}
                                        copied={copiedField === 'swift'}
                                        isMono
                                    />
                                    <CoordinateRow
                                        label="IBAN"
                                        value={iban}
                                        onCopy={() => handleCopy(iban, 'iban')}
                                        copied={copiedField === 'iban'}
                                        isMono
                                    />
                                </div>

                                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 flex items-start gap-3">
                                    <Globe className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 mt-0.5" />
                                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                        For international foreign-currency wires, route via correspondent bank
                                        JPMorgan Chase Bank N.A., New York (SWIFT: <span className="font-mono font-semibold">CHASUS33</span>) referencing account #{acctNo}.
                                    </p>
                                </div>
                            </div>
                        )}

                        {activeTab === 'print_sign' && (
                            <div className="max-w-md mx-auto space-y-5 text-center">
                                <div
                                    id="printable-merchant-sign"
                                    data-keep-light="true"
                                    style={{ backgroundColor: '#FFFFFF', color: '#0F172A' }}
                                    className="bg-white text-slate-900 p-8 rounded-3xl border border-slate-200 shadow-lg space-y-5"
                                >
                                    <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                                        <div className="text-left">
                                            <h3 className="text-sm font-bold tracking-wider uppercase text-slate-900">
                                                First Pacific Bank
                                            </h3>
                                            <p className="text-[11px] text-slate-500">Scan to pay</p>
                                        </div>
                                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                                            Instant Pay
                                        </span>
                                    </div>

                                    <div>
                                        <p className="text-xl font-bold text-slate-900">{holderName}</p>
                                        {numericAmount > 0 && (
                                            <p className="text-sm font-mono font-semibold text-emerald-700 mt-1">
                                                {formattedAmountStr}
                                            </p>
                                        )}
                                    </div>

                                    <div className="flex justify-center">
                                        <BrandedQrCode value={qrPayloadString} size={220} showEmblem={includeLogoInQR} />
                                    </div>

                                    <p className="text-[11px] font-mono text-slate-500">
                                        Acct ••••{(acctNo || '0000').slice(-4)} · Routing {routeNo}
                                    </p>
                                </div>

                                <div className="flex gap-2.5 justify-center">
                                    <button
                                        type="button"
                                        onClick={handleDownloadQRCard}
                                        className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                                    >
                                        <Download className="w-3.5 h-3.5" />
                                        Save PNG
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => window.print()}
                                        className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                    >
                                        <Printer className="w-3.5 h-3.5" />
                                        Print sign
                                    </button>
                                </div>
                            </div>
                        )}

                        {activeTab === 'letter' && (
                            <div className="max-w-xl mx-auto">
                                <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 space-y-4">
                                    <div className="flex items-start gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center text-slate-700 dark:text-slate-200 shrink-0">
                                            <FileText className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                                                Account verification letter
                                            </h3>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                                                Download a signed PDF confirming your account number, routing code, and good standing.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                                        <div className="flex justify-between px-4 py-2.5">
                                            <span className="text-slate-500 dark:text-slate-400">Account holder</span>
                                            <span className="font-medium text-slate-900 dark:text-white">{holderName}</span>
                                        </div>
                                        <div className="flex justify-between px-4 py-2.5">
                                            <span className="text-slate-500 dark:text-slate-400">Account</span>
                                            <span className="font-mono text-slate-900 dark:text-white">{acctNo}</span>
                                        </div>
                                        <div className="flex justify-between px-4 py-2.5">
                                            <span className="text-slate-500 dark:text-slate-400">Routing</span>
                                            <span className="font-mono text-slate-900 dark:text-white">{routeNo}</span>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handleDownloadPdfLetter}
                                        disabled={isGeneratingPdf}
                                        className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                                    >
                                        {isGeneratingPdf ? (
                                            <RefreshCw className="w-4 h-4 animate-spin" />
                                        ) : (
                                            <Download className="w-4 h-4" />
                                        )}
                                        <span>{isGeneratingPdf ? 'Preparing PDF…' : 'Download verification PDF'}</span>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </motion.div>
            </div>

            {/* Minimal Inbound Simulation Indicator */}
            <AnimatePresence>
                {isSimulatingScan && (
                    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md z-[300] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-7 w-full max-w-xs text-center space-y-3 shadow-2xl"
                        >
                            <div className="w-10 h-10 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
                            <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                {simulationPhase === 'verifying' ? 'Verifying payment…' : 'Settling deposit…'}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Processing simulated inbound QR transfer
                            </p>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {successPayload && (
                <QrSuccessOverlay
                    isOpen={showSuccessOverlay}
                    type="scan"
                    payload={successPayload}
                    onClose={() => setShowSuccessOverlay(false)}
                    onDownloadReceipt={handleDownloadPdfLetter}
                />
            )}
        </>
    );
};

const CoordinateRow: React.FC<{
    label: string;
    value: string;
    onCopy: () => void;
    copied: boolean;
    isMono?: boolean;
}> = ({ label, value, onCopy, copied, isMono }) => (
    <button
        type="button"
        onClick={onCopy}
        className="w-full p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/70 transition-colors flex items-center justify-between text-left gap-3 cursor-pointer"
    >
        <div className="min-w-0">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
            <p
                className={`text-xs font-semibold text-slate-900 dark:text-white mt-0.5 truncate ${
                    isMono ? 'font-mono' : ''
                }`}
            >
                {value}
            </p>
        </div>
        <span className="text-slate-400 shrink-0">
            {copied ? <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-4 h-4" />}
        </span>
    </button>
);
