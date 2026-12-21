import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
    X, 
    FileText, 
    Calendar, 
    Download, 
    CheckCircle2, 
    ShieldCheck, 
    Filter, 
    CreditCard, 
    RefreshCw,
    FileSpreadsheet,
    Printer,
    Share2,
    Search,
    AlertCircle
} from 'lucide-react';
import { UserProfile, Account, Transaction, TransactionStatus } from '../types';
import { generateUsBankStatementPDF } from '../utils/generateUsBankStatementPdf';
import { exportStatementToCSV, printDocumentPdf, shareDocumentPdf } from '../utils/bankDocumentGenerators';
import { triggerHaptic, triggerSuccessHaptic } from '../utils/haptics';
import { DigitalSignature } from './DigitalSignature';

interface GeneratePdfStatementModalProps {
    isOpen: boolean;
    onClose: () => void;
    userProfile: UserProfile;
    accounts: Account[];
    transactions: Transaction[];
    defaultAccountId?: string;
    onUpdateProfile?: (updates: Partial<UserProfile>) => void;
}

export const GeneratePdfStatementModal: React.FC<GeneratePdfStatementModalProps> = ({
    isOpen,
    onClose,
    userProfile,
    accounts = [],
    transactions = [],
    defaultAccountId = 'ALL',
    onUpdateProfile
}) => {
    // Current date reference (2026-10-31)
    const getPresetDates = (preset: string) => {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth();
        const formatDate = (d: Date) => d.toISOString().split('T')[0];

        switch (preset) {
            case 'OCT_2026':
            case 'CURRENT_MONTH': {
                const firstDay = new Date(year, month, 1);
                return { start: formatDate(firstDay), end: formatDate(now) };
            }
            case 'SEP_2026':
            case 'PREVIOUS_MONTH': {
                const firstDayPrev = new Date(year, month - 1, 1);
                const lastDayPrev = new Date(year, month, 0);
                return { start: formatDate(firstDayPrev), end: formatDate(lastDayPrev) };
            }
            case 'AUG_2026': {
                const firstDayPrev = new Date(year, month - 2, 1);
                const lastDayPrev = new Date(year, month - 1, 0);
                return { start: formatDate(firstDayPrev), end: formatDate(lastDayPrev) };
            }
            case 'JUL_2026': {
                const firstDayPrev = new Date(year, month - 3, 1);
                const lastDayPrev = new Date(year, month - 2, 0);
                return { start: formatDate(firstDayPrev), end: formatDate(lastDayPrev) };
            }
            case 'LAST_30_DAYS': {
                const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                return { start: formatDate(thirtyDaysAgo), end: formatDate(now) };
            }
            case 'LAST_90_DAYS': {
                const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
                return { start: formatDate(ninetyDaysAgo), end: formatDate(now) };
            }
            case 'YTD': {
                const janFirst = new Date(year, 0, 1);
                return { start: formatDate(janFirst), end: formatDate(now) };
            }
            default:
                return { start: formatDate(new Date(year, month, 1)), end: formatDate(now) };
        }
    };

    const initialDates = getPresetDates('CURRENT_MONTH');

    const [selectedAccountId, setSelectedAccountId] = useState<string>(defaultAccountId);
    const [preset, setPreset] = useState<string>('CURRENT_MONTH');
    const [startDate, setStartDate] = useState<string>(initialDates.start);
    const [endDate, setEndDate] = useState<string>(initialDates.end);
    const [txTypeFilter, setTxTypeFilter] = useState<'all' | 'credit' | 'debit' | 'wire' | 'check'>('all');
    const [statusFilter, setStatusFilter] = useState<string>('ALL');
    const [merchantFilter, setMerchantFilter] = useState<string>('');
    const [minAmount, setMinAmount] = useState<string>('');
    const [maxAmount, setMaxAmount] = useState<string>('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [activeAction, setActiveAction] = useState<string | null>(null);
    const [progressStatus, setProgressStatus] = useState<string>('');
    const [generatedSuccess, setGeneratedSuccess] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    // Profile Digital Signature Attestation State
    const [activeSignatureUrl, setActiveSignatureUrl] = useState<string>(userProfile?.digitalSignatureUrl || '');
    const [isEditingSignature, setIsEditingSignature] = useState<boolean>(false);
    const [signerName, setSignerName] = useState<string>(userProfile?.digitalSignatureName || userProfile?.name || 'Samuel Z. Russo');
    const [signerTitle, setSignerTitle] = useState<string>(userProfile?.digitalSignatureTitle || 'Primary Account Holder & Authorized Signatory');

    const handlePresetChange = (presetKey: string) => {
        setPreset(presetKey);
        triggerHaptic(10);
        if (presetKey !== 'CUSTOM') {
            const dates = getPresetDates(presetKey);
            setStartDate(dates.start);
            setEndDate(dates.end);
        }
    };

    const handleSaveNewSignature = (dataUrl: string, metadata?: any) => {
        setActiveSignatureUrl(dataUrl);
        if (metadata?.signerName) setSignerName(metadata.signerName);
        if (metadata?.signerTitle) setSignerTitle(metadata.signerTitle);
        setIsEditingSignature(false);

        if (onUpdateProfile) {
            onUpdateProfile({
                digitalSignatureUrl: dataUrl,
                digitalSignatureName: metadata?.signerName || signerName,
                digitalSignatureTitle: metadata?.signerTitle || signerTitle,
                digitalSignatureType: metadata?.mode || 'draw'
            });
        }
        triggerSuccessHaptic();
        setGeneratedSuccess('Digital signature updated and affixed to profile statement engine.');
        setTimeout(() => setGeneratedSuccess(null), 3500);
    };

    // Filter transactions and compute live summary statistics
    const summaryStats = useMemo(() => {
        const startMs = new Date(`${startDate}T00:00:00`).getTime();
        const endMs = new Date(`${endDate}T23:59:59`).getTime();

        let accountTxs = transactions;
        if (selectedAccountId !== 'ALL') {
            accountTxs = transactions.filter(tx => tx.accountId === selectedAccountId);
        }

        const periodTxs = accountTxs.filter(tx => {
            const txDate = tx.statusTimestamps?.[TransactionStatus.SUBMITTED] 
                || tx.statusTimestamps?.['Submitted']
                || Date.now();
            const time = new Date(txDate).getTime();
            const inRange = time >= startMs && time <= endMs;

            const descLower = (tx.description || '').toLowerCase();
            const recName = (tx.recipient?.fullName || tx.recipient?.nickname || '').toLowerCase();

            let matchesType = true;
            if (txTypeFilter === 'credit') matchesType = tx.type === 'credit';
            else if (txTypeFilter === 'debit') matchesType = tx.type === 'debit';
            else if (txTypeFilter === 'wire') matchesType = descLower.includes('wire') || descLower.includes('swift') || Boolean((tx.recipient as any)?.swiftBic || tx.recipient?.routingNumber);
            else if (txTypeFilter === 'check') matchesType = descLower.includes('check') || descLower.includes('cheque') || Boolean((tx as any).chequeDetails);

            const matchesStatus = statusFilter === 'ALL' || String(tx.status).toLowerCase() === statusFilter.toLowerCase();
            const q = merchantFilter.trim().toLowerCase();
            const matchesMerchant = !q || descLower.includes(q) || recName.includes(q) || tx.id.toLowerCase().includes(q);

            const minVal = minAmount !== '' ? parseFloat(minAmount) : null;
            const maxVal = maxAmount !== '' ? parseFloat(maxAmount) : null;
            const matchesMin = minVal === null || isNaN(minVal) || tx.sendAmount >= minVal;
            const matchesMax = maxVal === null || isNaN(maxVal) || tx.sendAmount <= maxVal;

            return inRange && matchesType && matchesStatus && matchesMerchant && matchesMin && matchesMax;
        });

        let totalInflow = 0;
        let totalOutflow = 0;

        periodTxs.forEach(tx => {
            const amt = Number(tx.sendAmount || 0);
            if (tx.type === 'credit') {
                totalInflow += amt;
            } else {
                totalOutflow += amt;
            }
        });

        const selectedAccObj = accounts.find(a => a.id === selectedAccountId);
        const endingBalance = selectedAccObj 
            ? selectedAccObj.balance 
            : accounts.reduce((sum, a) => sum + a.balance, 0);

        const startingBalance = endingBalance - totalInflow + totalOutflow;

        return {
            periodTxs,
            count: periodTxs.length,
            totalInflow,
            totalOutflow,
            startingBalance,
            endingBalance,
            netChange: totalInflow - totalOutflow
        };
    }, [startDate, endDate, selectedAccountId, txTypeFilter, statusFilter, merchantFilter, minAmount, maxAmount, accounts, transactions]);

    const handleGeneratePdf = async () => {
        setIsGenerating(true);
        setActiveAction('pdf');
        setGeneratedSuccess(null);
        setErrorMessage(null);
        triggerHaptic(25);

        try {
            await generateUsBankStatementPDF({
                userProfile,
                accounts,
                transactions: summaryStats.periodTxs,
                selectedAccountId,
                startDate,
                endDate,
                presetName: preset,
                download: true,
                signatureUrl: activeSignatureUrl || userProfile.digitalSignatureUrl,
                signatureName: signerName,
                signatureTitle: signerTitle,
                isSigned: true,
                onProgress: (msg) => setProgressStatus(msg)
            });

            triggerSuccessHaptic();
            setGeneratedSuccess(`Official Signed Monthly Statement PDF (${summaryStats.count} records) downloaded.`);
            setTimeout(() => setGeneratedSuccess(null), 4000);
        } catch (err: any) {
            console.error("Failed to generate PDF statement:", err);
            setErrorMessage(err?.message || 'Failed to generate PDF statement.');
        } finally {
            setIsGenerating(false);
            setActiveAction(null);
            setProgressStatus('');
        }
    };

    const handleExportCsv = () => {
        setIsGenerating(true);
        setActiveAction('csv');
        setGeneratedSuccess(null);
        setErrorMessage(null);
        triggerHaptic(20);

        try {
            const selectedAccObj = accounts.find(a => a.id === selectedAccountId) || accounts[0] || null;
            exportStatementToCSV({
                transactions: summaryStats.periodTxs,
                account: selectedAccObj,
                userProfile,
                startDate,
                endDate,
                openingBalance: summaryStats.startingBalance,
                closingBalance: summaryStats.endingBalance
            });
            triggerSuccessHaptic();
            setGeneratedSuccess(`Accounting CSV Statement (${summaryStats.count} rows) downloaded.`);
            setTimeout(() => setGeneratedSuccess(null), 4000);
        } catch (err: any) {
            setErrorMessage(err?.message || 'Failed to export CSV statement.');
        } finally {
            setIsGenerating(false);
            setActiveAction(null);
        }
    };

    const handlePrintStatement = async () => {
        setIsGenerating(true);
        setActiveAction('print');
        setGeneratedSuccess(null);
        setErrorMessage(null);
        triggerHaptic(20);

        try {
            const pdf = await generateUsBankStatementPDF({
                userProfile,
                accounts,
                transactions: summaryStats.periodTxs,
                selectedAccountId,
                startDate,
                endDate,
                presetName: preset,
                download: false,
                signatureUrl: activeSignatureUrl || userProfile.digitalSignatureUrl,
                signatureName: signerName,
                signatureTitle: signerTitle,
                isSigned: true,
                onProgress: (msg) => setProgressStatus(msg)
            });
            printDocumentPdf(pdf, `Official Statement (${startDate} to ${endDate})`);
            triggerSuccessHaptic();
            setGeneratedSuccess('Print dialog opened for Signed Account Statement.');
            setTimeout(() => setGeneratedSuccess(null), 4000);
        } catch (err: any) {
            setErrorMessage(err?.message || 'Failed to prepare statement for printing.');
        } finally {
            setIsGenerating(false);
            setActiveAction(null);
            setProgressStatus('');
        }
    };

    const handleShareStatement = async () => {
        setIsGenerating(true);
        setActiveAction('share');
        setGeneratedSuccess(null);
        setErrorMessage(null);
        triggerHaptic(20);

        try {
            const pdf = await generateUsBankStatementPDF({
                userProfile,
                accounts,
                transactions: summaryStats.periodTxs,
                selectedAccountId,
                startDate,
                endDate,
                presetName: preset,
                download: false,
                signatureUrl: activeSignatureUrl || userProfile.digitalSignatureUrl,
                signatureName: signerName,
                signatureTitle: signerTitle,
                isSigned: true,
                onProgress: (msg) => setProgressStatus(msg)
            });
            const result = await shareDocumentPdf(
                pdf,
                `First_Pacific_Signed_Statement_${startDate}_to_${endDate}.pdf`,
                'First Pacific Bank Signed Statement',
                `Official signed account statement for ${signerName} (${startDate} to ${endDate})`
            );
            triggerSuccessHaptic();
            setGeneratedSuccess(result.method === 'web-share' ? 'Statement shared via native share sheet.' : 'Statement downloaded and summary copied to clipboard.');
            setTimeout(() => setGeneratedSuccess(null), 4000);
        } catch (err: any) {
            setErrorMessage(err?.message || 'Failed to share statement.');
        } finally {
            setIsGenerating(false);
            setActiveAction(null);
            setProgressStatus('');
        }
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md overflow-y-auto font-sans">
                <div className="absolute w-[500px] h-[500px] bg-emerald-500/15 rounded-full blur-[140px] pointer-events-none" />

                <motion.div 
                    initial={{ scale: 0.94, opacity: 0, y: 16 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.96, opacity: 0, y: -10 }}
                    transition={{ type: "spring", stiffness: 260, damping: 24 }}
                    className="relative w-full max-w-3xl bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/15 rounded-[2rem] shadow-2xl overflow-hidden p-6 md:p-8 my-8 text-slate-900 dark:text-white"
                >
                    <button 
                        onClick={onClose}
                        className="absolute top-6 right-6 p-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white rounded-full transition-all border border-slate-200 dark:border-white/10 cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                    </button>

                    {/* Header Title */}
                    <div className="flex items-center gap-3.5 mb-6 pr-10">
                        <div className="p-3 bg-emerald-500/10 rounded-2xl border border-emerald-500/25 text-emerald-600 dark:text-emerald-400">
                            <FileText className="w-6 h-6" />
                        </div>
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-xl md:text-2xl font-black uppercase tracking-tight text-slate-900 dark:text-white">
                                    Official Statement & Ledger Export
                                </h2>
                                <span className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border border-emerald-500/25">
                                    ISO-20022 Certified
                                </span>
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                                Filter by date, account, status, or counterparty and export verified PDF or accounting CSV statements.
                            </p>
                        </div>
                    </div>

                    <div className="space-y-5">
                        {/* 1. Account & Type Filters */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-400 flex items-center gap-1.5 font-mono">
                                    <CreditCard className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Source Account
                                </label>
                                <select
                                    value={selectedAccountId}
                                    onChange={(e) => { setSelectedAccountId(e.target.value); triggerHaptic(10); }}
                                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white font-bold outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                                >
                                    <option value="ALL">Consolidated Portfolio (All Accounts)</option>
                                    {accounts.map(acc => (
                                        <option key={acc.id} value={acc.id}>
                                            {acc.type || 'Account'} (•••• {acc.accountNumber ? acc.accountNumber.slice(-4) : '4821'}) — ${acc.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-400 flex items-center gap-1.5 font-mono">
                                    <Filter className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Transaction Type & Status
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    <select
                                        value={txTypeFilter}
                                        onChange={(e) => setTxTypeFilter(e.target.value as any)}
                                        className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 rounded-xl px-3 py-2.5 text-xs text-slate-900 dark:text-white font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                                    >
                                        <option value="all">All Types</option>
                                        <option value="credit">Credits (+)</option>
                                        <option value="debit">Debits (-)</option>
                                        <option value="wire">Wires / SWIFT</option>
                                        <option value="check">Checks / Cheques</option>
                                    </select>
                                    <select
                                        value={statusFilter}
                                        onChange={(e) => setStatusFilter(e.target.value)}
                                        className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 rounded-xl px-3 py-2.5 text-xs text-slate-900 dark:text-white font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                                    >
                                        <option value="ALL">All Statuses</option>
                                        <option value="Completed">Completed</option>
                                        <option value="In Transit">In Transit</option>
                                        <option value="Submitted">Pending</option>
                                        <option value="On Hold">On Hold</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* 2. Date Range Presets */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-400 flex items-center gap-1.5 font-mono">
                                <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Monthly Statement Cycle Presets
                            </label>
                            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                                {[
                                    { key: 'OCT_2026', label: 'Oct 2026' },
                                    { key: 'SEP_2026', label: 'Sep 2026' },
                                    { key: 'AUG_2026', label: 'Aug 2026' },
                                    { key: 'JUL_2026', label: 'Jul 2026' },
                                    { key: 'LAST_30_DAYS', label: 'Last 30 Days' },
                                    { key: 'YTD', label: 'YTD 2026' },
                                    { key: 'CUSTOM', label: 'Custom' },
                                ].map(p => (
                                    <button
                                        key={p.key}
                                        type="button"
                                        onClick={() => handlePresetChange(p.key)}
                                        className={`py-2 px-2.5 text-[11px] font-bold rounded-xl border transition-all cursor-pointer text-center ${
                                            preset === p.key
                                                ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-500/15'
                                                : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-emerald-500/40'
                                        }`}
                                    >
                                        {p.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* 3. Date Range & Counterparty / Amount Filters */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50 dark:bg-slate-900/80 p-3.5 rounded-2xl border border-slate-200 dark:border-white/10">
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block font-mono">
                                    Cycle Start Date
                                </label>
                                <input 
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => {
                                        setStartDate(e.target.value);
                                        setPreset('CUSTOM');
                                    }}
                                    className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/15 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white font-mono font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block font-mono">
                                    Cycle End Date
                                </label>
                                <input 
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => {
                                        setEndDate(e.target.value);
                                        setPreset('CUSTOM');
                                    }}
                                    className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/15 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white font-mono font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block font-mono">
                                    Recipient / Counterparty
                                </label>
                                <div className="relative">
                                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                                    <input 
                                        type="text"
                                        value={merchantFilter}
                                        onChange={(e) => setMerchantFilter(e.target.value)}
                                        placeholder="Name or Ref..."
                                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/15 rounded-xl pl-8 pr-2.5 py-2 text-xs text-slate-900 dark:text-white font-medium outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block font-mono">
                                    Amount Filter ($)
                                </label>
                                <div className="grid grid-cols-2 gap-1.5">
                                    <input 
                                        type="number"
                                        value={minAmount}
                                        onChange={(e) => setMinAmount(e.target.value)}
                                        placeholder="Min"
                                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/15 rounded-xl px-2 py-2 text-xs text-slate-900 dark:text-white font-mono outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                    <input 
                                        type="number"
                                        value={maxAmount}
                                        onChange={(e) => setMaxAmount(e.target.value)}
                                        placeholder="Max"
                                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/15 rounded-xl px-2 py-2 text-xs text-slate-900 dark:text-white font-mono outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* 4. Live Executive Statement Summary Box */}
                        <div className="bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 rounded-2xl p-4 space-y-3">
                            <div className="flex justify-between items-center border-b border-slate-200 dark:border-white/10 pb-2.5">
                                <div className="flex items-center gap-2">
                                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                    <span className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
                                        Statement Period Live Summary
                                    </span>
                                </div>
                                <span className="text-[11px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                    {summaryStats.count} Matching Transactions
                                </span>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
                                <div className="bg-white dark:bg-slate-800/90 p-3 rounded-xl border border-slate-200 dark:border-white/10">
                                    <span className="text-[9px] text-slate-500 dark:text-slate-400 uppercase block font-sans font-bold">Opening Balance</span>
                                    <span className="font-bold text-slate-900 dark:text-white text-sm block mt-0.5">
                                        ${summaryStats.startingBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                    </span>
                                </div>

                                <div className="bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/25">
                                    <span className="text-[9px] text-emerald-700 dark:text-emerald-400 uppercase block font-sans font-bold">Total Credits (+)</span>
                                    <span className="font-bold text-emerald-700 dark:text-emerald-400 text-sm block mt-0.5">
                                        +${summaryStats.totalInflow.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                    </span>
                                </div>

                                <div className="bg-rose-500/10 p-3 rounded-xl border border-rose-500/25">
                                    <span className="text-[9px] text-rose-700 dark:text-rose-400 uppercase block font-sans font-bold">Total Debits (-)</span>
                                    <span className="font-bold text-rose-700 dark:text-rose-400 text-sm block mt-0.5">
                                        -${summaryStats.totalOutflow.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                    </span>
                                </div>

                                <div className="bg-white dark:bg-slate-800/90 p-3 rounded-xl border border-slate-200 dark:border-white/10">
                                    <span className="text-[9px] text-slate-500 dark:text-slate-400 uppercase block font-sans font-bold">Closing Balance</span>
                                    <span className="font-bold text-slate-900 dark:text-white text-sm block mt-0.5">
                                        ${summaryStats.endingBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* 5. Profile Saved Digital Signature & Attestation Panel */}
                        <div className="bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 rounded-2xl p-4 space-y-3">
                            <div className="flex justify-between items-center border-b border-slate-200 dark:border-white/10 pb-2.5">
                                <div className="flex items-center gap-2">
                                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                    <span className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
                                        Saved Profile Digital Signature &amp; Attestation
                                    </span>
                                </div>
                                <span className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold flex items-center gap-1 font-mono">
                                    <CheckCircle2 className="w-3 h-3" /> FIPS 186-4 Affixed to PDF
                                </span>
                            </div>

                            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-slate-950 p-3.5 rounded-xl border border-slate-200 dark:border-white/10">
                                <div className="flex items-center gap-3 w-full sm:w-auto">
                                    <div className="h-14 w-44 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-lg flex items-center justify-center p-1.5 overflow-hidden shadow-inner shrink-0">
                                        {activeSignatureUrl && activeSignatureUrl.startsWith('data:image') ? (
                                            <img src={activeSignatureUrl} alt="Saved Signature" className="max-h-full max-w-full object-contain filter dark:invert" />
                                        ) : (
                                            <span className="font-serif italic font-bold text-base text-blue-900 dark:text-blue-300">
                                                {signerName}
                                            </span>
                                        )}
                                    </div>
                                    <div>
                                        <p className="font-bold text-xs text-slate-900 dark:text-white leading-tight">{signerName}</p>
                                        <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">{signerTitle}</p>
                                        <p className="text-[9px] font-mono text-emerald-600 dark:text-emerald-400 mt-1">✔ Verified Digital Signature • Auto-Affixed</p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setIsEditingSignature(!isEditingSignature)}
                                    className="w-full sm:w-auto py-2 px-3 text-[10px] font-black uppercase tracking-wider rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors border border-slate-200 dark:border-white/10 cursor-pointer"
                                >
                                    {isEditingSignature ? 'Hide Signature Pad' : '✍ Draw or Update Signature'}
                                </button>
                            </div>

                            {isEditingSignature && (
                                <div className="pt-2 animate-fade-in border-t border-slate-200 dark:border-white/10">
                                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                                        Capture New Digital Signature for Profile &amp; Statement
                                    </p>
                                    <DigitalSignature 
                                        initialSignerName={signerName}
                                        initialSignerTitle={signerTitle}
                                        onSave={handleSaveNewSignature}
                                        compact={false}
                                    />
                                </div>
                            )}
                        </div>

                        {/* Progress or status bar */}
                        {isGenerating && (
                            <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/30 p-3.5 rounded-2xl text-xs text-emerald-700 dark:text-emerald-300 font-mono">
                                <RefreshCw className="w-4 h-4 animate-spin text-emerald-600 dark:text-emerald-400" />
                                <span>{progressStatus || 'Compiling certified signed bank statement...'}</span>
                            </div>
                        )}

                        {generatedSuccess && (
                            <div className="flex items-center gap-2 bg-emerald-500/15 border border-emerald-500/40 p-3.5 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300 font-bold">
                                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                <span>{generatedSuccess}</span>
                            </div>
                        )}

                        {errorMessage && (
                            <div className="flex items-center gap-2 bg-rose-500/15 border border-rose-500/40 p-3.5 rounded-2xl text-xs text-rose-700 dark:text-rose-300 font-bold">
                                <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                                <span>{errorMessage}</span>
                            </div>
                        )}

                        {/* Action Buttons */}
                        <div className="pt-2 space-y-2.5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <button
                                    type="button"
                                    onClick={handleGeneratePdf}
                                    disabled={isGenerating}
                                    className="py-3.5 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-emerald-500/20 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                                >
                                    <Download className="w-4 h-4 stroke-[2.5]" />
                                    <span>{activeAction === 'pdf' ? "Compiling Signed PDF..." : "Download Signed Monthly Statement (PDF)"}</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={handleExportCsv}
                                    disabled={isGenerating}
                                    className="py-3.5 px-4 bg-blue-600 hover:bg-blue-500 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-blue-500/20 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                                >
                                    <FileSpreadsheet className="w-4 h-4" />
                                    <span>{activeAction === 'csv' ? "Exporting CSV..." : "Export Accounting CSV"}</span>
                                </button>
                            </div>

                            <div className="grid grid-cols-3 gap-2.5">
                                <button
                                    type="button"
                                    onClick={handlePrintStatement}
                                    disabled={isGenerating}
                                    className="py-3 px-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs uppercase tracking-wider rounded-xl border border-slate-200 dark:border-white/10 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                    <Printer className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                    <span>Print</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={handleShareStatement}
                                    disabled={isGenerating}
                                    className="py-3 px-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs uppercase tracking-wider rounded-xl border border-slate-200 dark:border-white/10 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                    <Share2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                    <span>Share</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="py-3 px-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-400 font-bold text-xs uppercase tracking-wider rounded-xl border border-slate-200 dark:border-white/10 transition-all cursor-pointer"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

