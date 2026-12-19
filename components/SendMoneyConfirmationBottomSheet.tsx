import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  Lock,
  ArrowRight,
  Building2,
  CheckCircle2,
  AlertTriangle,
  X,
  CreditCard,
  Clock,
  Zap,
  Globe,
  Loader2,
  KeyRound
} from 'lucide-react';
import { Account, Recipient, UserProfile } from '../types';
import { IbanValidationResult } from '../utils/ibanValidator';
import { CurrencyFlightTransferVisual } from './CurrencyFlightTransferVisual';

interface SendMoneyConfirmationBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (authPayload?: { pin?: string }) => Promise<void> | void;
  amount: number;
  currency: string;
  sourceAccount: Account;
  recipient: Recipient | null;
  manualAccount?: string;
  ibanResult?: IbanValidationResult | null;
  purpose?: string;
  memo?: string;
  paymentRail?: 'SWIFT' | 'SEPA' | 'FedWire' | string;
  exchangeRate?: number;
  destCurrency?: string;
  settlementFee?: number;
  isProcessing?: boolean;
  userProfile?: UserProfile;
}

export const SendMoneyConfirmationBottomSheet: React.FC<SendMoneyConfirmationBottomSheetProps> = ({
  isOpen,
  onClose,
  onConfirm,
  amount,
  currency,
  sourceAccount,
  recipient,
  manualAccount = '',
  ibanResult,
  purpose = 'Institutional Transfer',
  memo = '',
  paymentRail = 'FedWire',
  exchangeRate,
  destCurrency = 'USD',
  settlementFee = 0,
  isProcessing = false,
  userProfile
}) => {
  const [pin, setPin] = useState('');
  const [showPinInput, setShowPinInput] = useState(false);
  const [pinError, setPinError] = useState('');

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isProcessing) {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isProcessing, onClose]);

  // Reset local state when opened
  useEffect(() => {
    if (isOpen) {
      setPin('');
      setShowPinInput(false);
      setPinError('');
    }
  }, [isOpen]);

  const recipientName = recipient?.fullName || recipient?.nickname || (recipient as any)?.name || 'Verified Beneficiary';
  const displayAccount =
    ibanResult?.formatted ||
    recipient?.accountNumber ||
    recipient?.realDetails?.accountNumber ||
    manualAccount ||
    '—';

  const bankName =
    ibanResult?.bankName ||
    recipient?.bankName ||
    'First Pacific Interbank Pool';

  const countryFlag = ibanResult?.flag || '🌐';
  const availableBal = sourceAccount?.balance || 0;
  const postBalance = Math.max(0, availableBal - amount - settlementFee);

  const handleAuthorize = async () => {
    if (showPinInput && pin.length < 4) {
      setPinError('Please enter your 4-digit PIN');
      return;
    }
    await onConfirm({ pin: pin || undefined });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden">
          {/* Backdrop Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => {
              if (!isProcessing) onClose();
            }}
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
          />

          {/* Bottom Sheet Modal Container */}
          <motion.div
            initial={{ y: '100%', opacity: 0.8 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="relative z-10 w-full max-w-xl max-h-[92vh] sm:max-h-[85vh] bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden text-slate-900 dark:text-slate-100"
          >
            {/* Top Drag / Pull Handle */}
            <div className="pt-3 pb-1 flex justify-center sm:hidden">
              <div className="w-12 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>

            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                    Review & Authorize Wire
                  </h3>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    <span>256-Bit Hardware Enclave Verified</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                disabled={isProcessing}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="p-6 space-y-5 overflow-y-auto custom-scrollbar flex-1">
              {/* Primary Amount Card */}
              <div className="p-5 rounded-2xl bg-gradient-to-b from-slate-50 to-slate-100/60 dark:from-slate-800/80 dark:to-slate-900 border border-slate-200/80 dark:border-white/10 text-center relative overflow-hidden">
                <div className="text-[11px] uppercase tracking-wider font-mono font-bold text-slate-500 dark:text-slate-400 mb-1">
                  Settlement Principal Amount
                </div>
                <div className="text-3xl sm:text-4xl font-mono font-black tracking-tight text-slate-900 dark:text-white flex items-center justify-center gap-1 tabular-nums">
                  <span className="text-emerald-600 dark:text-emerald-400">{currency}</span>
                  <span>{amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>

                {exchangeRate && exchangeRate !== 1 && (
                  <div className="mt-2 text-xs font-mono text-slate-500 flex items-center justify-center gap-1.5 tabular-nums">
                    <span>Rate: 1 {currency} = {exchangeRate.toFixed(4)} {destCurrency}</span>
                    <span>·</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                      ≈ {(amount * exchangeRate).toLocaleString('en-US', { minimumFractionDigits: 2 })} {destCurrency}
                    </span>
                  </div>
                )}
              </div>

              {/* Minimalist Currency Flight Preview */}
              <CurrencyFlightTransferVisual
                senderName={sourceAccount?.nickname || sourceAccount?.type || 'Checking Account'}
                senderMask={`•••• ${sourceAccount?.accountNumber?.slice(-4) || '8821'}`}
                senderCurrency={currency === '$' ? 'USD' : currency}
                receiverName={recipientName}
                receiverBank={bankName}
                receiverMask={displayAccount !== '—' ? `•••• ${displayAccount.slice(-4)}` : undefined}
                receiverCurrency={destCurrency}
                amount={amount}
                exchangeRate={exchangeRate}
                rail={`${paymentRail} Corridor`}
                status={isProcessing ? 'sending' : 'preview'}
                variant="compact"
              />

              {/* Source Account & Remaining Balance */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-white/5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">
                    From Core Account:
                  </span>
                  <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
                    Cleared Depository
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-300">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {sourceAccount?.nickname || sourceAccount?.type || 'Checking Account'}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500">
                        •••• {sourceAccount?.accountNumber?.slice(-4) || '8821'}
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs font-mono font-bold text-slate-900 dark:text-white">
                      ${availableBal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      Post-transfer: ${postBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Beneficiary Details Card */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-white/5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">
                    Destination Beneficiary:
                  </span>
                  <span className="font-mono text-[11px] text-sky-600 dark:text-sky-400 font-bold flex items-center gap-1">
                    <Zap className="w-3 h-3" />
                    {paymentRail} Priority Route
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-xs text-primary shrink-0">
                    {countryFlag}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {recipientName}
                    </div>
                    <div className="text-[11px] font-mono font-semibold text-slate-700 dark:text-slate-300 break-all mt-0.5">
                      {displayAccount}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                      {bankName}
                    </div>
                  </div>
                </div>
              </div>

              {/* Settlement Parameters Ledger */}
              <div className="space-y-2 border-t border-slate-100 dark:border-white/10 pt-4 text-xs font-medium">
                <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                  <span>Transfer Purpose</span>
                  <span className="font-semibold text-slate-900 dark:text-white font-mono">{purpose}</span>
                </div>

                {memo && (
                  <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                    <span>Reference / Memo</span>
                    <span className="font-mono text-slate-900 dark:text-white">{memo}</span>
                  </div>
                )}

                <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                  <span>Interbank Settlement Fee</span>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                    {settlementFee === 0 ? '$0.00 (Tier-1 Waived)' : `$${settlementFee.toFixed(2)}`}
                  </span>
                </div>

                <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                  <span>Execution Timeline</span>
                  <span className="font-mono text-slate-900 dark:text-white flex items-center gap-1">
                    <Clock className="w-3 h-3 text-emerald-500" />
                    Immediate RTGS Settlement
                  </span>
                </div>
              </div>

              {/* Optional Security PIN confirmation field */}
              {showPinInput ? (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5" />
                      Enter 4-Digit Security PIN to Authorize:
                    </label>
                  </div>
                  <input
                    type="password"
                    maxLength={6}
                    value={pin}
                    onChange={(e) => {
                      setPin(e.target.value.replace(/\D/g, ''));
                      setPinError('');
                    }}
                    placeholder="••••"
                    className="w-full py-2 px-3 rounded-lg bg-white dark:bg-slate-900 border border-amber-500/40 text-center font-mono text-lg tracking-widest text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                    autoFocus
                  />
                  {pinError && <p className="text-[11px] text-rose-500 font-medium">{pinError}</p>}
                </div>
              ) : null}

              {/* Sovereign Compliance Guarantee Stamp */}
              <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/40 border border-slate-200/60 dark:border-white/5 text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>
                  Transfers are settled under Federal Reserve RTGS rules and irrevocable once processed. Member FDIC · OCC Charter #121000358.
                </span>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="p-4 sm:p-6 border-t border-slate-100 dark:border-white/10 bg-slate-50 dark:bg-slate-900/90 flex flex-col sm:flex-row items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isProcessing}
                className="w-full sm:w-1/3 py-3 px-4 rounded-xl border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 text-xs font-bold transition-all cursor-pointer disabled:opacity-40"
              >
                Modify Coordinates
              </button>

              <button
                type="button"
                onClick={handleAuthorize}
                disabled={isProcessing}
                className="w-full sm:w-2/3 py-3 px-6 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-md shadow-emerald-950/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Clearing Wire Settlement...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Authorize & Transmit Wire Transfer</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
