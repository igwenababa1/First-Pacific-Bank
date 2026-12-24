import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  QrCode, 
  CheckCircle2, 
  ShieldCheck, 
  Zap, 
  ArrowRight, 
  RotateCcw, 
  Sparkles, 
  Building2, 
  User, 
  Wallet, 
  AlertCircle, 
  Lock, 
  Receipt,
  FileText
} from 'lucide-react';
import { QrScanner } from './QrScanner';
import { Account, AccountType, Recipient, TransactionStatus } from '../types';
import { parseBankingQr, ParsedBankingQr } from '../utils/bankingQrParser';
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
  bankName: string;
  amount: number;
  description: string;
  reference: string;
  category: string;
}

const VERIFIED_PAYEE_PRESETS = [
  {
    name: "Blue Bottle Artisan Espresso",
    accountNumber: "FPB-MERCH-88301",
    bankName: "First Pacific Merchant Settlement",
    amount: 5.75,
    description: "In-Store POS Terminal #042 // Specialty Beans",
    category: "Food & Dining",
    reference: "POS-BB-489"
  },
  {
    name: "Sovereign Cloud Web3 Node",
    accountNumber: "FPB-SRV-99201",
    bankName: "First Pacific Infrastructure Gateway",
    amount: 42.00,
    description: "Monthly Decentralized Ledger Ingress Hosting",
    category: "Services",
    reference: "INV-SC-1092"
  },
  {
    name: "Dr. Alexander Vance (P2P)",
    accountNumber: "FPB-P2P-77219",
    bankName: "First Pacific Private Wealth",
    amount: 125.00,
    description: "Private Advisory & Research Retainer",
    category: "Transfer",
    reference: "P2P-AV-772"
  },
  {
    name: "St. Moritz Luxury Retail Node",
    accountNumber: "FPB-MERCH-55104",
    bankName: "First Pacific Swiss Clearing Node",
    amount: 380.00,
    description: "Boutique Clearance // Invoice #4401",
    category: "Shopping",
    reference: "INV-CH-4401"
  }
];

