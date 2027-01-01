import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  X,
  CheckCircle2,
  ShieldCheck,
  Zap,
  ArrowRight,
  RotateCcw,
  Building2,
  Wallet,
  AlertCircle,
  Lock,
  Check,
  Layers,
  QrCode,
} from 'lucide-react';
import { QrScanner } from './QrScanner';
import { Account, AccountType, Recipient, TransactionStatus } from '../types';
import {
  parseBankingQr,
  formatQrCurrency,
  getCurrencySymbol,
} from '../utils/bankingQrParser';
import { Haptics, triggerSuccessHaptic, triggerFailureHaptic } from '../utils/haptics';
import { useTheme } from '../contexts/ThemeContext';
import { CurrencyFlightTransferVisual } from './CurrencyFlightTransferVisual';

interface QuickQrPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: Account[];
  createTransaction: (tx: any) => Promise<any>;
  userProfile: {
    name: string;
    email: string;
    phone?: string;
    [key: string]: any;
  };
  onPaymentSuccess?: () => void;
  onContactSupport?: (context?: string) => void;
}

interface ScannedEntity {
  name: string;
  accountNumber: string;
  routingNumber?: string;
  swiftBic?: string;
  bankName: string;
  amount: number;
  currency: string;
  description: string;
  reference: string;
  category: string;
  rail: string;
}

const VERIFIED_PAYEE_PRESETS: ScannedEntity[] = [
  {
    name: 'Blue Bottle Coffee',
    accountNumber: 'FPB-MERCH-88301',
    routingNumber: '021000021',
    bankName: 'First Pacific Merchant Services',
    amount: 5.75,
    currency: 'USD',
    description: 'POS Terminal #042 · Espresso Bar',
    category: 'Food & Dining',
    reference: 'POS-BB-489',
    rail: 'FedNow',
  },
  {
    name: 'Cloud Infrastructure LLC',
    accountNumber: 'FPB-SRV-99201',
    routingNumber: '021000021',
    bankName: 'First Pacific Commercial',
    amount: 42.0,
    currency: 'USD',
    description: 'Monthly Hosting Invoice #1092',
    category: 'Services',
    reference: 'INV-SC-1092',
    rail: 'FedNow',
  },
  {
    name: 'Dr. Alexander Vance',
    accountNumber: 'FPB-P2P-77219',
    routingNumber: '021000021',
    bankName: 'First Pacific Private Wealth',
    amount: 125.0,
    currency: 'USD',
    description: 'Advisory Retainer',
    category: 'Transfer',
    reference: 'P2P-AV-772',
    rail: 'FedNow',
  },
  {
    name: 'St. Moritz Retail Group',
    accountNumber: 'FPB-MERCH-55104',
    routingNumber: '021000021',
    bankName: 'First Pacific International',
    amount: 380.0,
    currency: 'USD',
    description: 'Boutique Invoice #4401',
    category: 'Shopping',
    reference: 'INV-CH-4401',
    rail: 'FedWire',
  },
];

const SETTLEMENT_STEPS = [
  'Verifying recipient account',
  'Authorizing payment rail',
  'Confirming ledger settlement',
];

