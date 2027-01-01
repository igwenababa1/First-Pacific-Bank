import React, { useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, ShieldCheck, Download, X } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics.ts';
import { formatQrCurrency } from '../utils/bankingQrParser';
import { QrContactPrompt } from './QrContactPrompt';
import { Recipient } from '../types';

export interface QrSuccessPayload {
    recipientName?: string;
    accountNumber?: string;
    bankName?: string;
    amount?: number | string;
    currency?: string;
    description?: string;
    referenceId?: string;
    routingNumber?: string;
    swiftBic?: string;
    mode?: string;
    email?: string;
    phone?: string;
    category?: string;
}

interface QrSuccessOverlayProps {
    isOpen: boolean;
    type: 'scan' | 'generate';
    payload: QrSuccessPayload;
    onClose: () => void;
    onDownloadReceipt?: () => void;
    title?: string;
    subtitle?: string;
    recipients?: Recipient[];
    onSaveRecipient?: (recipient: Recipient) => void;
    onDeleteRecipient?: (id: string) => void;
    autoSaveRecipient?: boolean;
}

export const QrSuccessOverlay: React.FC<QrSuccessOverlayProps> = ({
    isOpen,
    type,
    payload,
    onClose,
    onDownloadReceipt,
    title,
    subtitle,
    recipients = [],
    onSaveRecipient,
    onDeleteRecipient,
    autoSaveRecipient = true,
}) => {
    useEffect(() => {
        if (isOpen) {
            try {
                triggerHaptic(20);
            } catch {
                // ignore if haptics unavailable
            }
        }
    }, [isOpen]);

    const parsedAmount =
        typeof payload.amount === 'number'
            ? payload.amount
            : payload.amount
              ? parseFloat(String(payload.amount).replace(/[^0-9.]/g, ''))
              : undefined;

    const currency = (payload.currency || 'USD').toUpperCase();
    const formattedAmount =
        parsedAmount && Number.isFinite(parsedAmount) && parsedAmount > 0
            ? formatQrCurrency(parsedAmount, currency)
            : undefined;

    const refId = useMemo(
        () => payload.referenceId || `FPB-QR-${Math.floor(10000000 + Math.random() * 90000000)}`,
        [payload.referenceId, isOpen]
    );

    const timestamp = useMemo(
        () => new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        [isOpen]
    );

    return (
        <AnimatePresence>
            {isOpen && (
                <div
                    className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md overflow-y-auto"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ scale: 0.96, opacity: 0, y: 12 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.96, opacity: 0, y: 8 }}
                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                        onClick={(e) => e.stopPropagation()}
                        className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl shadow-[0_24px_64px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)] p-6 sm:p-7 flex flex-col items-center text-center my-auto max-h-[92vh] overflow-y-auto custom-scrollbar"
                    >
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close confirmation"
                            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>

                        {/* Clean Checkmark */}
                        <motion.div
                            initial={{ scale: 0.6, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                            className="w-14 h-14 rounded-full bg-emerald-500/12 dark:bg-emerald-500/20 border border-emerald-500/25 flex items-center justify-center mb-4"
                        >
                            <div className="w-10 h-10 rounded-full bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950 flex items-center justify-center">
                                <Check className="w-5 h-5 stroke-[2.75]" />
                            </div>
                        </motion.div>

                        <h3 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
                            {title || (type === 'scan' ? 'Payment complete' : 'QR code ready')}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs leading-relaxed">
                            {subtitle ||
                                (type === 'scan'
                                    ? 'Transfer confirmed and recorded on your account ledger.'
                                    : 'Share or display this code to accept instant payments.')}
                        </p>

                        {formattedAmount && (
                            <div className="w-full mt-5 py-4 px-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20">
                                <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 block">
                                    {type === 'scan' ? 'Amount sent' : 'Requested amount'}
                                </span>
                                <span className="text-3xl font-semibold font-mono tabular-nums tracking-tight text-slate-900 dark:text-white mt-0.5 block">
                                    {formattedAmount}
                                </span>
                            </div>
                        )}

                        {type === 'scan' && (
                            <div className="w-full mt-4">
                                <QrContactPrompt
                                    payload={{
                                        recipientName: payload.recipientName,
                                        accountNumber: payload.accountNumber,
                                        bankName: payload.bankName,
                                        routingNumber: payload.routingNumber,
                                        email: payload.email,
                                        phone: payload.phone,
                                        category: payload.category,
                                        amount: payload.amount,
                                        description: payload.description,
                                    }}
                                    recipients={recipients}
                                    onSaveRecipient={onSaveRecipient}
                                    onDeleteRecipient={onDeleteRecipient}
                                    autoSaveOnMount={autoSaveRecipient}
                                />
                            </div>
                        )}

                        {/* Clean Details Table */}
                        <div className="w-full mt-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 divide-y divide-slate-200/70 dark:divide-slate-700/60 text-left text-xs">
                            <div className="flex justify-between items-center px-4 py-2.5 gap-3">
                                <span className="text-slate-500 dark:text-slate-400">Recipient</span>
                                <span className="font-semibold text-slate-900 dark:text-white truncate max-w-[200px]">
                                    {payload.recipientName || 'First Pacific Client'}
                                </span>
                            </div>
                            {payload.accountNumber && (
                                <div className="flex justify-between items-center px-4 py-2.5 gap-3">
                                    <span className="text-slate-500 dark:text-slate-400">Account</span>
                                    <span className="font-mono font-medium text-slate-900 dark:text-white">
                                        {payload.accountNumber}
                                    </span>
                                </div>
                            )}
                            <div className="flex justify-between items-center px-4 py-2.5 gap-3">
                                <span className="text-slate-500 dark:text-slate-400">Institution</span>
                                <span className="font-medium text-slate-700 dark:text-slate-200 truncate max-w-[200px]">
                                    {payload.bankName || 'First Pacific Bank, N.A.'}
                                </span>
                            </div>
                            <div className="flex justify-between items-center px-4 py-2.5 gap-3">
                                <span className="text-slate-500 dark:text-slate-400">Reference</span>
                                <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                                    {refId}
                                </span>
                            </div>
                        </div>

                        <div className="w-full flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 mt-3 px-1">
                            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                                <ShieldCheck className="w-3.5 h-3.5" />
                                Verified settlement
                            </span>
                            <span>{timestamp}</span>
                        </div>

                        <div className="w-full flex gap-2.5 mt-5">
                            {onDownloadReceipt && (
                                <button
                                    type="button"
                                    onClick={onDownloadReceipt}
                                    className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    Receipt
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
                            >
                                Done
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};
