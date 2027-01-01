import React, { useMemo, useState } from 'react';
import {
  X,
  ShieldCheck,
  Check,
  Copy,
  CreditCard,
  Lock,
  Globe,
  ShoppingBag,
  AlertCircle,
  Loader2,
  MapPin,
  Sparkles,
  Wifi,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Account, Card, SpendingCategory, UserProfile, VirtualCard, VirtualCardBillingAddress, VirtualCardRailStatus } from '../types';
import { authFetch } from '../services/authSession';

export interface CreateVirtualCardResult {
  card: VirtualCard;
  initialReveal?: {
    fullNumber: string;
    cvc: string;
    expiryDate: string;
    cardholderName: string;
    billingAddress: VirtualCardBillingAddress;
  };
  railNote?: string;
}

interface CreateVirtualCardModalProps {
  physicalCards: Card[];
  accounts?: Account[];
  userProfile?: UserProfile;
  railStatus?: VirtualCardRailStatus | null;
  onClose: () => void;
  onAddVirtualCard: (data: any) => Promise<CreateVirtualCardResult | VirtualCard | void> | void;
  onCardCreated?: (card: VirtualCard, railStatus?: VirtualCardRailStatus) => void;
}

const ALL_CATEGORIES: SpendingCategory[] = [
  'Electronics',
  'Transport',
  'Food & Drink',
  'Groceries',
  'Shopping',
  'Entertainment',
  'Travel',
  'Other',
];

const CARD_SKINS: {
  id: NonNullable<VirtualCard['skin']>;
  label: string;
  gradient: string;
  swatch: string;
  accent: string;
  text: string;
}[] = [
  {
    id: 'obsidian',
    label: 'Obsidian',
    gradient: 'linear-gradient(135deg, #0b0e14 0%, #1c2230 55%, #090c12 100%)',
    swatch: '#161b26',
    accent: '#d4af37',
    text: '#f8fafc',
  },
  {
    id: 'navy',
    label: 'Heritage Navy',
    gradient: 'linear-gradient(135deg, #08182e 0%, #12345d 55%, #091d36 100%)',
    swatch: '#0f2d52',
    accent: '#c9a24b',
    text: '#f8fafc',
  },
  {
    id: 'cobalt',
    label: 'Pacific Cobalt',
    gradient: 'linear-gradient(135deg, #0b2545 0%, #1d4ed8 58%, #0f172a 100%)',
    swatch: '#1e40af',
    accent: '#93c5fd',
    text: '#f8fafc',
  },
  {
    id: 'platinum',
    label: 'Brushed Platinum',
    gradient: 'linear-gradient(135deg, #27303f 0%, #4b5563 52%, #1f2937 100%)',
    swatch: '#475569',
    accent: '#e2e8f0',
    text: '#f8fafc',
  },
  {
    id: 'rose_gold',
    label: 'Rose Gold',
    gradient: 'linear-gradient(135deg, #2e181b 0%, #6b3a41 55%, #231115 100%)',
    swatch: '#7a454d',
    accent: '#f3d1c6',
    text: '#fff7f5',
  },
];

