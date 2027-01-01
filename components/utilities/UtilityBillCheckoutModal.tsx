import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, Loader2, Printer, Receipt, Search, X } from 'lucide-react';
import { Account, NotificationType, Transaction } from '../../types';
import { useCurrency } from '../../contexts/CurrencyContext';
import {
  appendUtilityReceipt,
  getMatchingProviders,
  getUtilityCategory,
  loadUtilityReceipts,
  UTILITY_CATEGORIES,
  UTILITY_COUNTRIES,
  UTILITY_LOCATIONS,
  UTILITY_PROVIDERS,
  UtilityCategoryId,
  UtilityProvider,
  UtilityReceipt,
} from './UtilityCatalog';
import { UtilityBrandLogo, UtilityCardArt } from './UtilityCardArt';

interface UtilityBillCheckoutModalProps {
  isOpen: boolean;
  initialCategory?: UtilityCategoryId;
  initialProviderId?: string;
  initialView?: 'directory' | 'configure' | 'receipts';
  accounts: Account[];
  onClose: () => void;
  onCreateBankTransaction?: (
    transaction: Omit<Transaction, 'id' | 'status' | 'statusTimestamps' | 'type'>
  ) => Promise<Transaction | null>;
  onUpdateAccount?: (id: string, updates: Partial<Account>) => void;
  addNotification?: (type: NotificationType, title: string, message: string) => void;
  onPaid?: (receipt: UtilityReceipt) => void;
  userEmail?: string;
}

