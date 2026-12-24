import React, { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Search } from 'lucide-react';
import { Account, NotificationType, Transaction } from '../types';
import { useCurrency } from '../contexts/CurrencyContext';
import {
  GIFT_CARD_CATALOG,
  GiftCardCategory,
  GiftCardDefinition,
  loadPurchasedGiftCards,
  PurchasedGiftCard,
} from './giftCards/GiftCardCatalog';
import { AuthenticGiftCard } from './giftCards/AuthenticGiftCard';
import { GiftCardCheckoutModal } from './giftCards/GiftCardCheckoutModal';

interface DigitalStoreProps {
  accounts: Account[];
  onUpdateAccount: (id: string, updates: Partial<Account>) => void;
  onAddTransaction: (transaction: Transaction) => void;
  addNotification: (type: NotificationType, title: string, message: string) => void;
  userEmail?: string;
  userName?: string;
}

type StoreTab = GiftCardCategory | 'vault';

const STORE_TABS: { id: StoreTab; label: string }[] = [
  { id: 'featured', label: 'Featured' },
  { id: 'all', label: 'All cards' },
  { id: 'gaming', label: 'Gaming' },
  { id: 'retail', label: 'Retail' },
  { id: 'prepaid', label: 'Visa prepaid' },
  { id: 'entertainment', label: 'Entertainment' },
  { id: 'vault', label: 'My cards' },
];

export const DigitalStore: React.FC<DigitalStoreProps> = ({
  accounts,
  onUpdateAccount,
  onAddTransaction,
  addNotification,
  userEmail,
  userName,
}) => {
  const { formatCurrency } = useCurrency();
  const [activeTab, setActiveTab] = useState<StoreTab>('featured');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCard, setSelectedCard] = useState<GiftCardDefinition | null>(null);
  const [purchasedCards, setPurchasedCards] = useState<PurchasedGiftCard[]>(() =>
    loadPurchasedGiftCards()
  );
  const [flippedVaultId, setFlippedVaultId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visibleCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GIFT_CARD_CATALOG.filter((card) => {
      const matchesTab =
        activeTab === 'all' ||
        (activeTab === 'featured' ? card.featured : card.category === activeTab);
      if (!matchesTab) return false;
      if (!q) return true;
      return (
        card.name.toLowerCase().includes(q) ||
        card.brand.toLowerCase().includes(q) ||
        card.subtitle.toLowerCase().includes(q)
      );
    });
  }, [activeTab, searchQuery]);

  const primaryBalance = accounts.reduce((sum, a) => sum + (Number(a.balance) || 0), 0);

  const handleCopy = (record: PurchasedGiftCard) => {
    navigator.clipboard.writeText(record.code);
    setCopiedId(record.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 space-y-8 text-slate-900 dark:text-slate-100">
      {/* Header */}
      <header className="pt-2 pb-6 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Payments · Gift cards
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Gift Cards
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xl">
            Purchase digital gift cards directly from your First Pacific Bank account with zero bank fee. Codes redeem on each brand’s official website.
          </p>
        </div>

        <div className="text-left sm:text-right shrink-0">
          <p className="text-xs text-slate-500 dark:text-slate-400">Available balance</p>
          <p className="text-xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {formatCurrency(primaryBalance)}
          </p>
        </div>
      </header>

      {/* Toolbar: Category Tabs + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {STORE_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const count = tab.id === 'vault' ? purchasedCards.length : undefined;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`whitespace-nowrap shrink-0 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                {tab.label}
                {typeof count === 'number' && count > 0 ? ` (${count})` : ''}
              </button>
            );
          })}
        </div>

        {activeTab !== 'vault' && (
          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search brands"
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f141d] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-slate-500"
            />
          </div>
        )}
      </div>

      {/* Storefront Grid */}
      {activeTab !== 'vault' ? (
        visibleCards.length === 0 ? (
          <div className="py-16 text-center border border-slate-200 dark:border-slate-800 rounded-2xl">
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              No matching gift cards
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Try clearing your search or choosing another category.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
            {visibleCards.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => setSelectedCard(card)}
                className="group text-left flex flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 rounded-xl"
              >
                <div className="w-full rounded-xl shadow-sm group-hover:shadow-md transition-shadow">
                  <AuthenticGiftCard
                    card={card}
                    amount={card.displayDenomination}
                    variant="store"
                    showHangSlot={activeTab === 'featured'}
                  />
                </div>
                <div className="pt-3 flex items-baseline justify-between gap-2">
                  <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                    {card.brand}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                    ${card.minAmount}–${card.maxAmount}
                  </p>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {card.officialSiteLabel}
                </p>
              </button>
            ))}
          </div>
        )
      ) : purchasedCards.length === 0 ? (
        <div className="py-16 text-center border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            No gift cards purchased yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Any gift card you buy from your bank account will appear here with its redemption code.
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('featured')}
            className="h-9 px-4 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-medium hover:opacity-90 transition-opacity"
          >
            Browse gift cards
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {purchasedCards.map((record) => {
            const def =
              GIFT_CARD_CATALOG.find((c) => c.id === record.cardId) || GIFT_CARD_CATALOG[0];
            const isFlipped = flippedVaultId === record.id;
            return (
              <div
                key={record.id}
                className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-white dark:bg-[#0f141d] space-y-4"
              >
                <AuthenticGiftCard
                  card={def}
                  amount={record.amount}
                  variant="vault"
                  appleVariant={record.appleVariant}
                  isFlipped={isFlipped}
                  onFlip={() => setFlippedVaultId(isFlipped ? null : record.id)}
                  isPurchased={true}
                  revealedCode={record.code}
                  serialNumber={record.serialNumber}
                />
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Code</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(record)}
                      className="inline-flex items-center gap-1.5 font-mono font-medium text-slate-900 dark:text-white hover:underline"
                    >
                      <span>{record.code}</span>
                      {copiedId === record.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
                    <span>{new Date(record.purchasedAt).toLocaleDateString()}</span>
                    <a
                      href={record.officialRedeemUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 hover:underline"
                    >
                      Redeem
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Checkout Drawer / Modal */}
      <GiftCardCheckoutModal
        card={selectedCard}
        accounts={accounts}
        onClose={() => setSelectedCard(null)}
        onUpdateAccount={onUpdateAccount}
        onAddTransaction={onAddTransaction}
        addNotification={addNotification}
        onPurchased={(record) => {
          setPurchasedCards((prev) => [record, ...prev.filter((p) => p.id !== record.id)]);
        }}
        userEmail={userEmail}
        userName={userName}
      />
    </div>
  );
};
