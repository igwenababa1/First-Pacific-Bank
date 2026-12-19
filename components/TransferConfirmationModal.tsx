import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldCheck, 
  ArrowRight, 
  X, 
  Landmark, 
  Lock, 
  Info,
  Globe,
  BadgeCheck
} from 'lucide-react';
import { Recipient, Account } from '../types';
import { getFlagUrl } from '../utils/flags';
import { CurrencyFlightTransferVisual } from './CurrencyFlightTransferVisual';

interface TransferConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  recipient?: Recipient | null;
  account?: Account | null;
  amount: number;
  currencySymbol: string;
  displayCurrency: string;
  applicableFee: number;
  complianceFee?: number;
  exchangeRate?: number;
  receiveAmount?: number;
  targetCurrency?: string;
  purpose: string;
  memo?: string;
  paymentRail?: string;
  estimatedArrival?: string;
  isInternational?: boolean;
}

export const TransferConfirmationModal: React.FC<TransferConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  recipient,
  account,
  amount,
  currencySymbol,
  displayCurrency,
  applicableFee,
  complianceFee = 0,
  exchangeRate = 1,
  receiveAmount,
  targetCurrency = "USD",
  purpose,
  memo,
  paymentRail = "FedWire",
  estimatedArrival = "Instant / within 10 minutes",
  isInternational = false
}) => {
  if (!isOpen || !recipient || !account) return null;

  const totalFee = applicableFee + complianceFee;
  const totalDeduction = amount + totalFee;
  const flagUrl = recipient.country?.code ? getFlagUrl(recipient.country.code) : '';

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
        {/* Backdrop */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-md"
        />

        {/* Modal Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden z-10 my-8"
        >
          {/* Header Banner */}
          <div className="relative bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white p-6 pb-7">
            {/* Background Decorative Pattern */}
            <div className="absolute inset-0 bg-[radial-gradient(#ffffff15_1px,transparent_1px)] [background-size:16px_16px] opacity-40" />
            
            <div className="relative flex justify-between items-start">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-blue-600/30 border border-blue-400/40 flex items-center justify-center shadow-inner">
                  <ShieldCheck className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-blue-300">Final Verification</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-bold border border-emerald-500/30">
                      Encrypted Handshake
                    </span>
                  </div>
                  <h3 className="text-xl font-black tracking-tight text-white mt-0.5">
                    Review Transfer Summary
                  </h3>
                </div>
              </div>

              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Prominent Amount Pill */}
            <div className="mt-5 p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex justify-between items-center">
              <div>
                <p className="text-[10px] uppercase font-black tracking-wider text-slate-300">Total Outflow Amount</p>
                <p className="text-2xl sm:text-3xl font-mono font-black text-white mt-0.5">
                  {currencySymbol}{totalDeduction.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
              <div className="text-right">
                <span className="inline-block px-3 py-1 rounded-xl bg-blue-500 text-white text-xs font-black uppercase tracking-wider shadow">
                  {displayCurrency}
                </span>
                <p className="text-[10px] text-blue-200 mt-1 font-semibold">Incl. {currencySymbol}{totalFee.toFixed(2)} settlement fees</p>
              </div>
            </div>
          </div>

          {/* Details Section */}
          <div className="p-6 space-y-5 max-h-[60vh] overflow-y-auto">
            {/* Live Currency Corridor Visual */}
            <CurrencyFlightTransferVisual
              senderName={account.nickname || account.type}
              senderMask={`•••• ${account.accountNumber.slice(-4)}`}
              senderCurrency={displayCurrency}
              receiverName={recipient.fullName}
              receiverBank={recipient.bankName}
              receiverMask={recipient.accountNumber ? `•••• ${recipient.accountNumber.slice(-4)}` : undefined}
              receiverCurrency={targetCurrency || recipient.country?.currency || displayCurrency}
              amount={amount}
              receiveAmount={receiveAmount}
              exchangeRate={exchangeRate}
              rail={isInternational ? 'SWIFT Global' : `${paymentRail} Settlement`}
              status="preview"
              variant="compact"
            />

            {/* Recipient Details Card */}
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4 border border-slate-200 dark:border-white/5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">Beneficiary Details</span>
                {flagUrl && (
                  <img src={flagUrl} alt="Country" className="w-5 h-3.5 object-cover rounded shadow-sm" />
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-black text-sm flex items-center justify-center shrink-0 border border-blue-300/40">
                  {recipient.fullName.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{recipient.fullName}</p>
                    <BadgeCheck className="w-4 h-4 text-blue-500 shrink-0" />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {recipient.bankName} • {recipient.accountNumber ? `••••${recipient.accountNumber.slice(-4)}` : (recipient.email || recipient.serviceIdentifier)}
                  </p>
                </div>
              </div>

              {recipient.realDetails?.swiftBic && (
                <div className="pt-2 border-t border-slate-200/80 dark:border-white/5 flex justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">Routing / SWIFT BIC</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{recipient.realDetails.swiftBic}</span>
                </div>
              )}
            </div>

            {/* Source Account Card */}
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4 border border-slate-200 dark:border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-700/80 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
                  <Landmark className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">Debiting From</p>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{(account.nickname || account.type)} (••••{account.accountNumber.slice(-4)})</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-slate-500 dark:text-slate-400">Avail. Balance</p>
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 font-mono">${account.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
              </div>
            </div>

            {/* Fee & Delivery Breakdown */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-white/10 space-y-2.5 text-xs">
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                <span>Transfer Principal</span>
                <span className="font-semibold text-slate-900 dark:text-white font-mono">{currencySymbol}{amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>

              <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                <span>Network & Settlement Fee</span>
                <span className="font-semibold text-slate-900 dark:text-white font-mono">
                  {applicableFee > 0 ? `${currencySymbol}${applicableFee.toFixed(2)}` : 'FREE (Waived)'}
                </span>
              </div>

              {complianceFee > 0 && (
                <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                  <span>Regulatory Escrow / Compliance</span>
                  <span className="font-semibold text-slate-900 dark:text-white font-mono">{currencySymbol}{complianceFee.toFixed(2)}</span>
                </div>
              )}

              {isInternational && exchangeRate && receiveAmount && (
                <div className="pt-2 border-t border-slate-100 dark:border-white/5 flex justify-between items-center text-slate-600 dark:text-slate-300">
                  <span>Exchange Rate</span>
                  <span className="font-mono text-slate-900 dark:text-white">1 USD ≈ {exchangeRate} {targetCurrency}</span>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 dark:border-white/5 flex justify-between items-center text-slate-600 dark:text-slate-300">
                <span>Transfer Channel</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">{isInternational ? 'SWIFT Global / ISO 20022' : `${paymentRail} Direct Settlement`}</span>
              </div>

              <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                <span>Estimated Arrival</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">{estimatedArrival}</span>
              </div>

              {memo && (
                <div className="pt-2 border-t border-slate-100 dark:border-white/5 flex justify-between items-start text-slate-600 dark:text-slate-300">
                  <span>Transfer Schedule</span>
                  <span className="font-medium text-blue-600 dark:text-blue-400 capitalize">{memo}</span>
                </div>
              )}

              {purpose && (
                <div className="pt-2 border-t border-slate-100 dark:border-white/5 flex justify-between items-start text-slate-600 dark:text-slate-300">
                  <span>Purpose</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200 text-right max-w-[60%] truncate">{purpose}</span>
                </div>
              )}
            </div>

            {/* Security Guarantee Note */}
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-500/20 text-blue-800 dark:text-blue-300 text-[11px] leading-tight font-medium">
              <Lock className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400" />
              <span>Protected by Sovereign Multi-Signature Enclave and FDIC-Equivalent Reserve backing.</span>
            </div>
          </div>

          {/* Actions Footer */}
          <div className="p-6 pt-3 bg-slate-50 dark:bg-slate-900/90 border-t border-slate-100 dark:border-white/10 flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-5 py-3.5 rounded-2xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs uppercase tracking-wider border border-slate-200 dark:border-white/10 transition-colors"
            >
              Modify
            </button>
            <button
              onClick={onConfirm}
              className="flex-1 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs uppercase tracking-widest shadow-lg shadow-blue-600/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2 group cursor-pointer"
            >
              <span>Confirm Transfer</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
