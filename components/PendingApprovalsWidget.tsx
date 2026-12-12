import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldAlert, 
  FileCheck, 
  Camera, 
  ArrowRight, 
  CheckCircle2, 
  Clock, 
  Copy, 
  Check, 
  Search, 
  AlertTriangle, 
  FileText, 
  Key, 
  Sparkles,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import { Transaction, TransactionStatus } from '../types';
import { useCurrency } from '../contexts/CurrencyContext';
import { AnimatedCounter } from './AnimatedCounter';

interface PendingApprovalsWidgetProps {
  transactions: Transaction[];
  onResolveTransaction: (tx: Transaction) => void;
  onScanProof: (tx: Transaction) => void;
  onViewDetails?: (tx: Transaction) => void;
}

type FilterTab = 'ALL' | 'VERIFICATION' | 'CLEARANCE';

export const PendingApprovalsWidget: React.FC<PendingApprovalsWidgetProps> = ({
  transactions,
  onResolveTransaction,
  onScanProof,
  onViewDetails
}) => {
  const { formatCurrency } = useCurrency();
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedTxId, setCopiedTxId] = useState<string | null>(null);

  // Filter transactions into the target statuses
  const verificationTxs = useMemo(() => {
    return (transactions || []).filter(tx => 
      tx.status === TransactionStatus.AWAITING_PAYMENT_VERIFICATION ||
      (tx as any).status === 'Awaiting Payment Verification' ||
      (tx as any).verificationRequested === true
    );
  }, [transactions]);

  const flaggedClearanceTxs = useMemo(() => {
    return (transactions || []).filter(tx => 
      tx.status === TransactionStatus.FLAGGED_AWAITING_CLEARANCE ||
      (tx as any).status === 'Flagged for Review' ||
      (tx as any).status === 'Flagged Awaiting Clearance' ||
      tx.status === TransactionStatus.PAUSED_ON_HOLD
    );
  }, [transactions]);

  const allPendingApprovals = useMemo(() => {
    // Unique list of both groups
    const idMap = new Set<string>();
    const list: Transaction[] = [];

    [...flaggedClearanceTxs, ...verificationTxs].forEach(tx => {
      if (!idMap.has(tx.id)) {
        idMap.add(tx.id);
        list.push(tx);
      }
    });

    return list;
  }, [flaggedClearanceTxs, verificationTxs]);

  // Filter based on active tab & search
  const displayedTxs = useMemo(() => {
    let baseList = allPendingApprovals;
    if (activeTab === 'VERIFICATION') {
      baseList = verificationTxs;
    } else if (activeTab === 'CLEARANCE') {
      baseList = flaggedClearanceTxs;
    }

    if (!searchQuery.trim()) return baseList;

    const q = searchQuery.toLowerCase().trim();
    return baseList.filter(tx => 
      (tx.description || '').toLowerCase().includes(q) ||
      (tx.recipient?.fullName || '').toLowerCase().includes(q) ||
      (tx.id || '').toLowerCase().includes(q) ||
      (tx.category || '').toLowerCase().includes(q) ||
      tx.sendAmount.toString().includes(q)
    );
  }, [allPendingApprovals, verificationTxs, flaggedClearanceTxs, activeTab, searchQuery]);

  // Aggregate pending metrics
  const totalPendingAmount = useMemo(() => {
    return allPendingApprovals.reduce((acc, tx) => acc + (tx.sendAmount || 0), 0);
  }, [allPendingApprovals]);

  const handleCopyId = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedTxId(id);
    setTimeout(() => setCopiedTxId(null), 2000);
  };

  return (
    <div className="bg-white dark:bg-[#0c121e] rounded-[2.5rem] p-6 sm:p-8 h-full flex flex-col transition-all duration-500 shadow-xl dark:shadow-black/40 hover:shadow-2xl relative overflow-hidden border border-slate-200 dark:border-white/10">
      {/* Subtle Ambient Background Accents */}
      <div className="absolute top-0 right-0 p-8 opacity-[0.03] pointer-events-none">
        <ShieldAlert className="w-48 h-48 text-amber-500" />
      </div>

      {/* HEADER ROW */}
      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-white/10">
        <div className="flex items-center gap-3.5">
          <div className="p-3 bg-amber-50 dark:bg-amber-500/10 border border-amber-500/30 rounded-2xl text-amber-600 dark:text-amber-400 shrink-0">
            <ShieldAlert className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-xl font-black text-[#0F172A] dark:text-white tracking-tight">
                Pending Approvals & Clearance
              </h3>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-extrabold uppercase tracking-wider ${
                allPendingApprovals.length > 0
                  ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300 border border-amber-500/30'
                  : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-300 border border-emerald-500/30'
              }`}>
                {allPendingApprovals.length > 0 ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                    {allPendingApprovals.length} Action{allPendingApprovals.length > 1 ? 's' : ''} Needed
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    All Cleared
                  </>
                )}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Transactions requiring payment proof upload, compliance verification, or regulatory release codes
            </p>
          </div>
        </div>

        {/* METRICS & QUICK SUMMARY */}
        {allPendingApprovals.length > 0 && (
          <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 px-4 py-2 rounded-2xl shrink-0">
            <div>
              <span className="text-[9px] font-mono font-extrabold text-slate-500 uppercase tracking-widest block leading-none">
                Pending Resolution
              </span>
              <span className="text-sm font-black font-mono text-[#0F172A] dark:text-white mt-1 block leading-none">
                <AnimatedCounter value={totalPendingAmount} formatCurrency={formatCurrency} />
              </span>
            </div>
          </div>
        )}
      </div>

      {/* FILTER CONTROLS & SEARCH */}
      <div className="relative z-10 py-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-white/5">
        {/* Tab Switchers */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900/90 rounded-2xl border border-slate-200 dark:border-white/10 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('ALL')}
            className={`px-3 py-1.5 rounded-xl text-[10px] font-extrabold uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'ALL'
                ? 'bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            <span>All Approvals</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-mono ${
              allPendingApprovals.length > 0 
                ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300' 
                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}>
              {allPendingApprovals.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('VERIFICATION')}
            className={`px-3 py-1.5 rounded-xl text-[10px] font-extrabold uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'VERIFICATION'
                ? 'bg-white dark:bg-slate-800 text-indigo-900 dark:text-indigo-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            <FileCheck className="w-3 h-3 text-indigo-500" />
            <span>Payment Proof</span>
            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-mono bg-indigo-100 text-indigo-900 dark:bg-indigo-500/20 dark:text-indigo-300">
              {verificationTxs.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('CLEARANCE')}
            className={`px-3 py-1.5 rounded-xl text-[10px] font-extrabold uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'CLEARANCE'
                ? 'bg-white dark:bg-slate-800 text-amber-900 dark:text-amber-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            <ShieldAlert className="w-3 h-3 text-amber-500" />
            <span>Clearance Review</span>
            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-mono bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300">
              {flaggedClearanceTxs.length}
            </span>
          </button>
        </div>

        {/* Quick Search */}
        {allPendingApprovals.length > 2 && (
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search approvals..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-48 pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#0F172A] dark:text-white placeholder-slate-400 focus:outline-none focus:border-primary"
            />
          </div>
        )}
      </div>

      {/* TRANSACTION ITEMS LIST */}
      <div className="relative z-10 flex-grow pt-4 overflow-y-auto custom-scrollbar space-y-3 min-h-[160px]">
        {displayedTxs.length > 0 ? (
          <AnimatePresence mode="popLayout">
            {displayedTxs.map((tx) => {
              const isVerification = 
                tx.status === TransactionStatus.AWAITING_PAYMENT_VERIFICATION || 
                (tx as any).status === 'Awaiting Payment Verification' ||
                (tx as any).verificationRequested;
              
              const isFlagged = 
                tx.status === TransactionStatus.FLAGGED_AWAITING_CLEARANCE ||
                tx.status === TransactionStatus.PAUSED_ON_HOLD ||
                (tx as any).status === 'Flagged for Review';

              const recipientName = tx.recipient?.fullName || (tx as any).recipientName || 'Institutional Beneficiary';
              const formattedDate = new Date(
                tx.statusTimestamps?.[TransactionStatus.SUBMITTED] || 
                tx.statusTimestamps?.['Submitted'] || 
                tx.scheduledDate || 
                Date.now()
              ).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

              return (
                <motion.div
                  key={tx.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                    isFlagged 
                      ? 'bg-gradient-to-r from-amber-500/[0.03] to-transparent border-amber-500/30 hover:border-amber-500/60 dark:bg-amber-950/[0.08]' 
                      : 'bg-gradient-to-r from-indigo-500/[0.03] to-transparent border-indigo-500/30 hover:border-indigo-500/60 dark:bg-indigo-950/[0.08]'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* LEFT SECTION: Icon & Details */}
                    <div className="flex items-start gap-3.5">
                      <div className={`p-3 rounded-2xl border shrink-0 mt-0.5 ${
                        isFlagged 
                          ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30' 
                          : 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-500/30'
                      }`}>
                        {isFlagged ? (
                          <ShieldAlert className="w-5 h-5" />
                        ) : (
                          <FileCheck className="w-5 h-5" />
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-black text-[#0F172A] dark:text-white tracking-tight">
                            {recipientName}
                          </h4>
                          
                          {/* High-Contrast WCAG Status Badge */}
                          <span className={`inline-flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full border ${
                            isFlagged
                              ? 'bg-amber-100 text-amber-950 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30'
                              : 'bg-indigo-100 text-indigo-950 border-indigo-300 dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-500/30'
                          }`}>
                            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                            {tx.status}
                          </span>

                          {tx.category && (
                            <span className="text-[9px] font-mono font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                              {tx.category}
                            </span>
                          )}
                        </div>

                        {/* Description & Reference */}
                        <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                          {tx.description || 'Institutional wire & ledger clearance transaction'}
                        </p>

                        <div className="flex items-center gap-3 text-[10px] font-mono text-slate-500 dark:text-slate-400 flex-wrap pt-0.5">
                          <span>Date: {formattedDate}</span>
                          <span>•</span>
                          <button
                            type="button"
                            onClick={(e) => handleCopyId(tx.id, e)}
                            className="hover:text-primary transition-colors flex items-center gap-1 group"
                            title="Click to copy Reference ID"
                          >
                            <span>REF: {tx.id.slice(0, 10)}...</span>
                            {copiedTxId === tx.id ? (
                              <Check className="w-3 h-3 text-emerald-500" />
                            ) : (
                              <Copy className="w-3 h-3 opacity-60 group-hover:opacity-100" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* RIGHT SECTION: Amount & Quick Resolution CTAs */}
                    <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between lg:justify-center gap-3 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-200/60 dark:border-white/5">
                      <div className="text-left lg:text-right">
                        <span className="text-[9px] font-mono font-extrabold text-slate-400 uppercase tracking-widest block leading-none">
                          Amount Held
                        </span>
                        <p className="text-lg font-black font-mono text-[#0F172A] dark:text-white mt-1 leading-none">
                          {formatCurrency(tx.sendAmount)}
                        </p>
                      </div>

                      {/* Quick Resolution Action Buttons */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onScanProof(tx)}
                          className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[#0F172A] dark:text-white border border-slate-200 dark:border-white/10 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm active:scale-95"
                          title="Scan Receipt or Payment Proof with AI Camera"
                        >
                          <Camera className="w-3.5 h-3.5 text-primary" />
                          <span className="hidden sm:inline">Scan Proof</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onResolveTransaction(tx)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-md active:scale-95 ${
                            isFlagged
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                              : 'bg-primary hover:bg-primary-600 text-white dark:text-zinc-950 shadow-primary/20'
                          }`}
                        >
                          <span>Quick Resolve</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        ) : (
          /* EMPTY STATE: All Cleared */
          <div className="py-10 px-4 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-14 h-14 rounded-3xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div className="space-y-1 max-w-md">
              <h4 className="text-base font-black text-[#0F172A] dark:text-white tracking-tight">
                {searchQuery ? 'No Matching Approvals Found' : 'All Clear — No Pending Approvals'}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {searchQuery 
                  ? `No approval items matched "${searchQuery}". Try clearing your search query.`
                  : 'Zero transfers currently require payment verification or compliance clearance. All accounts and settlement rails are running normally.'}
              </p>
            </div>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs font-bold text-primary hover:underline mt-2"
              >
                Clear Search Filter
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