function formatPanDisplay(pan: string): string {
  const digits = String(pan || '').replace(/\D/g, '');
  if (!digits) return '•••• •••• •••• ••••';
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.style.position = 'fixed';
    el.style.left = '-9999px';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export const CreateVirtualCardModal: React.FC<CreateVirtualCardModalProps> = ({
  physicalCards,
  accounts = [],
  userProfile,
  railStatus,
  onClose,
  onAddVirtualCard,
  onCardCreated,
}) => {
  const defaultAccount = useMemo(() => {
    if (!accounts.length) return undefined;
    return (
      accounts.find((a) => String(a.type || '').toLowerCase().includes('checking')) ||
      accounts[0]
    );
  }, [accounts]);

  const [nickname, setNickname] = useState('');
  const [network, setNetwork] = useState<'Visa' | 'Mastercard'>('Visa');
  const [skin, setSkin] = useState<NonNullable<VirtualCard['skin']>>('navy');
  const [cardMode, setCardMode] = useState<'multi_use' | 'single_use' | 'merchant_locked'>('multi_use');
  const [lockedToMerchant, setLockedToMerchant] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState<string>(defaultAccount?.id || '');
  const [selectedPhysicalCardId, setSelectedPhysicalCardId] = useState<string>(physicalCards[0]?.id || '');
  const [limitType, setLimitType] = useState<'none' | 'monthly' | 'per_transaction' | 'lifetime'>('monthly');
  const [spendingLimit, setSpendingLimit] = useState('500');
  const [onlinePurchases, setOnlinePurchases] = useState(true);
  const [internationalTransactions, setInternationalTransactions] = useState(true);
  const [blockedCategories, setBlockedCategories] = useState<SpendingCategory[]>([]);
  const [showBilling, setShowBilling] = useState(false);

  const [billingLine1, setBillingLine1] = useState(
    (userProfile as any)?.addressStreet || userProfile?.address || '100 First Pacific Plaza'
  );
  const [billingCity, setBillingCity] = useState((userProfile as any)?.addressCity || 'San Francisco');
  const [billingState, setBillingState] = useState((userProfile as any)?.addressState || 'CA');
  const [billingPostal, setBillingPostal] = useState((userProfile as any)?.addressZip || '94105');
  const [billingCountry, setBillingCountry] = useState(
    String((userProfile as any)?.addressCountry || 'US').toUpperCase().slice(0, 2) || 'US'
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [issuedResult, setIssuedResult] = useState<CreateVirtualCardResult | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const activeSkin = CARD_SKINS.find((s) => s.id === skin) || CARD_SKINS[1];
  const selectedAccount = accounts.find((a) => a.id === selectedAccountId) || defaultAccount;
  const cardholderPreview = (userProfile?.name || 'CARDHOLDER').toUpperCase();

  const toggleCategory = (cat: SpendingCategory) => {
    setBlockedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleCopy = async (key: string, value: string) => {
    const ok = await copyTextSafe(value);
    if (ok) {
      setCopiedField(key);
      setTimeout(() => setCopiedField((prev) => (prev === key ? null : prev)), 1800);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedNickname = nickname.trim();
    if (!trimmedNickname) {
      setError('Enter a name for this virtual card (e.g., "Cloud Hosting" or "Online Shopping").');
      return;
    }
    if (cardMode === 'merchant_locked' && !lockedToMerchant.trim()) {
      setError('Specify the merchant name this card should be locked to.');
      return;
    }

    let parsedLimit: number | null = null;
    if (limitType !== 'none') {
      const n = Number(spendingLimit);
      if (!Number.isFinite(n) || n <= 0) {
        setError('Enter a valid spending limit greater than $0.00, or choose "No Card Limit".');
        return;
      }
      parsedLimit = Number(n.toFixed(2));
    }

    const payload = {
      nickname: trimmedNickname,
      network,
      skin,
      cardMode,
      lockedToMerchant: cardMode === 'merchant_locked' ? lockedToMerchant.trim() : null,
      accountId: selectedAccount?.id || undefined,
      linkedCardId: selectedPhysicalCardId || '',
      limitType,
      spendingLimit: parsedLimit,
      onlinePurchases,
      internationalTransactions,
      blockedCategories,
      billingAddress: {
        line1: billingLine1.trim() || '100 First Pacific Plaza',
        city: billingCity.trim() || 'San Francisco',
        state: billingState.trim() || 'CA',
        postalCode: billingPostal.trim() || '94105',
        country: (billingCountry.trim() || 'US').toUpperCase().slice(0, 2),
      },
    };

    setSubmitting(true);
    try {
      const res = await authFetch('/api/virtual-cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success || !json?.card) {
        setError(json?.error || 'Could not issue virtual card. Please verify your account and try again.');
        return;
      }

      const result: CreateVirtualCardResult = {
        card: json.card as VirtualCard,
        initialReveal: json.initialReveal,
        railNote: json.railNote,
      };
      setIssuedResult(result);
      onCardCreated?.(json.card as VirtualCard, json.railStatus);
      await Promise.resolve(onAddVirtualCard?.({ ...payload, issuedCard: json.card })).catch(() => {});
    } catch (err: any) {
      setError(err?.message || 'Network error while issuing virtual card.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="issue-virtual-card-title"
    >
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[94vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/90 shrink-0">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2
                id="issue-virtual-card-title"
                className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white"
              >
                {issuedResult ? 'Virtual Card Issued' : 'Issue Virtual Card'}
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                  railStatus?.externalNetworkReady
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                    : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/70'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    railStatus?.externalNetworkReady ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                {railStatus?.externalNetworkReady ? 'Stripe Issuing Live' : 'FPB Internal Ledger Rail'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {issuedResult
                ? 'Encrypted, saved to your account, and immediately ready for online payments and card controls.'
                : 'Generate a unique Luhn-valid virtual card linked directly to your live First Pacific Bank balance.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        {issuedResult ? (
          <div className="p-6 overflow-y-auto space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              {/* Issued Card Artwork */}
              <div className="space-y-4">
                <div
                  data-keep-dark="true"
                  className="relative rounded-2xl p-6 aspect-[1.586/1] flex flex-col justify-between shadow-xl border border-white/15 overflow-hidden"
                  style={{ background: activeSkin.gradient, color: activeSkin.text }}
                >
                  <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-white/[0.06] pointer-events-none" />
                  <div className="flex items-center justify-between relative z-10">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.22em] opacity-75 font-medium">
                        First Pacific Bank
                      </p>
                      <p className="text-sm font-semibold mt-0.5 truncate max-w-[190px]">
                        {issuedResult.card.nickname}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Wifi className="w-4 h-4 rotate-90 opacity-75" />
                      <span className="text-xs font-bold tracking-wider uppercase" style={{ color: activeSkin.accent }}>
                        {issuedResult.card.network || 'Visa'}
                      </span>
                    </div>
                  </div>
                  <div className="relative z-10 space-y-3">
                    <div className="w-10 h-7 rounded-md bg-gradient-to-br from-amber-200 via-yellow-400 to-amber-600 shadow-inner" />
                    <p className="font-mono text-lg sm:text-xl tracking-[0.14em] font-medium tabular-nums">
                      {formatPanDisplay(issuedResult.initialReveal?.fullNumber || issuedResult.card.fullNumber)}
                    </p>
                    <div className="flex items-end justify-between text-[11px]">
                      <div>
                        <p className="opacity-60 uppercase text-[9px] tracking-wider">Cardholder</p>
                        <p className="font-medium tracking-wide truncate max-w-[160px]">
                          {issuedResult.initialReveal?.cardholderName || issuedResult.card.cardholderName || cardholderPreview}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div>
                          <p className="opacity-60 uppercase text-[9px] tracking-wider">Expires</p>
                          <p className="font-mono font-medium tabular-nums">
                            {issuedResult.initialReveal?.expiryDate || issuedResult.card.expiryDate}
                          </p>
                        </div>
                        <div>
                          <p className="opacity-60 uppercase text-[9px] tracking-wider">CVC</p>
                          <p className="font-mono font-medium tabular-nums">
                            {issuedResult.initialReveal?.cvc || '•••'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {issuedResult.railNote && (
                  <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 p-3 text-xs text-amber-800 dark:text-amber-300 flex gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{issuedResult.railNote}</span>
                  </div>
                )}

                {!railStatus?.externalNetworkReady && issuedResult.card.rail !== 'stripe_issuing' && (
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    <strong className="text-slate-900 dark:text-white">Issuing Rail Note:</strong> This card is active immediately for in-app checkout, ledger debits, merchant locks, and spending controls. For acceptance at external merchants (e.g., Amazon), enable Stripe Issuing credentials in Secrets.
                  </div>
                )}
              </div>

              {/* Copyable Credentials */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-sm font-medium">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Credentials encrypted & saved to your profile</span>
                </div>

                {[
                  {
                    key: 'pan',
                    label: 'Card Number',
                    value: issuedResult.initialReveal?.fullNumber || '',
                    display: formatPanDisplay(issuedResult.initialReveal?.fullNumber || ''),
                  },
                  {
                    key: 'exp',
                    label: 'Expiration Date',
                    value: issuedResult.initialReveal?.expiryDate || issuedResult.card.expiryDate,
                    display: issuedResult.initialReveal?.expiryDate || issuedResult.card.expiryDate,
                  },
                  {
                    key: 'cvc',
                    label: 'Security Code (CVC)',
                    value: issuedResult.initialReveal?.cvc || '',
                    display: issuedResult.initialReveal?.cvc || '•••',
                  },
                  {
                    key: 'billing',
                    label: 'Billing Address',
                    value: issuedResult.initialReveal?.billingAddress
                      ? `${issuedResult.initialReveal.billingAddress.line1}, ${issuedResult.initialReveal.billingAddress.city}, ${issuedResult.initialReveal.billingAddress.state} ${issuedResult.initialReveal.billingAddress.postalCode}, ${issuedResult.initialReveal.billingAddress.country}`
                      : '',
                    display: issuedResult.initialReveal?.billingAddress
                      ? `${issuedResult.initialReveal.billingAddress.line1}, ${issuedResult.initialReveal.billingAddress.city}, ${issuedResult.initialReveal.billingAddress.state} ${issuedResult.initialReveal.billingAddress.postalCode}`
                      : 'On file',
                  },
                ].map((row) => (
                  <div
                    key={row.key}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{row.label}</p>
                      <p className="text-sm font-mono font-medium text-slate-900 dark:text-white truncate tabular-nums">
                        {row.display}
                      </p>
                    </div>
                    {row.value && (
                      <button
                        type="button"
                        onClick={() => handleCopy(row.key, row.value)}
                        className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                      >
                        {copiedField === row.key ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copy
                          </>
                        )}
                      </button>
                    )}
                  </div>
                ))}

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="overflow-y-auto flex-1">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-6">
              {/* Left: Live Card Preview */}
              <div className="lg:col-span-5 space-y-5">
                <div
                  data-keep-dark="true"
                  className="relative rounded-2xl p-5 sm:p-6 aspect-[1.586/1] flex flex-col justify-between shadow-xl border border-white/15 overflow-hidden transition-all duration-300"
                  style={{ background: activeSkin.gradient, color: activeSkin.text }}
                >
                  <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/[0.06] pointer-events-none" />
                  <div className="flex items-start justify-between relative z-10">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.22em] opacity-75 font-medium">
                        First Pacific Bank
                      </p>
                      <p className="text-sm font-semibold mt-0.5 truncate max-w-[180px]">
                        {nickname.trim() || 'Virtual Debit Card'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Wifi className="w-4 h-4 rotate-90 opacity-75" />
                      <span
                        className="text-xs font-bold uppercase tracking-wider"
                        style={{ color: activeSkin.accent }}
                      >
                        {network}
                      </span>
                    </div>
                  </div>
                  <div className="relative z-10 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-6 rounded-md bg-gradient-to-br from-amber-200 via-yellow-400 to-amber-600 shadow-inner" />
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold uppercase tracking-wider bg-white/15 backdrop-blur-sm">
                        {cardMode === 'single_use'
                          ? 'Single-Use'
                          : cardMode === 'merchant_locked'
                          ? 'Merchant Lock'
                          : 'Multi-Use'}
                      </span>
                    </div>
                    <p className="font-mono text-base sm:text-lg tracking-[0.16em] opacity-90 tabular-nums">
                      {network === 'Mastercard' ? '5412 •••• •••• ••••' : '4532 •••• •••• ••••'}
                    </p>
                    <div className="flex items-end justify-between text-[11px]">
                      <div className="min-w-0">
                        <p className="opacity-60 uppercase text-[9px] tracking-wider">Cardholder</p>
                        <p className="font-medium tracking-wide truncate max-w-[155px]">
                          {cardholderPreview}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="opacity-60 uppercase text-[9px] tracking-wider">Valid Thru</p>
                        <p className="font-mono font-medium">3 YRS</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Finish Selector */}
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                    Card Finish
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {CARD_SKINS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSkin(s.id)}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
                          skin === s.id
                            ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-white/25"
                          style={{ background: s.swatch }}
                        />
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Summary Box */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Funding Account</span>
                    <span className="font-medium text-slate-900 dark:text-white text-right">
                      {selectedAccount
                        ? `${selectedAccount.nickname || selectedAccount.type} (•••• ${String(selectedAccount.accountNumber || selectedAccount.id).slice(-4)})`
                        : 'Primary Account'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Available Balance</span>
                    <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      ${Number((selectedAccount as any)?.availableBalance ?? selectedAccount?.balance ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Card Cap</span>
                    <span className="font-medium text-slate-900 dark:text-white">
                      {limitType === 'none'
                        ? 'Account balance limit'
                        : `$${Number(spendingLimit || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} / ${limitType.replace('_', ' ')}`}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Number Validation</span>
                    <span className="font-medium text-slate-900 dark:text-white">CSPRNG · Luhn Verified</span>
                  </div>
                </div>
              </div>

              {/* Right: Configuration Fields */}
              <div className="lg:col-span-7 space-y-4">
                {error && (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Card Nickname
                    </label>
                    <input
                      type="text"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      placeholder="e.g., AWS Subscriptions, Online Travel"
                      maxLength={48}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Network
                    </label>
                    <select
                      value={network}
                      onChange={(e) => setNetwork(e.target.value as 'Visa' | 'Mastercard')}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/20"
                    >
                      <option value="Visa">Visa</option>
                      <option value="Mastercard">Mastercard</option>
                    </select>
                  </div>
                </div>

                {/* Funding Account */}
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Linked Funding Account
                  </label>
                  {accounts.length > 0 ? (
                    <select
                      value={selectedAccountId}
                      onChange={(e) => setSelectedAccountId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/20"
                    >
                      {accounts.map((acc) => {
                        const bal = Number((acc as any).availableBalance ?? acc.balance ?? 0);
                        const last4 = String(acc.accountNumber || acc.id || '0000').slice(-4);
                        return (
                          <option key={acc.id} value={acc.id}>
                            {acc.nickname || acc.type} (•••• {last4}) — ${bal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </option>
                        );
                      })}
                    </select>
                  ) : (
                    <select
                      value={selectedPhysicalCardId}
                      onChange={(e) => setSelectedPhysicalCardId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/20"
                    >
                      <option value="">Primary Checking Account (Auto-Selected)</option>
                      {physicalCards.map((c) => (
                        <option key={c.id} value={c.id}>
                          Linked to {c.network} •••• {c.lastFour}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Card Mode */}
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Usage Mode
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'multi_use', label: 'Multi-Use', desc: 'Recurring & daily' },
                      { id: 'single_use', label: 'Single-Use', desc: 'Auto-freezes after 1' },
                      { id: 'merchant_locked', label: 'Merchant Lock', desc: 'One merchant only' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setCardMode(m.id as any)}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          cardMode === m.id
                            ? 'border-slate-900 dark:border-white bg-slate-900/5 dark:bg-white/10'
                            : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">{m.label}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{m.desc}</p>
                      </button>
                    ))}
                  </div>
                  {cardMode === 'merchant_locked' && (
                    <input
                      type="text"
                      value={lockedToMerchant}
                      onChange={(e) => setLockedToMerchant(e.target.value)}
                      placeholder="Allowed merchant name (e.g., Apple, Netflix, Amazon)"
                      className="mt-2.5 w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/20"
                    />
                  )}
                </div>

                {/* Spending Limit */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Spending Cap Type
                    </label>
                    <select
                      value={limitType}
                      onChange={(e) => setLimitType(e.target.value as any)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/20"
                    >
                      <option value="monthly">Monthly Limit</option>
                      <option value="per_transaction">Per-Transaction Limit</option>
                      <option value="lifetime">Lifetime Total Limit</option>
                      <option value="none">No Card Limit</option>
                    </select>
                  </div>
                  {limitType !== 'none' && (
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Limit Amount (USD)
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="0.01"
                        value={spendingLimit}
                        onChange={(e) => setSpendingLimit(e.target.value)}
                        placeholder="500.00"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/20"
                      />
                    </div>
                  )}
                </div>

                {/* Quick Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setOnlinePurchases((v) => !v)}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                      onlinePurchases
                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <ShoppingBag className="w-3.5 h-3.5" />
                      Online Purchases
                    </span>
                    <span className="font-semibold">{onlinePurchases ? 'ON' : 'OFF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInternationalTransactions((v) => !v)}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                      internationalTransactions
                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Globe className="w-3.5 h-3.5" />
                      International Charges
                    </span>
                    <span className="font-semibold">{internationalTransactions ? 'ON' : 'OFF'}</span>
                  </button>
                </div>

                {/* Blocked Categories */}
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Block Merchant Categories <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_CATEGORIES.map((cat) => {
                      const blocked = blockedCategories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => toggleCategory(cat)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                            blocked
                              ? 'bg-rose-600 text-white border-rose-600'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                          }`}
                        >
                          {blocked ? `Blocked: ${cat}` : cat}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Collapsible Billing Address */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowBilling((v) => !v)}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-500" />
                      Billing Address ({billingCity}, {billingState} {billingCountry})
                    </span>
                    {showBilling ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {showBilling && (
                    <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-white dark:bg-slate-900">
                      <input
                        type="text"
                        value={billingLine1}
                        onChange={(e) => setBillingLine1(e.target.value)}
                        placeholder="Street Address"
                        className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        value={billingCity}
                        onChange={(e) => setBillingCity(e.target.value)}
                        placeholder="City"
                        className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        value={billingState}
                        onChange={(e) => setBillingState(e.target.value)}
                        placeholder="State / Province"
                        className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        value={billingPostal}
                        onChange={(e) => setBillingPostal(e.target.value)}
                        placeholder="ZIP / Postal Code"
                        className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        value={billingCountry}
                        maxLength={2}
                        onChange={(e) => setBillingCountry(e.target.value.toUpperCase())}
                        placeholder="Country (US)"
                        className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs uppercase text-slate-900 dark:text-white"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/90">
              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>PAN & CVC encrypted with AES-256-GCM on our server</span>
              </div>
              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Issuing Card...
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4" />
                      Issue Virtual Card
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
