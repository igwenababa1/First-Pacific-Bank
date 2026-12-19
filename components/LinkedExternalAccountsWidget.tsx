import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Building2, 
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  Plus,
  ChevronRight,
  Lock,
  PieChart,
  Trash2,
} from "lucide-react";
import { ExternalAccount, ExternalAccountsService } from "../services/externalAccountsService";
import { useCurrency } from "../contexts/CurrencyContext";
import { LinkBankAccountModal } from "./LinkBankAccountModal";
import { ContextTooltip } from "./ContextTooltip";
import { BrandLogo } from "./Icons";

export const LinkedExternalAccountsWidget: React.FC = () => {
  const { formatCurrency } = useCurrency();
  const [accounts, setAccounts] = useState<ExternalAccount[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedAccountForDetail, setSelectedAccountForDetail] = useState<ExternalAccount | null>(null);

  useEffect(() => {
    const loadAccounts = () => {
      setAccounts(ExternalAccountsService.getAccounts());
    };
    loadAccounts();

    window.addEventListener('external-accounts-updated', loadAccounts);
    return () => {
      window.removeEventListener('external-accounts-updated', loadAccounts);
    };
  }, []);

  const totalPortfolioValue = accounts.reduce((sum, acc) => sum + acc.balance, 0);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await ExternalAccountsService.syncAllAccounts();
    setIsRefreshing(false);
  };

  const handleRemove = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    ExternalAccountsService.removeAccount(id);
  };

  const handleLinkSuccess = (bankName: string, accountName: string, lastFour: string, balance: number) => {
    ExternalAccountsService.addAccount({
      institution: bankName,
      name: accountName,
      accountType: accountName.toLowerCase().includes('checking') ? 'checking' : accountName.toLowerCase().includes('savings') ? 'savings' : 'investment',
      mask: `•••• ${lastFour}`,
      balance: balance,
      currency: 'USD',
      syncFrequency: 'realtime',
      securityProtocol: 'OAuth 2.0 FDX'
    });
    setIsModalOpen(false);
  };

  return (
    <>
      {isModalOpen && (
        <LinkBankAccountModal 
          onClose={() => setIsModalOpen(false)}
          onLinkSuccess={handleLinkSuccess}
        />
      )}

      {/* Account Detail Modal */}
      <AnimatePresence>
      {selectedAccountForDetail && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white dark:bg-[#0B0F19] w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 relative overflow-hidden text-slate-900 dark:text-white"
          >
            <div className="flex justify-between items-start mb-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/30 text-amber-600 dark:text-amber-300">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white font-serif">{selectedAccountForDetail.institution}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">{selectedAccountForDetail.name} · {selectedAccountForDetail.mask}</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedAccountForDetail(null)}
                className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div className="p-4 bg-slate-50 dark:bg-slate-900/90 rounded-2xl border border-slate-200 dark:border-slate-800 flex justify-between items-center">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Attested Custody Balance</p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums mt-0.5">
                    {formatCurrency(selectedAccountForDetail.balance)}
                  </p>
                </div>
                <span className="text-emerald-600 dark:text-emerald-400 text-xs font-medium flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> FDX Feed Active
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400">Clearing Protocol</span>
                  <p className="font-semibold text-slate-900 dark:text-white mt-0.5">{selectedAccountForDetail.securityProtocol}</p>
                </div>
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400">Reconciliation Cadence</span>
                  <p className="font-semibold text-slate-900 dark:text-white capitalize mt-0.5">{selectedAccountForDetail.syncFrequency}</p>
                </div>
              </div>

              {selectedAccountForDetail.holdings && selectedAccountForDetail.holdings.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
                    <PieChart className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> Custodial Positions
                  </h4>
                  <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
                    {selectedAccountForDetail.holdings.map((h, idx) => (
                      <div key={idx} className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">{h.symbol} <span className="text-slate-500 dark:text-slate-400 font-normal">· {h.name}</span></p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">{h.shares} units @ ${h.price.toFixed(2)}</p>
                        </div>
                        <p className="font-bold font-mono tabular-nums text-slate-900 dark:text-white">${h.totalValue.toLocaleString()}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-2 flex gap-3">
                <button
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white dark:text-slate-950 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                  Reconcile Ledger Now
                </button>
                <button
                  onClick={(e) => {
                    handleRemove(selectedAccountForDetail.id, e);
                    setSelectedAccountForDetail(null);
                  }}
                  className="px-4 py-3 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 font-semibold text-xs rounded-xl border border-rose-200 dark:border-rose-500/30 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" /> Unlink
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* Main Widget Container */}
      <div className="bank-widget-card bank-frame-premium bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-7 h-full flex flex-col relative overflow-hidden shadow-widget transition-colors group text-slate-900 dark:text-white">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-stroke-DEFAULT relative z-10">
          <div className="flex items-center gap-3">
            <div className="bank-alpha-badge p-2.5 rounded-xl">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <ContextTooltip
                  title="Open Banking FDX / Plaid API Aggregation"
                  category="SECURITY"
                  formula="AES-256-GCM + OAuth 2.0 Tokenized Handshake"
                  content="Secure read-only multi-banking aggregation using Financial Data Exchange (FDX) standards with bank-grade encryption and zero credential storage."
                  side="bottom"
                  align="start"
                >
                  <h3 className="text-base font-semibold text-content-primary tracking-tight cursor-help hover:text-amber-500 transition-colors font-serif">
                    Correspondent &amp; External Custody Institutions
                  </h3>
                </ContextTooltip>
                <span className="text-xs text-emerald-500 font-medium hidden sm:inline">
                  · FDX Live Telemetry
                </span>
              </div>
              <p className="text-xs text-content-secondary flex items-center gap-1.5 mt-0.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                Read-Only Institutional Balance Sheet Aggregation
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button 
              onClick={handleRefresh}
              disabled={isRefreshing}
              title="Reconcile External Ledgers"
              className="bank-btn-secondary px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 disabled:opacity-70 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-emerald-500' : ''}`} />
              <span>{isRefreshing ? 'Reconciling...' : 'Reconcile'}</span>
            </button>

            <button
              onClick={() => setIsModalOpen(true)}
              className="bank-btn-gold px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Link Institution (A–Z)</span>
            </button>
          </div>
        </div>

        {/* Aggregate Portfolio Bar */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="bank-widget-panel bank-frame-premium p-4 mb-5 rounded-2xl flex flex-wrap items-center justify-between gap-4 relative z-10"
        >
          <div>
            <span className="text-xs text-content-secondary font-medium">Aggregated External Custody Value</span>
            <p className="text-2xl font-bold text-content-primary font-mono tabular-nums mt-0.5">
              {formatCurrency(totalPortfolioValue)}
            </p>
          </div>
          <div className="flex items-center gap-5 text-xs">
            <div className="text-right">
              <span className="text-content-secondary block">Connected Charters</span>
              <span className="text-content-primary font-mono tabular-nums font-semibold">{accounts.length} Active Institutions</span>
            </div>
            <div className="w-px h-8 bg-stroke-DEFAULT"></div>
            <div className="text-right">
              <span className="text-content-secondary block">Channel Encryption</span>
              <span className="text-emerald-500 font-medium flex items-center gap-1 justify-end">
                <Lock className="w-3 h-3" /> Mutual TLS 1.3
              </span>
            </div>
          </div>
        </motion.div>

        {/* Linked Accounts List */}
        <div className="flex-1 overflow-y-auto space-y-2.5 custom-scrollbar relative z-10 max-h-[260px] pr-1">
          {accounts.length === 0 ? (
            <div className="bank-widget-panel py-10 text-center border border-dashed border-stroke-DEFAULT rounded-2xl">
              <Building2 className="w-9 h-9 text-content-muted mx-auto mb-2" />
              <p className="text-sm font-semibold text-content-primary">No Correspondent Accounts Linked</p>
              <p className="text-xs text-content-secondary mt-1 max-w-sm mx-auto">
                Connect external depository or brokerage institutions to consolidate your balance sheet in real time.
              </p>
              <button
                onClick={() => setIsModalOpen(true)}
                className="bank-btn-gold mt-4 px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Link Correspondent Institution
              </button>
            </div>
          ) : (
            accounts.map((acc, idx) => {
              const initialLetter = acc.institution.trim().charAt(0).toUpperCase() || 'B';
              return (
                <motion.div 
                  key={acc.id}
                  initial={{ opacity: 0, y: 18, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.4, delay: idx * 0.07, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -2, scale: 1.005 }}
                  onClick={() => setSelectedAccountForDetail(acc)}
                  className="bank-widget-panel bank-frame-premium p-4 rounded-2xl transition-colors cursor-pointer group/item flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-white/10 overflow-hidden flex items-center justify-center shrink-0 shadow-sm p-0.5">
                      <BrandLogo
                        name={acc.institution}
                        fallback={() => <span className="font-mono font-black text-sm text-slate-900 dark:text-white">{initialLetter}</span>}
                        className="w-9 h-9 object-contain"
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-content-primary group-hover/item:text-amber-500 transition-colors">
                          <span className="font-black text-amber-600 dark:text-amber-400 underline decoration-amber-500/40 underline-offset-4">
                            {acc.institution.charAt(0)}
                          </span>
                          {acc.institution.slice(1)}
                        </p>
                        <span className="text-xs text-content-secondary capitalize">
                          · {acc.accountType}
                        </span>
                      </div>
                      <p className="text-xs text-content-secondary mt-0.5">
                        {acc.name} <span className="font-mono tabular-nums text-content-primary ml-1">{acc.mask}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="text-left sm:text-right">
                      <p className="text-sm font-bold text-content-primary font-mono tabular-nums">
                        {formatCurrency(acc.balance)}
                      </p>
                      <p className="text-[11px] text-emerald-500 font-medium flex items-center gap-1 sm:justify-end mt-0.5 font-mono tabular-nums">
                        <CheckCircle2 className="w-3 h-3" /> Synced {new Date(acc.lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button 
                        onClick={(e) => handleRemove(acc.id, e)}
                        title="Disconnect institution"
                        className="p-2 text-content-muted hover:text-rose-500 opacity-0 group-hover/item:opacity-100 transition-opacity rounded-xl hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <ChevronRight className="w-4 h-4 text-content-muted group-hover/item:text-content-primary group-hover/item:translate-x-0.5 transition-all" />
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </div>
    </>
  );
};
