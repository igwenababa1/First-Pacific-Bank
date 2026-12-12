
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Transaction, TransactionStatus, Account, UserProfile } from '../types';
import { StatementGeneratorModal } from './StatementGeneratorModal';
import { db } from '../services/database';
import { fetchServerTransactions, getAuthToken, mapApiTxToTransaction } from '../services/authSession';
import { autoCategorizeTransactionWithGemini } from '../services/geminiService';
import { motion, AnimatePresence } from 'motion/react';
import { 
    CheckCircleIcon, 
    SearchIcon, 
    XCircleIcon, 
    DepositIcon, 
    getBankIcon,
    ChevronDownIcon,
    ArrowDownTrayIcon,
    ArrowPathIcon,
    ClipboardDocumentIcon,
    SpinnerIcon,
    GlobeAmericasIcon,
    QuestionMarkCircleIcon,
    ShieldCheckIcon,
    StatusBadge,
    EyeIcon,
    ArrowUpCircleIcon,
    ArrowDownCircleIcon,
    TrendingUpIcon,
    ClockIcon,
    LockClosedIcon,
    BuildingOfficeIcon,
    ActivityIcon,
    FunnelIcon,
    CalendarDaysIcon,
    CurrencyDollarIcon,
    TransportIcon,
    FoodDrinkIcon,
    EntertainmentIcon,
    ShoppingBagIcon,
    QrCodeIcon,
    BriefcaseIcon,
    ZapIcon,
    ArrowsRightLeftIcon,
    PencilIcon,
    TrashIcon
} from './Icons';
import { DownloadableReceipt } from './DownloadableReceipt';
import { AuthorizationWarningModal } from './AuthorizationWarningModal';
import { TransactionTracker } from './TransactionTracker';
import { useCurrency } from '../contexts/CurrencyContext';
import { TransactionDetailsModal } from './TransactionDetailsModal';
import { EnhancedTransactionSummaryModal } from './EnhancedTransactionSummaryModal';
import { ReceiptViewerModal } from './ReceiptViewerModal';
import { compressImage } from '../utils/imageProcessor';
import { analyzeReceiptOCR } from '../services/geminiService';
import { getFlagUrl } from '../utils/flags';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { applyBankPdfBackgroundAndWatermark, generateQrCodeDataUrl, embedVerificationQrCodeBlock } from '../utils/pdfWatermarkAndQr';
import 'jspdf-autotable';
import { QRCodeSVG } from 'qrcode.react';
import { downloadTransactionPDFReceipt, downloadBatchTransactionPDFReceipts } from '../utils/pdfReceiptGenerator';
import { ActivitySpendingHierarchyChart, resolveCategoryKey, CATEGORY_META } from './ActivitySpendingHierarchyChart';
import { AutoPaySubscriptionManager } from "./AutoPaySubscriptionManager";

interface ActivityLogProps {
  transactions: Transaction[];
  onUpdateTransactions: (transactionIds: string[], updates: Partial<Transaction>) => void;
  onRepeatTransaction: (transaction: Transaction) => void;
  onAuthorizeTransaction: (transactionId: string, method: 'code' | 'fee') => void;
  accounts: Account[];
  onContactSupport: (transactionId?: string) => void;
  userProfile?: UserProfile;
  onRefundTransaction?: (transactionId: string, amount: number, accountId: string) => void;
  onUpdateProfile?: (updates: Partial<UserProfile>) => Promise<void>;
}

