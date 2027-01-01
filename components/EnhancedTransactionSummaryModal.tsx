import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Download, 
  RotateCw, 
  ShieldCheck, 
  QrCode, 
  Landmark, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  MessageSquare,
  Tag,
  Copy,
  Check,
  Building2,
  Printer,
  Share2,
  FileText,
  FileSpreadsheet,
  FileCheck2
} from 'lucide-react';
import { Transaction, Account, UserProfile, TransactionStatus } from '../types';
import { useCurrency } from '../contexts/CurrencyContext';
import { db } from '../services/database';
import { getFlagUrl } from '../utils/flags';
import { QRCodeSVG } from 'qrcode.react';
import {
  generateWireTransferAdvicePDF,
  generatePaymentConfirmationSlipPDF,
  generateCheckTransactionRecordPDF,
  printTransactionReceipt,
  shareTransactionDocument
} from '../utils/bankDocumentGenerators';

interface EnhancedTransactionSummaryModalProps {
  transaction: Transaction | null;
  account?: Account;
  userProfile?: UserProfile;
  onClose: () => void;
  onDownloadReceipt: (transaction: Transaction) => void;
  onRepeatTransaction?: (transaction: Transaction) => void;
  onContactSupport?: (transactionId: string) => void;
  onRefundTransaction?: (transactionId: string, amount: number, accountId: string) => void;
  onUpdateNote?: (transactionId: string, note: string) => void;
  onUpdateTags?: (transactionId: string, tags: string[]) => void;
  isGeneratingPdf?: boolean;
}

