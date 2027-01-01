import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
    ArrowRight,
    Download,
    Copy,
    Check,
    X,
    CheckCircle2,
    ShieldCheck
} from 'lucide-react';
import { triggerHaptic, triggerTransferSuccessHaptic } from '../utils/haptics';
import { CelebrationConfetti } from './CelebrationConfetti';
import { CurrencyFlightTransferVisual } from './CurrencyFlightTransferVisual';

export interface TransactionSuccessData {
    amount: number;
    currency?: string;
    targetCurrency?: string;
    receiveAmount?: number;
    sourceAccountName?: string;
    sourceAccountType?: string;
    sourceAccountNumber?: string;
    sourceInitialBalance?: number;
    recipientName?: string;
    recipientBank?: string;
    recipientAccountNumber?: string;
    recipientInitialBalance?: number;
    referenceId?: string;
    timestamp?: string;
    fee?: number;
    exchangeRate?: number;
    memo?: string;
    network?: 'FedNow' | 'SWIFT' | 'ACH' | 'Internal Clearing';
}

interface TransactionSuccessAnimationProps {
    isOpen: boolean;
    data: TransactionSuccessData;
    onClose: () => void;
    onDownloadReceipt?: () => void;
}

export const TransactionSuccessAnimation: React.FC<TransactionSuccessAnimationProps> = ({
    isOpen,
    data,
    onClose,
    onDownloadReceipt
}) => {
    const [animationStage, setAnimationStage] = useState<'idle' | 'encrypting' | 'transferring' | 'completed'>('idle');
    const [copied, setCopied] = useState(false);

    const amount = data.amount || 1250.00;
    const currency = data.currency || 'USD';
    const targetCurrency = data.targetCurrency || currency;
    const sourceName = data.sourceAccountName || 'Checking Account';
    const sourceAccNo = data.sourceAccountNumber || '•••• 4821';
    const recipientName = data.recipientName || 'Verified Beneficiary';
    const recipientBank = data.recipientBank || 'Receiving Institution';
    const recipientAccNo = data.recipientAccountNumber || '•••• 9102';
    const refId = data.referenceId || `TX-${Math.floor(10000000 + Math.random() * 90000000)}`;
    const network = data.network || 'FedNow';

    useEffect(() => {
        if (!isOpen) {
            setAnimationStage('idle');
            return;
        }

        triggerHaptic(30);
        setAnimationStage('encrypting');

        const timer1 = setTimeout(() => {
            setAnimationStage('transferring');
            triggerHaptic([20, 20]);
        }, 750);

        const timer2 = setTimeout(() => {
            setAnimationStage('completed');
            triggerTransferSuccessHaptic(85);
        }, 3100);

        return () => {
            clearTimeout(timer1);
            clearTimeout(timer2);
        };
    }, [isOpen, amount]);

    const handleCopyRef = () => {
        navigator.clipboard.writeText(refId);
        setCopied(true);
        triggerHaptic(15);
        setTimeout(() => setCopied(false), 2000);
    };

    const visualStatus =
        animationStage === 'completed'
            ? 'completed'
            : animationStage === 'encrypting'
                ? 'preview'
                : 'sending';

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm overflow-y-auto font-sans">
                    <CelebrationConfetti active={animationStage === 'completed'} burstKey={refId} />

                    <motion.div
                        initial={{ scale: 0.94, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.94, opacity: 0, y: -16 }}
                        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                        className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl shadow-2xl overflow-hidden p-6 md:p-8 my-8 text-slate-900 dark:text-white"
                    >
                        <button
                            type="button"
                            onClick={onClose}
                            className="absolute top-5 right-5 p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl transition-colors border border-slate-200 dark:border-white/10 z-20 cursor-pointer"
                            title="Close"
                        >
                            <X className="w-4 h-4" />
                        </button>

                        {/* Top Status Header */}
                        <div className="flex flex-col items-center text-center space-y-2 mb-6 pr-6">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/80 text-[11px] font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                                {animationStage === 'completed' ? (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                    <ShieldCheck className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                                )}
                                <span>
                                    {animationStage === 'encrypting' && 'Authorizing Settlement Corridor'}
                                    {animationStage === 'transferring' && `${network} Currency Transit Active`}
                                    {animationStage === 'completed' && 'Settlement Dispatched'}
                                </span>
                            </div>

                            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-white font-serif">
                                {animationStage === 'completed' ? 'Transfer Completed' : 'Dispatching Funds'}
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                                Reference: <span className="text-slate-900 dark:text-white font-semibold">{refId}</span> • Rail: <span className="text-slate-700 dark:text-slate-300">{network}</span>
                            </p>
                        </div>

                        {/* Minimalist Multi-Currency Flight Visual */}
                        <div className="mb-6">
                            <CurrencyFlightTransferVisual
                                senderName={sourceName}
                                senderAccountLabel={data.sourceAccountType}
                                senderMask={sourceAccNo}
                                senderCurrency={currency}
                                receiverName={recipientName}
                                receiverBank={recipientBank}
                                receiverMask={recipientAccNo}
                                receiverCurrency={targetCurrency}
                                amount={amount}
                                receiveAmount={data.receiveAmount}
                                exchangeRate={data.exchangeRate}
                                rail={network}
                                status={visualStatus}
                                variant="hero"
                                showBalances={data.sourceInitialBalance !== undefined}
                                senderBalanceBefore={data.sourceInitialBalance}
                                receiverBalanceBefore={data.recipientInitialBalance}
                            />
                        </div>

                        {/* Clean Ledger Summary Table */}
                        <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-white/10 rounded-xl p-4 space-y-2.5 mb-6 text-xs font-mono">
                            <div className="flex justify-between pb-2 border-b border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-400">
                                <span>Principal Amount</span>
                                <span className="text-slate-900 dark:text-white font-bold tabular-nums">
                                    {amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {currency}
                                </span>
                            </div>
                            <div className="flex justify-between pb-2 border-b border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-400">
                                <span>Settlement Fee</span>
                                <span className="text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
                                    {data.fee ? `$${data.fee.toFixed(2)}` : '$0.00 (Waived)'}
                                </span>
                            </div>
                            <div className="flex justify-between pb-2 border-b border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-400">
                                <span>Timestamp</span>
                                <span className="text-slate-900 dark:text-white">{data.timestamp || new Date().toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                                <span>Reference ID</span>
                                <button
                                    type="button"
                                    onClick={handleCopyRef}
                                    className="flex items-center gap-1.5 text-slate-800 dark:text-slate-100 hover:text-emerald-600 dark:hover:text-emerald-400 font-semibold bg-white dark:bg-slate-900 px-2.5 py-1 rounded border border-slate-200 dark:border-white/10 cursor-pointer"
                                >
                                    <span>{refId}</span>
                                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                </button>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-col sm:flex-row gap-3">
                            {onDownloadReceipt && (
                                <button
                                    type="button"
                                    onClick={onDownloadReceipt}
                                    className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-bold uppercase tracking-wider rounded-xl border border-slate-200 dark:border-white/10 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                                >
                                    <Download className="w-4 h-4" /> Download Official Receipt
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex-1 py-3 bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                            >
                                Return to Dashboard <ArrowRight className="w-4 h-4" />
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