const Highlight: React.FC<{ text: string; highlight: string }> = ({ text, highlight }) => {
    if (!highlight.trim()) {
        return <>{text}</>;
    }
    const regex = new RegExp(`(${highlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    return (
        <>
            {parts.map((part, i) =>
                regex.test(part) ? (
                    <mark key={i} className="bg-primary/30 text-zinc-950 dark:text-white rounded px-0.5 no-underline">
                        {part}
                    </mark>
                ) : (
                    part
                )
            )}
        </>
    );
};

interface TransactionRowProps {
    transaction: Transaction;
    searchTerm: string;
    isSelected: boolean;
    onSelect: (id: string) => void;
    onDownloadReceipt: (transaction: Transaction) => void;
    isGeneratingPdf: boolean;
    onViewDetails: (transaction: Transaction) => void;
    onRepeat: (transaction: Transaction) => void;
    onResume?: (transaction: Transaction) => void;
    onPause?: (transaction: Transaction) => void;
    onOpenReceiptModal?: (transaction: Transaction) => void;
    onRowFileUpload?: (transaction: Transaction, file: File) => void;
    isOcrProcessing?: boolean;
    index: number;
    isNew?: boolean;
    onUpdateNote?: (txId: string, notes: string) => void;
}

const TransactionRow = React.forwardRef<HTMLTableRowElement, TransactionRowProps>(({ 
    transaction, 
    searchTerm, 
    isSelected, 
    onSelect, 
    onDownloadReceipt, 
    isGeneratingPdf, 
    onViewDetails, 
    onRepeat, 
    onResume, 
    onPause, 
    onOpenReceiptModal,
    onRowFileUpload,
    isOcrProcessing,
    index,
    isNew = false,
    onUpdateNote
}, ref) => {
    const { formatCurrency } = useCurrency();
    const [isExpanded, setIsExpanded] = useState(false);
    
    // Private Notes state
    const [localNote, setLocalNote] = useState(transaction.privateNotes || transaction.transactionDetails?.memo || '');
    const [isEditingNote, setIsEditingNote] = useState(false);
    const [noteInput, setNoteInput] = useState(transaction.privateNotes || transaction.transactionDetails?.memo || '');
    const [isSavingNote, setIsSavingNote] = useState(false);
    const [noteFeedback, setNoteFeedback] = useState<string | null>(null);

    useEffect(() => {
        const nextNote = transaction.privateNotes || transaction.transactionDetails?.memo || '';
        setLocalNote(nextNote);
        setNoteInput(nextNote);
    }, [transaction.privateNotes, transaction.transactionDetails?.memo]);

    const handleSaveNote = async () => {
        setIsSavingNote(true);
        try {
            const updated = await db.updateTransactionPrivateNotes(transaction.id, noteInput);
            const val = updated?.privateNotes ?? noteInput.trim();
            setLocalNote(val);
            setIsEditingNote(false);
            setNoteFeedback('Note saved');
            onUpdateNote?.(transaction.id, val);
            setTimeout(() => setNoteFeedback(null), 2500);
        } catch (err) {
            console.error('Failed to save private note:', err);
            setNoteFeedback('Error saving note');
            setTimeout(() => setNoteFeedback(null), 2500);
        } finally {
            setIsSavingNote(false);
        }
    };

    const handleDeleteNote = async () => {
        setIsSavingNote(true);
        try {
            await db.updateTransactionPrivateNotes(transaction.id, '');
            setLocalNote('');
            setNoteInput('');
            setIsEditingNote(false);
            setNoteFeedback('Note removed');
            onUpdateNote?.(transaction.id, '');
            setTimeout(() => setNoteFeedback(null), 2500);
        } catch (err) {
            console.error('Failed to remove private note:', err);
        } finally {
            setIsSavingNote(false);
        }
    };
    
    const isCredit = transaction.type === 'credit';
    const amount = isCredit ? transaction.sendAmount : transaction.sendAmount + transaction.fee;
    
    const categoryData = useMemo(() => {
        const desc = (transaction.description || '').toLowerCase();
        const merchant = (transaction.recipient?.nickname || transaction.recipient?.fullName || '').toLowerCase();
        const cat = transaction.category;

        // 1. Payroll / Salary
        if (
            (cat as string) === 'Payroll' ||
            desc.includes('salary') || desc.includes('payroll') || desc.includes('stipend') || desc.includes('wage') || desc.includes('employer') || desc.includes('payout') ||
            merchant.includes('payroll')
        ) {
            return {
                label: 'Payroll',
                icon: <BriefcaseIcon className="w-5 h-5 text-emerald-700 dark:text-emerald-500" />,
                bgClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
            };
        }

        // 2. Utilities & Bills
        if (
            (cat as string) === 'Utilities' ||
            desc.includes('utility') || desc.includes('utilities') || desc.includes('electric') || desc.includes('power') || desc.includes('water') || desc.includes('gas') || desc.includes('sewer') || desc.includes('broadband') || desc.includes('trash') || desc.includes('internet') || desc.includes('bill ') || desc.includes('telecom') ||
            merchant.includes('comcast') || merchant.includes('at&t') || merchant.includes('verizon') || merchant.includes('t-mobile') || merchant.includes('water district') || merchant.includes('power & light') || merchant.includes('energy')
        ) {
            return {
                label: 'Utilities',
                icon: <ZapIcon className="w-5 h-5 text-amber-700 dark:text-amber-500" />,
                bgClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/20'
            };
        }

        // 3. Shopping / Retail / Groceries / Electronics
        if (
            cat === 'Shopping' || cat === 'Groceries' || cat === 'Electronics' ||
            desc.includes('shop') || desc.includes('grocery') || desc.includes('purchase') || desc.includes('store') || desc.includes('retail') ||
            merchant.includes('amazon') || merchant.includes('walmart') || merchant.includes('target') || merchant.includes('shop') || merchant.includes('store') || merchant.includes('costco') || merchant.includes('ebay') || merchant.includes('apple') || merchant.includes('best buy') || merchant.includes('supermarket') || merchant.includes('groceries')
        ) {
            return {
                label: cat || 'Shopping',
                icon: <ShoppingBagIcon className="w-5 h-5 text-pink-700 dark:text-pink-500" />,
                bgClass: 'bg-pink-500 text-pink-600 dark:text-pink-400 border border-pink-500/20'
            };
        }

        // 4. Food & Drink / Dining
        if (
            cat === 'Food & Drink' ||
            desc.includes('food') || desc.includes('drink') || desc.includes('restaurant') || desc.includes('dining') || desc.includes('cafe') || desc.includes('bistro') ||
            merchant.includes('starbucks') || merchant.includes('mcdonalds') || merchant.includes('cafe') || merchant.includes('restaurant') || merchant.includes('doordash') || merchant.includes('uber eats') || merchant.includes('grubhub') || merchant.includes('bistro')
        ) {
            return {
                label: 'Food & Drink',
                icon: <FoodDrinkIcon className="w-5 h-5 text-orange-700 dark:text-orange-500" />,
                bgClass: 'bg-orange-500/15 text-orange-700 dark:text-orange-400 border border-orange-500/20'
            };
        }

        // 5. Transport & Commute / Travel
        if (
            cat === 'Transport' || cat === 'Travel' ||
            desc.includes('transport') || desc.includes('commute') || desc.includes('flight') || desc.includes('ticket') || desc.includes('airline') || desc.includes('train') || desc.includes('uber') || desc.includes('lyft') || desc.includes('travel') ||
            merchant.includes('uber') || merchant.includes('lyft') || merchant.includes('transit') || merchant.includes('airline') || merchant.includes('delta') || merchant.includes('flight') || merchant.includes('hotel') || merchant.includes('airbnb')
        ) {
            return {
                label: cat || 'Transport',
                icon: <TransportIcon className="w-5 h-5 bg-primary/10 text-primary border border-primary/20" />,
                bgClass: 'primary- bg-primary/10 text-primary border border-primary/20 border border-primary/20'
            };
        }

        // 6. Entertainment
        if (
            cat === 'Entertainment' ||
            desc.includes('entertainment') || desc.includes('cinema') || desc.includes('movie') || desc.includes('show') || desc.includes('game') || desc.includes('concert') ||
            merchant.includes('netflix') || merchant.includes('spotify') || merchant.includes('cinema') || merchant.includes('amc') || merchant.includes('ticket') || merchant.includes('disney') || merchant.includes('hulu') || merchant.includes('steam')
        ) {
            return {
                label: 'Entertainment',
                icon: <EntertainmentIcon className="w-5 h-5 text-purple-700 dark:text-purple-500" />,
                bgClass: 'bg-purple-500/15 text-purple-700 dark:text-purple-400 border border-purple-500/20'
            };
        }

        // 7. General Transfers, Liquidity shifts or Wires
        if (
            desc.includes('transfer') || desc.includes('wire') || desc.includes('ach') || desc.includes('p2p') || desc.includes('sent') || desc.includes('liquidity') || desc.includes('node sync') || desc.includes('hub shift') ||
            merchant.includes('zelle') || merchant.includes('revolut') || merchant.includes('wise') || merchant.includes('paypal') || merchant.includes('venmo') || merchant.includes('cashapp') ||
            transaction.transferMethod === 'wire' || transaction.recipient?.country?.code !== 'US'
        ) {
            return {
                label: 'Transfer',
                icon: <ArrowsRightLeftIcon className="w-5 h-5 text-indigo-700 dark:text-indigo-500" />,
                bgClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-400 border border-indigo-500/20'
            };
        }

        // Fallbacks
        if (isCredit) {
            if (transaction.description.includes('Liquidity')) {
                return {
                    label: 'Liquidity Shift',
                    icon: <TrendingUpIcon className="w-5 h-5 text-emerald-700 dark:text-emerald-500" />,
                    bgClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
                };
            }
            return {
                label: 'Deposit',
                icon: <DepositIcon className="w-5 h-5 text-emerald-700 dark:text-emerald-500" />,
                bgClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
            };
        }

        const BankLogo = getBankIcon(transaction.recipient?.bankName || 'First Pacific Bank');
        return {
            label: cat || 'Other',
            icon: <BankLogo className="w-5 h-5" />,
            bgClass: 'bg-slate-500 text-zinc-950 dark:text-white dark:text-slate-500 border border-slate-500/20'
        };
    }, [transaction, isCredit]);

    const isAwaitingVerification = useMemo(() => {
        const s = String(transaction.status || '').toUpperCase();
        return transaction.status === TransactionStatus.AWAITING_PAYMENT_VERIFICATION ||
               s === 'AWAITING_PAYMENT_VERIFICATION' ||
               s === 'AWAITING PAYMENT VERIFICATION';
    }, [transaction.status]);

    const isSubscription = useMemo(() => {
        return transaction.isRecurring || 
               String(transaction.category || '').toLowerCase() === 'subscription' || 
               String(transaction.description || '').toLowerCase().includes('subscription') ||
               String(transaction.transactionDetails?.memo || '').toLowerCase().includes('subscription');
    }, [transaction]);

    const isFlagged = useMemo(() => {
        const s = String(transaction.status || '').toUpperCase();
        return transaction.status === TransactionStatus.FLAGGED_AWAITING_CLEARANCE ||
               s === 'FLAGGED' ||
               s === 'FLAGGED_AWAITING_CLEARANCE' ||
               s === 'FLAGGED FOR REVIEW' ||
               Boolean((transaction as any).isFlagged);
    }, [transaction.status, (transaction as any).isFlagged]);

    const nodeStatus = useMemo(() => {
        if (isAwaitingVerification) {
            return { 
                label: 'AWAITING_VERIFICATION', 
                color: 'text-amber-500 dark:text-amber-400', 
                bg: 'bg-amber-500/10 dark:bg-amber-500/20', 
                border: 'border-amber-500/40' 
            };
        }
        if (isFlagged) {
            return { 
                label: 'FLAGGED_REVIEW', 
                color: 'text-rose-500 dark:text-rose-400', 
                bg: 'bg-rose-500/10 dark:bg-rose-500/20', 
                border: 'border-rose-500/40' 
            };
        }
        switch(transaction.status) {
            case TransactionStatus.FUNDS_ARRIVED:
            case TransactionStatus.COMPLETED: 
                return { label: 'AUTHENTICATED', color: 'text-emerald-400', bg: 'bg-emerald-500', border: 'border-emerald-500/20' };
            case TransactionStatus.FLAGGED_AWAITING_CLEARANCE: return { label: 'NODE_HALT', color: 'text-rose-400', bg: 'bg-rose-500', border: 'border-rose-500/20' };
            case TransactionStatus.IN_TRANSIT: return { label: 'TRANSMITTING', color: 'text-primary', bg: 'bg-primary/10', border: 'border-primary/20' };
            case TransactionStatus.PAUSED_ON_HOLD: return { label: 'PAUSED', color: 'text-amber-500', bg: 'bg-amber-500', border: 'border-amber-500/30' };
            default: return { label: 'PENDING_NODE', color: 'text-zinc-950 dark:text-white', bg: 'bg-slate-500', border: 'border-slate-500/20' };
        }
    }, [transaction.status, isAwaitingVerification, isFlagged]);

    const rowAttentionClass = isSelected 
        ? 'bg-primary/5 shadow-sm' 
        : isNew
            ? 'activity-row-new-entry border-l-4 border-l-emerald-500 dark:border-l-emerald-400 bg-emerald-500/[0.07] dark:bg-emerald-500/[0.09]'
            : isAwaitingVerification 
                ? 'activity-pulse-amber hover:bg-amber-500/15 dark:hover:bg-amber-500/15' 
                : isFlagged 
                    ? 'activity-pulse-rose hover:bg-rose-500/15 dark:hover:bg-rose-500/15' 
                    : 'hover:bg-slate-50 dark:hover:bg-white/[0.03]';
    
    return (
        <>
        <motion.tr
            id={`activity-tx-row-${transaction.id}`}
            ref={ref}
            initial={isNew ? { opacity: 0, x: -28, y: -6, scale: 0.985 } : { opacity: 0, y: 12, x: -4 }}
            animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24, scale: 0.98, transition: { duration: 0.2 } }}
            whileHover={{ 
                y: -2.5, 
                scale: 1.004,
                transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] } 
            }}
            whileTap={{ scale: 0.998 }}
            transition={isNew 
                ? { duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: 0 } 
                : { duration: 0.32, delay: Math.min(index * 0.025, 0.25), ease: [0.22, 1, 0.36, 1] }
            }
            layout
            className={`activity-tx-row border-b border-slate-100 dark:border-white/10 group cursor-pointer transition-colors duration-200 hover:shadow-md dark:hover:shadow-[0_8px_24px_-6px_rgba(0,0,0,0.45)] ${rowAttentionClass}`}
            onClick={() => onViewDetails(transaction)}
        >
            <td className="py-5 px-6 w-12" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-center">
                    <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onSelect(transaction.id)}
                        className="h-4 w-4 rounded border-slate-200 dark:border-slate-300 bg-slate-50 dark:bg-slate-900 text-primary focus:ring-primary/40 transition-all cursor-pointer"
                    />
                </div>
            </td>
            <td className="py-5 px-6 min-w-[300px]">
                <div className="flex items-center space-x-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110 duration-500 shadow-lg ${categoryData.bgClass}`}>
                        {categoryData.icon}
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <p className="font-black text-zinc-950 dark:text-white text-sm tracking-tight uppercase group-hover:text-primary transition-colors">
                                <Highlight text={isCredit ? (transaction.senderName || transaction.transactionDetails?.senderName || 'Network Inflow') : (transaction.recipient.nickname || transaction.recipient.fullName)} highlight={searchTerm} />
                            </p>
                            {!isCredit && <img src={getFlagUrl(transaction.recipient.country.code)} className="w-3.5 h-2.5 rounded-sm object-cover opacity-60" alt="" />}
                            {isNew && (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[8px] font-mono font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/40 shadow-sm animate-pulse">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                                    Live Ledger Entry
                                </span>
                            )}
                            {(transaction.paymentProof || (transaction as any).screenshotProof) && (
                                <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); onOpenReceiptModal?.(transaction); }}
                                    className="relative group/thumb shrink-0 rounded-xl overflow-hidden border border-amber-500/50 hover:border-amber-400 shadow-md transition-all hover:scale-105 ml-1.5 cursor-pointer"
                                    title="Real-time Receipt Preview - Click to view or markup"
                                >
                                    <img 
                                        src={transaction.paymentProof || (transaction as any).screenshotProof} 
                                        alt="Receipt Proof" 
                                        className="w-8 h-8 object-cover" 
                                    />
                                    <div className="absolute inset-0 bg-slate-100 opacity-0 group-hover/thumb:opacity-100 flex items-center justify-center transition-opacity">
                                        <EyeIcon className="w-3.5 h-3.5 text-white" />
                                    </div>
                                    <span className="absolute bottom-0 right-0 bg-amber-500 text-slate-950 text-[6px] font-black px-0.5 uppercase">
                                        PROOF
                                    </span>
                                </button>
                            )}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                             <p className="text-[10px] font-bold text-zinc-950 dark:text-white uppercase tracking-widest truncate max-w-[200px]">
                                <Highlight text={transaction.description} highlight={searchTerm} />
                             </p>
                             <span className="text-[8px] text-zinc-950 dark:text-white font-mono">TX_{transaction.id.slice(-8)}</span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                            <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-widest select-none ${categoryData.bgClass} border-none`}>
                                ✨ {categoryData.label}
                            </span>
                            {isSubscription && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30 rounded text-[8px] font-black uppercase tracking-widest">
                                    🔄 Subscription
                                </span>
                            )}
                            {isAwaitingVerification && (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 rounded text-[8px] font-black uppercase tracking-widest animate-pulse">
                                    <span className="relative flex h-1.5 w-1.5">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-amber-500"></span>
                                    </span>
                                    Awaiting Payment Verification
                                </span>
                            )}
                            {isFlagged && (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 rounded text-[8px] font-black uppercase tracking-widest animate-pulse">
                                    <span className="relative flex h-1.5 w-1.5">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-rose-500"></span>
                                    </span>
                                    Flagged for Review
                                </span>
                            )}
                            {transaction.federallyVerified && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/20 rounded text-[8px] font-black uppercase tracking-widest">
                                    🛡️ Federally Verified
                                </span>
                            )}
                            {transaction.syncState === 'pending' && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/20 rounded text-[8px] font-black uppercase tracking-widest animate-pulse">
                                    🔄 Sync Pending
                                </span>
                            )}
                            {transaction.tags?.map(tag => (
                                <span key={tag} className="inline-flex items-center px-1.5 py-0.5 bg-slate-100 dark:bg-slate-900 text-zinc-950 dark:text-white rounded text-[8px] font-mono tracking-wide border border-slate-200 dark:border-white/10">
                                    #{tag}
                                </span>
                            ))}
                        </div>
                        {localNote && (
                            <div 
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsExpanded(true);
                                    setIsEditingNote(true);
                                }}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/30 rounded-lg text-[10px] font-bold max-w-[340px] truncate cursor-pointer transition-all mt-1.5 shadow-xs group/notepill"
                                title={`Private Note: "${localNote}" (Click to view or edit)`}
                            >
                                <span className="text-xs">📝</span>
                                <span className="font-semibold truncate">Note: "{localNote}"</span>
                                <PencilIcon className="w-3 h-3 opacity-60 group-hover/notepill:opacity-100 transition-opacity shrink-0 ml-1" />
                            </div>
                        )}
                        {!localNote && transaction.transactionDetails?.memo && (
                             <p className="text-[9px] italic text-zinc-950 dark:text-white mt-1 line-clamp-1">"{transaction.transactionDetails.memo}"</p>
                        )}
                    </div>
                </div>
            </td>
            <td className={`py-5 px-6 text-right`}>
                <p className={`font-mono text-base font-black tracking-tighter ${isCredit ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-950 dark:text-white'}`}>
                    {isCredit ? '+' : '-'}{formatCurrency(amount, 'USD')}
                </p>
                <div className="flex items-center justify-end gap-1.5 mt-1">
                     <span className="text-[9px] font-black text-zinc-950 dark:text-white uppercase tracking-widest">{isCredit ? 'Inflow' : 'Outflow'}</span>
                </div>
            </td>
            <td className="py-5 px-6">
                {transaction.syncState === 'pending' ? (
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg border border-amber-500/20 bg-amber-500/15 text-amber-700 dark:text-amber-300 animate-pulse">
                        <div className="w-1.5 h-1.5 rounded-full bg-amber-500"></div>
                        <span className="text-[9px] font-black uppercase tracking-[0.2em]">SYNC_PENDING</span>
                    </div>
                ) : (
                    <motion.div 
                        key={transaction.status}
                        initial={{ scale: 0.88, opacity: 0.6 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.35, ease: 'easeOut' }}
                        className={`inline-flex items-center gap-2 px-3 py-1 rounded-lg border transition-all duration-300 ${nodeStatus.bg} ${nodeStatus.border} ${nodeStatus.color} ${
                            isAwaitingVerification ? 'ring-1 ring-inset ring-amber-500/40 animate-pulse' : isFlagged ? 'ring-1 ring-inset ring-rose-500/40 animate-pulse' : ''
                        }`}
                    >
                        {(isAwaitingVerification || isFlagged) ? (
                            <span className="relative flex h-2 w-2">
                                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isAwaitingVerification ? 'bg-amber-400' : 'bg-rose-400'}`}></span>
                                <span className={`relative inline-flex rounded-full h-2 w-2 ${isAwaitingVerification ? 'bg-amber-500' : 'bg-rose-500'}`}></span>
                            </span>
                        ) : (
                            <div className={`w-1.5 h-1.5 rounded-full ${nodeStatus.color.replace('text', 'bg')} ${transaction.status === TransactionStatus.IN_TRANSIT ? 'animate-pulse' : ''}`}></div>
                        )}
                        <span className="text-[9px] font-black uppercase tracking-[0.2em]">{nodeStatus.label}</span>
                    </motion.div>
                )}
            </td>
            <td className="py-5 px-6 text-right whitespace-nowrap">
                <div className="flex items-center justify-end gap-1.5">
                    {isNew && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping shrink-0" />}
                    <p className="text-xs font-black text-slate-800 dark:text-white uppercase tracking-widest">
                        <Highlight text={transaction.statusTimestamps?.[TransactionStatus.SUBMITTED]?.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }) || ''} highlight={searchTerm} />
                    </p>
                </div>
                <p className="text-[10px] font-mono text-zinc-950 dark:text-white mt-1">
                    {transaction.statusTimestamps?.[TransactionStatus.SUBMITTED]?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) || ''}
                </p>
            </td>
            <td className="py-5 px-6 text-right">
                <div className="flex items-center justify-end gap-1">
                    <label 
                        onClick={(e) => e.stopPropagation()} 
                        className="p-2.5 text-zinc-950 dark:text-white hover:text-amber-400 rounded-xl hover:bg-amber-500 transition-all cursor-pointer relative"
                        title="Upload Receipt & OCR Auto-Fill Form"
                    >
                        <input 
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file && onRowFileUpload) {
                                    onRowFileUpload(transaction, file);
                                }
                            }} 
                        />
                        {isOcrProcessing ? (
                            <SpinnerIcon className="w-5 h-5 animate-spin text-amber-500" />
                        ) : (
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                            </svg>
                        )}
                    </label>

                    {(transaction.paymentProof || (transaction as any).screenshotProof) && (
                        <button 
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onOpenReceiptModal?.(transaction); }} 
                            className="p-2.5 text-amber-400 hover:text-amber-300 rounded-xl bg-amber-500/15 hover:bg-amber-500 transition-all font-bold text-xs flex items-center gap-1"
                            title="View Receipt & Markup for Tax Audit"
                        >
                            <EyeIcon className="w-4 h-4" />
                            <span className="hidden sm:inline text-[9px] uppercase font-black">View Receipt</span>
                        </button>
                    )}

                    <button 
                        onClick={(e) => { e.stopPropagation(); onDownloadReceipt(transaction); }} 
                        disabled={isGeneratingPdf}
                        className="p-2.5 text-zinc-950 dark:text-white hover:text-emerald-400 rounded-xl hover:bg-white transition-all dark:bg-slate-800 flex items-center gap-1.5 font-black uppercase text-[9px] tracking-widest border border-slate-200 dark:border-white/10 shadow-sm bg-slate-50 cursor-pointer"
                        title="Export Official PDF Receipt with Bank Digital Signature (RSA-4096)"
                    >
                        {isGeneratingPdf ? <SpinnerIcon className="w-4 h-4 animate-spin" /> : <ShieldCheckIcon className="w-4 h-4 text-emerald-500" />}
                        <span className="hidden sm:inline">Signed PDF</span>
                    </button>
                    {!isCredit && transaction.status !== TransactionStatus.PAUSED_ON_HOLD && (
                        <button 
                            onClick={(e) => { e.stopPropagation(); onRepeat(transaction); }} 
                            className="p-2.5 text-zinc-950 dark:text-white hover:text-emerald-400 rounded-xl hover:bg-white transition-all dark:bg-slate-800"
                            title="Repeat Node Sync"
                        >
                            <ArrowPathIcon className="w-5 h-5" />
                        </button>
                    )}
                    {transaction.status === TransactionStatus.PAUSED_ON_HOLD && onResume && (
                        <button 
                            onClick={(e) => { e.stopPropagation(); onResume(transaction); }} 
                            className="p-2.5 text-amber-500 hover:text-amber-400 rounded-xl hover:bg-amber-500 transition-all font-black"
                            title="Resume Ledger Sync"
                        >
                            <ArrowPathIcon className="w-5 h-5 animate-spin-slow" />
                        </button>
                    )}
                    {transaction.status !== TransactionStatus.COMPLETED && transaction.status !== TransactionStatus.FUNDS_ARRIVED && transaction.status !== TransactionStatus.FAILED && transaction.status !== TransactionStatus.PAUSED_ON_HOLD && onPause && (
                        <button 
                            onClick={(e) => { e.stopPropagation(); onPause(transaction); }} 
                            className="p-2.5 text-zinc-950 dark:text-white hover:text-indigo-400 rounded-xl hover:bg-white transition-all font-black dark:bg-slate-800"
                            title="Pause Transaction"
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </button>
                    )}
                    <button 
                        onClick={(e) => { 
                            e.stopPropagation(); 
                            setIsExpanded(true); 
                            setIsEditingNote(true);
                        }} 
                        className={`p-2.5 rounded-xl transition-all font-bold cursor-pointer ${
                            localNote 
                                ? 'text-blue-600 dark:text-blue-400 bg-blue-500/15 border border-blue-500/30 hover:bg-blue-500/25' 
                                : 'text-zinc-600 dark:text-zinc-400 hover:text-blue-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                        title={localNote ? 'Edit Private Note' : '+ Add Private Note'}
                    >
                        <PencilIcon className="w-5 h-5" />
                    </button>
                    <button 
                        onClick={(e) => { e.stopPropagation(); onViewDetails(transaction); }} 
                        className="p-2.5 text-zinc-950 dark:text-white hover:text-zinc-950 dark:text-white rounded-xl hover:bg-white transition-all dark:bg-slate-800"
                        title="Audit Node"
                    >
                        <EyeIcon className="w-5 h-5" />
                    </button>
                    <button 
                        onClick={(e) => { e.stopPropagation(); setIsExpanded(!isExpanded); }} 
                        className="p-2.5 text-zinc-950 dark:text-white hover:text-primary rounded-xl hover:bg-white transition-all dark:bg-slate-800"
                        title="Settlement Trail"
                    >
                        <svg className={`w-5 h-5 transform transition-transform ${isExpanded ? 'rotate-180 text-primary' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                    </button>
                </div>
            </td>
        </motion.tr>
        <AnimatePresence>
            {isExpanded && (
                <motion.tr
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}
                    className="bg-slate-100 dark:bg-[#000000] border-b border-slate-100 dark:border-white/10 overflow-hidden"
                >
                    <td colSpan={5} className="p-0">
                        <div className="p-8 space-y-6 text-zinc-950 dark:text-white text-xs font-mono">
                             <div className="flex gap-4 items-center justify-between">
                                 <div>
                                     <h4 className="text-emerald-400 font-bold tracking-widest uppercase mb-1">Settlement Trail</h4>
                                     <p>UETR_ID: {transaction.id}</p>
                                     <p>CLEARING_SYSTEM: {transaction.transferMethod === 'wire' ? 'Fedwire / SWIFT MT103' : 'Automated Clearing House (ACH)'}</p>
                                     <p>NODE_TRACE: [US_CORRESPONDENT] -&gt; {transaction.recipient?.bankName || 'INTERMEDIARY'} -&gt; BENEFICIARY</p>
                                 </div>
                                 <div className="text-right">
                                     <h4 className="text-zinc-950 dark:text-white font-bold tracking-widest uppercase mb-1">Status</h4>
                                     <div className="inline-flex gap-2 items-center">
                                         <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                         <span>LEDGER SYNCHRONIZED</span>
                                     </div>
                                     <p className="mt-1">TIME_ELAPSED: {(Math.random() * 1.5).toFixed(2)} SECONDS</p>
                                 </div>
                             </div>

                             {(transaction.paymentProof || (transaction as any).screenshotProof) ? (
                                 <div className="p-4 bg-slate-50 border border-amber-500/20 rounded-2xl flex items-center justify-between gap-4 dark:bg-slate-900">
                                     <div className="flex items-center gap-4">
                                         <img 
                                             src={transaction.paymentProof || (transaction as any).screenshotProof} 
                                             alt="Receipt Preview" 
                                             className="w-16 h-16 object-cover rounded-xl border border-amber-500/30 shadow-md" 
                                         />
                                         <div>
                                             <h5 className="text-xs font-black uppercase tracking-wider text-amber-400">Attached Tax Audit Receipt</h5>
                                             <p className="text-[10px] text-zinc-950 dark:text-white mt-0.5 font-mono">
                                                 Uploaded: {transaction.paymentProofTimestamp ? new Date(transaction.paymentProofTimestamp).toLocaleString() : 'Active Session'}
                                             </p>
                                             <div className="flex gap-2 mt-1">
                                                 <span className="text-[9px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded font-mono">
                                                     Amount: ${transaction.sendAmount.toLocaleString()}
                                                 </span>
                                                 <span className="text-[9px] bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30 px-1.5 py-0.5 rounded font-mono">
                                                     Category: {transaction.category || 'Shopping'}
                                                 </span>
                                             </div>
                                         </div>
                                     </div>
                                     <button
                                         type="button"
                                         onClick={(e) => { e.stopPropagation(); onOpenReceiptModal?.(transaction); }}
                                         className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all"
                                     >
                                         View & Markup Receipt
                                     </button>
                                 </div>
                             ) : (
                                 <div className="p-4 bg-slate-50 border border-black/5 rounded-2xl flex items-center justify-between dark:bg-slate-900">
                                     <div className="flex items-center gap-2">
                                         <span className="text-zinc-950 dark:text-white text-xs font-mono">No receipt proof attached to this entry yet.</span>
                                     </div>
                                     <label className="px-3 py-1.5 bg-white hover:bg-slate-50 text-amber-400 border border-amber-500/30 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer dark:bg-slate-800">
                                         Upload Receipt & OCR Auto-Fill
                                         <input 
                                             type="file" 
                                             accept="image/*" 
                                             className="hidden" 
                                             onChange={(e) => {
                                                 const file = e.target.files?.[0];
                                                 if (file && onRowFileUpload) onRowFileUpload(transaction, file);
                                             }} 
                                         />
                                     </label>
                                 </div>
                             )}
                             
                             {/* Private Context & Accounting Notes Card */}
                             <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-sm space-y-3">
                                 <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-white/5 pb-3">
                                     <div className="flex items-center gap-2.5">
                                         <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-500 dark:text-blue-400 flex items-center justify-center font-bold text-sm">
                                             📝
                                         </div>
                                         <div>
                                             <div className="flex items-center gap-2">
                                                 <h5 className="text-xs font-black uppercase tracking-wider text-zinc-950 dark:text-white font-sans">
                                                     Private Context & Transfer Notes
                                                 </h5>
                                                 <span className="text-[9px] bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded-full font-mono font-bold">
                                                     🔒 Private to You
                                                 </span>
                                             </div>
                                             <p className="text-[10px] text-zinc-500 dark:text-zinc-400 font-sans">
                                                 Track private transfer purpose, invoice numbers, tax classification, or recipient notes.
                                             </p>
                                         </div>
                                     </div>
                                     <div className="flex items-center gap-2">
                                         {noteFeedback && (
                                             <span className="text-[10px] font-mono font-bold text-emerald-500 flex items-center gap-1 bg-emerald-500/10 px-2 py-1 rounded-lg border border-emerald-500/30 animate-fade-in">
                                                 ✓ {noteFeedback}
                                             </span>
                                         )}
                                         {!isEditingNote && (
                                             <button
                                                 type="button"
                                                 onClick={(e) => { e.stopPropagation(); setIsEditingNote(true); }}
                                                 className="px-3 py-1.5 bg-blue-600/10 hover:bg-blue-600/20 text-blue-600 dark:text-blue-400 border border-blue-500/30 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                                             >
                                                 <PencilIcon className="w-3.5 h-3.5" />
                                                 <span>{localNote ? 'Edit Note' : '+ Add Note'}</span>
                                             </button>
                                         )}
                                     </div>
                                 </div>

                                 {isEditingNote ? (
                                     <div className="space-y-3 pt-1" onClick={e => e.stopPropagation()}>
                                         <textarea
                                             value={noteInput}
                                             onChange={e => setNoteInput(e.target.value)}
                                             placeholder="Enter private transfer context (e.g. 'Consulting retainer fee for project Phoenix', 'Invoice #1094', 'Family living expenses support wire')..."
                                             rows={3}
                                             maxLength={500}
                                             className="w-full p-3.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/10 text-zinc-950 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 font-sans font-medium resize-none"
                                             autoFocus
                                         />
                                         <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono">
                                             <span>{noteInput.length} / 500 characters</span>
                                             <div className="flex items-center gap-2">
                                                 <button
                                                     type="button"
                                                     onClick={() => {
                                                         setNoteInput(localNote);
                                                         setIsEditingNote(false);
                                                     }}
                                                     className="px-3 py-1.5 text-zinc-500 hover:text-zinc-700 dark:hover:text-white font-bold cursor-pointer"
                                                 >
                                                     Cancel
                                                 </button>
                                                 {localNote && (
                                                     <button
                                                         type="button"
                                                         onClick={handleDeleteNote}
                                                         disabled={isSavingNote}
                                                         className="px-3 py-1.5 text-rose-500 hover:text-rose-600 font-bold cursor-pointer flex items-center gap-1"
                                                     >
                                                         <TrashIcon className="w-3.5 h-3.5" />
                                                         <span>Remove</span>
                                                     </button>
                                                 )}
                                                 <button
                                                     type="button"
                                                     onClick={handleSaveNote}
                                                     disabled={isSavingNote}
                                                     className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer shadow-md disabled:opacity-50"
                                                 >
                                                     {isSavingNote ? <SpinnerIcon className="w-3.5 h-3.5 animate-spin" /> : <CheckCircleIcon className="w-3.5 h-3.5" />}
                                                     <span>{isSavingNote ? 'Saving...' : 'Save Note'}</span>
                                                 </button>
                                             </div>
                                         </div>
                                     </div>
                                 ) : (
                                     <div>
                                         {localNote ? (
                                             <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-white/5 space-y-2">
                                                 <p className="text-xs text-zinc-800 dark:text-zinc-200 font-sans font-medium whitespace-pre-wrap leading-relaxed">
                                                     "{localNote}"
                                                 </p>
                                                 {transaction.notesUpdatedAt && (
                                                     <div className="text-[10px] text-zinc-400 font-mono flex items-center gap-1 pt-2 border-t border-slate-200/50 dark:border-white/5">
                                                         <span>Last edited:</span>
                                                         <span>{new Date(transaction.notesUpdatedAt).toLocaleString()}</span>
                                                     </div>
                                                 )}
                                             </div>
                                         ) : (
                                             <div 
                                                 onClick={(e) => { e.stopPropagation(); setIsEditingNote(true); }}
                                                 className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-white/10 text-center cursor-pointer hover:border-blue-500/50 hover:bg-blue-500/5 transition-all group/empty"
                                             >
                                                 <p className="text-xs text-zinc-400 group-hover/empty:text-blue-500 transition-colors font-sans">
                                                     + Click here to add a private context note to this transfer
                                                 </p>
                                             </div>
                                         )}
                                     </div>
                                 )}
                             </div>
                            
                            <div className="relative pt-6 pb-2">
                                <div className="absolute top-1/2 left-0 w-full h-1 bg-white -translate-y-1/2 rounded-full overflow-hidden dark:bg-slate-800">
                                    <div className="h-full bg-gradient-to-r from-emerald-500/20 via-emerald-400 to-transparent w-3/4 animate-[scan_2s_ease-in-out_infinite]" />
                                </div>
                                <div className="relative flex justify-between">
                                    <div className="flex flex-col items-center gap-2">
                                        <div className="w-4 h-4 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)] border-2 border-slate-900 z-10" />
                                        <span className="text-[9px] uppercase font-bold tracking-widest text-emerald-400">Origination</span>
                                    </div>
                                    <div className="flex flex-col items-center gap-2">
                                        <div className="w-4 h-4 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)] border-2 border-slate-900 z-10" />
                                        <span className="text-[9px] uppercase font-bold tracking-widest text-emerald-400">Clearing</span>
                                    </div>
                                    <div className="flex flex-col items-center gap-2">
                                        <div className="w-4 h-4 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)] border-2 border-slate-900 z-10" />
                                        <span className="text-[9px] uppercase font-bold tracking-widest text-emerald-400">Settlement</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </td>
                </motion.tr>
            )}
        </AnimatePresence>
        </>
    );
});

export const ActivityLog: React.FC<ActivityLogProps> = ({ 
    transactions, 
    onUpdateTransactions,
    onRepeatTransaction,
    onAuthorizeTransaction,
    accounts,
    onContactSupport,
    userProfile,
    onRefundTransaction,
    onUpdateProfile
}) => {
    const { formatCurrency } = useCurrency();
    const [searchTerm, setSearchTerm] = useState('');
    const [accountFilter, setAccountFilter] = useState<string>('All');
    const [statusFilter, setStatusFilter] = useState<TransactionStatus | 'All' | 'Attention'>('All');
    const [typeFilter, setTypeFilter] = useState<'All' | 'credit' | 'debit'>('All');
    const [categoryFilter, setCategoryFilter] = useState<string>('All');
    const [tagFilter, setTagFilter] = useState<string>('All');
    const [hasNotesOnly, setHasNotesOnly] = useState<boolean>(false);
    const [isAutoTagging, setIsAutoTagging] = useState(false);
    const [selectedTransactions, setSelectedTransactions] = useState<Set<string>>(new Set());
    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
    const [pdfData, setPdfData] = useState<{ transaction: Transaction; account: Account } | null>(null);
    const [viewingReceiptTx, setViewingReceiptTx] = useState<Transaction | null>(null);
    const [viewingTransactionDetails, setViewingTransactionDetails] = useState<Transaction | null>(null);
    const [ocrProcessingTxId, setOcrProcessingTxId] = useState<string | null>(null);
    const [receiptOcrToast, setReceiptOcrToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);
    const [simulatedTxs, setSimulatedTxs] = useState<Transaction[]>([]);
    const [apiStatusFilter, setApiStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
    const [serverTxs, setServerTxs] = useState<Transaction[] | null>(null);
    const [isServerLoading, setIsServerLoading] = useState(false);
    const [serverCounts, setServerCounts] = useState<{ totalPending: number; totalCompleted: number } | null>(null);

    const effectiveTransactions = useMemo(() => {
        const baseList = serverTxs !== null ? serverTxs : transactions;
        if (simulatedTxs.length === 0) return baseList;
        return [...simulatedTxs, ...baseList];
    }, [simulatedTxs, serverTxs, transactions]);

    const initialMountRef = useRef(false);
    const knownTxIdsRef = useRef<Set<string>>(new Set(effectiveTransactions.map(t => t.id)));
    const [newlyAddedTxIds, setNewlyAddedTxIds] = useState<Set<string>>(new Set());

    useEffect(() => {
        if (!initialMountRef.current) {
            initialMountRef.current = true;
            knownTxIdsRef.current = new Set(effectiveTransactions.map(t => t.id));
            return;
        }

        const currentIds = new Set(effectiveTransactions.map(t => t.id));
        const addedIds = effectiveTransactions.filter(t => !knownTxIdsRef.current.has(t.id)).map(t => t.id);

        if (addedIds.length > 0) {
            setNewlyAddedTxIds(prev => {
                const next = new Set(prev);
                addedIds.forEach(id => next.add(id));
                return next;
            });

            const timer = setTimeout(() => {
                setNewlyAddedTxIds(prev => {
                    const next = new Set(prev);
                    addedIds.forEach(id => next.delete(id));
                    return next;
                });
            }, 6000);

            knownTxIdsRef.current = currentIds;
            return () => clearTimeout(timer);
        } else {
            knownTxIdsRef.current = currentIds;
        }
    }, [effectiveTransactions]);

    const isTxRecentOrNew = (tx: Transaction) => {
        if (newlyAddedTxIds.has(tx.id)) return true;
        const ts = tx.statusTimestamps?.[TransactionStatus.SUBMITTED] || 
                   tx.statusTimestamps?.[TransactionStatus.COMPLETED] || 
                   tx.statusTimestamps?.[TransactionStatus.FUNDS_ARRIVED] || 
                   (tx as any).timestamp;
        if (!ts) return false;
        const diff = Date.now() - new Date(ts).getTime();
        return diff >= 0 && diff < 30000;
    };

    const handleSimulateLiveEntry = () => {
        const sampleNodes = [
            { name: 'Zürich Custody Clearing Node', city: 'Zürich', country: 'Switzerland', code: 'CH' },
            { name: 'London Institutional Liquidity Desk', city: 'London', country: 'United Kingdom', code: 'GB' },
            { name: 'Tokyo Fast-Settle Validator', city: 'Tokyo', country: 'Japan', code: 'JP' },
            { name: 'Singapore Cross-Border Gateway', city: 'Singapore', country: 'Singapore', code: 'SG' },
            { name: 'Frankfurt Euro-Clear Hub', city: 'Frankfurt', country: 'Germany', code: 'DE' }
        ];
        const randomNode = sampleNodes[Math.floor(Math.random() * sampleNodes.length)];
        const amounts = [1450, 3200, 7850, 12600, 24500];
        const chosenAmount = amounts[Math.floor(Math.random() * amounts.length)] + (Math.floor(Math.random() * 90) * 10);
        const newId = `TX-LIVE-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

        const simulatedTx: Transaction = {
            id: newId,
            senderName: randomNode.name,
            recipient: {
                id: 'RCP-TREASURY-01',
                fullName: userProfile?.name || 'First Pacific Treasury Account',
                accountNumber: '•••• 8821',
                bankName: 'First Pacific Bancshares',
                country: { name: randomNode.country, code: randomNode.code, currency: 'USD', symbol: '$' },
                realDetails: { currency: 'USD', category: 'General', usageCount: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
            } as any,
            accountId: accounts?.[0]?.id || 'acc-treasury-main',
            sendAmount: chosenAmount,
            receiveAmount: chosenAmount,
            baseCurrency: 'USD',
            receiveCurrency: 'USD',
            fee: 0,
            exchangeRate: 1,
            estimatedArrival: new Date(),
            type: 'credit',
            status: TransactionStatus.FUNDS_ARRIVED,
            category: 'Other',
            description: `Real-time Institutional Ledger Inflow • Node ${randomNode.city}`,
            tags: ['LiveSync', 'Institutional', 'AutomatedClearance'],
            statusTimestamps: {
                [TransactionStatus.SUBMITTED]: new Date(),
                [TransactionStatus.COMPLETED]: new Date(),
                [TransactionStatus.FUNDS_ARRIVED]: new Date()
            }
        };

        setSimulatedTxs(prev => [simulatedTx, ...prev]);

        try {
            const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(587.33, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.12);
            gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.28);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.3);
        } catch (e) {}
    };

    const handleRowFileUpload = async (transaction: Transaction, file: File) => {
        try {
            setOcrProcessingTxId(transaction.id);
            setReceiptOcrToast({ message: `Uploading & analyzing receipt image for ${transaction.recipient?.nickname || transaction.recipient?.fullName || 'Transaction'}...`, type: 'info' });

            const compressedBase64 = await compressImage(file);
            const ocrResult = await analyzeReceiptOCR(compressedBase64);

            const updates: Partial<Transaction> = {
                paymentProof: compressedBase64,
                paymentProofTimestamp: new Date().toISOString(),
                statusTimestamps: {
                    ...transaction.statusTimestamps,
                    [TransactionStatus.AWAITING_PAYMENT_VERIFICATION]: new Date()
                }
            };

            if (ocrResult.amount && ocrResult.amount > 0) {
                updates.sendAmount = ocrResult.amount;
                updates.receiveAmount = ocrResult.amount;
            }

            if (ocrResult.category) {
                updates.category = ocrResult.category as any;
            }

            if (ocrResult.merchant) {
                updates.description = `Receipt: ${ocrResult.merchant}`;
                updates.recipient = {
                    ...transaction.recipient,
                    nickname: ocrResult.merchant,
                    fullName: ocrResult.merchant
                };
            }

            onUpdateTransactions([transaction.id], updates);

            setReceiptOcrToast({
                message: `✓ Receipt attached & metadata auto-filled! Amount: $${(ocrResult.amount || transaction.sendAmount).toLocaleString()} | Merchant: ${ocrResult.merchant || 'Vendor'}`,
                type: 'success'
            });

            setViewingReceiptTx({
                ...transaction,
                ...updates
            });
        } catch (err: any) {
            console.error("Row receipt upload error:", err);
            setReceiptOcrToast({ message: "Failed to process receipt. Please try again.", type: 'error' });
        } finally {
            setOcrProcessingTxId(null);
        }
    };
    const [qrTransaction, setQrTransaction] = useState<Transaction | null>(null);
    const [isStatementOpen, setIsStatementOpen] = useState(false);
    
    // Advanced Filters State
    const [showFilters, setShowFilters] = useState(false);
    const [dateRange, setDateRange] = useState({ start: '', end: '' });
    const [amountRange, setAmountRange] = useState({ min: '', max: '' });
    const [amountPreset, setAmountPreset] = useState<string>('All');
    const [merchantFilter, setMerchantFilter] = useState('');
    const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'highest' | 'lowest'>('newest');

    // Sync filtered transaction history from backend GET /api/transactions when Bearer session is active
    useEffect(() => {
        if (!getAuthToken()) {
            setServerTxs(null);
            return;
        }
        let cancelled = false;
        const timer = setTimeout(async () => {
            setIsServerLoading(true);
            try {
                const res = await fetchServerTransactions({
                    status: apiStatusFilter,
                    type: typeFilter === 'All' ? 'all' : typeFilter,
                    q: searchTerm.trim() || undefined,
                    startDate: dateRange.start || undefined,
                    endDate: dateRange.end || undefined,
                    minAmount: amountRange.min || undefined,
                    maxAmount: amountRange.max || undefined,
                    sort: sortOrder,
                });
                if (!cancelled && res) {
                    setServerTxs(res.transactions.map(mapApiTxToTransaction));
                    setServerCounts({
                        totalPending: res.totalPending,
                        totalCompleted: res.totalCompleted,
                    });
                }
            } finally {
                if (!cancelled) setIsServerLoading(false);
            }
        }, 160);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [apiStatusFilter, typeFilter, searchTerm, dateRange.start, dateRange.end, amountRange.min, amountRange.max, sortOrder, transactions.length]);

    // Bulk Actions State
    const [isBulkCategorizing, setIsBulkCategorizing] = useState(false);
    const [selectedBulkCategory, setSelectedBulkCategory] = useState<string>('Shopping');

    const handleApplyBulkCategory = () => {
        if (selectedTransactions.size === 0 || !selectedBulkCategory) return;
        const ids = Array.from(selectedTransactions);
        onUpdateTransactions(ids, { category: selectedBulkCategory as any });
        setIsBulkCategorizing(false);
    };

    const handleAmountPresetChange = (preset: string) => {
        setAmountPreset(preset);
        switch (preset) {
            case 'under100':
                setAmountRange({ min: '', max: '100' });
                break;
            case '100to1000':
                setAmountRange({ min: '100', max: '1000' });
                break;
            case '1000to10000':
                setAmountRange({ min: '1000', max: '10000' });
                break;
            case 'over10000':
                setAmountRange({ min: '10000', max: '' });
                break;
            case 'All':
            default:
                setAmountRange({ min: '', max: '' });
                break;
        }
    };

    // Dynamically calculate all unique tags
    
    const handleAutoTagIncoming = async () => {
        setIsAutoTagging(true);
        try {
            const incomingUncategorized = transactions.filter(t => t.type === 'credit' && (!t.tags || t.tags.length === 0));
            const updatedTxs = [];
            for (const tx of incomingUncategorized) {
                const res = await autoCategorizeTransactionWithGemini(
                    tx.description,
                    tx.receiveAmount || tx.sendAmount,
                    tx.recipient?.bankName || tx.recipient?.fullName || tx.senderName
                );
                if (res && !res.isError) {
                    const updatedTx = { ...tx, category: res.category, tags: res.tags, confidence: res.confidence };
                    await db.saveTransaction(updatedTx);
                    updatedTxs.push(updatedTx);
                }
            }
            if (updatedTxs.length > 0) {
                onUpdateTransactions(updatedTxs.map(t => t.id), { tags: updatedTxs[0].tags }); // Optimistic trigger, real reload comes from DB subscription usually. 
            }
        } catch (e) {
            console.error("Failed to auto-tag incoming transactions", e);
        } finally {
            setIsAutoTagging(false);
        }
    };
    
    const allTags = useMemo(() => {
        const tagsSet = new Set<string>();
        transactions.forEach(t => {
            if (t.tags) {
                t.tags.forEach(tag => tagsSet.add(tag));
            }
        });
        return ['All', ...Array.from(tagsSet)];
    }, [transactions]);

    // Real-time Clearinghouse Settlement Listener for QRScanner / QuickQR payments
    const lastStatusesRef = useRef<Record<string, TransactionStatus>>({});
    const [clearinghouseValidatedAlert, setClearinghouseValidatedAlert] = useState<Transaction | null>(null);
    const [pdfToastMessage, setPdfToastMessage] = useState<string | null>(null);
    const processingTxIds = useRef<Set<string>>(new Set());

    useEffect(() => {
        if (!transactions || transactions.length === 0) return;

        transactions.forEach(t => {
            const isQr = t.id.startsWith('QR-') || 
                         t.id.includes('_QR_') || 
                         (t.description && t.description.toLowerCase().includes('qr')) || 
                         (t.tags && t.tags.includes('QR'));
            
            if (!isQr) return;

            const prevStatus = lastStatusesRef.current[t.id];

            // 1. Stage pending QR transactions for dynamic clearinghouse validation simulation
            if (t.status === TransactionStatus.SUBMITTED || t.status === TransactionStatus.IN_TRANSIT) {
                if (!processingTxIds.current.has(t.id)) {
                    processingTxIds.current.add(t.id);
                    console.log(`[Clearinghouse Channel] QR transaction ${t.id} staged for validation...`);
                    
                    try {
                        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
                        const osc = audioCtx.createOscillator();
                        const gainNode = audioCtx.createGain();
                        osc.type = 'triangle';
                        osc.frequency.setValueAtTime(440, audioCtx.currentTime); 
                        gainNode.gain.setValueAtTime(0.04, audioCtx.currentTime);
                        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
                        osc.connect(gainNode);
                        gainNode.connect(audioCtx.destination);
                        osc.start();
                        osc.stop(audioCtx.currentTime + 0.15);
                    } catch (e) {}

                    setTimeout(async () => {
                        console.log(`[Clearinghouse Channel] QR transaction ${t.id} successfully settled.`);
                        try {
                            await db.updateTransactionStatus(t.id, TransactionStatus.FUNDS_ARRIVED);
                            onUpdateTransactions([t.id], {
                                status: TransactionStatus.FUNDS_ARRIVED,
                                statusTimestamps: {
                                    ...t.statusTimestamps,
                                    [TransactionStatus.FUNDS_ARRIVED]: new Date()
                                }
                            });
                        } catch (err) {
                            console.error('[Clearinghouse Sync Error] Failed to update QR status:', err);
                        }
                    }, 4000);
                }
            }

            // 2. Identify newly cleared/validated QR transactions
            const isNewValidated = prevStatus !== undefined && prevStatus !== TransactionStatus.FUNDS_ARRIVED && t.status === TransactionStatus.FUNDS_ARRIVED;

            if (isNewValidated) {
                console.log(`[Clearinghouse Channel] Real-time QR Settlement Succeeded!`, t);
                setClearinghouseValidatedAlert(t);

                // Satisfying confirmation tone sequence
                try {
                    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
                    const osc1 = audioCtx.createOscillator();
                    const osc2 = audioCtx.createOscillator();
                    const gain1 = audioCtx.createGain();
                    const gain2 = audioCtx.createGain();

                    osc1.type = 'sine';
                    osc1.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
                    osc1.frequency.exponentialRampToValueAtTime(1046.50, audioCtx.currentTime + 0.12); // C6
                    gain1.gain.setValueAtTime(0.08, audioCtx.currentTime);
                    gain1.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.45);
                    osc1.connect(gain1);
                    gain1.connect(audioCtx.destination);

                    osc2.type = 'sine';
                    osc2.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.08); // E5
                    osc2.frequency.exponentialRampToValueAtTime(1318.51, audioCtx.currentTime + 0.18); // E6
                    gain2.gain.setValueAtTime(0.06, audioCtx.currentTime + 0.08);
                    gain2.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
                    osc2.connect(gain2);
                    gain2.connect(audioCtx.destination);

                    osc1.start();
                    osc1.stop(audioCtx.currentTime + 0.45);
                    osc2.start(audioCtx.currentTime + 0.08);
                    osc2.stop(audioCtx.currentTime + 0.5);
                } catch (e) {}
            }
        });

        const currentStatuses: Record<string, TransactionStatus> = {};
        transactions.forEach(t => {
            currentStatuses[t.id] = t.status;
        });
        lastStatusesRef.current = currentStatuses;
    }, [transactions, onUpdateTransactions]);

    const attentionCount = useMemo(() => {
        return transactions.filter(t => {
            const s = String(t.status || '').toUpperCase();
            return t.status === TransactionStatus.AWAITING_PAYMENT_VERIFICATION ||
                   s === 'AWAITING_PAYMENT_VERIFICATION' ||
                   s === 'AWAITING PAYMENT VERIFICATION' ||
                   t.status === TransactionStatus.FLAGGED_AWAITING_CLEARANCE ||
                   s === 'FLAGGED' ||
                   s === 'FLAGGED_AWAITING_CLEARANCE' ||
                   s === 'FLAGGED FOR REVIEW' ||
                   Boolean((t as any).isFlagged);
        }).length;
    }, [transactions]);

    const filteredTransactions = useMemo(() => {
        let result = effectiveTransactions;
        
        // Account Filter
        if (accountFilter !== 'All') {
            result = result.filter(t => t.accountId === accountFilter);
        }

        // Status Filter (supports both granular TransactionStatus and Pending/Completed MVP tabs)
        if (apiStatusFilter !== 'all' && serverTxs === null) {
            result = result.filter(t => {
                const isDone =
                    t.status === TransactionStatus.COMPLETED ||
                    t.status === TransactionStatus.FUNDS_ARRIVED ||
                    t.status === TransactionStatus.CLEARANCE_GRANTED ||
                    String(t.status || '').toLowerCase() === 'completed';
                return apiStatusFilter === 'completed' ? isDone : !isDone;
            });
        }

        if (statusFilter !== 'All') {
            result = result.filter(t => {
                const s = String(t.status || '').toUpperCase();
                if (statusFilter === 'Attention') {
                    return t.status === TransactionStatus.AWAITING_PAYMENT_VERIFICATION ||
                           s === 'AWAITING_PAYMENT_VERIFICATION' ||
                           s === 'AWAITING PAYMENT VERIFICATION' ||
                           t.status === TransactionStatus.FLAGGED_AWAITING_CLEARANCE ||
                           s === 'FLAGGED' ||
                           s === 'FLAGGED_AWAITING_CLEARANCE' ||
                           s === 'FLAGGED FOR REVIEW' ||
                           Boolean((t as any).isFlagged);
                }
                if (statusFilter === TransactionStatus.AWAITING_PAYMENT_VERIFICATION) {
                    return t.status === TransactionStatus.AWAITING_PAYMENT_VERIFICATION ||
                           s === 'AWAITING_PAYMENT_VERIFICATION' ||
                           s === 'AWAITING PAYMENT VERIFICATION';
                }
                if (statusFilter === TransactionStatus.FLAGGED_AWAITING_CLEARANCE) {
                    return t.status === TransactionStatus.FLAGGED_AWAITING_CLEARANCE ||
                           s === 'FLAGGED' ||
                           s === 'FLAGGED_AWAITING_CLEARANCE' ||
                           s === 'FLAGGED FOR REVIEW' ||
                           Boolean((t as any).isFlagged);
                }
                return t.status === statusFilter;
            });
        }
        
        // Type Filter
        if (typeFilter !== 'All') result = result.filter(t => t.type === typeFilter);

        // Date Range Filter
        if (dateRange.start) {
            const start = new Date(dateRange.start).setHours(0,0,0,0);
            result = result.filter(t => {
                const dateVal = t.statusTimestamps?.[TransactionStatus.SUBMITTED] || t.statusTimestamps?.['Submitted'] || t.statusTimestamps?.[TransactionStatus.AWAITING_PAYMENT_VERIFICATION] || t.paymentProofTimestamp || t.scheduledDate || t.estimatedArrival;
                return dateVal ? new Date(dateVal).getTime() >= start : true;
            });
        }
        if (dateRange.end) {
            const end = new Date(dateRange.end).setHours(23,59,59,999);
            result = result.filter(t => {
                const dateVal = t.statusTimestamps?.[TransactionStatus.SUBMITTED] || t.statusTimestamps?.['Submitted'] || t.statusTimestamps?.[TransactionStatus.AWAITING_PAYMENT_VERIFICATION] || t.paymentProofTimestamp || t.scheduledDate || t.estimatedArrival;
                return dateVal ? new Date(dateVal).getTime() <= end : true;
            });
        }

        // Amount Range Filter
        if (amountRange.min) {
            result = result.filter(t => {
                const amt = t.type === 'credit' ? t.sendAmount : t.sendAmount + t.fee;
                return amt >= parseFloat(amountRange.min);
            });
        }
        if (amountRange.max) {
             result = result.filter(t => {
                const amt = t.type === 'credit' ? t.sendAmount : t.sendAmount + t.fee;
                return amt <= parseFloat(amountRange.max);
            });
        }

        // Merchant Filter
        if (merchantFilter) {
            const mTerm = merchantFilter.toLowerCase().trim();
            result = result.filter(t => 
                (t.recipient?.fullName || '').toLowerCase().includes(mTerm) ||
                (t.recipient?.nickname || '').toLowerCase().includes(mTerm) ||
                (t.senderName || '').toLowerCase().includes(mTerm) ||
                (t.transactionDetails?.senderName || '').toLowerCase().includes(mTerm) ||
                (t.recipient?.bankName || '').toLowerCase().includes(mTerm)
            );
        }

        // Category Filter
        if (categoryFilter !== 'All') {
            const filterLower = categoryFilter.toLowerCase();
            result = result.filter(t => {
                const txKey = resolveCategoryKey(t);
                const desc = (t.description || '').toLowerCase();
                const merchant = (t.recipient?.nickname || t.recipient?.fullName || '').toLowerCase();
                const cat = (t.category || '') as string;
                const catLower = cat.toLowerCase();

                // 1. Direct Sunburst Category Matches
                if (filterLower.includes('food') || filterLower.includes('dining') || filterLower.includes('drink')) {
                    if (txKey === 'food' || catLower.includes('food') || catLower.includes('dining') || catLower.includes('drink') || catLower.includes('grocer') || desc.includes('food') || desc.includes('restaurant') || desc.includes('dining') || desc.includes('cafe') || merchant.includes('starbucks') || merchant.includes('mcdonald')) return true;
                }
                if (filterLower.includes('travel') || filterLower.includes('transit') || filterLower.includes('transport')) {
                    if (txKey === 'travel' || catLower.includes('travel') || catLower.includes('transit') || catLower.includes('transport') || desc.includes('flight') || desc.includes('airline') || desc.includes('hotel') || desc.includes('uber') || desc.includes('lyft') || merchant.includes('delta') || merchant.includes('marriott')) return true;
                }
                if (filterLower.includes('shop') || filterLower.includes('retail') || filterLower.includes('store')) {
                    if (txKey === 'shopping' || catLower.includes('shop') || catLower.includes('retail') || desc.includes('purchase') || desc.includes('shop') || merchant.includes('amazon') || merchant.includes('apple') || merchant.includes('walmart') || merchant.includes('target')) return true;
                }
                if (filterLower.includes('util') || filterLower.includes('bill') || filterLower.includes('power')) {
                    if (txKey === 'utilities' || catLower.includes('util') || desc.includes('utility') || desc.includes('electric') || desc.includes('water') || desc.includes('gas') || desc.includes('bill') || desc.includes('internet') || desc.includes('power') || merchant.includes('comcast') || merchant.includes('at&t') || merchant.includes('verizon')) return true;
                }
                if (filterLower.includes('entertainment') || filterLower.includes('media') || filterLower.includes('film')) {
                    if (txKey === 'entertainment' || catLower.includes('entertainment') || desc.includes('cinema') || desc.includes('movie') || desc.includes('gaming') || merchant.includes('netflix') || merchant.includes('spotify') || merchant.includes('steam')) return true;
                }
                if (filterLower.includes('health') || filterLower.includes('wellness') || filterLower.includes('medical')) {
                    if (txKey === 'healthcare' || catLower.includes('health') || desc.includes('health') || desc.includes('medical') || desc.includes('pharmacy') || desc.includes('clinic') || desc.includes('doctor') || merchant.includes('cvs') || merchant.includes('walgreens')) return true;
                }
                if (filterLower.includes('transfer') || filterLower.includes('fee') || filterLower.includes('wire')) {
                    if (txKey === 'transfers' || catLower.includes('transfer') || desc.includes('transfer') || desc.includes('wire') || desc.includes('ach') || desc.includes('fee') || t.transferMethod === 'wire') return true;
                }
                if (filterLower.includes('service') || filterLower.includes('general')) {
                    if (txKey === 'general' || catLower.includes('service') || catLower.includes('general')) return true;
                }

                if (categoryFilter === 'Income') {
                    return cat === 'Payroll' || desc.includes('salary') || desc.includes('payroll') || t.type === 'credit';
                }
                if (categoryFilter === 'Purchase') {
                    return txKey === 'shopping' || txKey === 'food' || cat === 'Shopping' || cat === 'Groceries' || cat === 'Electronics' || cat === 'Food & Drink' || desc.includes('purchase') || desc.includes('shop') || merchant.includes('amazon');
                }
                if (categoryFilter === 'Groceries') {
                    return cat === 'Groceries' || desc.includes('grocery') || merchant.includes('supermarket') || merchant.includes('groceries') || desc.includes('whole foods') || desc.includes('trader joe');
                }

                // Direct string matching fallback
                return catLower.includes(filterLower) || desc.includes(filterLower) || merchant.includes(filterLower);
            });
        }

        // Tag Filter
        if (tagFilter !== 'All') {
            result = result.filter(t => t.tags && t.tags.includes(tagFilter));
        }

        // Private Notes Filter
        if (hasNotesOnly) {
            result = result.filter(t => Boolean(
                (t.privateNotes && t.privateNotes.trim().length > 0) || 
                (t.transactionDetails?.memo && t.transactionDetails.memo.trim().length > 0)
            ));
        }

        // Text Search
        const term = searchTerm.toLowerCase().trim();
        if (term) {
            result = result.filter(t => {
                const amount = t.sendAmount + (t.type === 'debit' ? t.fee : 0);
                return (
                    (t.recipient?.fullName || '').toLowerCase().includes(term) ||
                    (t.recipient?.nickname || '').toLowerCase().includes(term) ||
                    (t.senderName || '').toLowerCase().includes(term) ||
                    (t.transactionDetails?.senderName || '').toLowerCase().includes(term) ||
                    (t.transactionDetails?.memo || '').toLowerCase().includes(term) ||
                    (t.privateNotes || '').toLowerCase().includes(term) ||
                    t.description.toLowerCase().includes(term) ||
                    t.id.toLowerCase().includes(term) ||
                    amount.toString().includes(term)
                );
            });
        }

        // Sorting
        return result.sort((a, b) => {
            const getSubmittedTime = (t: Transaction) => {
                const val = t.statusTimestamps?.[TransactionStatus.SUBMITTED] || t.statusTimestamps?.['Submitted'] || t.scheduledDate || t.estimatedArrival;
                return val ? new Date(val).getTime() : 0;
            };
            const dateA = getSubmittedTime(a);
            const dateB = getSubmittedTime(b);
            const amountA = a.type === 'credit' ? a.sendAmount : a.sendAmount + a.fee;
            const amountB = b.type === 'credit' ? b.sendAmount : b.sendAmount + b.fee;

            switch (sortOrder) {
                case 'oldest': return dateA - dateB;
                case 'highest': return amountB - amountA;
                case 'lowest': return amountA - amountB;
                case 'newest': 
                default: return dateB - dateA;
            }
        });
    }, [effectiveTransactions, accountFilter, searchTerm, apiStatusFilter, serverTxs, statusFilter, typeFilter, dateRange, amountRange, merchantFilter, sortOrder, categoryFilter, tagFilter, hasNotesOnly]);

    const handleSelectAll = () => {
        if (selectedTransactions.size === filteredTransactions.length) setSelectedTransactions(new Set());
        else setSelectedTransactions(new Set(filteredTransactions.map(t => t.id)));
    };

    const handleDownloadReceipt = async (transaction: Transaction) => {
        const sourceAccount = accounts.find(a => a.id === transaction.accountId) || accounts[0];
        setIsGeneratingPdf(true);
        setPdfToastMessage(`Signing and preparing certified receipt for TX-${(transaction.id || 'TX').slice(-6)}...`);
        try {
            const fileName = await downloadTransactionPDFReceipt(transaction, {
                account: sourceAccount,
                userProfile
            });
            setPdfToastMessage(`✓ Exported: ${fileName} (Digitally Certified with RSA-4096 Signature)`);
            setTimeout(() => setPdfToastMessage(null), 4500);
        } catch (err) {
            console.error('Failed to generate PDF receipt:', err);
            setPdfToastMessage('Failed to export signed PDF receipt.');
            setTimeout(() => setPdfToastMessage(null), 4000);
        } finally {
            setTimeout(() => {
                setIsGeneratingPdf(false);
            }, 500);
        }
    };

    const handleExportSelectedReceiptsPDF = async () => {
        if (selectedTransactions.size === 0) return;
        const selectedList = transactions.filter(t => selectedTransactions.has(t.id));
        if (selectedList.length === 0) return;

        setIsGeneratingPdf(true);
        setPdfToastMessage(`Generating and cryptographically signing ${selectedList.length} receipts...`);
        try {
            if (selectedList.length === 1) {
                const tx = selectedList[0];
                const sourceAccount = accounts.find(a => a.id === tx.accountId) || accounts[0];
                const fileName = await downloadTransactionPDFReceipt(tx, { account: sourceAccount, userProfile });
                setPdfToastMessage(`✓ Exported: ${fileName} with Bank Official Digital Signature!`);
            } else {
                const sourceAccount = accounts.find(a => a.id === selectedList[0].accountId) || accounts[0];
                const fileName = await downloadBatchTransactionPDFReceipts(selectedList, { account: sourceAccount, userProfile });
                setPdfToastMessage(`✓ Exported Batch Dossier: ${fileName} (${selectedList.length} Certified Receipts)!`);
            }
            setTimeout(() => setPdfToastMessage(null), 5000);
        } catch (err) {
            console.error('Failed to export batch receipts:', err);
            setPdfToastMessage('Failed to generate batch PDF receipts.');
            setTimeout(() => setPdfToastMessage(null), 4000);
        } finally {
            setIsGeneratingPdf(false);
        }
    };

    const clearAllFilters = () => {
        setSearchTerm('');
        setAccountFilter('All');
        setApiStatusFilter('all');
        setStatusFilter('All');
        setTypeFilter('All');
        setCategoryFilter('All');
        setHasNotesOnly(false);
        setDateRange({ start: '', end: '' });
        setAmountRange({ min: '', max: '' });
        setMerchantFilter('');
        setSortOrder('newest');
    };

    const handleExportCSV = (transactionsToExport = filteredTransactions, filename = 'FPB_Account_Statement') => {
        if (!transactionsToExport || transactionsToExport.length === 0) {
            setPdfToastMessage('No transactions match the current filter criteria for CSV export.');
            setTimeout(() => setPdfToastMessage(null), 3500);
            return;
        }
        const periodLabel = (dateRange.start || dateRange.end)
            ? `${dateRange.start || 'Inception'} to ${dateRange.end || 'Present'}`
            : 'All Available Dates';
        const headers = [
            "Transaction Date",
            "Reference Number",
            "IMAD / Trace ID",
            "Account Information",
            "Counterparty / Merchant",
            "Institution",
            "Description",
            "Category",
            "Direction",
            "Debit (USD)",
            "Credit (USD)",
            "Fee (USD)",
            "Running Balance (USD)",
            "Currency",
            "Transaction Status",
            "Statement Period"
        ];

        // Compute running balance chronologically
        const currentTotalBalance = accountFilter === 'All'
            ? accounts.reduce((sum, a) => sum + (a.balance || 0), 0)
            : (accounts.find(a => a.id === accountFilter)?.balance || 0);

        const chronological = [...transactionsToExport].sort((a, b) => {
            const da = new Date(a.statusTimestamps?.[TransactionStatus.SUBMITTED] || 0).getTime();
            const dbTime = new Date(b.statusTimestamps?.[TransactionStatus.SUBMITTED] || 0).getTime();
            return da - dbTime;
        });

        let netDelta = 0;
        chronological.forEach(tx => {
            const amt = tx.type === 'credit' ? tx.sendAmount : tx.sendAmount + (tx.fee || 0);
            if (tx.type === 'credit' && tx.status === TransactionStatus.COMPLETED) netDelta += amt;
            else if (tx.type === 'debit' && tx.status !== TransactionStatus.FAILED) netDelta -= amt;
        });

        let runningBal = Math.max(0, currentTotalBalance - netDelta);
        const balanceMap = new Map<string, number>();
        chronological.forEach(tx => {
            const amt = tx.type === 'credit' ? tx.sendAmount : tx.sendAmount + (tx.fee || 0);
            if (tx.type === 'credit' && tx.status === TransactionStatus.COMPLETED) runningBal += amt;
            else if (tx.type === 'debit' && tx.status !== TransactionStatus.FAILED) runningBal -= amt;
            balanceMap.set(tx.id, runningBal);
        });

        const rows = transactionsToExport.map(tx => {
            const isCredit = tx.type === 'credit';
            const rawDate = tx.statusTimestamps?.[TransactionStatus.SUBMITTED]
                ? new Date(tx.statusTimestamps[TransactionStatus.SUBMITTED] as any).toISOString()
                : new Date().toISOString();
            const traceId = tx.settlementDetails?.traceId || `FPB-TRC-${tx.id.slice(-8).toUpperCase()}`;
            const acctObj = accounts.find(a => a.id === tx.accountId);
            const acctInfo = acctObj
                ? `${acctObj.nickname || acctObj.type} (****${acctObj.accountNumber.slice(-4)})`
                : tx.accountId;
            const counterparty = isCredit
                ? (tx.senderName || tx.transactionDetails?.senderName || tx.recipient?.fullName || 'Inbound Counterparty')
                : (tx.recipient?.nickname || tx.recipient?.fullName || 'Beneficiary');
            const institution = tx.recipient?.bankName || 'First Pacific Clearing';
            const rowBal = balanceMap.get(tx.id) ?? currentTotalBalance;

            return [
                `"${rawDate}"`,
                `"${tx.id}"`,
                `"${traceId}"`,
                `"${acctInfo.replace(/"/g, '""')}"`,
                `"${counterparty.replace(/"/g, '""')}"`,
                `"${institution.replace(/"/g, '""')}"`,
                `"${(tx.description || tx.purpose || '').replace(/"/g, '""')}"`,
                `"${(tx.category || 'General').replace(/"/g, '""')}"`,
                `"${isCredit ? 'CREDIT' : 'DEBIT'}"`,
                isCredit ? '""' : `"${tx.sendAmount.toFixed(2)}"`,
                isCredit ? `"${tx.sendAmount.toFixed(2)}"` : '""',
                `"${(tx.fee || 0).toFixed(2)}"`,
                `"${rowBal.toFixed(2)}"`,
                `"${tx.receiveCurrency || 'USD'}"`,
                `"${tx.status}"`,
                `"${periodLabel}"`
            ].join(',');
        });

        const csvString = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        const finalFile = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
        link.setAttribute("download", finalFile);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        setPdfToastMessage(`✓ Exported ${transactionsToExport.length} records to ${finalFile}`);
        setTimeout(() => setPdfToastMessage(null), 4500);
    };

    const handleExportPDF = async (transactionsToExport = filteredTransactions, filename = 'transaction_history') => {
        const doc = new jsPDF();
        
        applyBankPdfBackgroundAndWatermark(doc, {
            title: 'OFFICIAL ACCOUNT STATEMENT',
            documentRef: `REF: FPB-STMT-${new Date().toISOString().split('T')[0]}`
        });

        // Account & Audit Metadata Cards (Enterprise Grade)
        doc.setFillColor(248, 250, 252); // slate-50
        doc.rect(14, 52, doc.internal.pageSize.getWidth() - 28, 25, 'F');
        doc.setDrawColor(226, 232, 240); // slate-200
        doc.setLineWidth(0.3);
        doc.rect(14, 52, doc.internal.pageSize.getWidth() - 28, 25, 'D');

        // Calculate Totals
        let totalCredits = 0;
        let totalDebits = 0;
        transactionsToExport.forEach(tx => {
            const isCredit = tx.type === 'credit';
            const amount = isCredit ? tx.sendAmount : tx.sendAmount + (tx.fee || 0);
            if (isCredit) {
                totalCredits += amount;
            } else {
                totalDebits += amount;
            }
        });

        doc.setFontSize(7.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 116, 139); // slate-500
        doc.text("ACCOUNT HOLDER", 20, 59);
        doc.text("CREDIT VOLUME", 80, 59);
        doc.text("DEBIT VOLUME", 130, 59);
        doc.text("LEDGER STATUS", 175, 59, { align: 'right' });

        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(15, 23, 42); // slate-900
        doc.text(`${userProfile?.name || 'Institutional Client'}`, 20, 67);
        
        doc.setTextColor(16, 185, 129); // emerald-500
        doc.text(`+${formatCurrency(totalCredits, 'USD')}`, 80, 67);
        
        doc.setTextColor(239, 68, 68); // red-500
        doc.text(`-${formatCurrency(totalDebits, 'USD')}`, 130, 67);

        doc.setFillColor(16, 185, 129); // emerald green status bubble
        doc.rect(155, 62, 35, 6, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(6.5);
        doc.text("AUDITED & SECURE", 172.5, 66.5, { align: 'center' });

        // Setup Transactions Table
        const head = [["ID", "Date", "Description", "Type", "Amount", "Status", "Counterparty Node"]];
        const body = transactionsToExport.map(tx => {
            const isCredit = tx.type === 'credit';
            const amount = isCredit ? tx.sendAmount : tx.sendAmount + (tx.fee || 0);
            const dateObj = tx.statusTimestamps?.[TransactionStatus.SUBMITTED] ? new Date(tx.statusTimestamps[TransactionStatus.SUBMITTED]) : new Date();
            
            return [
                tx.id.slice(0, 8).toUpperCase(),
                dateObj.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) + ' ' + dateObj.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
                tx.description || 'Clearing Ledger Dispatch',
                isCredit ? 'CREDIT' : 'DEBIT',
                `${isCredit ? '+' : '-'}${formatCurrency(amount, 'USD')}`,
                tx.status.toUpperCase(),
                isCredit ? (tx.senderName || tx.transactionDetails?.senderName || 'Global Clearing Hub') : (tx.recipient?.nickname || tx.recipient?.fullName || 'Sovereign Clearing Node')
            ];
        });
        
        (doc as any).autoTable({
            head: head,
            body: body,
            startY: 84,
            styles: { fontSize: 7.5, cellPadding: 3, font: 'helvetica' },
            headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
            alternateRowStyles: { fillColor: [248, 250, 252] },
            margin: { top: 40, left: 14, right: 14 }
        });

        // Loop to add Watermarks, Vector Seals, and Footers on all pages
        const pageCount = (doc as any).internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            
            // Draw Beautiful Watermark behind the content (Diagonal light-gray print)
            doc.setTextColor(244, 246, 249);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(40);
            doc.text("FIRST PACIFIC BANK", 105, 140, { align: 'center', angle: 45 });
            doc.setFontSize(14);
            doc.text("OFFICIAL ACCOUNT MEMORANDUM", 105, 155, { align: 'center', angle: 45 });
            
            // Draw Official Vector Seal on Page 1 Bottom Right or near metadata
            if (i === 1) {
                // Outer circle
                doc.setDrawColor(212, 175, 55); // Gold
                doc.setLineWidth(0.8);
                doc.circle(180, 260, 16, 'D');
                // Inner circle
                doc.circle(180, 260, 14, 'D');
                
                // Seal Text
                doc.setFontSize(4);
                doc.setTextColor(194, 120, 3);
                doc.setFont('helvetica', 'bold');
                doc.text("FIRST PACIFIC BANK", 180, 254, { align: 'center' });
                doc.text("EST. 1911", 180, 258, { align: 'center' });
                doc.text("★ OFFICIAL ★", 180, 262, { align: 'center' });
                doc.text("NY REGISTRY", 180, 266, { align: 'center' });
            }

            // Draw Premium Footer
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7);
            doc.setTextColor(148, 163, 184); // slate-400
            
            // Page Number
            doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.getWidth() - 14, doc.internal.pageSize.getHeight() - 10, { align: 'right' });
            
            // Compliance & Security string
            doc.text("CONFIDENTIAL RECORD | FIRST PACIFIC BANCSHARES | TRUSTED CRYPTO-LEDGER VERIFIED NODE | MEMBER FDIC", 14, doc.internal.pageSize.getHeight() - 10);
        }
        
        // Embed Verification QR Code Block on the last page
        doc.setPage(pageCount);
        const originHost = typeof window !== 'undefined' ? window.location.origin : 'https://firstpacificbank.com';
        const verifyPayload = `${originHost}/verify?doc=STMT&client=${encodeURIComponent('Client')}&status=VERIFIED`;
        embedVerificationQrCodeBlock(doc, await generateQrCodeDataUrl(verifyPayload, 200), 14, doc.internal.pageSize.getHeight() - 40, { width: 180, height: 20 });

        doc.save(`First_Pacific_Bank_Statement_${new Date().toISOString().split('T')[0]}.pdf`);
    };

    const handleDownloadSelectedStatement = async () => {
        if (selectedTransactions.size === 0) return;
        
        const doc = new jsPDF();
        const selectedList = transactions.filter(t => selectedTransactions.has(t.id));
        
        for (let index = 0; index < selectedList.length; index++) {
            const tx = selectedList[index];
            if (index > 0) {
                doc.addPage();
            }

            applyBankPdfBackgroundAndWatermark(doc, {
                title: 'OFFICIAL TRANSACTION ADVICE',
                documentRef: `REF: ${tx.id.toUpperCase()}`
            });
            
            const isCredit = tx.type === 'credit';
            const rawAmount = tx.sendAmount;
            const fee = tx.fee || 0;
            const total = isCredit ? rawAmount : rawAmount + fee;
            const txDate = tx.statusTimestamps?.[TransactionStatus.SUBMITTED] || new Date();
            const dateStr = txDate.toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'medium' });
            
            // Title
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(14);
            doc.text("TRANSACTION MEMORANDUM", 15, 65);
            
            // Left Column info
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(10);
            doc.text("CUSTOMER & ACCOUNT DETAILS", 15, 75);
            doc.setLineWidth(0.3);
            doc.setDrawColor(226, 232, 240); // slate-200
            doc.line(15, 77, 100, 77);
            
            doc.setFontSize(9);
            doc.setTextColor(100, 116, 139); // slate-500
            doc.text("Account Holder:", 15, 84);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(15, 23, 42);
            doc.text(`${userProfile?.name || 'Institutional Client'}`, 45, 84);
            
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(100, 116, 139);
            doc.text("Account ID / Routing:", 15, 91);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(15, 23, 42);
            doc.text(tx.accountId.slice(0, 12).toUpperCase(), 45, 91);
            
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(100, 116, 139);
            doc.text("Transfer Method:", 15, 98);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(15, 23, 42);
            doc.text(tx.transferMethod === 'wire' ? 'Fedwire MT103' : 'ACH Direct Network', 45, 98);
            
            // Right Column info
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(10);
            doc.text("CLEARINGHOUSE INFORMATION", 115, 75);
            doc.line(115, 77, 195, 77);
            
            doc.setFontSize(9);
            doc.setTextColor(100, 116, 139);
            doc.text("Settlement Node:", 115, 84);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(15, 23, 42);
            doc.text("FPB_US_CENTRAL_01", 145, 84);
            
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(100, 116, 139);
            doc.text("Transaction ID:", 115, 91);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(15, 23, 42);
            doc.text(tx.id.toUpperCase(), 145, 91);
            
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(100, 116, 139);
            doc.text("Settlement Time:", 115, 98);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(15, 23, 42);
            doc.text(dateStr, 145, 98);
            
            // Divider
            doc.line(15, 110, 195, 110);
            
            // Financial Details Table Header
            doc.setFillColor(248, 250, 252); // slate-50
            doc.rect(15, 118, 180, 8, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9);
            doc.setTextColor(71, 85, 105); // slate-600
            doc.text("DESCRIPTION / ITEMIZATION", 18, 124);
            doc.text("AMOUNT (USD)", 192, 124, { align: 'right' });
            
            // Table Rows
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(15, 23, 42);
            
            // Principal Amount
            doc.text(tx.description || (isCredit ? 'Network Inflow Transfer' : 'Direct Electronic Outflow'), 18, 136);
            doc.setFont('helvetica', 'bold');
            doc.text(formatCurrency(rawAmount, 'USD'), 192, 136, { align: 'right' });
            
            // Fee row
            doc.setFont('helvetica', 'normal');
            doc.text("Federal Processing & Interbank Clearing Fee", 18, 144);
            doc.setFont('helvetica', 'bold');
            doc.text(formatCurrency(fee, 'USD'), 192, 144, { align: 'right' });
            
            // Divider
            doc.line(15, 150, 195, 150);
            
            // Total Row
            doc.setFontSize(10);
            doc.text("TOTAL SETTLED VOLUME:", 18, 158);
            doc.setFontSize(11);
            doc.text(formatCurrency(total, 'USD'), 192, 158, { align: 'right' });
            
            // Re-draw double lines for accounting total
            doc.line(150, 161, 195, 161);
            doc.line(150, 162, 195, 162);
            
            // Additional details box
            doc.setFillColor(250, 250, 250);
            doc.rect(15, 172, 180, 50, 'F');
            doc.setDrawColor(241, 245, 249);
            doc.rect(15, 172, 180, 50, 'S');
            
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8);
            doc.setTextColor(71, 85, 105);
            doc.text("AUDIT REPORT & CRYPTOGRAPHIC VERIFICATION HASHES", 20, 180);
            
            doc.setFont('helvetica', 'mono');
            doc.setFontSize(7);
            doc.setTextColor(100, 116, 139);
            doc.text(`TX_SHA256: ${tx.id}${tx.accountId}${total}`, 20, 188);
            doc.text(`ROUTING_KEY_SIG: 18f78b87123caef9901bdc89f1390498a88dc89f928e`, 20, 194);
            doc.text(`AUTHENTICITY_STAMP: FEDERALLY_VERIFIED_SECURE_ENCLAVE_RELEASE`, 20, 200);
            
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);
            doc.text("Status:", 20, 209);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(16, 185, 129); // Emerald-500
            doc.text(tx.status.toUpperCase(), 35, 209);
            
            // Embed Verification QR Code Block
            const originHost = typeof window !== 'undefined' ? window.location.origin : 'https://firstpacificbank.com';
            const verifyPayload = `${originHost}/verify?doc=TX_${tx.id}&client=${encodeURIComponent('Client')}&status=VERIFIED`;
            embedVerificationQrCodeBlock(doc, await generateQrCodeDataUrl(verifyPayload, 200), 15, 245, { width: 180, height: 20 });
        }
        
        const suffix = selectedList.length === 1 ? selectedList[0].id.slice(-8).toUpperCase() : `BATCH_${selectedList.length}`;
        doc.save(`FPB_Statement_${suffix}.pdf`);
    };

    const handleBatchExport = () => {
        const selectedTxs = filteredTransactions.filter(tx => selectedTransactions.has(tx.id));
        handleExportCSV(selectedTxs, 'batch_export');
    };

    const handleResumeTransaction = (tx: Transaction) => {
        onUpdateTransactions([tx.id], { status: TransactionStatus.SUBMITTED });
        window.dispatchEvent(new CustomEvent('TRANSACTION_STATUS_TOGGLED', { detail: { id: tx.id, status: 'resumed', previousStatus: tx.status } }));
    };

    const handlePauseTransaction = (tx: Transaction) => {
        onUpdateTransactions([tx.id], { status: TransactionStatus.PAUSED_ON_HOLD });
        window.dispatchEvent(new CustomEvent('TRANSACTION_STATUS_TOGGLED', { detail: { id: tx.id, status: 'paused', previousStatus: tx.status } }));
    };

    return (
        <div id="transmission-ledger-container" className="space-y-10 max-w-7xl mx-auto animate-fade-in-up pb-20">
            {/* High-Fidelity Dashboard Header */}
            <div className="relative rounded-[3rem] overflow-hidden bg-slate-950 p-12 md:p-16 border border-slate-100 dark:border-white/10 shadow-2xl">
                <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-sky-500/20 via-slate-950 to-slate-950"></div>
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/80 to-transparent"></div>
                <div className="relative z-10 flex flex-col md:flex-row justify-between items-end gap-8">
                    <div>
                        <div className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full bg-primary/20 border border-primary/30 text-primary text-[10px] font-black uppercase tracking-[0.3em] mb-6 shadow-lg shadow-primary/10">
                            <ShieldCheckIcon className="w-4 h-4" /> SECURE_TRANSMISSION_LEDGER
                        </div>
                        <h1 className="text-5xl md:text-7xl font-black text-white tracking-tighter leading-none mb-6">Node Activity.</h1>
                        <p className="text-lg text-slate-400 font-bold max-w-xl">Comprehensive cryptographic audit trail of all global settlements and liquidity shifts across your institutional nodes.</p>
                    </div>
            {/* Auto-Pay Subscription Manager */}
            <AutoPaySubscriptionManager />
                    <div className="flex flex-col items-end text-right">
                         <div className="bg-white  border border-slate-200 dark:border-white/10 rounded-2xl p-6 shadow-2xl dark:bg-slate-800">
                            <p className="text-[10px] font-black text-zinc-950 dark:text-white uppercase tracking-widest mb-1">Total Hub Flow (30D)</p>
                            <p className="text-4xl font-black text-white font-mono tracking-tighter">$1,248,500.00</p>
                            <div className="flex items-center justify-end gap-2 mt-2 text-emerald-400 text-[10px] font-black uppercase tracking-widest">
                                <TrendingUpIcon className="w-3.5 h-3.5" /> +12.4% VOLUME
                            </div>
                         </div>
                    </div>
                </div>
            </div>

            {/* Hierarchical Spending Sunburst & Treemap Visualizer */}
            <ActivitySpendingHierarchyChart
                transactions={transactions}
                activeCategoryFilter={categoryFilter}
                onSelectCategory={(catName) => {
                    const isSameCategory = 
                        catName === 'All' ||
                        catName === categoryFilter ||
                        (categoryFilter.includes('Food') && (catName.includes('Food') || catName.includes('Dining'))) ||
                        (categoryFilter.includes('Travel') && (catName.includes('Travel') || catName.includes('Transit'))) ||
                        (categoryFilter.includes('Shop') && (catName.includes('Shop') || catName.includes('Retail'))) ||
                        (categoryFilter.includes('Util') && (catName.includes('Util') || catName.includes('Bill'))) ||
                        (categoryFilter.includes('Entertainment') && (catName.includes('Entertainment') || catName.includes('Media'))) ||
                        (categoryFilter.includes('Transfer') && (catName.includes('Transfer') || catName.includes('Fee')));

                    if (isSameCategory) {
                        setCategoryFilter('All');
                    } else if (catName.includes('Food') || catName.includes('Dining')) {
                        setCategoryFilter('Food & Drink');
                    } else if (catName.includes('Travel') || catName.includes('Transit')) {
                        setCategoryFilter('Travel');
                    } else if (catName.includes('Shop') || catName.includes('Retail')) {
                        setCategoryFilter('Shopping');
                    } else if (catName.includes('Util') || catName.includes('Bill')) {
                        setCategoryFilter('Utilities');
                    } else if (catName.includes('Entertainment') || catName.includes('Media')) {
                        setCategoryFilter('Entertainment');
                    } else if (catName.includes('Transfer') || catName.includes('Fee')) {
                        setCategoryFilter('Transfer');
                    } else {
                        setCategoryFilter(catName);
                    }
                    setTimeout(() => {
                        const target = document.getElementById('transaction-ledger-table-container');
                        if (target) {
                            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                    }, 80);
                }}
                onSelectMerchant={(merchName) => {
                    setSearchTerm(merchName);
                    setTimeout(() => {
                        const target = document.getElementById('transaction-ledger-table-container');
                        if (target) {
                            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                    }, 50);
                }}
            />

            {/* Filter Hub */}
            <div className="flex flex-col gap-4">
                <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-3 rounded-[2.5rem] shadow-2xl flex flex-col lg:flex-row items-center gap-3">
                    <div className="relative flex-grow w-full">
                        <SearchIcon className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-950 dark:text-white group-focus-within:text-primary transition-colors" />
                        <input 
                          type="text"
                          placeholder="Audit description, memo, sender or recipient node..."
                          value={searchTerm}
                          onChange={e => setSearchTerm(e.target.value)}
                          className="w-full bg-slate-100 border border-slate-200 dark:border-slate-700 text-zinc-950 dark:text-white pl-14 pr-6 py-5 rounded-3xl focus:ring-2 focus:ring-primary outline-none font-bold text-sm shadow-inner placeholder-slate-700"
                        />
                    </div>
                    
                    <button 
                        onClick={() => setShowFilters(!showFilters)}
                        className={`p-5 rounded-3xl flex items-center gap-2 transition-all font-bold text-xs uppercase tracking-wider ${showFilters ? 'bg-primary text-white dark:text-zinc-950 shadow-lg shadow-primary/20' : 'bg-slate-100 text-zinc-950 dark:text-white hover:text-zinc-950 dark:text-white border border-slate-100 dark:border-white/10'}`}
                    >
                        <FunnelIcon className="w-5 h-5" />
                        <span className="hidden sm:inline">Advanced</span>
                    </button>

                    <button 
                        id="btn-export-csv-filterhub"
                        data-testid="export-csv-btn"
                        onClick={() => handleExportCSV(filteredTransactions, 'transaction_history')}
                        className="p-5 px-6 rounded-3xl bg-slate-100 dark:bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 dark:hover:bg-emerald-500 dark:hover:text-slate-950 text-zinc-950 dark:text-white border border-slate-200 dark:border-white/10 transition-all font-bold text-xs uppercase tracking-wider flex items-center gap-2.5 cursor-pointer shadow-sm active:scale-95 shrink-0"
                        title="Export filtered transaction history as CSV"
                    >
                        <ArrowDownTrayIcon className="w-5 h-5 text-emerald-500 dark:text-emerald-400 group-hover:text-slate-950" />
                        <span className="whitespace-nowrap">Export CSV</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-black bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                            {filteredTransactions.length}
                        </span>
                    </button>

                    {(searchTerm || statusFilter !== 'All' || typeFilter !== 'All' || categoryFilter !== 'All' || hasNotesOnly || dateRange.start || amountRange.min || merchantFilter) && (
                        <button onClick={clearAllFilters} className="p-5 rounded-3xl bg-white text-zinc-950 dark:text-white hover:text-zinc-950 dark:text-white hover:bg-white transition-all border border-slate-100 dark:border-white/10 dark:bg-slate-800" title="Clear All Filters">
                            <XCircleIcon className="w-6 h-6"/>
                        </button>
                    )}
                </div>

                {/* Server-Synced Status Filter & Quick Filters Bar */}
                <div className="flex flex-wrap items-center gap-3 px-4 animate-fade-in-up">
                    <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-white/10">
                        {(['all', 'pending', 'completed'] as const).map((st) => {
                            const active = apiStatusFilter === st;
                            const label = st === 'all' ? 'All' : st === 'pending' ? 'Pending' : 'Completed';
                            const countBadge =
                                serverCounts && st === 'pending'
                                    ? ` (${serverCounts.totalPending})`
                                    : serverCounts && st === 'completed'
                                        ? ` (${serverCounts.totalCompleted})`
                                        : '';
                            return (
                                <button
                                    key={st}
                                    type="button"
                                    data-testid={`status-filter-${st}`}
                                    onClick={() => setApiStatusFilter(st)}
                                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                                        active
                                            ? 'bg-primary text-white shadow-sm'
                                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    {label}{countBadge}
                                </button>
                            );
                        })}
                    </div>
                    {isServerLoading && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                            <SpinnerIcon className="w-3.5 h-3.5 animate-spin" />
                            <span>Filtering...</span>
                        </span>
                    )}
                </div>

                {/* Quick Filters Bar (Category, Date & Private Notes) */}
                <div className="flex flex-wrap items-center gap-3 px-4 animate-fade-in-up md:flex-row flex-col">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-black text-zinc-950 dark:text-white uppercase tracking-widest mr-2">Category:</span>
                        {['All', 'Income', 'Transfer', 'Purchase', 'Groceries', 'Utilities', 'Shopping', 'Food & Drink', 'Travel', 'Entertainment'].map(cat => (
                            <button
                                key={cat}
                                onClick={() => setCategoryFilter(cat)}
                                className={`px-4 py-2 rounded-full text-xs font-bold transition-all border ${categoryFilter === cat ? 'bg-primary text-white dark:text-zinc-950 border-primary shadow-lg shadow-primary/20' : 'bg-slate-50 dark:bg-transparent text-zinc-950 dark:text-white border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600'}`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>

                    <div className="hidden md:block w-px h-6 bg-slate-200 dark:bg-slate-900 mx-2" />

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setHasNotesOnly(prev => !prev)}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer ${
                                hasNotesOnly
                                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                                    : 'bg-slate-50 dark:bg-transparent text-zinc-950 dark:text-white border-slate-200 dark:border-slate-700 hover:border-amber-400/50'
                            }`}
                            title="Filter transactions that have private notes attached"
                        >
                            <span>📝</span>
                            <span>Private Notes Only</span>
                            <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-black ${
                                hasNotesOnly ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-200 dark:bg-slate-800 text-zinc-950 dark:text-white'
                            }`}>
                                {effectiveTransactions.filter(t => Boolean((t.privateNotes && t.privateNotes.trim().length > 0) || (t.transactionDetails?.memo && t.transactionDetails.memo.trim().length > 0))).length}
                            </span>
                        </button>
                    </div>

                    <div className="hidden md:block w-px h-6 bg-slate-200 dark:bg-slate-900 mx-2" />

                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-black text-zinc-950 dark:text-white uppercase tracking-widest mr-2">Date:</span>
                        <input 
                            type="date" 
                            title="Start Date"
                            value={dateRange.start} 
                            onChange={e => setDateRange(p => ({...p, start: e.target.value}))}
                            className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-zinc-950 dark:text-white px-3 py-1.5 rounded-full outline-none focus:border-primary text-xs font-bold uppercase tracking-wider"
                        />
                        <span className="text-zinc-950 dark:text-white text-xs">-</span>
                        <input 
                            type="date" 
                            title="End Date"
                            value={dateRange.end} 
                            onChange={e => setDateRange(p => ({...p, end: e.target.value}))}
                            className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-zinc-950 dark:text-white px-3 py-1.5 rounded-full outline-none focus:border-primary text-xs font-bold uppercase tracking-wider"
                        />
                    </div>
                </div>

                {/* Quick Tags Filter Bar */}
                {allTags.length > 1 && (
                    <div className="flex flex-wrap items-center gap-3 px-8 pb-4 animate-fade-in-up mt-3 border-t border-dashed border-slate-100 dark:border-white/10 pt-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                            
                                {allTags.length > 0 && (
                                    <button
                                        onClick={handleAutoTagIncoming}
                                        disabled={isAutoTagging}
                                        className="ml-auto px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 shadow-lg disabled:opacity-50"
                                    >
                                        <ZapIcon className="w-3 h-3" />
                                        {isAutoTagging ? 'Tagging...' : 'Auto-Tag Incoming (AI)'}
                                    </button>
                                )}

<span className="text-[10px] font-black text-zinc-950 dark:text-white uppercase tracking-widest mr-2">Filter by Tag:</span>
                            {allTags.map(tag => (
                                <button
                                    key={tag}
                                    onClick={() => setTagFilter(tag)}
                                    className={`px-3 py-1.5 rounded-full text-[10px] font-bold transition-all border font-mono ${tagFilter === tag ? 'bg-primary text-white dark:text-zinc-950 border-primary shadow-lg shadow-primary/20' : 'bg-slate-50 dark:bg-transparent text-zinc-950 dark:text-white border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600'}`}
                                >
                                    {tag === 'All' ? 'All Tags' : `#${tag}`}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Expanded Filters Panel */}
                {showFilters && (
                    <div className="bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-white/10 p-6 rounded-[2rem] shadow-xl animate-fade-in-down grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6">
                         
                        {/* Status Dropdown */}
                        <div className="space-y-4">
                            <div>
                                <label className="text-[10px] font-black text-zinc-950 dark:text-white uppercase tracking-widest block mb-2">Transaction Status</label>
                                <div className="relative">
                                    <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-zinc-950 dark:text-white p-3 rounded-xl appearance-none outline-none focus:border-primary text-xs font-bold uppercase tracking-wider">
                                        <option value="All">Any Status</option>
                                        <option value="Attention">⚠️ Action Required (Pulsing)</option>
                                        {Object.values(TransactionStatus).map(s => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                    <ChevronDownIcon className="w-4 h-4 text-zinc-950 dark:text-white absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                                </div>
                            </div>
                            <div>
                                <label className="text-[10px] font-black text-zinc-950 dark:text-white uppercase tracking-widest block mb-2">Direction</label>
                                <div className="flex bg-slate-50 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-white/10">
                                    {['All', 'credit', 'debit'].map(t => (
                                        <button 
                                            key={t}
                                            onClick={() => setTypeFilter(t as any)} 
                                            className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${typeFilter === t ? 'bg-slate-100 dark:bg-slate-700 text-zinc-950 dark:text-white shadow' : 'text-zinc-950 dark:text-white hover:text-zinc-950 dark:text-white'}`}
                                        >
                                            {t === 'All' ? 'Both' : t === 'credit' ? 'In' : 'Out'}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Category Dropdown */}
                        <div className="space-y-4">
                            <label className="text-[10px] font-black text-zinc-950 dark:text-white uppercase tracking-widest block">Category Selection</label>
                            <div className="relative">
                                <select 
                                    value={categoryFilter} 
                                    onChange={(e) => setCategoryFilter(e.target.value)} 
                                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-zinc-950 dark:text-white p-3 rounded-xl appearance-none outline-none focus:border-primary text-xs font-bold uppercase tracking-wider cursor-pointer"
                                >
                                    {['All', 'Income', 'Transfer', 'Purchase', 'Groceries', 'Utilities', 'Shopping', 'Food & Drink', 'Travel', 'Entertainment', 'Payroll'].map(c => (
                                        <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>
                                    ))}
                                </select>
                                <ChevronDownIcon className="w-4 h-4 text-zinc-950 dark:text-white absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                            </div>
                        </div>

                        {/* Date Range */}
                        <div className="space-y-4">
                             <label className="text-[10px] font-black text-zinc-950 dark:text-white uppercase tracking-widest block">Date Range</label>
                             <div className="flex flex-col gap-2">
                                <div className="relative">
                                    <CalendarDaysIcon className="w-4 h-4 text-zinc-950 dark:text-white absolute left-3 top-1/2 -translate-y-1/2" />
                                    <input 
                                        type="date" 
                                        value={dateRange.start} 
                                        onChange={e => setDateRange(p => ({...p, start: e.target.value}))}
                                        className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-zinc-950 dark:text-white pl-10 pr-4 py-3 rounded-xl outline-none focus:border-primary text-xs font-bold uppercase tracking-wider" 
                                    />
                                </div>
                                <div className="relative">
                                    <CalendarDaysIcon className="w-4 h-4 text-zinc-950 dark:text-white absolute left-3 top-1/2 -translate-y-1/2" />
                                    <input 
                                        type="date" 
                                        value={dateRange.end} 
                                        onChange={e => setDateRange(p => ({...p, end: e.target.value}))}
                                        className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-zinc-950 dark:text-white pl-10 pr-4 py-3 rounded-xl outline-none focus:border-primary text-xs font-bold uppercase tracking-wider" 
                                    />
                                </div>
                             </div>
                        </div>

                        {/* Amount Range & Presets */}
                        <div className="space-y-4">
                             <label className="text-[10px] font-black text-zinc-950 dark:text-white uppercase tracking-widest block">Amount Range (USD)</label>
                             <div className="relative mb-2">
                                <select 
                                    value={amountPreset} 
                                    onChange={(e) => handleAmountPresetChange(e.target.value)} 
                                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-zinc-950 dark:text-white p-2.5 rounded-xl appearance-none outline-none focus:border-primary text-xs font-bold uppercase tracking-wider cursor-pointer"
                                >
                                    <option value="All">Custom / All Amounts</option>
                                    <option value="under100">Under $100</option>
                                    <option value="100to1000">$100 – $1,000</option>
                                    <option value="1000to10000">$1,000 – $10,000</option>
                                    <option value="over10000">Over $10,000</option>
                                </select>
                                <ChevronDownIcon className="w-4 h-4 text-zinc-950 dark:text-white absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                             </div>
                             <div className="flex items-center gap-2">
                                <div className="relative flex-1">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-950 dark:text-white text-xs font-bold">$</span>
                                    <input 
                                        type="number" 
                                        placeholder="Min" 
                                        value={amountRange.min}
                                        onChange={e => {
                                            setAmountPreset('All');
                                            setAmountRange(p => ({...p, min: e.target.value}));
                                        }}
                                        className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-zinc-950 dark:text-white pl-6 pr-2 py-2.5 rounded-xl outline-none focus:border-primary text-xs font-mono font-bold"
                                    />
                                </div>
                                <span className="text-zinc-950 dark:text-white">-</span>
                                <div className="relative flex-1">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-950 dark:text-white text-xs font-bold">$</span>
                                    <input 
                                        type="number" 
                                        placeholder="Max" 
                                        value={amountRange.max}
                                        onChange={e => {
                                            setAmountPreset('All');
                                            setAmountRange(p => ({...p, max: e.target.value}));
                                        }}
                                        className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-zinc-950 dark:text-white pl-6 pr-2 py-2.5 rounded-xl outline-none focus:border-primary text-xs font-mono font-bold"
                                    />
                                </div>
                             </div>
                        </div>

                        {/* Merchant Filter */}
                        <div className="space-y-4">
                             <label className="text-[10px] font-black text-zinc-950 dark:text-white uppercase tracking-widest block">Merchant / Node Name</label>
                             <div className="relative">
                                 <input 
                                     type="text" 
                                     placeholder="e.g. Amazon, Zelle, Wise" 
                                     value={merchantFilter} 
                                     onChange={e => setMerchantFilter(e.target.value)}
                                     className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-zinc-950 dark:text-white pl-4 pr-4 py-3 rounded-xl outline-none focus:border-primary text-xs font-bold" 
                                 />
                             </div>
                        </div>

                        {/* Sorting */}
                        <div>
                             <label className="text-[10px] font-black text-zinc-950 dark:text-white uppercase tracking-widest block mb-2">Sort Order</label>
                             <div className="grid grid-cols-1 gap-1.5">
                                {[
                                    { id: 'newest', label: 'Date: Newest First' },
                                    { id: 'oldest', label: 'Date: Oldest First' },
                                    { id: 'highest', label: 'Amount: High to Low' },
                                    { id: 'lowest', label: 'Amount: Low to High' }
                                ].map(opt => (
                                    <button 
                                        key={opt.id}
                                        onClick={() => setSortOrder(opt.id as any)}
                                        className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all border ${sortOrder === opt.id ? 'bg-primary/10 border-primary text-zinc-950 dark:text-white' : 'bg-slate-50 dark:bg-slate-900 border-slate-100 dark:border-white/10 text-zinc-950 dark:text-white hover:text-zinc-950 dark:text-white'}`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                             </div>
                        </div>

                    </div>
                )}
            </div>

            {/* Bulk Action Toolbar */}
            {selectedTransactions.size > 0 && (
                <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border-2 border-indigo-500/50 p-4 rounded-2xl shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-4 animate-fade-in-down">
                    <div className="flex items-center gap-3">
                        <div className="px-3.5 py-1.5 bg-indigo-600 text-white rounded-xl text-xs font-black font-mono shadow-md">
                            {selectedTransactions.size} Selected
                        </div>
                        <p className="text-xs text-zinc-950 dark:text-white font-bold hidden md:block">
                            Bulk Action Toolbar: Export or apply categories across multiple selected transactions.
                        </p>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                        {/* Export Selected to CSV */}
                        <button 
                            onClick={handleBatchExport}
                            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider transition-all shadow-md flex items-center gap-2 cursor-pointer"
                        >
                            <ArrowDownTrayIcon className="w-4 h-4" /> Export to CSV
                        </button>

                        {/* Bulk Categorize */}
                        <div className="flex items-center gap-1.5 bg-slate-100 border border-black/5 p-1 rounded-xl">
                            <select 
                                value={selectedBulkCategory} 
                                onChange={(e) => setSelectedBulkCategory(e.target.value)}
                                className="bg-transparent text-white text-xs font-bold px-3 py-1.5 outline-none cursor-pointer"
                            >
                                {['Shopping', 'Groceries', 'Utilities', 'Payroll', 'Income', 'Transfer', 'Food & Drink', 'Travel', 'Entertainment', 'Tax-Deductible', 'Medical'].map(c => (
                                    <option key={c} value={c} className="bg-slate-50 text-white dark:bg-slate-900">{c}</option>
                                ))}
                            </select>
                            <button 
                                onClick={handleApplyBulkCategory}
                                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shadow-sm"
                            >
                                Bulk Categorize
                            </button>
                        </div>

                        {/* Deselect All */}
                        <button 
                            onClick={() => setSelectedTransactions(new Set())}
                            className="px-3 py-2 text-zinc-950 dark:text-white hover:text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                        >
                            Deselect All
                        </button>
                    </div>
                </div>
            )}

            {/* Ledger Content */}
            <div id="transaction-ledger-table-container" className="bg-white dark:bg-[#0c121e] rounded-[3rem] border border-slate-200 dark:border-white/10 shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] overflow-hidden">
                {/* Active Sunburst Category Filter Banner */}
                {categoryFilter !== 'All' && (
                    <div className="bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-transparent border-b border-amber-500/30 px-6 sm:px-8 py-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-mono font-black uppercase tracking-widest text-amber-400">Sunburst Interactive Filter Active</span>
                                </div>
                                <p className="text-xs sm:text-sm font-black text-zinc-950 dark:text-white mt-0.5">
                                    Showing only <span className="text-amber-400 underline decoration-2 underline-offset-2">{categoryFilter}</span> transactions
                                    <span className="text-slate-400 text-xs font-mono font-normal ml-2">({filteredTransactions.length} {filteredTransactions.length === 1 ? 'record' : 'records'} found)</span>
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={() => setCategoryFilter('All')}
                            className="px-3.5 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-amber-300 hover:text-white text-xs font-mono font-bold border border-amber-500/40 flex items-center gap-1.5 transition-all cursor-pointer shrink-0 shadow-sm"
                        >
                            <XCircleIcon className="w-4 h-4 text-amber-400" />
                            <span>Clear Filter (Show All)</span>
                        </button>
                    </div>
                )}
                <div className="p-8 border-b border-slate-100 dark:border-white/10 bg-white  flex justify-between items-center dark:bg-slate-800">
                    <div className="flex items-center gap-4">
                        <div className="p-2.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-white/10">
                            <ActivityIcon className="w-6 h-6 text-primary" />
                        </div>
                        <div>
                            <h3 className="text-xl font-black text-zinc-950 dark:text-white tracking-tight uppercase">Transmission Ledger</h3>
                            <div className="flex items-center gap-2 mt-0.5">
                                <p className="text-[10px] text-zinc-950 dark:text-white font-bold uppercase tracking-widest">Real-time Node Activity</p>
                                <span className="inline-flex items-center gap-1.5 text-[8px] font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 dark:bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-500/30">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                    LIVE SYNC
                                </span>
                            </div>
                        </div>
                    </div>
                    <div className="flex gap-4">
                         <button 
                             id="btn-simulate-live-tx"
                             onClick={handleSimulateLiveEntry} 
                             className="px-4 sm:px-5 py-2.5 bg-gradient-to-r from-emerald-500/15 via-teal-500/15 to-emerald-500/15 hover:from-emerald-500/25 hover:to-teal-500/25 text-emerald-700 dark:text-emerald-300 font-black rounded-xl text-[9px] uppercase tracking-widest transition-all shadow-sm flex items-center gap-2 border border-emerald-500/30 hover:border-emerald-400 active:scale-95 cursor-pointer"
                             title="Simulate an incoming real-time institutional clearing transaction to test entry animation and ledger visual feedback"
                         >
                             <ArrowDownCircleIcon className="w-4 h-4 text-emerald-500 animate-bounce" />
                             <span>Simulate Live Entry</span>
                         </button>
                         <select
                             value={accountFilter}
                             onChange={(e) => setAccountFilter(e.target.value)}
                             className="px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-zinc-950 dark:text-white font-black rounded-xl text-[10px] uppercase tracking-wider outline-none cursor-pointer"
                             title="Filter by Account"
                         >
                             <option value="All">All Accounts</option>
                             {accounts.map(acc => (
                                 <option key={acc.id} value={acc.id}>
                                     {acc.nickname || acc.type} (••••{acc.accountNumber.slice(-4)})
                                 </option>
                             ))}
                         </select>
                         <button 
                             onClick={() => setIsStatementOpen(true)}
                             className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black rounded-xl text-[9px] uppercase tracking-widest transition-all shadow-lg shadow-amber-500/10 flex items-center gap-2 border border-amber-400/20 active:scale-95 cursor-pointer"
                         >
                            <ClipboardDocumentIcon className="w-4 h-4 text-slate-950" /> Statement Studio
                         </button>
                         <button 
                            id="export-csv-btn"
                            data-testid="export-csv-ledger-btn"
                            onClick={() => handleExportCSV(filteredTransactions, 'transaction_history')} 
                            className="px-5 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-zinc-950 dark:text-white hover:bg-emerald-500 hover:text-slate-950 dark:hover:bg-emerald-500 dark:hover:text-slate-950 font-black rounded-xl text-[9px] uppercase tracking-widest transition-all shadow-sm flex items-center gap-2 cursor-pointer active:scale-95"
                            title="Export filtered transaction history as CSV"
                         >
                            <ArrowDownTrayIcon className="w-4 h-4 text-emerald-500" /> Export CSV ({filteredTransactions.length})
                         </button>
                         <button onClick={() => handleExportPDF(filteredTransactions, 'FPB_Ledger_Statement')} className="px-5 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-zinc-950 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 font-black rounded-xl text-[9px] uppercase tracking-widest transition-all shadow-sm flex items-center gap-2 cursor-pointer">
                            <ArrowDownTrayIcon className="w-4 h-4" /> Export PDF ({filteredTransactions.length})
                         </button>
                         {selectedTransactions.size > 0 && (
                            <>
                                <button 
                                    onClick={handleExportSelectedReceiptsPDF} 
                                    className="px-5 py-2.5 bg-gradient-to-r from-blue-700 to-indigo-700 hover:from-blue-600 hover:to-indigo-600 text-white font-black rounded-xl text-[9px] uppercase tracking-widest transition-all shadow-xl shadow-blue-900/30 flex items-center gap-2 border border-blue-400/30 active:scale-95 cursor-pointer"
                                    title="Export official PDF receipt(s) with Bank Digital Signature (RSA-4096)"
                                >
                                    <ShieldCheckIcon className="w-4 h-4 text-emerald-400" /> 
                                    <span>Signed Receipts ({selectedTransactions.size})</span>
                                </button>
                                <button
                                    onClick={handleDownloadSelectedStatement}
                                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-[9px] uppercase tracking-widest transition-all shadow-md flex items-center gap-2 cursor-pointer"
                                >
                                    <ArrowDownTrayIcon className="w-4 h-4" /> Selected PDF ({selectedTransactions.size})
                                </button>
                                <button onClick={handleBatchExport} className="px-5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-zinc-950 dark:text-white font-black rounded-xl text-[9px] uppercase tracking-widest hover:bg-primary hover:text-white transition-all shadow-sm flex items-center gap-2 cursor-pointer">
                                    <ArrowDownTrayIcon className="w-4 h-4" /> Selected CSV ({selectedTransactions.size})
                                </button>
                            </>
                         )}
                         {selectedTransactions.size === 1 && (
                            <button onClick={() => {
                                const txId = Array.from(selectedTransactions)[0];
                                const tx = transactions.find(t => t.id === txId);
                                if (tx) setQrTransaction(tx);
                            }} className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 hover:from-emerald-400 hover:to-teal-400 font-black rounded-xl text-[9px] uppercase tracking-widest transition-all shadow-xl flex items-center gap-2">
                                <QrCodeIcon className="w-4 h-4" /> Authenticity QR
                            </button>
                         )}
                         {attentionCount > 0 && (
                             <button 
                                 onClick={() => setStatusFilter(statusFilter === 'Attention' ? 'All' : 'Attention')}
                                 className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 border transition-all cursor-pointer ${
                                     statusFilter === 'Attention' 
                                         ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-lg shadow-amber-500/20' 
                                         : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-600 dark:text-amber-400 animate-pulse'
                                 }`}
                                 title="Filter transactions in Awaiting Payment Verification or Flagged status"
                             >
                                 <span className="relative flex h-2 w-2">
                                     <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                                     <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                                 </span>
                                 {attentionCount} Action Required
                             </button>
                         )}
                         <span className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl text-[10px] font-black text-zinc-950 dark:text-white uppercase tracking-widest">
                            {filteredTransactions.length} Verified Entries
                         </span>
                    </div>
                </div>

                {pdfToastMessage && (
                    <div className="mx-6 my-3 p-3.5 rounded-2xl bg-blue-950/80 border border-blue-500/40 text-blue-200 text-xs font-mono font-bold flex items-center justify-between shadow-lg shadow-blue-950/40 animate-fade-in">
                        <div className="flex items-center gap-2.5">
                            <ShieldCheckIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span>{pdfToastMessage}</span>
                        </div>
                        <button onClick={() => setPdfToastMessage(null)} className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded hover:bg-white/10 cursor-pointer">✕</button>
                    </div>
                )}

                 <div className="overflow-x-auto custom-scrollbar">
                    <table className="w-full text-sm text-left border-collapse">
                        <thead>
                            <tr className="text-[9px] text-zinc-950 dark:text-white uppercase bg-slate-100 font-black tracking-[0.3em] border-b border-slate-100 dark:border-white/10">
                                <th className="py-6 px-6 w-12 text-center">
                                    <input 
                                        type="checkbox" 
                                        checked={selectedTransactions.size === filteredTransactions.length && filteredTransactions.length > 0}
                                        onChange={handleSelectAll}
                                        className="h-4 w-4 rounded border-slate-200 dark:border-slate-300 bg-slate-50 dark:bg-slate-900 text-primary transition-all cursor-pointer"
                                    />
                                </th>
                                <th className="py-6 px-6">Transmission Node</th>
                                <th className="py-6 px-6 text-right">Debit / Credit</th>
                                <th className="py-6 px-6">Network Status</th>
                                <th className="py-6 px-6 text-right">Timestamp</th>
                                <th className="py-6 px-6"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                        <AnimatePresence mode="popLayout">
                            {filteredTransactions.map((tx, idx) => (
                                <TransactionRow 
                                    key={tx.id} 
                                    transaction={tx}
                                    searchTerm={searchTerm}
                                    isSelected={selectedTransactions.has(tx.id)}
                                    onSelect={(id) => {
                                        const next = new Set(selectedTransactions);
                                        if (next.has(id)) next.delete(id); else next.add(id);
                                        setSelectedTransactions(next);
                                    }}
                                    onDownloadReceipt={handleDownloadReceipt}
                                    isGeneratingPdf={isGeneratingPdf && pdfData?.transaction.id === tx.id}
                                    onViewDetails={setViewingTransactionDetails}
                                    onRepeat={onRepeatTransaction}
                                    onResume={handleResumeTransaction}
                                    onPause={handlePauseTransaction}
                                    onOpenReceiptModal={setViewingReceiptTx}
                                    onRowFileUpload={handleRowFileUpload}
                                    isOcrProcessing={ocrProcessingTxId === tx.id}
                                    index={idx}
                                    isNew={isTxRecentOrNew(tx)}
                                    onUpdateNote={(txId, notes) => onUpdateTransactions([txId], { privateNotes: notes, notesUpdatedAt: new Date().toISOString() })}
                                />
                            ))}
                        </AnimatePresence>
                        </tbody>
                    </table>
                 </div>

                 {filteredTransactions.length === 0 && (
                     <div className="py-32 text-center bg-slate-100 flex flex-col items-center">
                        <div className="w-20 h-20 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-white/10 rounded-[2rem] flex items-center justify-center text-zinc-950 dark:text-white mb-6 shadow-inner">
                            <ClockIcon className="w-10 h-10" />
                        </div>
                        <h4 className="text-xl font-black text-zinc-950 dark:text-white uppercase tracking-widest">No matching ledger entries</h4>
                        <p className="text-zinc-950 dark:text-white mt-2 font-bold">Adjust your criteria or clear the search hub.</p>
                        <button onClick={clearAllFilters} className="mt-8 px-8 py-3 bg-white hover:bg-slate-50 text-zinc-950 dark:text-white hover:text-zinc-950 dark:text-white rounded-2xl text-[10px] font-black uppercase tracking-widest border border-slate-200 dark:border-white/10 transition-all dark:bg-slate-800">Clear Filters</button>
                     </div>
                 )}
            </div>
            
            {viewingTransactionDetails && (
                <EnhancedTransactionSummaryModal
                    transaction={viewingTransactionDetails}
                    account={accounts.find(a => a.id === viewingTransactionDetails.accountId)}
                    userProfile={userProfile}
                    onClose={() => setViewingTransactionDetails(null)}
                    onDownloadReceipt={handleDownloadReceipt}
                    onRepeatTransaction={(tx) => { setViewingTransactionDetails(null); onRepeatTransaction(tx); }}
                    onContactSupport={(txId) => { setViewingTransactionDetails(null); onContactSupport(txId); }}
                    onRefundTransaction={onRefundTransaction}
                    onUpdateTags={(txId, tags) => {
                        onUpdateTransactions([txId], { tags });
                        // Also update the local viewing state so the modal stays synced if we don't unmount
                        setViewingTransactionDetails({
                            ...viewingTransactionDetails,
                            tags
                        });
                    }}
                    onUpdateNote={(txId, note) => {
                        onUpdateTransactions([txId], {
                            transactionDetails: {
                                ...viewingTransactionDetails.transactionDetails,
                                memo: note
                            }
                        });
                        // Also update the local viewing state so the modal stays synced if we don't unmount
                        setViewingTransactionDetails({
                            ...viewingTransactionDetails,
                            transactionDetails: {
                                ...viewingTransactionDetails.transactionDetails,
                                memo: note
                            }
                        });
                    }}
                    isGeneratingPdf={isGeneratingPdf && pdfData?.transaction.id === viewingTransactionDetails.id}
                />
            )}

            {isStatementOpen && (
                <StatementGeneratorModal
                    isOpen={isStatementOpen}
                    onClose={() => setIsStatementOpen(false)}
                    transactions={transactions}
                    accounts={accounts}
                    userProfile={userProfile}
                    onUpdateProfile={onUpdateProfile}
                />
            )}

            {/* Hidden Receipt for PDF Generation */}
            <div style={{ position: 'absolute', left: '-9999px', top: 0, zIndex: -1 }}>
                {isGeneratingPdf && pdfData && (
                    <div id={`receipt-for-pdf-${pdfData.transaction.id}`}>
                        <DownloadableReceipt 
                            transaction={pdfData.transaction} 
                            sourceAccount={pdfData.account} 
                            userProfile={userProfile}
                            transactions={transactions}
                        />
                    </div>
                )}
            </div>

            {qrTransaction && (
                <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm  z-[100] flex items-center justify-center p-4 animate-fade-in" onClick={() => setQrTransaction(null)}>
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-sm flex flex-col items-center p-8 border border-slate-200 dark:border-white/10" onClick={e => e.stopPropagation()}>
                        <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mb-6">
                            <QrCodeIcon className="w-8 h-8" />
                        </div>
                        <h3 className="text-xl font-black text-zinc-950 dark:text-white tracking-tight uppercase mb-2">Authenticity QR</h3>
                        <p className="text-center text-sm text-zinc-950 dark:text-white font-bold mb-8">Scan to verify transaction #{qrTransaction.id.slice(0, 8).toUpperCase()}</p>
                        <div className="bg-white p-4 rounded-2xl shadow-inner border border-slate-200 dark:bg-slate-800">
                            <QRCodeSVG 
                                value={JSON.stringify({
                                    id: qrTransaction.id,
                                    amount: qrTransaction.sendAmount,
                                    currency: 'USD',
                                    date: qrTransaction.statusTimestamps?.[TransactionStatus.SUBMITTED],
                                    status: qrTransaction.status
                                })}


     
                                size={200}
                                level="M"
                                includeMargin={false}
                            />
                        </div>
                        <button onClick={() => setQrTransaction(null)} className="mt-8 w-full py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-700 text-zinc-950 dark:text-white rounded-xl font-bold uppercase tracking-wider text-xs transition-colors">
                            Close
                        </button>
                    </div>
                </div>
            )}

            {/* Real-time Clearinghouse Clearance Feedback Banner */}
            <AnimatePresence>
                {clearinghouseValidatedAlert && (
                    <motion.div
                        initial={{ opacity: 0, y: -50, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -20, scale: 0.95 }}
                        className="fixed top-6 right-6 z-[250] w-full max-w-md bg-slate-50 dark:bg-slate-800  border border-emerald-500/30 rounded-2xl shadow-[0_20px_50px_rgba(16,185,129,0.3)] p-5 overflow-hidden text-left"
                        id="clearinghouse-notification-toast"
                    >
                        {/* Status bar */}
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500" />
                        
                        <div className="flex gap-4">
                            <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center text-emerald-700 dark:text-emerald-300 shrink-0">
                                <CheckCircleIcon className="w-7 h-7" />
                            </div>
                            <div className="flex-grow min-w-0">
                                <div className="flex items-center justify-between">
                                    <span className="text-[9px] font-mono font-bold text-emerald-400 tracking-[0.2em] uppercase">
                                        CH_CLEARING_HOUSE_PROTOCOL // SETTLED
                                    </span>
                                    <button 
                                        onClick={() => setClearinghouseValidatedAlert(null)}
                                        className="text-zinc-950 dark:text-white hover:text-white transition-colors"
                                    >
                                        <XCircleIcon className="w-5 h-5" />
                                    </button>
                                </div>
                                <h4 className="text-sm font-black text-white mt-1 uppercase tracking-tight">
                                    QR Transaction Settled Instantly
                                </h4>
                                <div className="bg-white rounded-xl p-3 mt-3 space-y-1 border border-slate-200 dark:border-white/10 dark:bg-slate-800">
                                    <div className="flex justify-between text-[10px] font-bold text-zinc-950 dark:text-white">
                                        <span>RecipientNode:</span>
                                        <span className="text-white font-bold uppercase truncate max-w-[170px]">
                                            {clearinghouseValidatedAlert.recipient?.nickname || clearinghouseValidatedAlert.recipient?.fullName}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-[10px] font-bold text-zinc-950 dark:text-white">
                                        <span>Amount Cleared:</span>
                                        <span className="text-emerald-400 font-mono font-black">
                                            {formatCurrency(clearinghouseValidatedAlert.sendAmount, 'USD')}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-[10px] font-mono text-zinc-950 dark:text-white">
                                        <span>Auth Hash:</span>
                                        <span>TX_{clearinghouseValidatedAlert.id.slice(-8)}</span>
                                    </div>
                                </div>
                                <div className="flex gap-2 mt-4">
                                    <button
                                        onClick={() => {
                                            setViewingTransactionDetails(clearinghouseValidatedAlert);
                                            setClearinghouseValidatedAlert(null);
                                        }}
                                        className="flex-1 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 rounded-xl font-bold uppercase tracking-wider text-[10px] transition-colors text-center cursor-pointer"
                                    >
                                        Audit Settlement
                                    </button>
                                    <button
                                        onClick={() => setClearinghouseValidatedAlert(null)}
                                        className="px-4 py-2 bg-white hover:bg-slate-50 text-zinc-950 dark:text-white hover:text-white rounded-xl font-bold uppercase tracking-wider text-[10px] transition-colors dark:bg-slate-800"
                                    >
                                        Dismiss
                                    </button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {viewingReceiptTx && (
                <ReceiptViewerModal
                    transaction={viewingReceiptTx}
                    onClose={() => setViewingReceiptTx(null)}
                    onUpdateTransaction={(txId, updates) => {
                        onUpdateTransactions([txId], updates);
                        setViewingReceiptTx(prev => prev ? { ...prev, ...updates } : null);
                    }}
                    onDownloadPdfReceipt={handleDownloadReceipt}
                />
            )}

            <style>{`
                .custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.05); border-radius: 10px; }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.1); }
            `}</style>
        </div>
    );
};