export const EnhancedTransactionSummaryModal: React.FC<EnhancedTransactionSummaryModalProps> = ({
  transaction,
  account,
  userProfile,
  onClose,
  onDownloadReceipt,
  onRepeatTransaction,
  onContactSupport,
  onRefundTransaction,
  onUpdateNote,
  onUpdateTags,
  isGeneratingPdf = false
}) => {
  const { formatCurrency } = useCurrency();
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [noteText, setNoteText] = useState(transaction?.privateNotes || transaction?.transactionDetails?.memo || '');
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [activeDocAction, setActiveDocAction] = useState<string | null>(null);
  const [docFeedback, setDocFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  if (!transaction) return null;

  const isCredit = transaction.type === 'credit';
  const principalAmount = transaction.sendAmount;
  const networkFee = transaction.fee || 0;
  const complianceFee = (transaction as any).complianceFee || 0;
  const totalAmount = isCredit ? principalAmount : principalAmount + networkFee + complianceFee;

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setDocFeedback({ type, message });
    setTimeout(() => setDocFeedback(null), 4000);
  };

  const handleExportSingleCSV = () => {
    try {
      setActiveDocAction('csv');
      const submittedAt = transaction.statusTimestamps?.[TransactionStatus.SUBMITTED]
        ? new Date(transaction.statusTimestamps[TransactionStatus.SUBMITTED] as any).toISOString()
        : new Date().toISOString();
      const counterparty = (transaction.recipient?.fullName || transaction.description || 'Counterparty').replace(/"/g, '""');
      const bankName = (transaction.recipient?.bankName || 'First Pacific Clearing').replace(/"/g, '""');
      const acctStr = account ? `${account.nickname || account.type} (****${account.accountNumber.slice(-4)})` : transaction.accountId;
      const traceId = transaction.settlementDetails?.traceId || `FPB-TRC-${transaction.id.slice(-8).toUpperCase()}`;
      const headers = ['Transaction Date', 'Reference ID', 'Trace / IMAD', 'Account', 'Counterparty', 'Institution', 'Type', 'Debit (USD)', 'Credit (USD)', 'Fee (USD)', 'Net Settlement (USD)', 'Currency', 'Status', 'Description'];
      const row = [
        `"${submittedAt}"`,
        `"${transaction.id}"`,
        `"${traceId}"`,
        `"${acctStr}"`,
        `"${counterparty}"`,
        `"${bankName}"`,
        `"${transaction.type.toUpperCase()}"`,
        isCredit ? '""' : `"${principalAmount.toFixed(2)}"`,
        isCredit ? `"${principalAmount.toFixed(2)}"` : '""',
        `"${(networkFee + complianceFee).toFixed(2)}"`,
        `"${totalAmount.toFixed(2)}"`,
        `"${transaction.receiveCurrency || 'USD'}"`,
        `"${transaction.status}"`,
        `"${(transaction.purpose || transaction.description || '').replace(/"/g, '""')}"`
      ];
      const csvContent = `${headers.join(',')}\n${row.join(',')}`;
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `FPB_Transaction_${transaction.id}_${submittedAt.slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showFeedback('success', `CSV accounting record downloaded (${transaction.id}).`);
    } catch (err) {
      showFeedback('error', 'Failed to export CSV record.');
    } finally {
      setActiveDocAction(null);
    }
  };

  const handleDocGeneration = async (actionKey: 'wire' | 'confirm' | 'check' | 'print' | 'share') => {
    try {
      setActiveDocAction(actionKey);
      if (actionKey === 'wire') {
        await generateWireTransferAdvicePDF(transaction, userProfile, account);
        showFeedback('success', 'Official MT103 / ISO-20022 Transfer Receipt downloaded.');
      } else if (actionKey === 'confirm') {
        await generatePaymentConfirmationSlipPDF(transaction, userProfile, account);
        showFeedback('success', 'Certified Payment Confirmation Slip downloaded.');
      } else if (actionKey === 'check') {
        await generateCheckTransactionRecordPDF(transaction, userProfile, account);
        showFeedback('success', 'Check / Negotiable Instrument Record downloaded.');
      } else if (actionKey === 'print') {
        printTransactionReceipt(transaction, userProfile, account);
        showFeedback('success', 'Formatted banking receipt sent to print dialog.');
      } else if (actionKey === 'share') {
        const res = await shareTransactionDocument(transaction, userProfile, account);
        showFeedback(
          'success',
          res.method === 'native'
            ? 'Transaction verification shared successfully.'
            : 'Certified transaction summary & verification link copied to clipboard.'
        );
      }
    } catch (err) {
      showFeedback('error', 'Document operation encountered an error. Please retry.');
    } finally {
      setActiveDocAction(null);
    }
  };

  const getStatusBadge = (status: TransactionStatus) => {
    switch (status) {
      case TransactionStatus.COMPLETED:
      case TransactionStatus.FUNDS_ARRIVED:
        return {
          label: 'Completed & Cleared',
          bg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
          dot: 'bg-emerald-500',
          icon: CheckCircle2
        };
      case TransactionStatus.IN_TRANSIT:
      case TransactionStatus.SUBMITTED:
        return {
          label: 'Processing in Transit',
          bg: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30',
          dot: 'bg-blue-500 animate-pulse',
          icon: Clock
        };
      case TransactionStatus.AWAITING_AUTHORIZATION:
      case TransactionStatus.AWAITING_PAYMENT_VERIFICATION:
      case TransactionStatus.FLAGGED_AWAITING_CLEARANCE:
      case TransactionStatus.PAUSED_ON_HOLD:
        return {
          label: 'Pending Action / Review',
          bg: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
          dot: 'bg-amber-500 animate-ping',
          icon: Clock
        };
      case TransactionStatus.FAILED:
      case TransactionStatus.CANCELLED:
        return {
          label: 'Voided / Reversed',
          bg: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
          dot: 'bg-rose-500',
          icon: AlertCircle
        };
      default:
        return {
          label: String(status).replace(/_/g, ' '),
          bg: 'bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/30',
          dot: 'bg-slate-400',
          icon: Clock
        };
    }
  };

  const statusBadge = getStatusBadge(transaction.status);
  const StatusIcon = statusBadge.icon;
  const flagUrl = transaction.recipient?.country?.code ? getFlagUrl(transaction.recipient.country.code) : null;
  const txDate = transaction.statusTimestamps?.[TransactionStatus.SUBMITTED] 
    ? new Date(transaction.statusTimestamps[TransactionStatus.SUBMITTED] as any)
    : new Date();

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
        {/* Backdrop */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/75 backdrop-blur-md"
        />

        {/* Modal Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 25 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 25 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden z-10 my-6"
        >
          {/* Official Bank Header Band */}
          <div className="relative bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white p-6 sm:p-7 border-b border-white/10">
            {/* Ambient Background Glow */}
            <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

            {/* Top Bar with Bank Crest & Close */}
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-blue-600/30 border border-blue-400/40 flex items-center justify-center p-2 shadow-inner text-blue-300">
                  <Building2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xs font-black uppercase tracking-[0.2em] text-amber-300">
                    First Pacific Bank
                  </h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                    Enhanced Transaction Summary
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowQrModal(true)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors cursor-pointer"
                  title="Verify Authenticity QR"
                >
                  <QrCode className="w-5 h-5" />
                </button>
                <button
                  onClick={onClose}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Main Value & Status */}
            <div className="mt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  {isCredit ? 'Total Inflow Credited' : 'Total Settlement Debited'}
                </span>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-3xl sm:text-4xl font-mono font-black tracking-tight text-white">
                    {isCredit ? '+' : '-'}{formatCurrency(totalAmount)}
                  </span>
                  <span className="text-xs font-mono font-bold text-slate-400">
                    USD
                  </span>
                </div>
              </div>

              <div className={`px-3 py-1.5 rounded-xl border flex items-center gap-2 text-xs font-bold w-fit ${statusBadge.bg}`}>
                <span className={`w-2 h-2 rounded-full ${statusBadge.dot}`} />
                <StatusIcon className="w-4 h-4" />
                <span>{statusBadge.label}</span>
              </div>
            </div>
          </div>

          {/* Scrollable Receipt Body */}
          <div className="p-6 sm:p-7 space-y-6 max-h-[62vh] overflow-y-auto bg-slate-50/50 dark:bg-slate-900/50">
            
            {/* Beneficiary / Counterparty Card */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-white/10 shadow-sm space-y-3">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px] font-black uppercase tracking-wider">
                <span>{isCredit ? 'Sender Coordinates' : 'Beneficiary Coordinates'}</span>
                {flagUrl && (
                  <span className="flex items-center gap-1.5">
                    <img src={flagUrl} alt="Flag" className="w-4 h-3 rounded shadow-xs" />
                    <span>{transaction.recipient?.country?.name || 'International'}</span>
                  </span>
                )}
              </div>

              <div className="flex items-start gap-3 pt-1">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-black text-base flex items-center justify-center shrink-0 shadow-sm">
                  {transaction.recipient?.fullName ? transaction.recipient.fullName.charAt(0) : 'B'}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {transaction.recipient?.fullName || transaction.description || 'External Entity'}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {transaction.recipient?.bankName || 'Interbank Settlement Network'}
                  </p>
                  {transaction.recipient?.accountNumber && (
                    <p className="text-[11px] font-mono text-slate-600 dark:text-slate-300 mt-0.5">
                      Acct: ••••{transaction.recipient.accountNumber.slice(-4)}
                      {transaction.recipient?.realDetails?.swiftBic && ` • SWIFT: ${transaction.recipient.realDetails.swiftBic}`}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Itemized Fee Breakdown Card */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-white/10 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Detailed Fee Breakdown
                </span>
                <span className="text-[10px] font-mono font-bold text-blue-600 dark:text-blue-400">
                  {transaction.transferMethod || 'FEDWIRE_SETTLED'}
                </span>
              </div>

              <div className="flex justify-between items-center text-xs text-slate-600 dark:text-slate-300">
                <span>Principal Transfer Amount</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {formatCurrency(principalAmount)}
                </span>
              </div>

              <div className="flex justify-between items-center text-xs text-slate-600 dark:text-slate-300">
                <span>Network & Clearing Fee</span>
                <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                  {networkFee > 0 ? formatCurrency(networkFee) : 'FREE (Waived)'}
                </span>
              </div>

              {complianceFee > 0 && (
                <div className="flex justify-between items-center text-xs text-slate-600 dark:text-slate-300">
                  <span>Regulatory Escrow / Compliance</span>
                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                    {formatCurrency(complianceFee)}
                  </span>
                </div>
              )}

              {transaction.exchangeRate && transaction.exchangeRate !== 1 && (
                <div className="flex justify-between items-center text-xs text-slate-600 dark:text-slate-300">
                  <span>Target FX Rate</span>
                  <span className="font-mono text-slate-800 dark:text-slate-200">
                    1 USD = {transaction.exchangeRate} {transaction.receiveCurrency || 'EUR'}
                  </span>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 dark:border-white/5 flex justify-between items-center text-xs font-bold text-slate-900 dark:text-white">
                <span>Total Settled Outflow</span>
                <span className="font-mono text-sm text-blue-600 dark:text-blue-400">
                  {formatCurrency(totalAmount)}
                </span>
              </div>
            </div>

            {/* Reference & Audit Details Card */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-white/10 shadow-sm space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Audit Telemetry & Identifiers
                </span>
              </div>

              {/* Reference ID */}
              <div className="flex items-center justify-between group">
                <span className="text-slate-500 dark:text-slate-400">Transaction ID</span>
                <button
                  onClick={() => handleCopy(transaction.id, 'txId')}
                  className="flex items-center gap-1.5 font-mono font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  <span>{transaction.id}</span>
                  {copiedField === 'txId' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" />
                  )}
                </button>
              </div>

              {/* Source Account */}
              {account && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Source Account</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {(account.nickname || account.type)} (••••{account.accountNumber.slice(-4)})
                  </span>
                </div>
              )}

              {/* Timestamp */}
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Settlement Date</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">
                  {txDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })} at {txDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>

              {/* Purpose / Memo */}
              {(transaction.purpose || transaction.transactionDetails?.memo) && (
                <div className="pt-2 border-t border-slate-100 dark:border-white/5 flex items-start justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Purpose / Note</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200 text-right max-w-[65%]">
                    {transaction.purpose || transaction.transactionDetails?.memo}
                  </span>
                </div>
              )}
            </div>

            {/* Note Editor */}
            {onUpdateNote && (
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-white/10 shadow-sm space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" />
                    Personal Ledger Note
                  </span>
                  {!isEditingNote && (
                    <button
                      onClick={() => setIsEditingNote(true)}
                      className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      {noteText ? 'Edit' : '+ Add Note'}
                    </button>
                  )}
                </div>

                {isEditingNote ? (
                  <div className="space-y-2 pt-1">
                    <textarea
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Enter custom note for tax or accounting purposes..."
                      rows={2}
                      className="w-full p-2.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white outline-none focus:border-blue-500 resize-none font-medium"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setIsEditingNote(false)}
                        className="px-3 py-1 text-xs text-slate-500 hover:text-slate-700 dark:hover:text-white"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={async () => {
                          setIsSavingNote(true);
                          try {
                            await db.updateTransactionPrivateNotes(transaction.id, noteText);
                            if (onUpdateNote) {
                              onUpdateNote(transaction.id, noteText);
                            }
                            showFeedback('success', 'Private context note updated successfully.');
                          } catch (err) {
                            showFeedback('error', 'Failed to save note to ledger.');
                          } finally {
                            setIsSavingNote(false);
                            setIsEditingNote(false);
                          }
                        }}
                        disabled={isSavingNote}
                        className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {isSavingNote ? 'Saving...' : 'Save Note'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    {noteText ? (
                      <p className="text-xs text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200 dark:border-white/10 font-medium">
                        "{noteText}"
                      </p>
                    ) : (
                      <p className="text-xs text-slate-400 italic">
                        No private context notes added yet. Click "+ Add Note" to record transfer purposes, invoices, or accounting details.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
            {/* Official Banking Document & Export Suite */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-white/10 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <FileCheck2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  Official Banking Documents & Records
                </span>
                <span className="text-[10px] font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                  ISO-20022 Certified
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleDocGeneration('confirm')}
                  disabled={!!activeDocAction}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/90 hover:bg-blue-50 dark:hover:bg-blue-950/40 border border-slate-200 dark:border-white/10 hover:border-blue-500/40 text-left transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <FileCheck2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                      {activeDocAction === 'confirm' ? 'Generating...' : 'Payment Slip'}
                    </div>
                    <div className="text-[9px] text-slate-500 dark:text-slate-400 truncate">Confirmation PDF</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleDocGeneration('wire')}
                  disabled={!!activeDocAction}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/90 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-slate-200 dark:border-white/10 hover:border-indigo-500/40 text-left transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                      {activeDocAction === 'wire' ? 'Generating...' : 'Transfer Advice'}
                    </div>
                    <div className="text-[9px] text-slate-500 dark:text-slate-400 truncate">MT103 Wire PDF</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleDocGeneration('check')}
                  disabled={!!activeDocAction}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/90 hover:bg-amber-50 dark:hover:bg-amber-950/40 border border-slate-200 dark:border-white/10 hover:border-amber-500/40 text-left transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Landmark className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                      {activeDocAction === 'check' ? 'Generating...' : 'Check Record'}
                    </div>
                    <div className="text-[9px] text-slate-500 dark:text-slate-400 truncate">Cheque Voucher PDF</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={handleExportSingleCSV}
                  disabled={!!activeDocAction}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/90 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-white/10 hover:border-emerald-500/40 text-left transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                      {activeDocAction === 'csv' ? 'Exporting...' : 'Export CSV'}
                    </div>
                    <div className="text-[9px] text-slate-500 dark:text-slate-400 truncate">Accounting Row</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleDocGeneration('print')}
                  disabled={!!activeDocAction}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/90 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-white/10 text-left transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Printer className="w-4 h-4 text-slate-700 dark:text-slate-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                      {activeDocAction === 'print' ? 'Preparing...' : 'Print Receipt'}
                    </div>
                    <div className="text-[9px] text-slate-500 dark:text-slate-400 truncate">Hardcopy Slip</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleDocGeneration('share')}
                  disabled={!!activeDocAction}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/90 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-white/10 text-left transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Share2 className="w-4 h-4 text-slate-700 dark:text-slate-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                      {activeDocAction === 'share' ? 'Sharing...' : 'Share Record'}
                    </div>
                    <div className="text-[9px] text-slate-500 dark:text-slate-400 truncate">Verify & Dispatch</div>
                  </div>
                </button>
              </div>

              {docFeedback && (
                <div
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                    docFeedback.type === 'success'
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                      : 'bg-rose-50 dark:bg-rose-950/50 border-rose-500/30 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {docFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                  )}
                  <span>{docFeedback.message}</span>
                </div>
              )}
            </div>
          </div>

          {/* Action Button Strip */}
          <div className="p-6 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-center gap-3">
            <button
              onClick={() => onDownloadReceipt(transaction)}
              disabled={isGeneratingPdf}
              className="w-full sm:flex-1 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs uppercase tracking-widest shadow-lg shadow-blue-600/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isGeneratingPdf ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Certifying & Signing PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Export Signed PDF Receipt</span>
                </>
              )}
            </button>

            {!isCredit && onRepeatTransaction && (
              <button
                onClick={() => {
                  onClose();
                  onRepeatTransaction(transaction);
                }}
                className="w-full sm:w-auto px-5 py-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                title="Initiate duplicate transfer"
              >
                <RotateCw className="w-4 h-4" />
                <span>Repeat</span>
              </button>
            )}

            {onContactSupport && (
              <button
                onClick={() => {
                  onClose();
                  onContactSupport(transaction.id);
                }}
                className="w-full sm:w-auto p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors flex items-center justify-center cursor-pointer"
                title="Contact Support regarding this transaction"
              >
                <MessageSquare className="w-4 h-4" />
              </button>
            )}
          </div>
        </motion.div>

        {/* QR Code Authenticity Modal */}
        {showQrModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md" onClick={() => setShowQrModal(false)}>
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-xs w-full text-center border border-slate-200 dark:border-white/10 shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-3">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h4 className="text-base font-black text-slate-900 dark:text-white">Immutable Ledger QR</h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 mb-4">
                Scan to verify cryptographic settlement on First Pacific core node.
              </p>
              <div className="bg-white p-3 rounded-2xl border border-slate-200 dark:border-white/10 inline-block shadow-inner">
                <QRCodeSVG
                  value={JSON.stringify({
                    id: transaction.id,
                    amount: totalAmount,
                    status: transaction.status,
                    date: txDate.toISOString(),
                    authority: 'FIRST_PACIFIC_BANK_US'
                  })}
                  size={160}
                />
              </div>
              <p className="font-mono text-[9px] text-slate-400 mt-3 truncate">
                HASH: {transaction.id}
              </p>
              <button
                onClick={() => setShowQrModal(false)}
                className="mt-4 w-full py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-xs uppercase tracking-wider"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </AnimatePresence>
  );
};