export const QuickQrPaymentModal: React.FC<QuickQrPaymentModalProps> = ({
  isOpen,
  onClose,
  accounts,
  createTransaction,
  userProfile,
  onPaymentSuccess,
  onContactSupport,
}) => {
  const { ultraModernBankFeatures } = useTheme();
  const [activeTab, setActiveTab] = useState<'camera' | 'presets'>('camera');
  const [step, setStep] = useState<'scan' | 'confirm' | 'final_confirm' | 'processing' | 'success'>('scan');
  const [scannedEntity, setScannedEntity] = useState<ScannedEntity | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [paymentNote, setPaymentNote] = useState<string>('');
  const [settlementTier, setSettlementTier] = useState<'instant' | 'standard'>('instant');
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const [processError, setProcessError] = useState<string | null>(null);
  const [completedTx, setCompletedTx] = useState<any>(null);

  useEffect(() => {
    if (isOpen) {
      setStep('scan');
      setScannedEntity(null);
      setPaymentAmount('');
      setPaymentNote('');
      setActiveStepIdx(0);
      setProcessError(null);
      setCompletedTx(null);
      setActiveTab('camera');
      if (accounts && accounts.length > 0) {
        const primary = accounts.find((a) => a.type === AccountType.CHECKING) || accounts[0];
        setSelectedAccountId(primary.id);
      } else {
        setSelectedAccountId('');
      }
    }
  }, [isOpen, accounts]);

  if (!isOpen) return null;

  const handleQrPayload = (rawData: string) => {
    const trimmed = (rawData || '').trim();
    if (!trimmed) return;

    const parsed = parseBankingQr(trimmed);
    if (!parsed.isValid) {
      triggerFailureHaptic();
      return;
    }

    Haptics.success();
    const entity: ScannedEntity = {
      name: parsed.recipientName || 'Verified Recipient',
      accountNumber: parsed.accountNumber,
      routingNumber: parsed.routingNumber || '021000021',
      swiftBic: parsed.swiftBic,
      bankName: parsed.bankName || 'First Pacific Bank, N.A.',
      amount: parsed.amount || 0,
      currency: parsed.currency || 'USD',
      description: parsed.purpose || 'QR Payment',
      reference: `QR-${Date.now().toString().slice(-6)}`,
      category: 'Transfer',
      rail: parsed.rail || 'FedNow',
    };

    setScannedEntity(entity);
    setPaymentAmount(entity.amount > 0 ? entity.amount.toFixed(2) : '');
    setPaymentNote(entity.description);
    setProcessError(null);
    setStep('confirm');
  };

  const handleSelectPreset = (preset: ScannedEntity) => {
    Haptics.tap();
    setScannedEntity(preset);
    setPaymentAmount(preset.amount.toFixed(2));
    setPaymentNote(preset.description);
    setProcessError(null);
    setStep('confirm');
  };

  const selectedAccount = accounts.find((a) => a.id === selectedAccountId) || accounts[0];
  const parsedAmount = parseFloat(paymentAmount) || 0;
  const currency = scannedEntity?.currency || 'USD';
  const isZeroFeeEnabled = ultraModernBankFeatures?.instantBtcSwapEnabled === true;
  const isFinalGuardEnabled = ultraModernBankFeatures?.qrFinalConfirmationGuard !== false;
  const fee =
    settlementTier === 'instant' && !isZeroFeeEnabled
      ? Math.min(15, Math.max(0.25, parsedAmount * 0.0005))
      : 0;
  const totalDeduction = parsedAmount + fee;
  const hasInsufficientFunds = !selectedAccount || totalDeduction > (selectedAccount.balance || 0);

  const handleExecutePayment = async () => {
    if (!scannedEntity || !selectedAccount || parsedAmount <= 0 || hasInsufficientFunds) {
      triggerFailureHaptic();
      return;
    }

    Haptics.heavy();
    setProcessError(null);
    setActiveStepIdx(0);
    setStep('processing');

    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

    try {
      await wait(320);
      setActiveStepIdx(1);
      await wait(320);

      const recipientData: Recipient = {
        id: `qr_rec_${Date.now()}`,
        fullName: scannedEntity.name,
        bankName: scannedEntity.bankName,
        accountNumber: scannedEntity.accountNumber,
        country: { code: 'US', name: 'United States', currency: 'USD', symbol: '$' },
        realDetails: {
          accountNumber: scannedEntity.accountNumber,
          routingNumber: scannedEntity.routingNumber || '021000021',
          swiftBic: scannedEntity.swiftBic || 'FPACUS33XXX',
        },
      };

      const result = await createTransaction({
        accountId: selectedAccount.id,
        recipient: recipientData,
        sendAmount: parsedAmount,
        receiveAmount: parsedAmount,
        fee,
        exchangeRate: 1,
        estimatedArrival: new Date(),
        description: `QR Pay · ${scannedEntity.name}${paymentNote ? ` — ${paymentNote}` : ''}`,
        category: scannedEntity.category || 'Transfer',
        reference: scannedEntity.reference,
      });

      if (!result) {
        throw new Error('Payment was declined or blocked as a duplicate.');
      }

      setActiveStepIdx(2);
      await wait(260);

      triggerSuccessHaptic();
      setCompletedTx(
        result || {
          id: `QR-TX-${Date.now().toString().slice(-6)}`,
          sendAmount: parsedAmount,
          fee,
          recipient: recipientData,
          createdAt: new Date(),
          status: TransactionStatus.COMPLETED,
        }
      );
      setStep('success');
      if (onPaymentSuccess) onPaymentSuccess();
    } catch (err: any) {
      triggerFailureHaptic();
      setProcessError(err?.message || 'Unable to complete payment. Please try again.');
      setStep('confirm');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md"
      id="quick-qr-payment-modal"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-[0_24px_64px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
              Quick QR Pay
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Protected with duplicate-transfer guard
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            id="close-qr-payment-modal"
            aria-label="Close payment modal"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-5 sm:p-6">
          {step === 'scan' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveTab('camera')}
                  className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    activeTab === 'camera'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  Scan code
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('presets')}
                  className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    activeTab === 'presets'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  Verified payees
                </button>
              </div>

              {activeTab === 'camera' ? (
                <div className="pt-1">
                  <QrScanner
                    hapticsEnabled
                    onScan={handleQrPayload}
                    onContactSupport={onContactSupport}
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  {VERIFIED_PAYEE_PRESETS.map((preset) => (
                    <button
                      key={preset.reference}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className="w-full p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/70 hover:border-emerald-500/40 transition-colors flex items-center justify-between text-left gap-3 cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-white dark:bg-slate-700 border border-slate-200/80 dark:border-slate-600 flex items-center justify-center text-slate-600 dark:text-slate-200 shrink-0">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {preset.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {preset.description}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                        {formatQrCurrency(preset.amount, preset.currency)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 'confirm' && scannedEntity && (
            <div className="space-y-4">
              {processError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 flex items-center gap-2 text-xs text-rose-700 dark:text-rose-300 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{processError}</span>
                </div>
              )}

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/12 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {scannedEntity.name}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                      {scannedEntity.bankName} · {scannedEntity.accountNumber}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('scan')}
                  className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline shrink-0 cursor-pointer"
                >
                  Change
                </button>
              </div>

              {/* Source Account */}
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Pay from
                </label>
                {accounts.length === 0 ? (
                  <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 text-xs text-amber-800 dark:text-amber-300">
                    No active account available to send funds.
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
                    {accounts.map((acc) => {
                      const isSelected = acc.id === selectedAccount?.id;
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => setSelectedAccountId(acc.id)}
                          className={`w-full px-3.5 py-2.5 rounded-xl text-left border transition-colors flex items-center justify-between cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-50/70 dark:bg-emerald-500/10 border-emerald-500/50'
                              : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/70 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Wallet
                              className={`w-4 h-4 shrink-0 ${
                                isSelected
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-slate-400'
                              }`}
                            />
                            <div className="min-w-0">
                              <span className="text-xs font-semibold text-slate-900 dark:text-white block truncate">
                                {acc.nickname || acc.type}
                              </span>
                              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                                •••• {acc.accountNumber?.slice(-4)}
                              </span>
                            </div>
                          </div>
                          <span className="text-xs font-mono font-semibold text-slate-900 dark:text-white tabular-nums shrink-0">
                            ${(acc.balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Amount */}
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Amount ({currency})
                </label>
                <div className="relative flex items-center rounded-2xl border border-slate-200 dark:border-slate-700 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/15 bg-slate-50 dark:bg-slate-800/80 px-4 py-3">
                  <span className="text-xl font-semibold text-slate-400 mr-2 font-mono">
                    {getCurrencySymbol(currency).trim()}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-transparent text-2xl font-semibold text-slate-900 dark:text-white font-mono tabular-nums focus:outline-none"
                  />
                </div>
                {parsedAmount > 0 && hasInsufficientFunds && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium mt-1.5 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Insufficient balance in selected account.
                  </p>
                )}
              </div>

              {/* Speed */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSettlementTier('instant')}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    settlementTier === 'instant'
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-emerald-500/15 dark:text-white dark:border-emerald-500/50'
                      : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <Zap className="w-3.5 h-3.5" />
                    <span>Instant</span>
                  </div>
                  <span className="text-[10px] opacity-75 block mt-0.5">
                    {isZeroFeeEnabled ? 'Free · Seconds' : `Fee ${formatQrCurrency(fee, currency)} · Seconds`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setSettlementTier('standard')}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    settlementTier === 'standard'
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-emerald-500/15 dark:text-white dark:border-emerald-500/50'
                      : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Standard ACH</span>
                  </div>
                  <span className="text-[10px] opacity-75 block mt-0.5">
                    $0.00 fee · 1–2 days
                  </span>
                </button>
              </div>

              {/* Memo */}
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Note (optional)
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  placeholder="Add a memo or invoice number"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div className="pt-2 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep('scan')}
                  className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={parsedAmount <= 0 || hasInsufficientFunds}
                  onClick={() => {
                    Haptics.tap();
                    if (isFinalGuardEnabled) setStep('final_confirm');
                    else handleExecutePayment();
                  }}
                  id="confirm-quick-qr-pay-btn"
                  className="flex-1 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 disabled:opacity-40 text-white dark:text-slate-950 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>
                    {isFinalGuardEnabled
                      ? `Review ${parsedAmount > 0 ? formatQrCurrency(parsedAmount, currency) : ''}`
                      : `Pay ${parsedAmount > 0 ? formatQrCurrency(totalDeduction, currency) : ''}`}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {step === 'final_confirm' && scannedEntity && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div className="text-center py-2">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Confirm total payment
                </span>
                <p className="text-3xl font-semibold font-mono tabular-nums tracking-tight text-slate-900 dark:text-white mt-0.5">
                  {formatQrCurrency(totalDeduction, currency)}
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 divide-y divide-slate-200/70 dark:divide-slate-700/60 text-xs">
                <div className="flex justify-between px-4 py-3 gap-3">
                  <span className="text-slate-500 dark:text-slate-400">To</span>
                  <span className="font-semibold text-slate-900 dark:text-white text-right">
                    {scannedEntity.name}
                  </span>
                </div>
                <div className="flex justify-between px-4 py-3 gap-3">
                  <span className="text-slate-500 dark:text-slate-400">From</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {selectedAccount?.nickname || selectedAccount?.type} (••••{selectedAccount?.accountNumber?.slice(-4)})
                  </span>
                </div>
                <div className="flex justify-between px-4 py-3 gap-3">
                  <span className="text-slate-500 dark:text-slate-400">Amount</span>
                  <span className="font-mono text-slate-900 dark:text-white tabular-nums">
                    {formatQrCurrency(parsedAmount, currency)}
                  </span>
                </div>
                <div className="flex justify-between px-4 py-3 gap-3">
                  <span className="text-slate-500 dark:text-slate-400">Fee</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                    {formatQrCurrency(fee, currency)}
                  </span>
                </div>
                {paymentNote && (
                  <div className="flex justify-between px-4 py-3 gap-3">
                    <span className="text-slate-500 dark:text-slate-400">Note</span>
                    <span className="text-slate-700 dark:text-slate-300 truncate max-w-[220px]">
                      {paymentNote}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setStep('confirm')}
                  className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={handleExecutePayment}
                  id="final-confirm-quick-qr-pay-btn"
                  className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Confirm &amp; pay {formatQrCurrency(totalDeduction, currency)}</span>
                </button>
              </div>
            </motion.div>
          )}

          {step === 'processing' && (
            <div className="py-4 space-y-5">
              <CurrencyFlightTransferVisual
                senderName={selectedAccount?.nickname || selectedAccount?.type || 'Originating Account'}
                senderMask={selectedAccount?.accountNumber ? `•••• ${selectedAccount.accountNumber.slice(-4)}` : undefined}
                senderCurrency={currency}
                receiverName={scannedEntity?.name || 'Recipient'}
                receiverBank={scannedEntity?.bankName}
                receiverMask={scannedEntity?.accountNumber ? `•••• ${scannedEntity.accountNumber.slice(-4)}` : undefined}
                receiverCurrency={currency}
                amount={parsedAmount}
                rail={settlementTier === 'instant' ? 'Instant QR Clearing' : 'Standard ACH'}
                status="sending"
                variant="compact"
              />

              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 p-4 space-y-2.5">
                {SETTLEMENT_STEPS.map((label, idx) => {
                  const done = idx < activeStepIdx;
                  const active = idx === activeStepIdx;
                  return (
                    <div key={label} className="flex items-center gap-3 text-xs">
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                          done
                            ? 'bg-emerald-600 text-white'
                            : active
                              ? 'border-2 border-emerald-600 border-t-transparent animate-spin'
                              : 'border border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {done && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                      <span
                        className={
                          done || active
                            ? 'font-medium text-slate-900 dark:text-white'
                            : 'text-slate-400 dark:text-slate-500'
                        }
                      >
                        {label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {step === 'success' && completedTx && (
            <div className="space-y-4 text-center py-2">
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950 flex items-center justify-center mb-2.5">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Payment sent
                </p>
                <h3 className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {formatQrCurrency(parsedAmount, currency)}
                </h3>
              </div>

              <CurrencyFlightTransferVisual
                senderName={selectedAccount?.nickname || selectedAccount?.type || 'Originating Account'}
                senderMask={selectedAccount?.accountNumber ? `•••• ${selectedAccount.accountNumber.slice(-4)}` : undefined}
                senderCurrency={currency}
                receiverName={scannedEntity?.name || 'Recipient'}
                receiverBank={scannedEntity?.bankName}
                receiverMask={scannedEntity?.accountNumber ? `•••• ${scannedEntity.accountNumber.slice(-4)}` : undefined}
                receiverCurrency={currency}
                amount={parsedAmount}
                rail={settlementTier === 'instant' ? 'Instant QR Clearing' : 'Standard ACH'}
                status="completed"
                variant="compact"
                className="text-left"
              />

              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 divide-y divide-slate-200/70 dark:divide-slate-700/60 text-left text-xs">
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400">Reference</span>
                  <span className="font-mono font-medium text-slate-900 dark:text-white">
                    {completedTx.id}
                  </span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400">Speed</span>
                  <span className="font-medium text-slate-900 dark:text-white">
                    {settlementTier === 'instant' ? 'Instant' : 'Standard ACH'}
                  </span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400">Time</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300">
                    {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setStep('scan');
                    setScannedEntity(null);
                    setPaymentAmount('');
                  }}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Scan another
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  id="close-qr-success-btn"
                  className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
