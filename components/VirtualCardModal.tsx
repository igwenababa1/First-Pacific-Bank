import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  X,
  Eye,
  EyeOff,
  Copy,
  Check,
  Lock,
  Unlock,
  RefreshCw,
  Globe,
  ShoppingBag,
  Trash2,
  CreditCard,
  ShieldCheck,
  AlertCircle,
  Loader2,
  CheckCircle2,
  XCircle,
  SlidersHorizontal,
  Receipt,
  MapPin,
  Wifi,
} from 'lucide-react';
import { SpendingCategory, VirtualCard, VirtualCardAuthorization } from '../types';
import { authFetch } from '../services/authSession';

interface VirtualCardModalProps {
  card: VirtualCard;
  onClose: () => void;
  onUpdateControls: (cardId: string, updates: Partial<VirtualCard>) => void;
  onDeleteCard?: (cardId: string) => void;
  onCardSynced?: (card: VirtualCard) => void;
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

const SKIN_GRADIENTS: Record<string, { gradient: string; accent: string; text: string }> = {
  obsidian: {
    gradient: 'linear-gradient(135deg, #0b0e14 0%, #1c2230 55%, #090c12 100%)',
    accent: '#d4af37',
    text: '#f8fafc',
  },
  navy: {
    gradient: 'linear-gradient(135deg, #08182e 0%, #12345d 55%, #091d36 100%)',
    accent: '#c9a24b',
    text: '#f8fafc',
  },
  cobalt: {
    gradient: 'linear-gradient(135deg, #0b2545 0%, #1d4ed8 58%, #0f172a 100%)',
    accent: '#93c5fd',
    text: '#f8fafc',
  },
  platinum: {
    gradient: 'linear-gradient(135deg, #27303f 0%, #4b5563 52%, #1f2937 100%)',
    accent: '#e2e8f0',
    text: '#f8fafc',
  },
  rose_gold: {
    gradient: 'linear-gradient(135deg, #2e181b 0%, #6b3a41 55%, #231115 100%)',
    accent: '#f3d1c6',
    text: '#fff7f5',
  },
};

function formatPanDisplay(pan: string): string {
  const digits = String(pan || '').replace(/\D/g, '');
  if (!digits) return pan;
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

export const VirtualCardModal: React.FC<VirtualCardModalProps> = ({
  card: initialCard,
  onClose,
  onUpdateControls,
  onDeleteCard,
  onCardSynced,
}) => {
  const [card, setCard] = useState<VirtualCard>(initialCard);
  const [activeTab, setActiveTab] = useState<'overview' | 'limits' | 'checkout'>('overview');
  const [isFlipped, setIsFlipped] = useState(false);

  // Reveal state (decrypted transiently in memory)
  const [revealedPan, setRevealedPan] = useState<string | null>(null);
  const [revealedCvc, setRevealedCvc] = useState<string | null>(null);
  const [showPinPrompt, setShowPinPrompt] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [revealLoading, setRevealLoading] = useState(false);

  // Mutation / feedback state
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmTerminate, setConfirmTerminate] = useState(false);

  // Editable Limits & Rules form
  const [nicknameDraft, setNicknameDraft] = useState(card.nickname);
  const [limitTypeDraft, setLimitTypeDraft] = useState<NonNullable<VirtualCard['limitType']>>(
    card.limitType || (card.spendingLimit ? 'monthly' : 'none')
  );
  const [limitAmountDraft, setLimitAmountDraft] = useState(
    card.spendingLimit ? String(card.spendingLimit) : ''
  );
  const [cardModeDraft, setCardModeDraft] = useState<NonNullable<VirtualCard['cardMode']>>(
    card.cardMode || 'multi_use'
  );
  const [merchantLockDraft, setMerchantLockDraft] = useState(card.lockedToMerchant || '');
  const [blockedCatsDraft, setBlockedCatsDraft] = useState<SpendingCategory[]>(
    card.controls?.blockedCategories || []
  );

  // Real Online Checkout form
  const [merchantName, setMerchantName] = useState('');
  const [merchantCountry, setMerchantCountry] = useState(card.billingAddress?.country || 'US');
  const [checkoutAmount, setCheckoutAmount] = useState('');
  const [checkoutCategory, setCheckoutCategory] = useState<SpendingCategory>('Shopping');
  const [verifyCredentials, setVerifyCredentials] = useState(false);
  const [checkoutCvc, setCheckoutCvc] = useState('');
  const [checkoutResult, setCheckoutResult] = useState<{
    ok: boolean;
    message: string;
    ref?: string;
    balanceAfter?: number;
  } | null>(null);

  const skinTheme = SKIN_GRADIENTS[card.skin || 'navy'] || SKIN_GRADIENTS.navy;
  const isFrozen = Boolean(card.controls?.isFrozen ?? card.isFrozen);
  const spendProgress = useMemo(() => {
    if (!card.spendingLimit || card.spendingLimit <= 0) return null;
    const used =
      card.limitType === 'lifetime'
        ? Number(card.spentTotal || 0)
        : card.limitType === 'per_transaction'
        ? 0
        : Number(card.spentThisMonth || 0);
    return {
      used,
      pct: Math.min(100, (used / card.spendingLimit) * 100),
      remaining: Math.max(0, card.spendingLimit - used),
    };
  }, [card]);

  const applyServerCard = (fresh: VirtualCard) => {
    setCard(fresh);
    onCardSynced?.(fresh);
    onUpdateControls(fresh.id, fresh);
  };

  const handleCopy = async (key: string, val: string) => {
    const ok = await copyTextSafe(val);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    }
  };

