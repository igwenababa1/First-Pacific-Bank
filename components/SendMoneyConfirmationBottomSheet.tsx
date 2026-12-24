import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, KeyRound, Loader2, X } from 'lucide-react';
import { Account, Recipient, UserProfile } from '../types';
import { IbanValidationResult } from '../utils/ibanValidator';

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

function getRailEta(rail: string): string {
  const normalized = rail.toUpperCase();
  if (normalized.includes('FEDWIRE')) return 'Same business day';
  if (normalized.includes('SEPA')) return 'Same or next business day';
  if (normalized.includes('SWIFT')) return '1–3 business days';
  return 'Same business day';
}

export const SendMoneyConfirmationBottomSheet: React.FC<
  SendMoneyConfirmationBottomSheetProps
> = ({
  isOpen,
  onClose,
  onConfirm,
  amount,
  currency,
  sourceAccount,
  recipient,
  manualAccount = '',
  ibanResult,
  purpose = 'Personal transfer',
  memo = '',
  paymentRail = 'FedWire',
  exchangeRate,
  destCurrency = 'USD',
  settlementFee = 0,
  isProcessing = false,
}) => {
  const [pin, setPin] = useState('');
  const [showPinInput, setShowPinInput] = useState(false);
  const [pinError, setPinError] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isProcessing) onClose();
    };
    if (isOpen) window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isProcessing, onClose]);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setShowPinInput(false);
      setPinError('');
    }
  }, [isOpen]);

  const recipientName =
    recipient?.fullName ||
    recipient?.nickname ||
    (recipient as any)?.name ||
    'Recipient';

  const displayAccount =
    ibanResult?.formatted ||
    recipient?.accountNumber ||
    recipient?.realDetails?.accountNumber ||
    manualAccount ||
    '—';

  const maskedRecipientAccount =
    displayAccount !== '—' && displayAccount.length > 6
      ? `•••• ${displayAccount.slice(-4)}`
      : displayAccount;

  const bankName =
    ibanResult?.bankName || recipient?.bankName || 'External bank';

  const sourceMask = sourceAccount?.accountNumber?.slice(-4) || '0000';
  const sourceLabel = sourceAccount?.nickname || sourceAccount?.type || 'Checking';
  const availableBal = Number(sourceAccount?.balance || 0);
  const totalDebit = amount + settlementFee;
  const postBalance = Math.max(0, availableBal - totalDebit);
  const srcCurrencyCode = currency === '$' ? 'USD' : currency;
  const isCrossCurrency =
    Boolean(exchangeRate) &&
    exchangeRate !== 1 &&
    destCurrency &&
    destCurrency !== srcCurrencyCode;

  const formatAmt = (val: number) =>
    val.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const handleAuthorize = async () => {
    if (showPinInput && pin.length < 4) {
      setPinError('Enter your 4-digit security PIN.');
      return;
    }
    await onConfirm({ pin: pin || undefined });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-wire-title"
        >
          {/* Quiet dark scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => {
              if (!isProcessing) onClose();
            }}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
          />

          {/* Minimalist Modern Bank Sheet */}
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-[460px] max-h-[92vh] bg-white dark:bg-[#0f141d] border border-slate-200 dark:border-slate-800 rounded-t-2xl sm:rounded-2xl shadow-xl flex flex-col overflow-hidden text-slate-900 dark:text-slate-100"
          >
            {/* Mobile grab bar */}
            <div className="pt-2.5 flex justify-center sm:hidden">
              <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-700" />
            </div>

            {/* Header */}
            <div className="px-6 pt-5 pb-4 flex items-center justify-between">
              <h3
                id="review-wire-title"
                className="text-base font-semibold tracking-tight text-slate-900 dark:text-white"
              >
                Review wire transfer
              </h3>
              <button
                type="button"
                onClick={onClose}
                disabled={isProcessing}
                className="p-1.5 -mr-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-40"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="px-6 pb-6 overflow-y-auto flex-1 space-y-6">
              {/* Calm Centered Amount Hero */}
              <div className="py-5 text-center border-y border-slate-100 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  You are sending
                </p>
                <p className="text-4xl font-semibold tracking-tight text-slate-900 dark:text-white tabular-nums">
                  {currency}
                  {formatAmt(amount)}
                </p>
                {isCrossCurrency && exchangeRate && (
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    Recipient gets {formatAmt(amount * exchangeRate)} {destCurrency} · 1{' '}
                    {srcCurrencyCode} = {exchangeRate.toFixed(4)} {destCurrency}
                  </p>
                )}
              </div>

              {/* Clean From -> To Flow (no nested card clutter) */}
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                <div className="pb-4 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400">From</p>
                    <p className="text-sm font-medium text-slate-900 dark:text-white mt-0.5 truncate">
                      {sourceLabel}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                      •••• {sourceMask}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400">After transfer</p>
                    <p className="text-sm font-medium text-slate-900 dark:text-white tabular-nums mt-0.5">
                      ${formatAmt(postBalance)}
                    </p>
                  </div>
                </div>

                <div className="pt-4 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400">To</p>
                    <p className="text-sm font-medium text-slate-900 dark:text-white mt-0.5 truncate">
                      {recipientName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {bankName} · <span className="font-mono">{maskedRecipientAccount}</span>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Method</p>
                    <p className="text-sm font-medium text-slate-900 dark:text-white mt-0.5">
                      {paymentRail}
                    </p>
                  </div>
                </div>
              </div>

              {/* Minimal Hairline Summary Table */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Estimated arrival</span>
                  <span className="text-slate-900 dark:text-white font-medium text-right">
                    {getRailEta(paymentRail)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Wire fee</span>
                  <span className="text-slate-900 dark:text-white font-medium tabular-nums">
                    {settlementFee === 0 ? 'Free' : `$${formatAmt(settlementFee)}`}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Purpose</span>
                  <span className="text-slate-900 dark:text-white font-medium text-right truncate max-w-[220px]">
                    {purpose}
                  </span>
                </div>
                {memo && (
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400">Reference</span>
                    <span className="text-slate-900 dark:text-white font-medium text-right truncate max-w-[220px]">
                      {memo}
                    </span>
                  </div>
                )}
                <div className="pt-3 mt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
                  <span className="font-medium text-slate-900 dark:text-white">Total debit</span>
                  <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                    {currency}
                    {formatAmt(totalDebit)}
                  </span>
                </div>
              </div>

              {/* Optional Security PIN */}
              {showPinInput && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" />
                    Security PIN
                  </label>
                  <input
                    type="password"
                    maxLength={6}
                    value={pin}
                    onChange={(e) => {
                      setPin(e.target.value.replace(/\D/g, ''));
                      setPinError('');
                    }}
                    placeholder="••••"
                    className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-center font-mono text-lg tracking-[0.3em] text-slate-900 dark:text-white focus:outline-none focus:border-slate-600"
                    autoFocus
                  />
                  {pinError && (
                    <p className="text-xs text-rose-600 dark:text-rose-400">{pinError}</p>
                  )}
                </div>
              )}

              {/* Calm regulatory disclosure */}
              <p className="text-xs text-slate-400 dark:text-slate-500 leading-relaxed">
                Wire transfers cannot be reversed once sent. Double-check the recipient’s name and account number before continuing.
              </p>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isProcessing}
                className="h-11 px-5 rounded-lg border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors disabled:opacity-40 whitespace-nowrap"
              >
                Edit
              </button>

              <button
                type="button"
                onClick={handleAuthorize}
                disabled={isProcessing}
                className="flex-1 h-11 px-5 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-sm font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-50 whitespace-nowrap"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending wire...</span>
                  </>
                ) : (
                  <>
                    <span>Send {currency}{formatAmt(totalDebit)}</span>
                    <ArrowRight className="w-4 h-4" />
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
