import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import QRCode from 'qrcode';
import {
  FileText,
  Download,
  Printer,
  X,
  CheckCircle2,
  ShieldCheck,
  Building2,
  Copy,
  Check,
  QrCode,
  ExternalLink
} from 'lucide-react';
import { PaymentSlipData, downloadRealisticPaymentSlipPdf } from '../utils/generateRealisticPaymentSlipPdf';
import { UserProfile, Account } from '../types';
import { OfficialAssetBadge } from './OfficialAssetBadge';

interface PaymentSlipModalProps {
  isOpen: boolean;
  onClose: () => void;
  slipData: PaymentSlipData;
  userProfile?: UserProfile;
  account?: Account;
}

export const PaymentSlipModal: React.FC<PaymentSlipModalProps> = ({
  isOpen,
  onClose,
  slipData,
  userProfile,
  account,
}) => {
  const [qrUrl, setQrUrl] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  const isCredit = slipData.type === 'credit';
  const currency = slipData.currency || 'USD';
  const formattedAmount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
  }).format(slipData.amount);

  const originHost = typeof window !== 'undefined' ? window.location.origin : 'https://firstpacificbank.com';
  const verifyUrl = `${originHost}/verify?ref=${encodeURIComponent(slipData.referenceNumber || slipData.transactionId)}&amt=${slipData.amount}&type=${slipData.type}`;

  useEffect(() => {
    if (isOpen) {
      QRCode.toDataURL(verifyUrl, {
        margin: 1,
        width: 140,
        color: { dark: '#0f172a', light: '#ffffff' },
      }).then(setQrUrl).catch(() => {});
    }
  }, [isOpen, verifyUrl]);

  if (!isOpen) return null;

  const handleCopyRef = () => {
    navigator.clipboard?.writeText(slipData.referenceNumber || slipData.transactionId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      await downloadRealisticPaymentSlipPdf(slipData, userProfile, account);
    } catch (e) {
      console.error('Failed to download slip PDF:', e);
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const txDate = slipData.date ? new Date(slipData.date) : new Date();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto animate-fade-in">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden my-6 text-slate-900 dark:text-white"
      >
        {/* Top Control Bar */}
        <div className="flex items-center justify-between p-4 px-6 border-b border-slate-100 dark:border-white/10 bg-slate-50 dark:bg-slate-950/70">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Official Bank Settlement Advice
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
              title="Print Slip"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              onClick={handleDownload}
              disabled={isDownloading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isDownloading ? 'Compiling PDF...' : 'Download PDF'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Paper Document Body */}
        <div className="p-6 sm:p-8 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* Institutional Letterhead Header */}
          <div className="border-b border-slate-200 dark:border-white/10 pb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-800 flex items-center justify-center text-white shadow-md">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-black tracking-wider uppercase text-slate-900 dark:text-white font-mono">
                  First Pacific Bank, N.A.
                </h2>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                  SWIFT BIC: FIPBUS33XXX • Member FDIC • Fedwire ABA: 121000358
                </p>
              </div>
            </div>

            <div className="text-right">
              <span className={`inline-block text-[9px] font-mono font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                isCredit 
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' 
                  : 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
              }`}>
                {isCredit ? 'CREDIT ADVICE SLIP' : 'DEBIT ADVICE SLIP'}
              </span>
              <p className="text-[9px] font-mono text-slate-400 mt-1">
                Ref: {slipData.referenceNumber || slipData.transactionId}
              </p>
            </div>
          </div>

          {/* Amount Showcase Banner */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-white/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <span className="text-[10px] font-mono uppercase font-bold text-slate-500 dark:text-slate-400">
                {isCredit ? 'Settled Credit Amount' : 'Settled Debit Amount'}
              </span>
              <div className={`text-2xl sm:text-3xl font-black font-mono mt-0.5 ${
                isCredit ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'
              }`}>
                {isCredit ? '+' : '-'}{formattedAmount}
              </div>
              <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Cleared & Settled in Full</span>
              </p>
            </div>

            <div className="text-left sm:text-right text-xs font-mono space-y-1">
              <p className="text-slate-500 dark:text-slate-400 text-[10px]">EXECUTION TIME</p>
              <p className="font-bold text-slate-800 dark:text-slate-200">
                {txDate.toLocaleDateString()} • {txDate.toLocaleTimeString()}
              </p>
              <p className="text-[9px] text-slate-400">
                Rail: {slipData.clearingRail || (isCredit ? 'FEDNOW REALTIME' : 'FEDWIRE FUNDS')}
              </p>
            </div>
          </div>

          {/* Itemized Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-white/5 space-y-1">
              <span className="text-[9px] uppercase text-slate-400 font-bold block">Originating Ordering Party</span>
              <p className="font-bold text-slate-800 dark:text-slate-200 truncate">
                {slipData.senderName || (isCredit ? 'Federal Reserve Interbank Node' : (userProfile?.name || 'Private Wealth Client'))}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-white/5 space-y-1">
              <span className="text-[9px] uppercase text-slate-400 font-bold block">Beneficiary / Recipient</span>
              <p className="font-bold text-slate-800 dark:text-slate-200 truncate">
                {slipData.recipientName || (isCredit ? (userProfile?.name || 'Private Wealth Client') : 'Verified Counterparty')}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-white/5 space-y-1">
              <span className="text-[9px] uppercase text-slate-400 font-bold block">Depository Account</span>
              <p className="font-bold text-slate-800 dark:text-slate-200">
                {account?.accountNumber ? `•••• ${account.accountNumber.slice(-4)}` : '•••• 8829'} ({account?.type || 'Checking'})
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-white/5 space-y-1">
              <span className="text-[9px] uppercase text-slate-400 font-bold block">Clearing Reference</span>
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 dark:text-slate-200 truncate">
                  {slipData.referenceNumber || slipData.transactionId}
                </span>
                <button
                  onClick={handleCopyRef}
                  className="text-primary hover:text-primary/80 p-0.5"
                  title="Copy Reference"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>

          {/* QR Verification & Institutional Stamp Footer */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {qrUrl ? (
                <img src={qrUrl} alt="Verification QR" className="w-16 h-16 rounded-lg bg-white p-1 border shadow-sm" />
              ) : (
                <div className="w-16 h-16 rounded-lg bg-slate-200 dark:bg-slate-800 flex items-center justify-center">
                  <QrCode className="w-8 h-8 text-slate-400" />
                </div>
              )}
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Dynamic Verification QR
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Scan to verify irrevocable settlement authenticity on First Pacific secure rails.
                </p>
              </div>
            </div>

            {/* Electronic Stamps & Official Seal Area */}
            <div className="flex items-center gap-2.5 shrink-0">
              <OfficialAssetBadge
                assetKey="paymentConfirmedBadge"
                surface="light"
                sizeClass="w-16 h-16"
                title="Payment Confirmed Verification"
              />
              <OfficialAssetBadge
                assetKey={isCredit ? 'approvedInkRound' : 'approvedInkOval'}
                surface="paper"
                sizeClass="w-16 h-16"
                className="-rotate-3"
                title="Approved Federal Reserve RTGS Clearing Stamp"
              />
              <OfficialAssetBadge
                assetKey="verifiedBlueBadge"
                surface="dark"
                sizeClass="w-12 h-12"
                title="Verified KYC & Compliance"
              />
            </div>
          </div>

          {/* Regulatory Disclaimer */}
          <p className="text-[9px] text-slate-400 leading-relaxed font-mono">
            This electronic advice is an official financial confirmation issued pursuant to Federal Reserve Regulation E and UCC Article 4A. Retain for tax and audit compliance.
          </p>
        </div>
      </motion.div>
    </div>
  );
};