  const handleReveal = async (pin?: string) => {
    if (revealedPan && !pin) {
      setRevealedPan(null);
      setRevealedCvc(null);
      setShowPinPrompt(false);
      return;
    }
    setRevealLoading(true);
    setBanner(null);
    try {
      const res = await authFetch(`/api/virtual-cards/${encodeURIComponent(card.id)}/reveal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pin ? { pin } : {}),
      });
      const json = await res.json().catch(() => null);
      if (res.status === 403 && json?.requiresPin) {
        setShowPinPrompt(true);
        if (pin) setBanner({ type: 'error', text: json?.error || 'Incorrect 4-digit security PIN.' });
        return;
      }
      if (!res.ok || !json?.success) {
        setBanner({ type: 'error', text: json?.error || 'Unable to reveal card credentials.' });
        return;
      }
      setRevealedPan(json.fullNumber);
      setRevealedCvc(json.cvc);
      setCheckoutCvc(json.cvc);
      setShowPinPrompt(false);
      setPinInput('');
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Network error while revealing card.' });
    } finally {
      setRevealLoading(false);
    }
  };

  const handlePatchCard = async (actionKey: string, patchBody: any, successMsg: string) => {
    setBusyAction(actionKey);
    setBanner(null);
    try {
      const res = await authFetch(`/api/virtual-cards/${encodeURIComponent(card.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patchBody),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success || !json?.card) {
        setBanner({ type: 'error', text: json?.error || 'Failed to save card setting.' });
        return;
      }
      applyServerCard(json.card as VirtualCard);
      setBanner({ type: 'success', text: successMsg });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Network error saving setting.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRotateCvc = async () => {
    setBusyAction('rotate_cvc');
    setBanner(null);
    try {
      const res = await authFetch(`/api/virtual-cards/${encodeURIComponent(card.id)}/rotate-cvc`, {
        method: 'POST',
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setBanner({ type: 'error', text: json?.error || 'Unable to rotate CVC.' });
        return;
      }
      if (json.cvc) {
        setRevealedCvc(json.cvc);
        setCheckoutCvc(json.cvc);
      }
      if (json.card) applyServerCard(json.card as VirtualCard);
      setBanner({
        type: 'success',
        text: `Security code rotated to ${json.cvc}. Previous CVC is now invalid.`,
      });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Network error rotating CVC.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleTerminate = async () => {
    setBusyAction('terminate');
    setBanner(null);
    try {
      const res = await authFetch(`/api/virtual-cards/${encodeURIComponent(card.id)}`, {
        method: 'DELETE',
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setBanner({ type: 'error', text: json?.error || 'Unable to terminate card.' });
        return;
      }
      onDeleteCard?.(card.id);
      onClose();
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Network error terminating card.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    const limitVal =
      limitTypeDraft === 'none'
        ? null
        : limitAmountDraft.trim()
        ? Number(limitAmountDraft)
        : null;
    if (limitTypeDraft !== 'none' && (!limitVal || !Number.isFinite(limitVal) || limitVal <= 0)) {
      setBanner({ type: 'error', text: 'Enter a valid spending cap greater than $0.00.' });
      return;
    }
    if (cardModeDraft === 'merchant_locked' && !merchantLockDraft.trim()) {
      setBanner({ type: 'error', text: 'Enter the merchant name to lock this card to.' });
      return;
    }
    await handlePatchCard(
      'save_rules',
      {
        nickname: nicknameDraft.trim() || card.nickname,
        limitType: limitTypeDraft,
        spendingLimit: limitVal,
        cardMode: cardModeDraft,
        lockedToMerchant: cardModeDraft === 'merchant_locked' ? merchantLockDraft.trim() : null,
        controls: { blockedCategories: blockedCatsDraft },
      },
      'Card limits and merchant rules saved.'
    );
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutResult(null);
    setBanner(null);
    const amt = Number(checkoutAmount);
    if (!merchantName.trim()) {
      setCheckoutResult({ ok: false, message: 'Enter a merchant name.' });
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setCheckoutResult({ ok: false, message: 'Enter a valid charge amount.' });
      return;
    }
    setBusyAction('checkout');
    try {
      const res = await authFetch(`/api/virtual-cards/${encodeURIComponent(card.id)}/authorize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantName: merchantName.trim(),
          merchantCountry: merchantCountry.trim().toUpperCase() || 'US',
          amount: amt,
          category: checkoutCategory,
          ...(verifyCredentials && checkoutCvc.trim() ? { cvc: checkoutCvc.trim() } : {}),
        }),
      });
      const json = await res.json().catch(() => null);
      if (json?.card) applyServerCard(json.card as VirtualCard);
      if (res.ok && json?.success) {
        setCheckoutResult({
          ok: true,
          message: json.autoFrozenSingleUse
            ? `Approved & debited $${amt.toFixed(2)}. Single-use card has been automatically frozen.`
            : `Approved & settled $${amt.toFixed(2)} at ${merchantName.trim()}.`,
          ref: json.authorization?.referenceId,
          balanceAfter: json.balanceAfter,
        });
        setCheckoutAmount('');
      } else {
        setCheckoutResult({
          ok: false,
          message: json?.declineReason || json?.error || 'Charge declined by card controls.',
        });
      }
    } catch (err: any) {
      setCheckoutResult({ ok: false, message: err?.message || 'Network error processing checkout.' });
    } finally {
      setBusyAction(null);
    }
  };

  const recentAuths: VirtualCardAuthorization[] = card.recentAuthorizations || [];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[94vh] flex flex-col">
        {/* Top Bar */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/90 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white truncate">
                {card.nickname}
              </h2>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                  isFrozen
                    ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                }`}
              >
                {isFrozen ? 'Frozen' : 'Active'}
              </span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-medium">
                {card.rail === 'stripe_issuing' ? 'Stripe Issuing Live' : 'FPB Ledger Rail'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {card.network || 'Visa'} •••• {card.lastFour}
              {card.accountLabel ? ` · Funded by ${card.accountLabel} (•••• ${card.accountLast4 || '0000'})` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close card details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 overflow-x-auto">
          {[
            { id: 'overview', label: 'Card & Security', icon: ShieldCheck },
            { id: 'limits', label: 'Limits & Rules', icon: SlidersHorizontal },
            { id: 'checkout', label: 'Pay Online & Activity', icon: Receipt },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id as any);
                  setBanner(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-3 text-xs font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-slate-900 dark:border-white text-slate-900 dark:text-white'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {banner && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2 border ${
                banner.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                  : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
              }`}
            >
              {banner.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{banner.text}</span>
            </div>
          )}

          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: 3D Flip Virtual Card */}
              <div className="lg:col-span-6 space-y-4">
                <div className="w-full" style={{ perspective: '1000px' }}>
                  <motion.div
                    data-keep-dark="true"
                    animate={{ rotateY: isFlipped || isFrozen ? 180 : 0 }}
                    transition={{ type: 'spring', stiffness: 170, damping: 22 }}
                    style={{ transformStyle: 'preserve-3d' }}
                    onClick={() => setIsFlipped((f) => !f)}
                    className="relative w-full aspect-[1.586/1] cursor-pointer"
                  >
                    {/* Front Face */}
                    <div
                      style={{
                        background: skinTheme.gradient,
                        color: skinTheme.text,
                        backfaceVisibility: 'hidden',
                        WebkitBackfaceVisibility: 'hidden',
                      }}
                      className="absolute inset-0 rounded-2xl p-6 flex flex-col justify-between shadow-xl border border-white/15 overflow-hidden"
                    >
                      <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-white/[0.06] pointer-events-none" />
                      <div className="flex items-start justify-between relative z-10">
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.22em] opacity-75 font-medium">
                            First Pacific Bank
                          </p>
                          <p className="text-sm font-semibold mt-0.5 truncate max-w-[200px]">
                            {card.nickname}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Wifi className="w-4 h-4 rotate-90 opacity-75" />
                          <span
                            className="text-xs font-bold uppercase tracking-wider"
                            style={{ color: skinTheme.accent }}
                          >
                            {card.network || 'Visa'}
                          </span>
                        </div>
                      </div>
                      <div className="relative z-10 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="w-10 h-7 rounded-md bg-gradient-to-br from-amber-200 via-yellow-400 to-amber-600 shadow-inner" />
                          <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/15 font-medium">
                            {(card.cardMode || 'multi_use').replace('_', ' ')}
                          </span>
                        </div>
                        <p className="font-mono text-lg sm:text-xl tracking-[0.14em] tabular-nums">
                          {revealedPan ? formatPanDisplay(revealedPan) : card.fullNumber}
                        </p>
                        <div className="flex items-end justify-between text-[11px]">
                          <div>
                            <p className="opacity-60 uppercase text-[9px] tracking-wider">Cardholder</p>
                            <p className="font-medium truncate max-w-[175px]">
                              {card.cardholderName || 'CARDHOLDER'}
                            </p>
                          </div>
                          <div className="flex items-center gap-4">
                            <div>
                              <p className="opacity-60 uppercase text-[9px] tracking-wider">Exp</p>
                              <p className="font-mono tabular-nums">{card.expiryDate}</p>
                            </div>
                            <div>
                              <p className="opacity-60 uppercase text-[9px] tracking-wider">CVC</p>
                              <p className="font-mono tabular-nums">{revealedCvc || '•••'}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Back Face */}
                    <div
                      style={{
                        transform: 'rotateY(180deg)',
                        backfaceVisibility: 'hidden',
                        WebkitBackfaceVisibility: 'hidden',
                        background: isFrozen
                          ? 'linear-gradient(135deg, #3b0a18 0%, #1c1017 60%, #09060a 100%)'
                          : skinTheme.gradient,
                        color: '#f8fafc',
                      }}
                      className="absolute inset-0 rounded-2xl overflow-hidden shadow-xl border border-white/15 flex flex-col justify-between"
                    >
                      <div className="mt-6 h-10 bg-black/75 w-full" />
                      <div className="px-6 flex items-center justify-between gap-4">
                        <div className="flex-1 h-9 bg-white/90 rounded flex items-center justify-end px-3">
                          <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                            {revealedCvc || '•••'}
                          </span>
                        </div>
                        {isFrozen && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-600/90 text-[10px] font-bold uppercase tracking-wider">
                            <Lock className="w-3 h-3" /> Frozen
                          </span>
                        )}
                      </div>
                      <div className="px-6 pb-5 text-[10px] opacity-70 flex items-center justify-between">
                        <span>First Pacific Bank · Virtual Issuing</span>
                        <span>Tap card to flip</span>
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* Reveal / Copy Toolbar */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleReveal()}
                    disabled={revealLoading}
                    className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {revealLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : revealedPan ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                    {revealedPan ? 'Hide Details' : 'Reveal Details'}
                  </button>
                  <button
                    type="button"
                    onClick={handleRotateCvc}
                    disabled={busyAction === 'rotate_cvc'}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${busyAction === 'rotate_cvc' ? 'animate-spin' : ''}`} />
                    Rotate CVC
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsFlipped((f) => !f)}
                    className="inline-flex items-center justify-center px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    {isFlipped ? 'Front' : 'Back'}
                  </button>
                </div>

                {/* Optional PIN Prompt for Reveal */}
                {showPinPrompt && (
                  <div className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-3.5 flex items-center gap-2.5">
                    <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={8}
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder="Enter security PIN"
                      className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => handleReveal(pinInput)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium cursor-pointer"
                    >
                      Verify
                    </button>
                  </div>
                )}

                {/* Copyable Details Grid when Revealed */}
                {revealedPan && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy('pan', revealedPan)}
                      className="flex items-center justify-between px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-xs cursor-pointer hover:border-slate-400"
                    >
                      <span className="font-mono text-slate-900 dark:text-white truncate">{formatPanDisplay(revealedPan)}</span>
                      {copiedKey === 'pan' ? <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> : <Copy className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy('expcvc', `${card.expiryDate} / CVC ${revealedCvc}`)}
                      className="flex items-center justify-between px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-xs cursor-pointer hover:border-slate-400"
                    >
                      <span className="font-mono text-slate-900 dark:text-white">{card.expiryDate} · CVC {revealedCvc}</span>
                      {copiedKey === 'expcvc' ? <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> : <Copy className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                    </button>
                  </div>
                )}
              </div>

              {/* Right: Security Controls & Account Balance */}
              <div className="lg:col-span-6 space-y-4">
                {/* Funding & Usage */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Linked Account Balance</p>
                      <p className="text-xl font-semibold font-mono text-slate-900 dark:text-white tabular-nums">
                        {typeof card.accountBalance === 'number'
                          ? `$${card.accountBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                          : 'Synced on checkout'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Spent This Month</p>
                      <p className="text-base font-semibold font-mono text-slate-900 dark:text-white tabular-nums">
                        ${Number(card.spentThisMonth || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>
                  {spendProgress && (
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                        <span>{card.limitType === 'lifetime' ? 'Lifetime' : 'Monthly'} Cap</span>
                        <span>${spendProgress.remaining.toFixed(2)} remaining of ${Number(card.spendingLimit).toFixed(2)}</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${spendProgress.pct > 85 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                          style={{ width: `${spendProgress.pct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Live Security Toggles */}
                <div className="space-y-2">
                  {[
                    {
                      key: 'freeze',
                      label: isFrozen ? 'Unfreeze Card' : 'Freeze Card',
                      desc: isFrozen
                        ? 'All online charges are currently blocked.'
                        : 'Temporarily pause all charges instantly.',
                      active: isFrozen,
                      icon: isFrozen ? Unlock : Lock,
                      tone: isFrozen ? 'rose' : 'default',
                      onClick: () =>
                        handlePatchCard(
                          'freeze',
                          { isFrozen: !isFrozen, controls: { isFrozen: !isFrozen } },
                          !isFrozen ? 'Card frozen immediately.' : 'Card unfrozen and ready for use.'
                        ),
                    },
                    {
                      key: 'online',
                      label: 'Online / E-Commerce Purchases',
                      desc: card.controls?.onlinePurchases !== false ? 'Allowed at checkout' : 'Blocked at checkout',
                      active: card.controls?.onlinePurchases !== false,
                      icon: ShoppingBag,
                      tone: 'emerald',
                      onClick: () =>
                        handlePatchCard(
                          'online',
                          { controls: { onlinePurchases: card.controls?.onlinePurchases === false } },
                          card.controls?.onlinePurchases === false
                            ? 'Online purchases enabled.'
                            : 'Online purchases disabled.'
                        ),
                    },
                    {
                      key: 'intl',
                      label: 'International Transactions',
                      desc:
                        card.controls?.internationalTransactions !== false
                          ? 'Allowed outside billing country'
                          : 'Restricted to domestic merchants',
                      active: card.controls?.internationalTransactions !== false,
                      icon: Globe,
                      tone: 'emerald',
                      onClick: () =>
                        handlePatchCard(
                          'intl',
                          { controls: { internationalTransactions: card.controls?.internationalTransactions === false } },
                          card.controls?.internationalTransactions === false
                            ? 'International charges enabled.'
                            : 'International charges blocked.'
                        ),
                    },
                  ].map((ctrl) => {
                    const Icon = ctrl.icon;
                    return (
                      <button
                        key={ctrl.key}
                        type="button"
                        disabled={busyAction === ctrl.key}
                        onClick={ctrl.onClick}
                        className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-left cursor-pointer disabled:opacity-60"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`p-2 rounded-lg shrink-0 ${
                              ctrl.key === 'freeze' && isFrozen
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 dark:text-white">{ctrl.label}</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{ctrl.desc}</p>
                          </div>
                        </div>
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                            ctrl.key === 'freeze'
                              ? isFrozen
                                ? 'bg-rose-600 text-white'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                              : ctrl.active
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {ctrl.key === 'freeze' ? (isFrozen ? 'Frozen' : 'Active') : ctrl.active ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Billing Address */}
                {card.billingAddress && (
                  <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <div className="text-xs min-w-0">
                        <p className="font-medium text-slate-700 dark:text-slate-200">Billing Address</p>
                        <p className="text-slate-500 dark:text-slate-400 truncate">
                          {card.billingAddress.line1}, {card.billingAddress.city}, {card.billingAddress.state} {card.billingAddress.postalCode} · {card.billingAddress.country}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          'billing',
                          `${card.billingAddress!.line1}, ${card.billingAddress!.city}, ${card.billingAddress!.state} ${card.billingAddress!.postalCode}, ${card.billingAddress!.country}`
                        )
                      }
                      className="p-2 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"
                      aria-label="Copy billing address"
                    >
                      {copiedKey === 'billing' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                )}

                {/* Terminate Card */}
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                  {confirmTerminate ? (
                    <div className="flex items-center justify-between gap-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5">
                      <span className="text-xs text-rose-800 dark:text-rose-200 font-medium">
                        Permanently cancel •••• {card.lastFour}?
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmTerminate(false)}
                          className="px-2.5 py-1 rounded-lg text-xs text-slate-600 dark:text-slate-300 hover:bg-white/60 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleTerminate}
                          disabled={busyAction === 'terminate'}
                          className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium cursor-pointer disabled:opacity-60"
                        >
                          {busyAction === 'terminate' ? 'Canceling...' : 'Confirm Cancel'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmTerminate(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Terminate Card Permanently
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'limits' && (
            <form onSubmit={handleSaveRules} className="space-y-5 max-w-2xl">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Card Nickname
                </label>
                <input
                  type="text"
                  value={nicknameDraft}
                  onChange={(e) => setNicknameDraft(e.target.value)}
                  maxLength={48}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Spending Cap Type
                  </label>
                  <select
                    value={limitTypeDraft}
                    onChange={(e) => setLimitTypeDraft(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="monthly">Monthly Limit</option>
                    <option value="per_transaction">Per-Transaction Limit</option>
                    <option value="lifetime">Lifetime Cap</option>
                    <option value="none">No Card Limit</option>
                  </select>
                </div>
                {limitTypeDraft !== 'none' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Limit Amount (USD)
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      value={limitAmountDraft}
                      onChange={(e) => setLimitAmountDraft(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Card Mode
                  </label>
                  <select
                    value={cardModeDraft}
                    onChange={(e) => setCardModeDraft(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="multi_use">Multi-Use</option>
                    <option value="single_use">Single-Use (Auto-Freezes)</option>
                    <option value="merchant_locked">Merchant-Locked</option>
                  </select>
                </div>
                {cardModeDraft === 'merchant_locked' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Allowed Merchant
                    </label>
                    <input
                      type="text"
                      value={merchantLockDraft}
                      onChange={(e) => setMerchantLockDraft(e.target.value)}
                      placeholder="e.g., Apple, Netflix"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Blocked Merchant Categories
                </label>
                <div className="flex flex-wrap gap-2">
                  {ALL_CATEGORIES.map((cat) => {
                    const blocked = blockedCatsDraft.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() =>
                          setBlockedCatsDraft((prev) =>
                            prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
                          )
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          blocked
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {blocked ? `Blocked: ${cat}` : cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={busyAction === 'save_rules'}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium cursor-pointer disabled:opacity-60"
              >
                {busyAction === 'save_rules' && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Rules
              </button>
            </form>
          )}

          {activeTab === 'checkout' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Real In-App Ledger Checkout */}
              <form
                onSubmit={handleCheckoutSubmit}
                className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3.5"
              >
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                    <CreditCard className="w-4 h-4" />
                    Pay Online with This Card
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Posts a real double-entry debit against your linked bank balance and enforces every card rule live.
                  </p>
                </div>

                <input
                  type="text"
                  value={merchantName}
                  onChange={(e) => setMerchantName(e.target.value)}
                  placeholder="Merchant name (e.g., Apple Store)"
                  required
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={checkoutAmount}
                    onChange={(e) => setCheckoutAmount(e.target.value)}
                    placeholder="Amount ($)"
                    required
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    maxLength={2}
                    value={merchantCountry}
                    onChange={(e) => setMerchantCountry(e.target.value.toUpperCase())}
                    placeholder="Country (US)"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs uppercase text-slate-900 dark:text-white"
                  />
                </div>

                <select
                  value={checkoutCategory}
                  onChange={(e) => setCheckoutCategory(e.target.value as SpendingCategory)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                >
                  {ALL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={verifyCredentials}
                    onChange={(e) => setVerifyCredentials(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Require CVC verification
                </label>

                {verifyCredentials && (
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={checkoutCvc}
                    onChange={(e) => setCheckoutCvc(e.target.value.replace(/\D/g, ''))}
                    placeholder="3-digit CVC"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white"
                  />
                )}

                {checkoutResult && (
                  <div
                    className={`rounded-lg px-3 py-2 text-xs flex items-start gap-2 border ${
                      checkoutResult.ok
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                        : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {checkoutResult.ok ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-medium">{checkoutResult.message}</p>
                      {checkoutResult.ref && (
                        <p className="text-[10px] opacity-80 font-mono mt-0.5">
                          Ref: {checkoutResult.ref}
                          {typeof checkoutResult.balanceAfter === 'number'
                            ? ` · New Balance: $${checkoutResult.balanceAfter.toFixed(2)}`
                            : ''}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busyAction === 'checkout'}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer disabled:opacity-60"
                >
                  {busyAction === 'checkout' ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Authorizing...
                    </>
                  ) : (
                    'Authorize Payment'
                  )}
                </button>
              </form>

              {/* Recent Authorizations */}
              <div className="lg:col-span-7 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Recent Authorizations ({recentAuths.length})
                </h3>
                {recentAuths.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    No online authorizations recorded for this card yet.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                    {recentAuths.map((auth) => (
                      <div
                        key={auth.id}
                        className="flex items-start justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                              {auth.merchantName}
                            </p>
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                                auth.status === 'COMPLETED'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                              }`}
                            >
                              {auth.status}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {auth.category} · {auth.merchantCountry || 'US'} ·{' '}
                            {new Date(auth.createdAt).toLocaleString()}
                          </p>
                          {auth.declineReason && (
                            <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5">
                              {auth.declineReason}
                            </p>
                          )}
                          {auth.referenceId && (
                            <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                              Ref {auth.referenceId}
                            </p>
                          )}
                        </div>
                        <p className="text-xs font-mono font-semibold text-slate-900 dark:text-white shrink-0 tabular-nums">
                          ${Number(auth.amount || 0).toFixed(2)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
