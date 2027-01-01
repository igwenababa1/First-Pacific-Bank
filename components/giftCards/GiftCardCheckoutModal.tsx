import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Loader2,
  Printer,
  X,
} from 'lucide-react';
import { Account, NotificationType, Transaction, TransactionStatus } from '../../types';
import { useCurrency } from '../../contexts/CurrencyContext';
import { authFetch } from '../../services/authSession';
import {
  calculateGiftCardCharges,
  DEFAULT_GIFT_CARD_BANK_TAX_RATE,
  GIFT_CARD_TERMS_VERSION,
  roundMoney,
} from '../../giftCardPricing';
import { AuthenticGiftCard } from './AuthenticGiftCard';
import {
  appendPurchasedGiftCard,
  GiftCardDefinition,
  PurchasedGiftCard,
} from './GiftCardCatalog';

interface GiftCardProviderStatus {
  configured: boolean;
  provider: 'reloadly' | 'tango' | null;
  mode: 'live' | 'sandbox' | 'unconfigured';
  dailyLimitUsd: number;
  dailyUsedUsd: number;
  remainingDailyUsd: number;
  bankTaxRate?: number;
  bankTaxRatePct?: number;
  termsVersion?: string;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface GiftCardCheckoutModalProps {
  card: GiftCardDefinition | null;
  accounts: Account[];
  onClose: () => void;
  onUpdateAccount?: (id: string, updates: Partial<Account>) => void;
  onAddTransaction?: (transaction: Transaction) => void;
  onCreateBankTransaction?: (
    transaction: Omit<Transaction, 'id' | 'status' | 'statusTimestamps' | 'type'>
  ) => Promise<Transaction | null>;
  addNotification?: (type: NotificationType, title: string, message: string) => void;
  onPurchased?: (record: PurchasedGiftCard) => void;
  userEmail?: string;
  userName?: string;
}

export const GiftCardCheckoutModal: React.FC<GiftCardCheckoutModalProps> = ({
  card,
  accounts,
  onClose,
  onUpdateAccount,
  onAddTransaction,
  onCreateBankTransaction,
  addNotification,
  onPurchased,
  userEmail,
  userName,
}) => {
  const { formatCurrency } = useCurrency();
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [selectedAmount, setSelectedAmount] = useState<number>(25);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [appleVariant, setAppleVariant] = useState<'itunes' | 'unified' | 'gold'>('itunes');
  const [recipientEmail, setRecipientEmail] = useState<string>('');
  const [step, setStep] = useState<'configure' | 'review' | 'processing' | 'done'>('configure');
  const [isFlipped, setIsFlipped] = useState(false);
  const [error, setError] = useState('');
  const [purchasedRecord, setPurchasedRecord] = useState<PurchasedGiftCard | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedPin, setCopiedPin] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [providerStatus, setProviderStatus] = useState<GiftCardProviderStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showTerms, setShowTerms] = useState(false);

  useEffect(() => {
    if (!card) return;
    setStep('configure');
    setIsFlipped(false);
    setError('');
    setPurchasedRecord(null);
    setCopiedCode(false);
    setCopiedPin(false);
    setTermsAccepted(false);
    setShowTerms(false);
    setSelectedAmount(card.displayDenomination || card.denominations[0] || 25);
    setCustomAmount('');
    setAppleVariant('itunes');
    setRecipientEmail(userEmail || '');
    setIdempotencyKey(
      `gc_${card.id}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
    );
    const funded = [...accounts].sort((a, b) => (Number(b.balance) || 0) - (Number(a.balance) || 0))[0];
    setSelectedAccountId(funded?.id || accounts[0]?.id || '');
  }, [card?.id, userEmail]);

  useEffect(() => {
    if (!card) return;
    let cancelled = false;
    setStatusLoading(true);
    authFetch('/api/gift-cards/status')
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as GiftCardProviderStatus;
      })
      .then((data) => {
        if (!cancelled && data) setProviderStatus(data);
      })
      .catch(() => {
        if (!cancelled) setProviderStatus(null);
      })
      .finally(() => {
        if (!cancelled) setStatusLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [card?.id]);

  useEffect(() => {
    if (!card) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && step !== 'processing') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [card, step, onClose]);

  if (!card) return null;

  const activeAmount =
    card.allowCustomAmount && customAmount.trim() !== ''
      ? parseFloat(customAmount)
      : selectedAmount;
  const numericAmount = Number.isFinite(activeAmount) ? roundMoney(activeAmount) : 0;
  const effectiveTaxRate = providerStatus?.bankTaxRate ?? DEFAULT_GIFT_CARD_BANK_TAX_RATE;
  const charges = calculateGiftCardCharges(card.id, numericAmount, effectiveTaxRate);
  const sourceAccount = accounts.find((a) => a.id === selectedAccountId) || accounts[0];
  const availableBalance = Number(sourceAccount?.balance || 0);
  const remainingBalance = availableBalance - charges.totalCharge;

  const handleContinueToReview = () => {
    setError('');
    if (!card.allowCustomAmount && !card.denominations.includes(numericAmount)) {
      setError(`Select an official ${card.brand} denomination.`);
      return;
    }
    if (numericAmount < card.minAmount || numericAmount > card.maxAmount) {
      setError(`Choose an amount between $${card.minAmount} and $${card.maxAmount}.`);
      return;
    }
    if (!sourceAccount) {
      setError('Select an active bank account to pay from.');
      return;
    }
    if (charges.totalCharge > availableBalance) {
      setError(
        `Insufficient balance for the total of ${formatCurrency(charges.totalCharge)} (including bank tax${charges.activationFee > 0 ? ' and activation fee' : ''}).`
      );
      return;
    }
    setStep('review');
  };

  const handleConfirmPurchase = async () => {
    if (!sourceAccount) return;
    if (!termsAccepted) {
      setError(`Please accept the official ${card.brand} Terms & Conditions to continue.`);
      return;
    }
    setError('');
    setStep('processing');

    try {
      const activeTermsVersion = providerStatus?.termsVersion || GIFT_CARD_TERMS_VERSION;
      const response = await authFetch('/api/gift-cards/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardId: card.id,
          amount: numericAmount,
          accountId: sourceAccount.id,
          recipientEmail: recipientEmail.trim() || userEmail || '',
          idempotencyKey,
          appleVariant: card.supportsAppleVariants ? appleVariant : undefined,
          termsAccepted: true,
          termsVersion: activeTermsVersion,
        }),
      });

      const payload = await response.json().catch(() => ({} as any));

      // Keep local balances synchronized if server returned updated accounts (success or auto-refund)
      if (Array.isArray(payload?.accounts) && onUpdateAccount) {
        for (const acc of payload.accounts) {
          if (acc?.id && Number.isFinite(Number(acc.balance))) {
            onUpdateAccount(acc.id, { balance: Number(acc.balance) });
          }
        }
      }

      if (!response.ok || !payload?.success || !payload?.order) {
        setError(
          payload?.message ||
            'Unable to complete gift card purchase right now. Your account was not charged.'
        );
        setStep('review');
        return;
      }

      const order = payload.order;
      const cardFaceAmount = Number(order.cardAmount ?? order.amount ?? numericAmount);
      const activationFee = Number(order.activationFee ?? charges.activationFee);
      const bankTaxRatePct = Number(order.bankTaxRatePct ?? charges.bankTaxRatePct);
      const bankTaxAmount = Number(order.bankTaxAmount ?? charges.bankTaxAmount);
      const totalCharge = Number(order.totalCharge ?? charges.totalCharge);

      const record: PurchasedGiftCard = {
        id: String(order.id),
        cardId: card.id,
        brand: String(order.brand || card.brand),
        cardName: String(order.cardName || card.name),
        amount: cardFaceAmount,
        cardAmount: cardFaceAmount,
        activationFee,
        bankTaxRatePct,
        bankTaxAmount,
        totalCharge,
        currency: String(order.currency || 'USD'),
        code: String(order.code || ''),
        pin: order.pin ? String(order.pin) : undefined,
        serialNumber: String(order.serialNumber || order.id),
        purchasedAt: String(order.purchasedAt || new Date().toISOString()),
        accountId: String(order.accountId || sourceAccount.id),
        accountName: String(order.accountName || sourceAccount.nickname || sourceAccount.type || 'Account'),
        accountMask: String(order.accountMask || sourceAccount.accountNumber?.slice(-4) || '0000'),
        recipientEmail: String(order.recipientEmail || recipientEmail || userEmail || ''),
        officialRedeemUrl: String(order.claimUrl || order.officialRedeemUrl || card.officialRedeemUrl),
        officialTermsUrl: String(order.officialTermsUrl || card.officialTermsUrl),
        termsVersion: String(order.termsVersion || activeTermsVersion),
        termsAcceptedAt: order.termsAcceptedAt ? String(order.termsAcceptedAt) : new Date().toISOString(),
        claimUrl: order.claimUrl ? String(order.claimUrl) : undefined,
        redemptionInstructions: order.redemptionInstructions
          ? String(order.redemptionInstructions)
          : undefined,
        provider: order.provider,
        providerOrderId: order.providerOrderId ? String(order.providerOrderId) : undefined,
        mode: order.mode,
        status: order.status,
        verifiedLive: Boolean(order.verifiedLive),
        appleVariant: card.supportsAppleVariants ? appleVariant : undefined,
      };

      if (payload.transaction && onAddTransaction) {
        const txDate = new Date(payload.transaction.date || record.purchasedAt);
        const totalFeesAndTax = roundMoney((record.activationFee || 0) + (record.bankTaxAmount || 0));
        const mappedTx: Transaction = {
          id: String(payload.transaction.id),
          accountId: record.accountId,
          type: 'debit',
          sendAmount: record.totalCharge ?? record.amount,
          receiveAmount: record.amount,
          receiveCurrency: record.currency,
          fee: totalFeesAndTax,
          exchangeRate: 1,
          estimatedArrival: txDate,
          description: String(
            payload.transaction.description ||
              `Gift Card · ${card.name} ($${record.amount.toFixed(2)} + $${totalFeesAndTax.toFixed(2)} tax/fees)`
          ),
          status: TransactionStatus.COMPLETED,
          recipient: {
            id: `gc_${card.id}`,
            fullName: `${record.brand} Gift Card`,
            accountNumber: record.serialNumber,
            bankName: card.officialSiteLabel,
            isFavorite: false,
            country: { code: 'US', name: 'United States', currency: 'USD', symbol: '$' },
            realDetails: { accountNumber: record.serialNumber, swiftBic: 'GIFTCARD' },
          },
          statusTimestamps: {
            [TransactionStatus.SUBMITTED]: txDate,
            [TransactionStatus.PROCESSING]: txDate,
            [TransactionStatus.COMPLETED]: txDate,
          },
        };
        onAddTransaction(mappedTx);
      }

      appendPurchasedGiftCard(record);
      setPurchasedRecord(record);
      onPurchased?.(record);

      addNotification?.(
        NotificationType.ACCOUNT,
        `${card.brand} gift card issued`,
        `${formatCurrency(record.totalCharge ?? record.amount)} debited from ${record.accountName} (incl. ${formatCurrency(record.bankTaxAmount || 0)} bank tax).`
      );

      setIsFlipped(true);
      setStep('done');
    } catch (err: any) {
      setError(
        err?.message ||
          'Unable to reach the gift card fulfillment service. Please try again.'
      );
      setStep('review');
    }
  };

  const handleCopyCode = () => {
    if (!purchasedRecord) return;
    navigator.clipboard.writeText(purchasedRecord.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyPin = () => {
    if (!purchasedRecord?.pin) return;
    navigator.clipboard.writeText(purchasedRecord.pin);
    setCopiedPin(true);
    setTimeout(() => setCopiedPin(false), 1800);
  };

  const handlePrint = () => {
    if (!purchasedRecord) return;
    const win = document.createElement('iframe');
    win.style.position = 'fixed';
    win.style.right = '0';
    win.style.bottom = '0';
    win.style.width = '0';
    win.style.height = '0';
    win.style.border = '0';
    document.body.appendChild(win);
    const doc = win.contentWindow?.document;
    if (!doc) return;
    const faceValue = Number(purchasedRecord.cardAmount ?? purchasedRecord.amount);
    const activationFee = Number(purchasedRecord.activationFee ?? 0);
    const bankTaxPct = Number(purchasedRecord.bankTaxRatePct ?? 0);
    const bankTaxAmt = Number(purchasedRecord.bankTaxAmount ?? 0);
    const totalPaid = Number(purchasedRecord.totalCharge ?? purchasedRecord.amount);
    const termsUrl = purchasedRecord.officialTermsUrl || card.officialTermsUrl;
    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head><title>${escapeHtml(purchasedRecord.cardName)} Receipt</title></head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; max-width: 520px; margin: 40px auto; color: #0f172a; padding: 24px;">
          <p style="font-size: 12px; color: #64748b; margin: 0 0 6px;">First Pacific Bank · Gift Card Receipt${purchasedRecord.mode === 'sandbox' ? ' (Sandbox)' : ''}</p>
          <h1 style="font-size: 22px; margin: 0 0 20px;">${escapeHtml(purchasedRecord.cardName)}</h1>
          <div style="border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 16px 0; margin-bottom: 20px;">
            <p style="margin: 0 0 6px; font-size: 12px; color: #64748b;">Redemption Code</p>
            <p style="margin: 0; font-family: monospace; font-size: 20px; font-weight: 700; letter-spacing: 0.12em;">${escapeHtml(purchasedRecord.code)}</p>
            ${purchasedRecord.pin ? `<p style="margin: 10px 0 0; font-family: monospace; font-size: 14px; color: #334155;">PIN: ${escapeHtml(purchasedRecord.pin)}</p>` : ''}
          </div>
          <p style="font-size: 13px; margin: 6px 0;"><strong>Card Value:</strong> $${faceValue.toFixed(2)} USD</p>
          ${activationFee > 0 ? `<p style="font-size: 13px; margin: 6px 0;"><strong>Brand Activation Fee:</strong> $${activationFee.toFixed(2)} USD</p>` : ''}
          <p style="font-size: 13px; margin: 6px 0;"><strong>Bank Tax (${bankTaxPct.toFixed(2)}%):</strong> $${bankTaxAmt.toFixed(2)} USD</p>
          <p style="font-size: 14px; margin: 10px 0; padding-top: 8px; border-top: 1px solid #e2e8f0;"><strong>Total Charged:</strong> $${totalPaid.toFixed(2)} USD</p>
          <p style="font-size: 13px; margin: 6px 0;"><strong>Paid from:</strong> ${escapeHtml(purchasedRecord.accountName)} (•••• ${escapeHtml(purchasedRecord.accountMask)})</p>
          <p style="font-size: 13px; margin: 6px 0;"><strong>Serial:</strong> ${escapeHtml(purchasedRecord.serialNumber)}</p>
          <p style="font-size: 13px; margin: 6px 0;"><strong>Order Ref:</strong> ${escapeHtml(purchasedRecord.id)}</p>
          <p style="font-size: 13px; margin: 6px 0;"><strong>Issued:</strong> ${escapeHtml(new Date(purchasedRecord.purchasedAt).toLocaleString())}</p>
          <p style="font-size: 12px; color: #475569; margin-top: 24px;">Redeem directly on the official brand website: ${escapeHtml(purchasedRecord.officialRedeemUrl)}</p>
          <p style="font-size: 11px; color: #64748b; margin-top: 8px;">Official Terms &amp; Conditions (${escapeHtml(purchasedRecord.termsVersion || GIFT_CARD_TERMS_VERSION)}): ${escapeHtml(termsUrl)}</p>
        </body>
      </html>
    `);
    doc.close();
    win.contentWindow?.focus();
    win.contentWindow?.print();
    setTimeout(() => document.body.removeChild(win), 1500);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center p-0 sm:p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={() => step !== 'processing' && onClose()}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
        />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-full max-w-[480px] max-h-[92vh] bg-white dark:bg-[#0f141d] border border-slate-200 dark:border-slate-800 rounded-t-2xl sm:rounded-2xl shadow-xl flex flex-col overflow-hidden text-slate-900 dark:text-slate-100"
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
                {step === 'review'
                  ? 'Review payment'
                  : step === 'done'
                    ? 'Gift card ready'
                    : card.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {card.officialSiteLabel} · Paid from bank account
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={step === 'processing'}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-40"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="p-6 overflow-y-auto space-y-6 flex-1">
            {/* Live Card Preview */}
            <AuthenticGiftCard
              card={card}
              amount={numericAmount || card.displayDenomination}
              variant="checkout"
              appleVariant={appleVariant}
              isFlipped={isFlipped}
              onFlip={() => setIsFlipped((prev) => !prev)}
              isPurchased={step === 'done'}
              revealedCode={purchasedRecord?.code || ''}
              serialNumber={purchasedRecord?.serialNumber || ''}
            />

            {step === 'configure' && (
              <div className="space-y-5">
                {card.supportsAppleVariants && (
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Card design
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'itunes', label: 'iTunes Teal' },
                          { id: 'unified', label: 'Unified' },
                          { id: 'gold', label: 'Gold' },
                        ] as const
                      ).map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setAppleVariant(v.id);
                            setIsFlipped(false);
                          }}
                          className={`py-2 px-3 rounded-lg text-xs font-medium border transition-colors ${
                            appleVariant === v.id
                              ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-950'
                              : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Official denominations
                    </label>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {card.allowCustomAmount
                        ? `$${card.minAmount}–$${card.maxAmount} custom`
                        : 'Fixed official values'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {card.denominations.map((val) => {
                      const active = customAmount.trim() === '' && selectedAmount === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => {
                            setSelectedAmount(val);
                            setCustomAmount('');
                            setError('');
                          }}
                          className={`py-2.5 rounded-lg text-sm font-medium tabular-nums border transition-colors ${
                            active
                              ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-950'
                              : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          ${val}
                        </button>
                      );
                    })}
                  </div>
                  {card.allowCustomAmount && (
                    <div className="relative pt-1">
                      <span className="absolute left-3 top-[calc(50%+2px)] -translate-y-1/2 text-sm text-slate-400">
                        $
                      </span>
                      <input
                        type="number"
                        min={card.minAmount}
                        max={card.maxAmount}
                        step="1"
                        value={customAmount}
                        onChange={(e) => {
                          setCustomAmount(e.target.value);
                          setError('');
                        }}
                        placeholder={`Custom ($${card.minAmount}–$${card.maxAmount})`}
                        className="w-full h-10 pl-7 pr-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm tabular-nums text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Pay from account
                  </label>
                  <select
                    value={selectedAccountId}
                    onChange={(e) => {
                      setSelectedAccountId(e.target.value);
                      setError('');
                    }}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f141d] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.nickname || acc.type} · •••• {acc.accountNumber?.slice(-4) || '0000'} ({formatCurrency(acc.balance || 0)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Delivery email
                  </label>
                  <input
                    type="email"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                  />
                </div>

                {/* Live Price & Bank Tax Breakdown */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500 dark:text-slate-400">Card value</span>
                    <span className="font-medium tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(charges.faceValue)}
                    </span>
                  </div>
                  {charges.activationFee > 0 && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-500 dark:text-slate-400">
                        Brand activation fee ({card.brand})
                      </span>
                      <span className="font-medium tabular-nums text-slate-900 dark:text-white">
                        {formatCurrency(charges.activationFee)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500 dark:text-slate-400">
                      Bank tax ({charges.bankTaxRatePct.toFixed(2)}%)
                    </span>
                    <span className="font-medium tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(charges.bankTaxAmount)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-sm">
                    <span className="font-semibold text-slate-900 dark:text-white">Total due</span>
                    <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(charges.totalCharge)}
                    </span>
                  </div>
                </div>

                {/* Official Links & Terms Accordion */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center justify-between gap-2">
                    <span>Official redemption site</span>
                    <a
                      href={card.officialSite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 hover:underline"
                    >
                      {card.officialSiteLabel}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowTerms((prev) => !prev)}
                    className="w-full flex items-center justify-between text-left text-slate-700 dark:text-slate-200 hover:underline"
                  >
                    <span>Official {card.brand} Terms &amp; Conditions</span>
                    {showTerms ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                  {showTerms && (
                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3 space-y-2 leading-relaxed">
                      <ul className="list-disc pl-4 space-y-1">
                        {card.termsSummary.map((line, idx) => (
                          <li key={idx}>{line}</li>
                        ))}
                      </ul>
                      <a
                        href={card.officialTermsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-slate-800 dark:text-slate-200 underline underline-offset-2"
                      >
                        Read full official terms on {card.brand}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                  {!statusLoading && providerStatus && !providerStatus.configured && (
                    <p className="text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-lg px-3 py-2 leading-relaxed">
                      Live gift card distributor isn&apos;t connected on this server yet. Orders won&apos;t charge your account or generate fake codes until Reloadly or Tango Card server credentials are configured.
                    </p>
                  )}
                  {!statusLoading && providerStatus?.configured && (
                    <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                      {providerStatus.mode === 'sandbox'
                        ? `Connected in sandbox test mode (${providerStatus.provider}). Remaining daily limit: ${formatCurrency(providerStatus.remainingDailyUsd)}.`
                        : `Verified live issuance active · Remaining daily limit: ${formatCurrency(providerStatus.remainingDailyUsd)}.`}
                    </p>
                  )}
                </div>
              </div>
            )}

            {step === 'review' && (
              <div className="space-y-5">
                <div className="text-center py-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Total payment (incl. bank tax)</p>
                  <p className="text-3xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white mt-1">
                    {formatCurrency(charges.totalCharge)}
                  </p>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800 border-y border-slate-100 dark:border-slate-800 text-sm">
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400">Gift card</span>
                    <span className="font-medium text-right">{card.name}</span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400">Card value</span>
                    <span className="font-medium tabular-nums">{formatCurrency(charges.faceValue)}</span>
                  </div>
                  {charges.activationFee > 0 && (
                    <div className="py-2.5 flex justify-between gap-4">
                      <span className="text-slate-500 dark:text-slate-400">Brand activation fee</span>
                      <span className="font-medium tabular-nums">{formatCurrency(charges.activationFee)}</span>
                    </div>
                  )}
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400">
                      Bank tax ({charges.bankTaxRatePct.toFixed(2)}%)
                    </span>
                    <span className="font-medium tabular-nums">{formatCurrency(charges.bankTaxAmount)}</span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400">From</span>
                    <span className="font-medium text-right">
                      {sourceAccount?.nickname || sourceAccount?.type} · •••• {sourceAccount?.accountNumber?.slice(-4) || '0000'}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400">Remaining balance</span>
                    <span className="font-medium tabular-nums">{formatCurrency(Math.max(0, remainingBalance))}</span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400">Deliver to</span>
                    <span className="font-medium truncate">{recipientEmail || userEmail || 'Your gift card vault'}</span>
                  </div>
                </div>

                {/* Mandatory Official Terms & Conditions Acceptance */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      Official {card.brand} Terms &amp; Conditions
                    </span>
                    <a
                      href={card.officialTermsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 underline underline-offset-2 shrink-0"
                    >
                      View full terms
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {card.termsSummary.map((line, idx) => (
                      <li key={idx}>{line}</li>
                    ))}
                    <li>
                      A {charges.bankTaxRatePct.toFixed(2)}% bank tax ({formatCurrency(charges.bankTaxAmount)}) is included in the total charge of {formatCurrency(charges.totalCharge)}.
                    </li>
                  </ul>
                  <label className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-start gap-2.5 cursor-pointer text-xs text-slate-700 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={termsAccepted}
                      onChange={(e) => {
                        setTermsAccepted(e.target.checked);
                        if (e.target.checked) setError('');
                      }}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-700 accent-slate-900 dark:accent-white"
                    />
                    <span className="leading-relaxed">
                      I have read and accept the official {card.brand} gift card terms and conditions and authorize the total charge of{' '}
                      <strong className="tabular-nums">{formatCurrency(charges.totalCharge)}</strong> from my account.
                    </span>
                  </label>
                </div>
              </div>
            )}

            {step === 'processing' && (
              <div className="py-10 flex flex-col items-center justify-center text-center gap-3">
                <Loader2 className="w-6 h-6 animate-spin text-slate-500" />
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  Completing payment from your account...
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Issuing your digital {card.brand} code and saving receipt.
                </p>
              </div>
            )}

            {step === 'done' && purchasedRecord && (
              <div className="space-y-4">
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border-y border-slate-100 dark:border-slate-800 text-sm">
                  <div className="py-2.5 flex justify-between items-center gap-3">
                    <span className="text-slate-500 dark:text-slate-400">Code</span>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-semibold tabular-nums truncate">
                        {purchasedRecord.code}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                        aria-label="Copy redemption code"
                      >
                        {copiedCode ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                  {purchasedRecord.pin && (
                    <div className="py-2.5 flex justify-between items-center gap-3">
                      <span className="text-slate-500 dark:text-slate-400">PIN</span>
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono font-medium tabular-nums truncate">
                          {purchasedRecord.pin}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyPin}
                          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                          aria-label="Copy PIN"
                        >
                          {copiedPin ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Card value</span>
                    <span className="font-medium tabular-nums">
                      {formatCurrency(purchasedRecord.cardAmount ?? purchasedRecord.amount)}
                    </span>
                  </div>
                  {(purchasedRecord.activationFee || 0) > 0 && (
                    <div className="py-2.5 flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Activation fee</span>
                      <span className="font-medium tabular-nums">
                        {formatCurrency(purchasedRecord.activationFee || 0)}
                      </span>
                    </div>
                  )}
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">
                      Bank tax ({Number(purchasedRecord.bankTaxRatePct || 0).toFixed(2)}%)
                    </span>
                    <span className="font-medium tabular-nums">
                      {formatCurrency(purchasedRecord.bankTaxAmount || 0)}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Total charged</span>
                    <span className="font-semibold tabular-nums">
                      {formatCurrency(purchasedRecord.totalCharge ?? purchasedRecord.amount)} · •••• {purchasedRecord.accountMask}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Serial</span>
                    <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
                      {purchasedRecord.serialNumber}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Fulfillment</span>
                    <span className="text-xs text-slate-600 dark:text-slate-300 capitalize">
                      {purchasedRecord.mode === 'sandbox'
                        ? `${purchasedRecord.provider || 'distributor'} sandbox`
                        : `${purchasedRecord.provider || 'verified'} live`}
                    </span>
                  </div>
                </div>

                {purchasedRecord.redemptionInstructions && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {purchasedRecord.redemptionInstructions}
                  </p>
                )}

                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Terms accepted ({purchasedRecord.termsVersion || GIFT_CARD_TERMS_VERSION})</span>
                  <a
                    href={purchasedRecord.officialTermsUrl || card.officialTermsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 underline hover:text-slate-900 dark:hover:text-white"
                  >
                    Official terms
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="flex gap-2">
                  <a
                    href={purchasedRecord.claimUrl || purchasedRecord.officialRedeemUrl || card.officialRedeemUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 h-10 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium flex items-center justify-center gap-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
                  >
                    Open {card.brand}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium flex items-center justify-center gap-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Receipt
                  </button>
                </div>
              </div>
            )}

            {error && (
              <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 rounded-lg px-3 py-2 leading-relaxed">
                {error}
              </p>
            )}
          </div>

          {/* Footer */}
          {step !== 'processing' && (
            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-3">
              {step === 'configure' && (
                <>
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-11 px-4 rounded-lg border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleContinueToReview}
                    className="flex-1 h-11 px-4 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-sm font-medium hover:opacity-90 transition-opacity tabular-nums"
                  >
                    Continue · {formatCurrency(charges.totalCharge)}
                  </button>
                </>
              )}

              {step === 'review' && (
                <>
                  <button
                    type="button"
                    onClick={() => setStep('configure')}
                    className="h-11 px-4 rounded-lg border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmPurchase}
                    disabled={!termsAccepted}
                    className="flex-1 h-11 px-4 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-sm font-medium hover:opacity-90 transition-opacity tabular-nums disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Pay {formatCurrency(charges.totalCharge)}
                  </button>
                </>
              )}

              {step === 'done' && (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full h-11 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-sm font-medium hover:opacity-90 transition-opacity"
                >
                  Done
                </button>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