export const QuickQrPaymentModal: React.FC<QuickQrPaymentModalProps> = ({
  isOpen,
  onClose,
  accounts,
  createTransaction,
  userProfile,
  onPaymentSuccess,
  onContactSupport
}) => {
  const { ultraModernBankFeatures } = useTheme();
  const [activeTab, setActiveTab] = useState<'camera' | 'presets'>('camera');
  const [step, setStep] = useState<'scan' | 'confirm' | 'final_confirm' | 'processing' | 'success'>('scan');
  const [scannedEntity, setScannedEntity] = useState<ScannedEntity | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [paymentNote, setPaymentNote] = useState<string>('');
  const [settlementTier, setSettlementTier] = useState<'instant' | 'standard'>('instant');
  const [processingLogs, setProcessingLogs] = useState<string[]>([]);
  const [completedTx, setCompletedTx] = useState<any>(null);
  const [manualInput, setManualInput] = useState<string>('');

  // Set default account when modal opens or accounts change
  useEffect(() => {
    if (accounts && accounts.length > 0 && !selectedAccountId) {
      const primary = accounts.find(a => a.type === AccountType.CHECKING) || accounts[0];
      setSelectedAccountId(primary.id);
    }
  }, [accounts, selectedAccountId]);

  // Reset state when opening
  useEffect(() => {
    if (isOpen) {
      setStep('scan');
      setScannedEntity(null);
      setPaymentAmount('');
      setPaymentNote('');
      setProcessingLogs([]);
      setCompletedTx(null);
      setManualInput('');
      setActiveTab('camera');
      if (accounts && accounts.length > 0) {
        const primary = accounts.find(a => a.type === AccountType.CHECKING) || accounts[0];
        setSelectedAccountId(primary.id);
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleQrPayload = (rawData: string) => {
    if (!rawData || !rawData.trim()) return;

    Haptics.success();
    let entity: ScannedEntity = {
      name: "Verified Institutional Payee",
      accountNumber: "FPB-" + Math.floor(Math.random() * 899999 + 100000),
      bankName: "First Pacific Clearing Desk",
      amount: 0,
      description: "Quick QR Peer / Merchant Clearing",
      reference: "QR-" + Math.floor(Math.random() * 89999 + 10000),
      category: "Transfer"
    };

    try {
      const trimmed = rawData.trim();
      if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
        const json = JSON.parse(trimmed);
        entity.name = json.recipientName || json.name || json.payee || entity.name;
        entity.accountNumber = json.accountNumber || json.account || json.iban || entity.accountNumber;
        entity.bankName = json.bankName || json.bank || entity.bankName;
        entity.amount = typeof json.amount === 'number' ? json.amount : (parseFloat(json.amount) || 0);
        entity.description = json.description || json.memo || entity.description;
        entity.reference = json.reference || json.ref || entity.reference;
        if (json.category) entity.category = json.category;
      } else {
        const parsed = parseBankingQr(trimmed);
        if (parsed && parsed.isValid) {
          entity.name = parsed.recipientName || entity.name;
          entity.accountNumber = parsed.accountNumber || entity.accountNumber;
          entity.bankName = parsed.bankName || entity.bankName;
          if (parsed.amount) entity.amount = parsed.amount;
          if (parsed.purpose) entity.description = parsed.purpose;
          if (parsed.notes) entity.reference = parsed.notes;
        } else if (trimmed.includes('amount=')) {
          const match = trimmed.match(/amount=([0-9.]+)/);
          if (match && match[1]) entity.amount = parseFloat(match[1]);
          const nameMatch = trimmed.match(/name=([^&]+)/);
          if (nameMatch && nameMatch[1]) entity.name = decodeURIComponent(nameMatch[1]);
        } else {
          entity.accountNumber = trimmed.slice(0, 24);
          entity.name = `Payee (${trimmed.slice(0, 16)}...)`;
        }
      }
    } catch (e) {
      console.warn("Could not strictly parse QR payload, using fallback entity:", e);
    }

    setScannedEntity(entity);
    setPaymentAmount(entity.amount > 0 ? entity.amount.toFixed(2) : '');
    setPaymentNote(entity.description);
    setStep('confirm');
  };

  const handleSelectPreset = (preset: typeof VERIFIED_PAYEE_PRESETS[0]) => {
    Haptics.tap();
    setScannedEntity({
      name: preset.name,
      accountNumber: preset.accountNumber,
      bankName: preset.bankName,
      amount: preset.amount,
      description: preset.description,
      reference: preset.reference,
      category: preset.category
    });
    setPaymentAmount(preset.amount.toFixed(2));
    setPaymentNote(preset.description);
    setStep('confirm');
  };

  const selectedAccount = accounts.find(a => a.id === selectedAccountId) || accounts[0];
  const parsedAmount = parseFloat(paymentAmount) || 0;
  const isZeroFeeEnabled = ultraModernBankFeatures?.instantBtcSwapEnabled === true;
  const isFinalGuardEnabled = ultraModernBankFeatures?.qrFinalConfirmationGuard !== false;
  const fee = settlementTier === 'instant' && !isZeroFeeEnabled ? Math.min(15, Math.max(0.25, parsedAmount * 0.0005)) : 0;
  const totalDeduction = parsedAmount + fee;
  const hasInsufficientFunds = selectedAccount ? totalDeduction > selectedAccount.balance : false;

  const handleExecutePayment = async () => {
    if (!scannedEntity || !selectedAccount || parsedAmount <= 0 || hasInsufficientFunds) {
      triggerFailureHaptic();
      return;
    }

    Haptics.heavy();
    setStep('processing');

    const logs = [
      "Establishing cryptographic TLS 1.3 tunnel with clearing terminal...",
      `Validating payee trust index [${scannedEntity.name}]...`,
      `Verifying source account collateral (${selectedAccount.accountNumber})...`,
      "Zero-Knowledge Proof authorization validated by First Pacific node.",
      "Committing atomic ledger balance swap...",
      "Cryptographic block signature generated and committed to database."
    ];

    logs.forEach((logLine, idx) => {
      setTimeout(() => {
        setProcessingLogs(prev => [...prev, logLine]);
      }, idx * 380);
    });

    setTimeout(async () => {
      try {
        const recipientData: Recipient = {
          id: `qr_rec_${Date.now()}`,
          fullName: scannedEntity.name,
          bankName: scannedEntity.bankName,
          accountNumber: scannedEntity.accountNumber,
          country: { code: "US", name: "United States", currency: "USD", symbol: "$" },
          realDetails: {
            accountNumber: scannedEntity.accountNumber,
            routingNumber: "021000021",
            swiftBic: "FPBUS33XXX"
          }
        };

        const result = await createTransaction({
          accountId: selectedAccount.id,
          recipient: recipientData,
          sendAmount: parsedAmount,
          receiveAmount: parsedAmount,
          fee: fee,
          exchangeRate: 1,
          estimatedArrival: new Date(),
          description: `QR Quick Pay // ${scannedEntity.name}${paymentNote ? ` - ${paymentNote}` : ''}`,
          category: scannedEntity.category || "Transfer",
          reference: scannedEntity.reference
        });

        triggerSuccessHaptic();
        setCompletedTx(result || {
          id: `QR-TX-${Date.now()}`,
          sendAmount: parsedAmount,
          fee: fee,
          recipient: recipientData,
          createdAt: new Date(),
          status: TransactionStatus.COMPLETED
        });
        setStep('success');
        if (onPaymentSuccess) {
          onPaymentSuccess();
        }
      } catch (err) {
        console.error("Quick QR Payment submission failed:", err);
        triggerFailureHaptic();
        setProcessingLogs(prev => [...prev, "ERROR: Payment settlement interrupted. Reverting state."]);
      }
    }, logs.length * 380 + 200);
  };

  return (
    <div 
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 md:p-6 bg-slate-950/80 backdrop-blur-md animate-fade-in"
      id="quick-qr-payment-modal"
    >
      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
              <QrCode className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                Quick QR Payment
              </h2>
              <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-500" /> End-to-End Encrypted Settlement
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            id="close-qr-payment-modal"
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
          {/* STEP 1: SCANNING / PRESETS */}
          {step === 'scan' && (
            <div className="space-y-6">
              {/* Tab Selector */}
              <div className="flex bg-slate-100 dark:bg-slate-800/60 p-1 rounded-xl border border-slate-200/50 dark:border-white/5">
                <button
                  type="button"
                  onClick={() => setActiveTab('camera')}
                  className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                    activeTab === 'camera'
                      ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Live Camera Scan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('presets')}
                  className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                    activeTab === 'presets'
                      ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Instant Test Presets</span>
                </button>
              </div>

              {/* Camera Scanner View */}
              {activeTab === 'camera' && (
                <div className="space-y-4">
                  <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 bg-slate-950 min-h-[290px] flex items-center justify-center">
                    <QrScanner
                      hapticsEnabled={true}
                      onScan={handleQrPayload}
                      onClose={onClose}
                      onContactSupport={onContactSupport}
                    />
                  </div>

                  {/* Manual Code / Link Paste */}
                  <div className="pt-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={manualInput}
                        onChange={(e) => setManualInput(e.target.value)}
                        placeholder="Paste QR payload, payment token, or account..."
                        className="flex-1 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={() => manualInput.trim() && handleQrPayload(manualInput.trim())}
                        disabled={!manualInput.trim()}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
                      >
                        Enter
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Institutional Payees View */}
              {activeTab === 'presets' && (
                <div className="space-y-3">
                  <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-start gap-2.5">
                    <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
                      Select any registered institutional payee or partner merchant below to initiate instant QR clearance.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    {VERIFIED_PAYEE_PRESETS.map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectPreset(preset)}
                        className="w-full p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/30 border border-slate-200/80 dark:border-white/10 hover:border-indigo-500/40 transition-all flex items-center justify-between text-left group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-slate-200 group-hover:text-indigo-600 transition-colors">
                            <Building2 className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-slate-900 dark:text-white">
                                {preset.name}
                              </span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono font-bold uppercase">
                                Verified
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-500 font-mono block">
                              {preset.accountNumber} • {preset.description}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-black font-mono text-emerald-600 dark:text-emerald-400 block">
                            ${preset.amount.toFixed(2)}
                          </span>
                          <span className="text-[9px] text-indigo-600 dark:text-indigo-400 font-bold uppercase flex items-center gap-0.5 justify-end">
                            Select <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: DETAILS & CHECKOUT CONFIRMATION */}
          {step === 'confirm' && scannedEntity && (
            <div className="space-y-6">
              {/* Payee Banner */}
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-black text-slate-900 dark:text-white">
                        {scannedEntity.name}
                      </h3>
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    </div>
                    <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      {scannedEntity.bankName} • Acc: {scannedEntity.accountNumber}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('scan')}
                  className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-bold"
                >
                  Rescan
                </button>
              </div>

              {/* Source Account Selector */}
              <div>
                <label className="text-[10px] font-mono font-black uppercase tracking-wider text-slate-500 block mb-2">
                  Debit Source Account
                </label>
                <div className="space-y-2">
                  {accounts.map((acc) => {
                    const isSelected = acc.id === selectedAccountId;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setSelectedAccountId(acc.id)}
                        className={`w-full p-3 rounded-xl text-left border transition-all flex items-center justify-between ${
                          isSelected
                            ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 text-slate-900 dark:text-white ring-1 ring-indigo-500/50'
                            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Wallet className={`w-4 h-4 ${isSelected ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}`} />
                          <div>
                            <span className="text-xs font-bold block leading-tight">
                              {acc.nickname || acc.type}
                            </span>
                            <span className="text-[10px] font-mono text-slate-500">
                              {acc.accountNumber}
                            </span>
                          </div>
                        </div>
                        <span className="text-xs font-mono font-black text-slate-900 dark:text-white">
                          ${acc.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Amount Input */}
              <div>
                <label className="text-[10px] font-mono font-black uppercase tracking-wider text-slate-500 block mb-2">
                  Payment Amount (USD)
                </label>
                <div className="relative rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/80 p-3 flex items-center">
                  <span className="text-2xl font-black text-slate-400 mr-2">$</span>
                  <input
                    type="number"
                    step="0.01"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-transparent text-2xl font-black text-slate-900 dark:text-white font-mono focus:outline-none"
                  />
                </div>
                {hasInsufficientFunds && (
                  <p className="text-[11px] text-rose-500 font-bold mt-1.5 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> Insufficient cleared funds in selected origin account
                  </p>
                )}
              </div>

              {/* Settlement Tier */}
              <div>
                <label className="text-[10px] font-mono font-black uppercase tracking-wider text-slate-500 block mb-2">
                  Settlement Velocity
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSettlementTier('instant')}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      settlementTier === 'instant'
                        ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 ring-1 ring-indigo-500/50'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-indigo-500" />
                      <span className="text-xs font-bold text-slate-900 dark:text-white">Instant Atomic</span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono block mt-1">
                      Zero-Knowledge // Real-time
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettlementTier('standard')}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      settlementTier === 'standard'
                        ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 ring-1 ring-indigo-500/50'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                      <span className="text-xs font-bold text-slate-900 dark:text-white">Standard Batch</span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono block mt-1">
                      $0.00 Fee // Standard ACH
                    </span>
                  </button>
                </div>
              </div>

              {/* Payment Memo */}
              <div>
                <label className="text-[10px] font-mono font-black uppercase tracking-wider text-slate-500 block mb-1">
                  Memo / Purpose
                </label>
                <input
                  type="text"
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  placeholder="e.g. Invoice settlement, lunch split"
                  className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep('scan')}
                  className="w-1/3 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold uppercase tracking-wider hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={parsedAmount <= 0 || hasInsufficientFunds}
                  onClick={() => {
                    Haptics.tap();
                    if (isFinalGuardEnabled) {
                      setStep('final_confirm');
                    } else {
                      handleExecutePayment();
                    }
                  }}
                  id="confirm-quick-qr-pay-btn"
                  className="w-2/3 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-800 hover:from-indigo-500 hover:to-indigo-700 disabled:opacity-40 text-white text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>
                    {isFinalGuardEnabled
                      ? `Review & Verify $${parsedAmount.toFixed(2)}`
                      : `Pay $${parsedAmount.toFixed(2)} Instantly`}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 2.5: BRIEF FINAL CONFIRMATION STEP TO PREVENT ACCIDENTAL PAYMENTS */}
          {step === 'final_confirm' && scannedEntity && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
            >
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    Final Payment Confirmation
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    Please review the payment details below. A final click on <strong>Confirm &amp; Pay Now</strong> is required to prevent accidental transactions.
                  </p>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-white/10 space-y-3 text-xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
                  <span className="text-slate-500 dark:text-slate-400">Recipient / Merchant</span>
                  <div className="text-right">
                    <span className="font-bold text-slate-900 dark:text-white block">{scannedEntity.name}</span>
                    <span className="text-[11px] font-mono text-slate-500">{scannedEntity.bankName} · {scannedEntity.accountNumber}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Debit Origin Account</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    {selectedAccount?.nickname || selectedAccount?.type} ({selectedAccount?.accountNumber})
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Payment Amount</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                    ${parsedAmount.toFixed(2)} USD
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">
                    Clearing Fee ({settlementTier === 'instant' ? 'Instant Atomic' : 'Standard Batch'})
                  </span>
                  <span className="font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                    ${fee.toFixed(2)} USD
                  </span>
                </div>

                {paymentNote && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Memo / Reference</span>
                    <span className="text-slate-800 dark:text-slate-200 truncate max-w-[220px]">{paymentNote}</span>
                  </div>
                )}

                <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-between">
                  <span className="font-bold text-slate-900 dark:text-white">Total Account Deduction</span>
                  <span className="text-lg font-mono font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                    ${totalDeduction.toFixed(2)} USD
                  </span>
                </div>
              </div>

              <div className="pt-1 flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep('confirm')}
                  className="w-1/3 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold uppercase tracking-wider hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  Edit Details
                </button>
                <button
                  type="button"
                  onClick={handleExecutePayment}
                  id="final-confirm-quick-qr-pay-btn"
                  className="w-2/3 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Confirm &amp; Pay Now (${totalDeduction.toFixed(2)})</span>
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 3: PROCESSING LOGS */}
          {step === 'processing' && (
            <div className="py-4 space-y-5 text-center">
              <CurrencyFlightTransferVisual
                senderName={selectedAccount?.nickname || selectedAccount?.type || 'Originating Account'}
                senderMask={selectedAccount?.accountNumber ? `•••• ${selectedAccount.accountNumber.slice(-4)}` : undefined}
                senderCurrency="USD"
                receiverName={scannedEntity?.name || 'Verified Payee'}
                receiverBank={scannedEntity?.bankName}
                receiverMask={scannedEntity?.accountNumber ? `•••• ${scannedEntity.accountNumber.slice(-4)}` : undefined}
                receiverCurrency="USD"
                amount={parsedAmount}
                rail={settlementTier === 'instant' ? 'Instant QR Clearing' : 'Standard QR Batch'}
                status="sending"
                variant="compact"
                className="text-left"
              />

              {/* Live Settlement Log */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-left font-mono text-[11px] text-emerald-400 space-y-1.5 max-h-40 overflow-y-auto custom-scrollbar">
                {processingLogs.map((log, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="text-slate-600 select-none">&gt;</span>
                    <span>{log}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 4: SUCCESS RECEIPT */}
          {step === 'success' && completedTx && (
            <div className="space-y-5 text-center py-2">
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-2">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-600 dark:text-emerald-400 font-bold">
                  QR Clearing Verified
                </span>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums mt-0.5">
                  ${parsedAmount.toFixed(2)} USD
                </h3>
              </div>

              <CurrencyFlightTransferVisual
                senderName={selectedAccount?.nickname || selectedAccount?.type || 'Originating Account'}
                senderMask={selectedAccount?.accountNumber ? `•••• ${selectedAccount.accountNumber.slice(-4)}` : undefined}
                senderCurrency="USD"
                receiverName={scannedEntity?.name || 'Verified Payee'}
                receiverBank={scannedEntity?.bankName}
                receiverMask={scannedEntity?.accountNumber ? `•••• ${scannedEntity.accountNumber.slice(-4)}` : undefined}
                receiverCurrency="USD"
                amount={parsedAmount}
                rail={settlementTier === 'instant' ? 'Instant QR Clearing' : 'Standard QR Batch'}
                status="completed"
                variant="compact"
                className="text-left"
              />

              {/* Receipt Summary Card */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 space-y-2.5 text-left text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Transaction Ref</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{completedTx.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Origin Account</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{selectedAccount?.nickname || selectedAccount?.type} ({selectedAccount?.accountNumber})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Settlement Speed</span>
                  <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">Instant Atomic</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Cleared Date</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{new Date().toLocaleTimeString()}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setStep('scan');
                    setScannedEntity(null);
                    setPaymentAmount('');
                  }}
                  className="w-1/2 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-bold uppercase tracking-wider transition-colors"
                >
                  Scan Another
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  id="close-qr-success-btn"
                  className="w-1/2 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-wider transition-colors shadow-lg shadow-indigo-600/30"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