const escapeHtml = (value: string) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const UtilityBillCheckoutModal: React.FC<UtilityBillCheckoutModalProps> = ({
  isOpen,
  initialCategory = 'electricity',
  initialProviderId,
  initialView = 'configure',
  accounts,
  onClose,
  onCreateBankTransaction,
  onUpdateAccount,
  addNotification,
  onPaid,
}) => {
  const { formatCurrency } = useCurrency();
  const [view, setView] = useState<'directory' | 'configure' | 'receipts'>(initialView);
  const [categoryId, setCategoryId] = useState<UtilityCategoryId>(initialCategory);
  const [country, setCountry] = useState<string>('United States');
  const [stateRegion, setStateRegion] = useState<string>('Alabama');
  const [city, setCity] = useState<string>('Guntersville');
  const [useCustomProvider, setUseCustomProvider] = useState(false);
  const [selectedProviderId, setSelectedProviderId] = useState<string>('');
  const [customProviderName, setCustomProviderName] = useState('');
  const [meterOrAccount, setMeterOrAccount] = useState('');
  const [amount, setAmount] = useState<string>('');
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [step, setStep] = useState<'configure' | 'review' | 'processing' | 'done'>('configure');
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<UtilityReceipt | null>(null);
  const [receipts, setReceipts] = useState<UtilityReceipt[]>([]);
  const [copiedRef, setCopiedRef] = useState<string | null>(null);

  // Directory filters
  const [searchQuery, setSearchQuery] = useState('');
  const [dirCategory, setDirCategory] = useState<UtilityCategoryId | 'all'>('all');
  const [dirCountry, setDirCountry] = useState<string>('All');

  const category = getUtilityCategory(categoryId);
  const statesForCountry = useMemo(
    () => Object.keys(UTILITY_LOCATIONS[country] || {}),
    [country]
  );
  const citiesForState = useMemo(
    () => UTILITY_LOCATIONS[country]?.[stateRegion] || [],
    [country, stateRegion]
  );
  const providers = useMemo(
    () => getMatchingProviders(categoryId, country, stateRegion, city),
    [categoryId, country, stateRegion, city]
  );

  const activeProviderObject = useMemo<UtilityProvider | undefined>(() => {
    if (useCustomProvider) return undefined;
    return (
      UTILITY_PROVIDERS.find((p) => p.id === selectedProviderId) ||
      providers[0]
    );
  }, [useCustomProvider, selectedProviderId, providers]);

  const filteredDirectory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return UTILITY_PROVIDERS.filter((p) => {
      if (dirCategory !== 'all' && p.category !== dirCategory) return false;
      if (dirCountry !== 'All' && p.country !== dirCountry) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.shortName && p.shortName.toLowerCase().includes(q)) ||
        p.city.toLowerCase().includes(q) ||
        p.state.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    }).sort((a, b) => (a.featuredRank || 999) - (b.featuredRank || 999));
  }, [searchQuery, dirCategory, dirCountry]);

  // Initialize when opened
  useEffect(() => {
    if (!isOpen) return;
    setView(initialView);
    setStep('configure');
    setError('');
    setReceipt(null);
    setReceipts(loadUtilityReceipts());
    setMeterOrAccount('');
    setSearchQuery('');
    setDirCategory('all');
    setDirCountry('All');

    const funded = [...accounts].sort(
      (a, b) => (Number(b.balance) || 0) - (Number(a.balance) || 0)
    )[0];
    setSelectedAccountId(funded?.id || accounts[0]?.id || '');

    if (initialProviderId) {
      const target = UTILITY_PROVIDERS.find((p) => p.id === initialProviderId);
      if (target) {
        setUseCustomProvider(false);
        setCustomProviderName('');
        setCategoryId(target.category);
        setCountry(target.country);
        setStateRegion(target.state);
        setCity(target.city);
        setSelectedProviderId(target.id);
        setAmount(String(target.defaultAmount ?? getUtilityCategory(target.category).defaultAmount));
        return;
      }
    }

    setUseCustomProvider(false);
    setCustomProviderName('');
    setCategoryId(initialCategory);
    setAmount(String(getUtilityCategory(initialCategory).defaultAmount));
  }, [isOpen, initialCategory, initialProviderId, initialView, accounts]);

  // Keep state/city valid when country changes
  useEffect(() => {
    if (!statesForCountry.includes(stateRegion)) {
      const nextState = statesForCountry[0] || '';
      setStateRegion(nextState);
      setCity(UTILITY_LOCATIONS[country]?.[nextState]?.[0] || '');
    }
  }, [country, statesForCountry, stateRegion]);

  useEffect(() => {
    if (!citiesForState.includes(city)) {
      setCity(citiesForState[0] || '');
    }
  }, [citiesForState, city]);

  useEffect(() => {
    if (
      !useCustomProvider &&
      providers.length > 0 &&
      !providers.some((p) => p.id === selectedProviderId)
    ) {
      setSelectedProviderId(providers[0].id);
    }
  }, [providers, selectedProviderId, useCustomProvider]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && step !== 'processing') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, step, onClose]);

  if (!isOpen) return null;

  const activeProviderName = useCustomProvider
    ? customProviderName.trim()
    : activeProviderObject?.name || '';

  const numericAmount = parseFloat(amount) || 0;
  const sourceAccount = accounts.find((a) => a.id === selectedAccountId) || accounts[0];
  const availableBalance = Number(sourceAccount?.balance || 0);
  const remainingBalance = availableBalance - numericAmount;
  const locationText =
    activeProviderObject?.national && !useCustomProvider
      ? 'United States · Nationwide'
      : [city, stateRegion, country].filter(Boolean).join(', ');

  const handleSelectDirectoryProvider = (p: UtilityProvider) => {
    setUseCustomProvider(false);
    setCustomProviderName('');
    setCategoryId(p.category);
    setCountry(p.country);
    setStateRegion(p.state);
    setCity(p.city);
    setSelectedProviderId(p.id);
    setAmount(String(p.defaultAmount ?? getUtilityCategory(p.category).defaultAmount));
    setError('');
    setStep('configure');
    setView('configure');
  };

  const handleStartCustomBiller = () => {
    setUseCustomProvider(true);
    setCustomProviderName(searchQuery.trim());
    setError('');
    setStep('configure');
    setView('configure');
  };

  const handleContinue = () => {
    setError('');
    if (!activeProviderName) {
      setError('Select or enter a utility provider name.');
      return;
    }
    if (meterOrAccount.trim().length < 4) {
      setError('Enter your utility account or meter number.');
      return;
    }
    if (numericAmount <= 0 || !Number.isFinite(numericAmount)) {
      setError('Enter a valid payment amount.');
      return;
    }
    if (!sourceAccount) {
      setError('Select an account to pay from.');
      return;
    }
    if (numericAmount > availableBalance) {
      setError('Insufficient balance in the selected account.');
      return;
    }
    setStep('review');
  };

  const handlePay = async () => {
    if (!sourceAccount) return;
    setError('');
    setStep('processing');

    try {
      const now = new Date();
      const reference = `UTL-${Date.now().toString().slice(-8)}`;
      const description = `Utility Bill · ${activeProviderName} (${city || country}) · #${meterOrAccount.trim()}`;
      const recipientPayload = {
        id: `util_${categoryId}_${Date.now()}`,
        fullName: activeProviderName,
        accountNumber: meterOrAccount.trim(),
        bankName: `${category.name} · ${activeProviderObject?.national ? 'Nationwide' : city || stateRegion || country}`,
        isFavorite: false,
        country: {
          code: 'US',
          name: country,
          currency: 'USD',
          symbol: '$',
        },
        realDetails: {
          accountNumber: meterOrAccount.trim(),
          swiftBic: 'UTILITY',
        },
      };

      let recordedId = `txn_utl_${Date.now()}`;
      if (onCreateBankTransaction) {
        const created = await onCreateBankTransaction({
          accountId: sourceAccount.id,
          sendAmount: numericAmount,
          receiveAmount: numericAmount,
          receiveCurrency: 'USD',
          fee: 0,
          exchangeRate: 1,
          estimatedArrival: now,
          description,
          recipient: recipientPayload,
        });
        if (!created) {
          setError('Payment could not be completed from the selected account.');
          setStep('review');
          return;
        }
        recordedId = created.id;
      } else {
        onUpdateAccount?.(sourceAccount.id, {
          balance: parseFloat((availableBalance - numericAmount).toFixed(2)),
        });
      }

      const nextReceipt: UtilityReceipt = {
        id: recordedId,
        reference,
        category: categoryId,
        categoryName: category.name,
        providerName: activeProviderName,
        country,
        state: stateRegion,
        city,
        meterOrAccount: meterOrAccount.trim(),
        amount: numericAmount,
        accountId: sourceAccount.id,
        accountName: sourceAccount.nickname || sourceAccount.type || 'Account',
        accountMask: sourceAccount.accountNumber?.slice(-4) || '0000',
        paidAt: now.toISOString(),
      };

      const nextList = appendUtilityReceipt(nextReceipt);
      setReceipts(nextList);
      setReceipt(nextReceipt);
      onPaid?.(nextReceipt);

      addNotification?.(
        NotificationType.ACCOUNT,
        `${activeProviderName} bill paid`,
        `${formatCurrency(numericAmount)} paid directly from ${nextReceipt.accountName} (Ref: ${reference}).`
      );

      setStep('done');
    } catch (err: any) {
      setError(err?.message || 'Unable to process utility payment.');
      setStep('review');
    }
  };

  const handleCopyRef = (ref: string) => {
    navigator.clipboard.writeText(ref);
    setCopiedRef(ref);
    window.setTimeout(() => setCopiedRef(null), 1800);
  };

  const handlePrint = (targetReceipt: UtilityReceipt) => {
    const frame = document.createElement('iframe');
    frame.style.position = 'fixed';
    frame.style.width = '0';
    frame.style.height = '0';
    frame.style.border = '0';
    document.body.appendChild(frame);
    const doc = frame.contentWindow?.document;
    if (!doc) return;
    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head><title>${escapeHtml(targetReceipt.providerName)} Bill Receipt</title></head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; max-width: 520px; margin: 40px auto; color: #0f172a; padding: 24px;">
          <p style="font-size: 12px; color: #64748b; margin: 0 0 6px;">First Pacific Bank · Utility Payment Receipt</p>
          <h1 style="font-size: 22px; margin: 0 0 20px;">${escapeHtml(targetReceipt.providerName)}</h1>
          <div style="border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 14px 0; margin-bottom: 20px;">
            <p style="margin: 0 0 4px; font-size: 12px; color: #64748b;">Confirmation reference</p>
            <p style="margin: 0; font-family: monospace; font-size: 18px; font-weight: 700;">${escapeHtml(targetReceipt.reference)}</p>
          </div>
          <p style="font-size: 13px; margin: 6px 0;"><strong>Service:</strong> ${escapeHtml(targetReceipt.categoryName)}</p>
          <p style="font-size: 13px; margin: 6px 0;"><strong>Location:</strong> ${escapeHtml([targetReceipt.city, targetReceipt.state, targetReceipt.country].filter(Boolean).join(', '))}</p>
          <p style="font-size: 13px; margin: 6px 0;"><strong>Account / Meter:</strong> ${escapeHtml(targetReceipt.meterOrAccount)}</p>
          <p style="font-size: 13px; margin: 6px 0;"><strong>Amount paid:</strong> $${targetReceipt.amount.toFixed(2)} USD</p>
          <p style="font-size: 13px; margin: 6px 0;"><strong>Paid from:</strong> ${escapeHtml(targetReceipt.accountName)} (•••• ${escapeHtml(targetReceipt.accountMask)})</p>
          <p style="font-size: 13px; margin: 6px 0;"><strong>Date:</strong> ${escapeHtml(new Date(targetReceipt.paidAt).toLocaleString())}</p>
          <p style="font-size: 12px; color: #475569; margin-top: 24px;">Processed directly through First Pacific Bank with $0 fee.</p>
        </body>
      </html>
    `);
    doc.close();
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    window.setTimeout(() => document.body.removeChild(frame), 1500);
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
          className={`relative z-10 w-full ${
            view === 'directory' ? 'max-w-[660px]' : 'max-w-[500px]'
          } max-h-[92vh] bg-white dark:bg-[#0f141d] border border-slate-200 dark:border-slate-800 rounded-t-2xl sm:rounded-2xl shadow-xl flex flex-col overflow-hidden text-slate-900 dark:text-slate-100 transition-[max-width] duration-200`}
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
                {view === 'directory'
                  ? 'All utility billers'
                  : view === 'receipts'
                    ? 'Payment receipts'
                    : step === 'review'
                      ? 'Review bill payment'
                      : step === 'done'
                        ? 'Bill paid'
                        : 'Pay utility bill'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {view === 'directory'
                  ? `${UTILITY_PROVIDERS.length} verified US & global billers · $0 bank fee`
                  : 'Direct bank settlement · $0 fee'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800/80 p-0.5 text-[11px] font-medium">
                <button
                  type="button"
                  disabled={step === 'processing'}
                  onClick={() => setView('directory')}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    view === 'directory'
                      ? 'bg-white dark:bg-[#0f141d] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Billers
                </button>
                <button
                  type="button"
                  disabled={step === 'processing'}
                  onClick={() => setView('configure')}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    view === 'configure'
                      ? 'bg-white dark:bg-[#0f141d] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Pay
                </button>
                <button
                  type="button"
                  disabled={step === 'processing'}
                  onClick={() => {
                    setReceipts(loadUtilityReceipts());
                    setView('receipts');
                  }}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    view === 'receipts'
                      ? 'bg-white dark:bg-[#0f141d] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  History
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={step === 'processing'}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-40 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="p-6 overflow-y-auto space-y-5 flex-1">
            {view === 'directory' && (
              <div className="space-y-4">
                {/* Search + Country */}
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search AT&T, Verizon, ConEd, Duke, PG&E, city or state..."
                      className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                    />
                  </div>
                  <select
                    value={dirCountry}
                    onChange={(e) => setDirCountry(e.target.value)}
                    className="h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f141d] text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                  >
                    <option value="All">All countries ({UTILITY_COUNTRIES.length})</option>
                    {UTILITY_COUNTRIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                {/* Category Filter Tabs */}
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setDirCategory('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      dirCategory === 'all'
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    All ({UTILITY_PROVIDERS.length})
                  </button>
                  {UTILITY_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setDirCategory(cat.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        dirCategory === cat.id
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                          : 'bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {cat.shortName}
                    </button>
                  ))}
                </div>

                {/* Provider Cards Grid */}
                {filteredDirectory.length === 0 ? (
                  <div className="py-10 text-center space-y-3 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      No exact match in directory
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Pay any local utility company directly from your bank balance.
                    </p>
                    <button
                      type="button"
                      onClick={handleStartCustomBiller}
                      className="h-9 px-4 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-medium cursor-pointer"
                    >
                      Pay "{searchQuery.trim() || 'custom biller'}"
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {filteredDirectory.map((p) => {
                      const cat = getUtilityCategory(p.category);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleSelectDirectoryProvider(p)}
                          className="group flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 bg-white dark:bg-[#0f141d] text-left transition-colors cursor-pointer"
                        >
                          <UtilityBrandLogo provider={p} categoryId={p.category} size="sm" />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                              {p.name}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {cat.shortName} · {p.national ? 'US Nationwide' : `${p.city}, ${p.state}`}
                            </p>
                          </div>
                          <span className="text-xs font-medium text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white shrink-0">
                            Pay
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="pt-2 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    Don’t see your local provider?
                  </span>
                  <button
                    type="button"
                    onClick={handleStartCustomBiller}
                    className="font-medium text-slate-900 dark:text-white underline underline-offset-4 cursor-pointer"
                  >
                    Enter custom biller
                  </button>
                </div>
              </div>
            )}

            {view === 'receipts' && (
              receipts.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <div className="w-10 h-10 mx-auto rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500">
                    <Receipt className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    No bill payments yet
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Paid AT&amp;T, Verizon, power, water, and gas receipts appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {receipts.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {item.providerName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {item.categoryName} · {new Date(item.paidAt).toLocaleDateString()}
                          </p>
                        </div>
                        <span className="text-sm font-mono font-semibold tabular-nums shrink-0">
                          {formatCurrency(item.amount)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                        <span className="font-mono text-slate-500 dark:text-slate-400">
                          {item.reference} · •••• {item.accountMask}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleCopyRef(item.reference)}
                            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                            aria-label="Copy reference"
                          >
                            {copiedRef === item.reference ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrint(item)}
                            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                            aria-label="Print receipt"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {view === 'configure' && (
              <>
                {/* Live realistic biller card preview */}
                <div className="mx-auto w-full max-w-[344px] aspect-[1.68/1] shadow-md rounded-xl">
                  <UtilityCardArt
                    categoryId={categoryId}
                    provider={activeProviderObject}
                    providerLabel={activeProviderName || category.name}
                    locationLabel={locationText}
                    amountLabel={
                      numericAmount > 0
                        ? formatCurrency(numericAmount)
                        : formatCurrency(activeProviderObject?.defaultAmount ?? category.defaultAmount)
                    }
                  />
                </div>

                {step === 'configure' && (
                  <div className="space-y-4">
                    {/* Category Switcher */}
                    <div className="flex gap-1 overflow-x-auto pb-1">
                      {UTILITY_CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            setCategoryId(cat.id);
                            setUseCustomProvider(false);
                            setAmount(String(cat.defaultAmount));
                            setError('');
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            categoryId === cat.id
                              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                              : 'bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {cat.shortName}
                        </button>
                      ))}
                    </div>

                    {/* Country / State / City */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          Country
                        </label>
                        <select
                          value={country}
                          onChange={(e) => setCountry(e.target.value)}
                          className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f141d] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                        >
                          {UTILITY_COUNTRIES.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          State / Region
                        </label>
                        <select
                          value={stateRegion}
                          onChange={(e) => setStateRegion(e.target.value)}
                          className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f141d] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                        >
                          {statesForCountry.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          City
                        </label>
                        <select
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f141d] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                        >
                          {citiesForState.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Provider Selector or Custom Entry */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          Provider
                        </label>
                        <button
                          type="button"
                          onClick={() => setUseCustomProvider((prev) => !prev)}
                          className="text-[11px] font-medium text-slate-600 dark:text-slate-300 underline underline-offset-2 cursor-pointer"
                        >
                          {useCustomProvider ? 'Choose from list' : 'Other provider'}
                        </button>
                      </div>
                      {useCustomProvider ? (
                        <input
                          type="text"
                          value={customProviderName}
                          onChange={(e) => setCustomProviderName(e.target.value)}
                          placeholder="Enter any local utility company name"
                          className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                        />
                      ) : (
                        <select
                          value={selectedProviderId}
                          onChange={(e) => {
                            const nextId = e.target.value;
                            setSelectedProviderId(nextId);
                            const found = UTILITY_PROVIDERS.find((p) => p.id === nextId);
                            if (found?.defaultAmount) setAmount(String(found.defaultAmount));
                          }}
                          className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f141d] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                        >
                          {providers.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} · {p.national ? 'Nationwide' : `${p.city}, ${p.state}`}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    {/* Account / Meter number */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {category.accountLabel}
                      </label>
                      <input
                        type="text"
                        value={meterOrAccount}
                        onChange={(e) => {
                          setMeterOrAccount(e.target.value);
                          setError('');
                        }}
                        placeholder={category.accountPlaceholder}
                        className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                      />
                    </div>

                    {/* Amount */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Amount
                      </label>
                      <div className="grid grid-cols-4 gap-2 mb-2">
                        {category.presets.map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => {
                              setAmount(String(val));
                              setError('');
                            }}
                            className={`py-2 rounded-lg text-xs font-medium tabular-nums border transition-colors cursor-pointer ${
                              numericAmount === val
                                ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-950'
                                : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                            }`}
                          >
                            ${val}
                          </button>
                        ))}
                      </div>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                          $
                        </span>
                        <input
                          type="number"
                          min="1"
                          step="0.01"
                          value={amount}
                          onChange={(e) => {
                            setAmount(e.target.value);
                            setError('');
                          }}
                          placeholder="0.00"
                          className="w-full h-10 pl-7 pr-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm tabular-nums text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                        />
                      </div>
                    </div>

                    {/* Funding Account */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Pay from account
                      </label>
                      <select
                        value={selectedAccountId}
                        onChange={(e) => setSelectedAccountId(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f141d] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                      >
                        {accounts.map((acc) => (
                          <option key={acc.id} value={acc.id}>
                            {acc.nickname || acc.type} · •••• {acc.accountNumber?.slice(-4) || '0000'} ({formatCurrency(acc.balance || 0)})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {step === 'review' && (
                  <div className="space-y-5">
                    <div className="text-center py-2">
                      <p className="text-xs text-slate-500 dark:text-slate-400">Bill payment total</p>
                      <p className="text-3xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white mt-1">
                        {formatCurrency(numericAmount)}
                      </p>
                    </div>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 border-y border-slate-100 dark:border-slate-800 text-sm">
                      <div className="py-2.5 flex justify-between gap-4">
                        <span className="text-slate-500 dark:text-slate-400">Provider</span>
                        <span className="font-medium text-right">{activeProviderName}</span>
                      </div>
                      <div className="py-2.5 flex justify-between gap-4">
                        <span className="text-slate-500 dark:text-slate-400">Coverage</span>
                        <span className="font-medium text-right">{locationText}</span>
                      </div>
                      <div className="py-2.5 flex justify-between gap-4">
                        <span className="text-slate-500 dark:text-slate-400">Account / Meter</span>
                        <span className="font-mono font-medium">{meterOrAccount.trim()}</span>
                      </div>
                      <div className="py-2.5 flex justify-between gap-4">
                        <span className="text-slate-500 dark:text-slate-400">After payment</span>
                        <span className="font-medium tabular-nums">
                          {formatCurrency(Math.max(0, remainingBalance))}
                        </span>
                      </div>
                      <div className="py-2.5 flex justify-between gap-4">
                        <span className="text-slate-500 dark:text-slate-400">Bank fee</span>
                        <span className="font-medium tabular-nums">$0.00</span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      Paid directly from your First Pacific Bank account without visiting the utility company’s website.
                    </p>
                  </div>
                )}

                {step === 'processing' && (
                  <div className="py-10 flex flex-col items-center justify-center gap-3 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-slate-500" />
                    <p className="text-sm font-medium">Submitting bill payment...</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Paying {activeProviderName} from your account balance.
                    </p>
                  </div>
                )}

                {step === 'done' && receipt && (
                  <div className="space-y-4">
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 border-y border-slate-100 dark:border-slate-800 text-sm">
                      <div className="py-2.5 flex justify-between items-center gap-3">
                        <span className="text-slate-500 dark:text-slate-400">Reference</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold tabular-nums">{receipt.reference}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyRef(receipt.reference)}
                            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                            aria-label="Copy reference"
                          >
                            {copiedRef === receipt.reference ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                      <div className="py-2.5 flex justify-between gap-4">
                        <span className="text-slate-500 dark:text-slate-400">Paid</span>
                        <span className="font-medium tabular-nums">
                          {formatCurrency(receipt.amount)} · •••• {receipt.accountMask}
                        </span>
                      </div>
                      <div className="py-2.5 flex justify-between gap-4">
                        <span className="text-slate-500 dark:text-slate-400">Biller</span>
                        <span className="font-medium text-right">{receipt.providerName}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePrint(receipt)}
                      className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium flex items-center justify-center gap-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Print receipt
                    </button>
                  </div>
                )}

                {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
              </>
            )}
          </div>

          {/* Footer */}
          {view === 'configure' && step !== 'processing' && (
            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3">
              {step === 'configure' && (
                <>
                  <button
                    type="button"
                    onClick={() => setView('directory')}
                    className="h-11 px-4 rounded-lg border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                  >
                    All billers
                  </button>
                  <button
                    type="button"
                    onClick={handleContinue}
                    className="flex-1 h-11 px-4 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-sm font-medium hover:opacity-90 transition-opacity tabular-nums cursor-pointer"
                  >
                    Continue · {numericAmount > 0 ? formatCurrency(numericAmount) : '$0.00'}
                  </button>
                </>
              )}
              {step === 'review' && (
                <>
                  <button
                    type="button"
                    onClick={() => setStep('configure')}
                    className="h-11 px-4 rounded-lg border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={handlePay}
                    className="flex-1 h-11 px-4 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-sm font-medium hover:opacity-90 transition-opacity tabular-nums cursor-pointer"
                  >
                    Pay {formatCurrency(numericAmount)}
                  </button>
                </>
              )}
              {step === 'done' && (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full h-11 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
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
