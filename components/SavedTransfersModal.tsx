import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SavedTransferTemplate, Account, Recipient } from '../types';
import { db } from '../services/database';
import {
  BookmarkIcon,
  XIcon,
  SearchIcon,
  PlusIcon,
  TrashIcon,
  PencilIcon,
  CopyIcon,
  StarIcon,
  SendIcon,
  BankIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
  GlobeAmericasIcon,
  ClockIcon,
  ChevronDownIcon,
  ArrowsRightLeftIcon,
  SparklesIcon,
  FunnelIcon,
} from './Icons';

interface SavedTransfersModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: Account[];
  recipients?: Recipient[];
  onSelectTemplate: (template: SavedTransferTemplate) => void;
  userEmail?: string;
}

const CATEGORIES = [
  'All',
  'Housing & Rent',
  'Payroll & Salary',
  'Vendors & Business',
  'Utilities & Bills',
  'Family & Friends',
  'Investments & Crypto',
  'General',
];

const COLOR_TAGS = [
  { id: 'emerald', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-500', dot: 'bg-emerald-500' },
  { id: 'sky', bg: 'bg-sky-500/10', border: 'border-sky-500/30', text: 'text-sky-500', dot: 'bg-sky-500' },
  { id: 'indigo', bg: 'bg-indigo-500/10', border: 'border-indigo-500/30', text: 'text-indigo-500', dot: 'bg-indigo-500' },
  { id: 'amber', bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-500', dot: 'bg-amber-500' },
  { id: 'purple', bg: 'bg-purple-500/10', border: 'border-purple-500/30', text: 'text-purple-500', dot: 'bg-purple-500' },
  { id: 'rose', bg: 'bg-rose-500/10', border: 'border-rose-500/30', text: 'text-rose-500', dot: 'bg-rose-500' },
];

export const SavedTransfersModal: React.FC<SavedTransfersModalProps> = ({
  isOpen,
  onClose,
  accounts,
  recipients = [],
  onSelectTemplate,
  userEmail,
}) => {
  const [templates, setTemplates] = useState<SavedTransferTemplate[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<SavedTransferTemplate | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Form State for Create / Edit
  const [formName, setFormName] = useState('');
  const [formRecipientName, setFormRecipientName] = useState('');
  const [formBankName, setFormBankName] = useState('');
  const [formAccountNumber, setFormAccountNumber] = useState('');
  const [formRoutingNumber, setFormRoutingNumber] = useState('');
  const [formSwiftBic, setFormSwiftBic] = useState('');
  const [formIban, setFormIban] = useState('');
  const [formAmount, setFormAmount] = useState<string>('');
  const [formCurrency, setFormCurrency] = useState('USD');
  const [formFromAccountId, setFormFromAccountId] = useState('');
  const [formCategory, setFormCategory] = useState('General');
  const [formTransferRail, setFormTransferRail] = useState<'ach' | 'wire' | 'rtp' | 'swift' | 'internal' | 'card'>('ach');
  const [formMemo, setFormMemo] = useState('');
  const [formPurpose, setFormPurpose] = useState('');
  const [formColorTag, setFormColorTag] = useState('emerald');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const loadTemplates = async () => {
    try {
      const list = await db.getSavedTemplates(userEmail);
      setTemplates(list);
    } catch (e) {
      console.warn('Failed to load saved templates', e);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadTemplates();
    }
  }, [isOpen, userEmail]);

  useEffect(() => {
    const handleDbUpdate = (e: any) => {
      if (e.detail && Array.isArray(e.detail)) {
        setTemplates(e.detail);
      }
    };
    window.addEventListener('db_saved_templates_updated', handleDbUpdate);
    return () => window.removeEventListener('db_saved_templates_updated', handleDbUpdate);
  }, []);

  const showToast = (msg: string) => {
    setFeedbackMessage(msg);
    setTimeout(() => setFeedbackMessage(null), 3000);
  };

  const handleOpenCreate = () => {
    setIsCreatingNew(true);
    setEditingTemplate(null);
    setFormName('');
    setFormRecipientName('');
    setFormBankName('');
    setFormAccountNumber('');
    setFormRoutingNumber('');
    setFormSwiftBic('');
    setFormIban('');
    setFormAmount('');
    setFormCurrency('USD');
    setFormFromAccountId(accounts[0]?.id || '');
    setFormCategory('General');
    setFormTransferRail('ach');
    setFormMemo('');
    setFormPurpose('');
    setFormColorTag('emerald');
  };

  const handleOpenEdit = (t: SavedTransferTemplate) => {
    setEditingTemplate(t);
    setIsCreatingNew(false);
    setFormName(t.name);
    setFormRecipientName(t.recipientName);
    setFormBankName(t.bankName || '');
    setFormAccountNumber(t.accountNumber || '');
    setFormRoutingNumber(t.routingNumber || '');
    setFormSwiftBic(t.swiftBic || '');
    setFormIban(t.iban || '');
    setFormAmount(t.amount ? t.amount.toString() : '');
    setFormCurrency(t.currency || 'USD');
    setFormFromAccountId(t.fromAccountId || accounts[0]?.id || '');
    setFormCategory(t.category || 'General');
    setFormTransferRail((t.transferRail as any) || 'ach');
    setFormMemo(t.memo || '');
    setFormPurpose(t.transferPurpose || '');
    setFormColorTag(t.colorTag || 'emerald');
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formRecipientName.trim()) {
      showToast('Please provide a Template Name and Recipient Name');
      return;
    }

    const amt = parseFloat(formAmount);
    const parsedAmount = !isNaN(amt) && amt > 0 ? amt : undefined;

    if (editingTemplate) {
      const updated = await db.updateSavedTemplate(editingTemplate.id, {
        name: formName.trim(),
        recipientName: formRecipientName.trim(),
        bankName: formBankName.trim(),
        accountNumber: formAccountNumber.trim(),
        routingNumber: formRoutingNumber.trim(),
        swiftBic: formSwiftBic.trim(),
        iban: formIban.trim(),
        amount: parsedAmount,
        currency: formCurrency,
        fromAccountId: formFromAccountId,
        category: formCategory,
        transferRail: formTransferRail,
        memo: formMemo.trim(),
        transferPurpose: formPurpose.trim(),
        colorTag: formColorTag,
      });
      if (updated) {
        showToast('Template updated successfully');
      }
    } else {
      await db.saveSavedTemplate({
        id: `tmpl_${Date.now()}`,
        name: formName.trim(),
        recipientName: formRecipientName.trim(),
        bankName: formBankName.trim(),
        accountNumber: formAccountNumber.trim(),
        routingNumber: formRoutingNumber.trim(),
        swiftBic: formSwiftBic.trim(),
        iban: formIban.trim(),
        amount: parsedAmount,
        currency: formCurrency,
        fromAccountId: formFromAccountId,
        category: formCategory,
        transferRail: formTransferRail,
        memo: formMemo.trim(),
        transferPurpose: formPurpose.trim(),
        colorTag: formColorTag,
        isFavorite: false,
        usageCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      showToast('New template created successfully');
    }

    setIsCreatingNew(false);
    setEditingTemplate(null);
    loadTemplates();
  };

  const handleToggleFavorite = async (e: React.MouseEvent, t: SavedTransferTemplate) => {
    e.stopPropagation();
    const newFav = !t.isFavorite;
    await db.updateSavedTemplate(t.id, { isFavorite: newFav });
    setTemplates(prev =>
      prev.map(item => (item.id === t.id ? { ...item, isFavorite: newFav } : item))
    );
  };

  const handleDuplicate = async (e: React.MouseEvent, t: SavedTransferTemplate) => {
    e.stopPropagation();
    const duplicated: SavedTransferTemplate = {
      ...t,
      id: `tmpl_${Date.now()}`,
      name: `${t.name} (Copy)`,
      usageCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastUsedAt: undefined,
    };
    await db.saveSavedTemplate(duplicated);
    loadTemplates();
    showToast(`Duplicated "${t.name}"`);
  };

  const handleDelete = async (e: React.MouseEvent, id: string, _name: string) => {
    e.stopPropagation();
    if (pendingDeleteId !== id) {
      setPendingDeleteId(id);
      setTimeout(() => setPendingDeleteId(prev => (prev === id ? null : prev)), 4000);
      return;
    }
    setPendingDeleteId(null);
    await db.deleteSavedTemplate(id);
    setTemplates(prev => prev.filter(t => t.id !== id));
    showToast('Template deleted');
  };

  const handleSelectToUse = async (t: SavedTransferTemplate) => {
    await db.recordSavedTemplateUsage(t.id);
    onSelectTemplate(t);
    onClose();
  };

  const filteredTemplates = useMemo(() => {
    return templates.filter(t => {
      if (onlyFavorites && !t.isFavorite) return false;
      if (selectedCategory !== 'All' && t.category !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = t.name.toLowerCase().includes(q);
        const matchesRecipient = t.recipientName.toLowerCase().includes(q);
        const matchesBank = t.bankName?.toLowerCase().includes(q);
        const matchesMemo = t.memo?.toLowerCase().includes(q);
        const matchesAcc = t.accountNumber?.toLowerCase().includes(q);
        return matchesName || matchesRecipient || matchesBank || matchesMemo || matchesAcc;
      }
      return true;
    });
  }, [templates, searchQuery, selectedCategory, onlyFavorites]);

  if (!isOpen) return null;

  return (
    <div
      id="saved-transfers-modal-backdrop"
      className="fixed inset-0 z-[200] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 animate-fade-in"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 16 }}
        transition={{ duration: 0.2 }}
        className="bg-white dark:bg-[#0d1424] border border-slate-200 dark:border-white/10 rounded-[2rem] w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-slate-900 dark:text-white"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 sm:p-8 border-b border-slate-100 dark:border-white/10 flex items-center justify-between gap-4 bg-slate-50/50 dark:bg-white/[0.02]">
          <div className="flex items-center gap-3.5">
            <div className="p-3 bg-primary/10 rounded-2xl border border-primary/20 text-primary">
              <BookmarkIcon className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl sm:text-2xl font-black tracking-tight uppercase">Saved Transfers & Templates</h3>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-black bg-primary/10 text-primary border border-primary/20">
                  {templates.length}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
                One-click checkout presets for recurring business, payroll, and inter-bank transfers.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!isCreatingNew && !editingTemplate && (
              <button
                id="btn-create-saved-template"
                onClick={handleOpenCreate}
                className="flex items-center gap-2 px-4 py-2.5 bg-primary hover:bg-primary/90 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-sm"
              >
                <PlusIcon className="w-4 h-4" />
                <span className="hidden sm:inline">New Template</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2.5 hover:bg-slate-100 dark:hover:bg-white/10 rounded-xl transition-colors text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              <XIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Feedback Toast */}
        {feedbackMessage && (
          <div className="px-6 py-2.5 bg-emerald-500/10 border-b border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-2 animate-fade-in">
            <CheckCircleIcon className="w-4 h-4" />
            <span>{feedbackMessage}</span>
          </div>
        )}

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
          {isCreatingNew || editingTemplate ? (
            /* Create / Edit Form */
            <form onSubmit={handleSaveForm} className="space-y-6 animate-fade-in">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-white/10">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black uppercase tracking-widest text-primary">
                    {editingTemplate ? 'Edit Transfer Template' : 'Create New Transfer Template'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsCreatingNew(false);
                    setEditingTemplate(null);
                  }}
                  className="text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white underline"
                >
                  Cancel
                </button>
              </div>

              {/* Template Name & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5">
                    Template Display Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    placeholder="e.g. Monthly Penthouse Lease, Weekly Contractor Retainer"
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 text-sm font-semibold focus:border-primary outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5">
                    Category
                  </label>
                  <select
                    value={formCategory}
                    onChange={e => setFormCategory(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 text-sm font-semibold focus:border-primary outline-none"
                  >
                    {CATEGORIES.filter(c => c !== 'All').map(cat => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Recipient Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5">
                    Recipient Full Name / Business *
                  </label>
                  <input
                    type="text"
                    required
                    value={formRecipientName}
                    onChange={e => setFormRecipientName(e.target.value)}
                    placeholder="e.g. Acme Corp, Jane Doe"
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 text-sm font-semibold focus:border-primary outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5">
                    Receiving Institution / Bank Name
                  </label>
                  <input
                    type="text"
                    value={formBankName}
                    onChange={e => setFormBankName(e.target.value)}
                    placeholder="e.g. JPMorgan Chase, Barclays Bank"
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 text-sm font-semibold focus:border-primary outline-none"
                  />
                </div>
              </div>

              {/* Routing & Account Numbers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5">
                    Account / IBAN Number
                  </label>
                  <input
                    type="text"
                    value={formAccountNumber}
                    onChange={e => setFormAccountNumber(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 text-sm font-mono focus:border-primary outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5">
                    Routing Number (ABA)
                  </label>
                  <input
                    type="text"
                    value={formRoutingNumber}
                    onChange={e => setFormRoutingNumber(e.target.value)}
                    placeholder="e.g. 021000021"
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 text-sm font-mono focus:border-primary outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5">
                    SWIFT / BIC Code
                  </label>
                  <input
                    type="text"
                    value={formSwiftBic}
                    onChange={e => setFormSwiftBic(e.target.value.toUpperCase())}
                    placeholder="e.g. CHASUS33"
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 text-sm font-mono uppercase focus:border-primary outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5">
                    Transfer Rail
                  </label>
                  <select
                    value={formTransferRail}
                    onChange={e => setFormTransferRail(e.target.value as any)}
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 text-sm font-semibold focus:border-primary outline-none"
                  >
                    <option value="ach">ACH Standard (1-2 Days)</option>
                    <option value="rtp">RTP Instant (Real-Time)</option>
                    <option value="wire">Domestic Fedwire</option>
                    <option value="swift">International SWIFT Wire</option>
                    <option value="internal">Internal Ledger Sweep</option>
                  </select>
                </div>
              </div>

              {/* Default Amount & Source Account */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5">
                    Default Amount (Optional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formAmount}
                    onChange={e => setFormAmount(e.target.value)}
                    placeholder="0.00 (or leave flexible)"
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 text-sm font-mono focus:border-primary outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5">
                    Currency
                  </label>
                  <select
                    value={formCurrency}
                    onChange={e => setFormCurrency(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 text-sm font-semibold focus:border-primary outline-none"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="CHF">CHF (CHF)</option>
                    <option value="CAD">CAD ($)</option>
                    <option value="AUD">AUD ($)</option>
                    <option value="SGD">SGD ($)</option>
                    <option value="JPY">JPY (¥)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5">
                    Preferred Funding Account
                  </label>
                  <select
                    value={formFromAccountId}
                    onChange={e => setFormFromAccountId(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 text-sm font-semibold focus:border-primary outline-none"
                  >
                    <option value="">Auto / First Available</option>
                    {accounts.map(acc => (
                      <option key={acc.id} value={acc.id}>
                        {acc.nickname || acc.type} (***{acc.accountNumber.slice(-4)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Memo & Purpose */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5">
                    Default Transaction Memo / Note
                  </label>
                  <input
                    type="text"
                    value={formMemo}
                    onChange={e => setFormMemo(e.target.value)}
                    placeholder="e.g. Invoice #2026-09A, Executive Suite Rent"
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 text-sm font-medium focus:border-primary outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5">
                    Compliance Purpose
                  </label>
                  <input
                    type="text"
                    value={formPurpose}
                    onChange={e => setFormPurpose(e.target.value)}
                    placeholder="e.g. Commercial Lease, Consulting Services"
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 text-sm font-medium focus:border-primary outline-none"
                  />
                </div>
              </div>

              {/* Visual Color Tag */}
              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-2">
                  Template Color Accent
                </label>
                <div className="flex items-center gap-3">
                  {COLOR_TAGS.map(c => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setFormColorTag(c.id)}
                      className={`w-7 h-7 rounded-full ${c.dot} transition-transform ${
                        formColorTag === c.id ? 'ring-4 ring-primary ring-offset-2 ring-offset-white dark:ring-offset-slate-900 scale-110' : 'opacity-60 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreatingNew(false);
                    setEditingTemplate(null);
                  }}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-primary hover:bg-primary/90 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-md"
                >
                  {editingTemplate ? 'Save Changes' : 'Create Template'}
                </button>
              </div>
            </form>
          ) : (
            /* Templates List View */
            <div className="space-y-6">
              {/* Search & Filter Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative flex-1">
                  <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search templates by title, recipient, bank, memo..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 text-xs font-medium focus:border-primary outline-none"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <XIcon className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Favorites Only Toggle */}
                <button
                  onClick={() => setOnlyFavorites(!onlyFavorites)}
                  className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-colors ${
                    onlyFavorites
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-500'
                      : 'bg-slate-50 dark:bg-slate-900/80 border-slate-200 dark:border-white/10 text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <StarIcon className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-amber-500' : ''}`} />
                  <span>Favorites</span>
                </button>
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {CATEGORIES.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all ${
                      selectedCategory === cat
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-sm'
                        : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Template Cards Grid */}
              {filteredTemplates.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredTemplates.map(tmpl => {
                    const colorStyle =
                      COLOR_TAGS.find(c => c.id === tmpl.colorTag) || COLOR_TAGS[0];
                    const preferredAccount = accounts.find(a => a.id === tmpl.fromAccountId);

                    return (
                      <div
                        key={tmpl.id}
                        className="group relative bg-slate-50/70 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 hover:border-primary/40 dark:hover:border-primary/40 rounded-2xl p-5 transition-all hover:shadow-lg flex flex-col justify-between"
                      >
                        {/* Top row */}
                        <div>
                          <div className="flex items-start justify-between gap-3 mb-2.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${colorStyle.dot}`} />
                              <h4 className="text-sm font-black tracking-tight text-slate-900 dark:text-white truncate">
                                {tmpl.name}
                              </h4>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={e => handleToggleFavorite(e, tmpl)}
                                title={tmpl.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                                className="p-1 text-slate-400 hover:text-amber-500 transition-colors"
                              >
                                <StarIcon
                                  className={`w-4 h-4 ${tmpl.isFavorite ? 'text-amber-400 fill-amber-400' : ''}`}
                                />
                              </button>
                              <button
                                onClick={e => handleDuplicate(e, tmpl)}
                                title="Duplicate template"
                                className="p-1 text-slate-400 hover:text-primary transition-colors"
                              >
                                <CopyIcon className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={e => {
                                  e.stopPropagation();
                                  handleOpenEdit(tmpl);
                                }}
                                title="Edit template"
                                className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                              >
                                <PencilIcon className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={e => handleDelete(e, tmpl.id, tmpl.name)}
                                title={pendingDeleteId === tmpl.id ? 'Click again to confirm delete' : 'Delete template'}
                                className={`px-1.5 py-1 rounded text-[10px] font-semibold transition-colors ${
                                  pendingDeleteId === tmpl.id
                                    ? 'bg-rose-600 text-white'
                                    : 'text-slate-400 hover:text-rose-500'
                                }`}
                              >
                                {pendingDeleteId === tmpl.id ? 'Confirm' : <TrashIcon className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </div>

                          {/* Recipient & Bank info */}
                          <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 dark:text-white">
                                {tmpl.recipientName}
                              </span>
                              {tmpl.bankName && (
                                <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                  • {tmpl.bankName}
                                </span>
                              )}
                            </div>
                            {tmpl.accountNumber && (
                              <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                                Acc: {tmpl.accountNumber.length > 8 ? `****${tmpl.accountNumber.slice(-4)}` : tmpl.accountNumber}
                                {tmpl.routingNumber ? ` (Routing: ${tmpl.routingNumber})` : ''}
                                {tmpl.swiftBic ? ` [SWIFT: ${tmpl.swiftBic}]` : ''}
                              </div>
                            )}
                            {tmpl.memo && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 italic truncate">
                                "{tmpl.memo}"
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Bottom Row / Badges & Use CTA */}
                        <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-white/5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-slate-200/60 dark:bg-white/10 text-slate-700 dark:text-slate-300">
                              {tmpl.transferRail?.toUpperCase() || 'ACH'}
                            </span>
                            {tmpl.amount && tmpl.amount > 0 ? (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                {tmpl.currency} {tmpl.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/5">
                                Flexible Amt
                              </span>
                            )}
                            {tmpl.usageCount > 0 && (
                              <span className="text-[10px] text-slate-400 font-mono">
                                Used {tmpl.usageCount}x
                              </span>
                            )}
                          </div>

                          <button
                            id={`btn-use-template-${tmpl.id}`}
                            onClick={() => handleSelectToUse(tmpl)}
                            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-primary hover:bg-primary/90 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-sm group-hover:scale-105 active:scale-95"
                          >
                            <span>Use</span>
                            <ArrowRightIcon className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-12 text-center border-2 border-dashed border-slate-200 dark:border-white/10 rounded-2xl">
                  <BookmarkIcon className="w-10 h-10 mx-auto text-slate-400 mb-3 opacity-60" />
                  <h4 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    No Saved Templates Found
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                    {searchQuery || onlyFavorites || selectedCategory !== 'All'
                      ? 'No templates match the active filters. Try clearing your search.'
                      : 'Save your recurring transfer presets here for faster checkout in Send Money and Wire.'}
                  </p>
                  <button
                    onClick={handleOpenCreate}
                    className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl transition-all"
                  >
                    <PlusIcon className="w-3.5 h-3.5" />
                    <span>Create First Template</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-white/10 bg-slate-50 dark:bg-white/[0.02] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldCheckIcon className="w-4 h-4 text-emerald-500" />
            <span className="font-medium">Encrypted & synchronized with institutional vault</span>
          </div>
          <span className="font-mono text-[11px]">
            {filteredTemplates.length} of {templates.length} Active Presets
          </span>
        </div>
      </motion.div>
    </div>
  );
};
