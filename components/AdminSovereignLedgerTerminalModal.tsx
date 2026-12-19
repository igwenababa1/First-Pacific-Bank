import React, { useState, useEffect } from "react";
import {
  ShieldAlert,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Users,
  Building2,
  DollarSign,
  FileText,
  Mail,
  Zap,
  Sparkles,
  RefreshCw,
  X,
  Send,
  Layers,
  Check
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Account, Transaction } from "../types";
import { db, UserRecord } from "../services/database";
import { Haptics } from "../utils/haptics";

interface AdminSovereignLedgerTerminalModalProps {
  isOpen: boolean;
  onClose: () => void;
  allUsers: UserRecord[];
  initialUserEmail?: string;
  initialOperation?: "credit" | "debit";
  adminEmail: string;
  onSuccess?: (details: {
    operation: "credit" | "debit";
    amount: number;
    email?: string;
    bulk?: boolean;
    tx?: Transaction;
  }) => void;
  addToast?: (type: "success" | "error" | "info" | "warning", title: string, message: string) => void;
}

export const AdminSovereignLedgerTerminalModal: React.FC<AdminSovereignLedgerTerminalModalProps> = ({
  isOpen,
  onClose,
  allUsers,
  initialUserEmail,
  initialOperation = "credit",
  adminEmail,
  onSuccess,
  addToast
}) => {
  const [activeTab, setActiveTab] = useState<"single" | "bulk">(initialUserEmail ? "single" : "single");
  const [operation, setOperation] = useState<"credit" | "debit">(initialOperation);
  
  // Single user mode state
  const [selectedEmail, setSelectedEmail] = useState<string>(initialUserEmail || (allUsers[0]?.email || ""));
  const [userSearchTerm, setUserSearchTerm] = useState("");
  const [userAccounts, setUserAccounts] = useState<Account[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [isLoadingAccounts, setIsLoadingAccounts] = useState(false);

  // Common transaction parameters
  const [amount, setAmount] = useState<string>("1000.00");
  const [reason, setReason] = useState<string>("");
  const [institution, setInstitution] = useState<string>("First Pacific Sovereign Central Facility");
  const [category, setCategory] = useState<string>("Treasury Liquidity Injection");
  const [notifyUser, setNotifyUser] = useState<boolean>(true);
  const [forceSocket, setForceSocket] = useState<boolean>(true);
  
  // Bulk state
  const [accountTypeFilter, setAccountTypeFilter] = useState<"all" | "checking" | "savings">("all");
  const [bulkConfirmed, setBulkConfirmed] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressState, setProgressState] = useState<{
    current: number;
    total: number;
    userEmail: string;
    status: string;
  } | null>(null);

  // Result view state
  const [executionResult, setExecutionResult] = useState<{
    success: boolean;
    title: string;
    summary: string;
    txs?: Transaction[];
    newBalance?: number;
  } | null>(null);

  // Synchronize when initial props change
  useEffect(() => {
    if (initialUserEmail) {
      setSelectedEmail(initialUserEmail);
    }
    if (initialOperation) {
      setOperation(initialOperation);
      if (initialOperation === "credit") {
        setInstitution("First Pacific Sovereign Central Facility");
        setCategory("Treasury Liquidity Injection");
        setReason("Sovereign Treasury Liquidity Injection");
      } else {
        setInstitution("First Pacific Bank Central Clearing");
        setCategory("Administrative Ledger Deduction");
        setReason("Administrative Ledger Settlement");
      }
    }
  }, [initialUserEmail, initialOperation]);

  // Load accounts whenever target user email changes
  useEffect(() => {
    if (!selectedEmail) return;
    let isMounted = true;
    setIsLoadingAccounts(true);
    db.getAccounts(selectedEmail)
      .then((acts) => {
        if (!isMounted) return;
        setUserAccounts(acts || []);
        if (acts && acts.length > 0) {
          setSelectedAccountId(acts[0].id);
        } else {
          setSelectedAccountId("");
        }
      })
      .catch((err) => {
        console.error("Failed to load user accounts for ledger terminal:", err);
      })
      .finally(() => {
        if (isMounted) setIsLoadingAccounts(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedEmail]);

  if (!isOpen) return null;

  const currentSelectedAccount = userAccounts.find((a) => a.id === selectedAccountId) || userAccounts[0];
  const parsedAmount = Math.max(0, parseFloat(amount) || 0);
  const currentBalance = currentSelectedAccount ? Number(currentSelectedAccount.balance) || 0 : 0;
  const projectedBalance = operation === "credit"
    ? currentBalance + parsedAmount
    : Math.max(0, currentBalance - parsedAmount);

  const presetAmounts = ["100", "500", "1000", "5000", "25000", "100000"];

  const handleExecuteSingle = async () => {
    if (!selectedEmail || parsedAmount <= 0) {
      addToast?.(
        "warning",
        "Invalid Parameters",
        "Please specify a valid recipient email and an amount greater than zero."
      );
      return;
    }

    setIsProcessing(true);
    Haptics.medium();

    try {
      if (operation === "credit") {
        const result = await db.executeAdminCredit({
          userEmail: selectedEmail,
          accountId: selectedAccountId || undefined,
          amount: parsedAmount,
          description: reason || "Sovereign Treasury Credit",
          source: institution || "First Pacific Sovereign Treasury",
          category: category || "Treasury Liquidity Injection",
          adminEmail: adminEmail || "treasury@firstpacific.com",
          notifyUser
        });

        Haptics.success();
        setExecutionResult({
          success: true,
          title: "Real-Time Credit Settled Successfully",
          summary: `+$${parsedAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })} USD has been credited directly to ${selectedEmail}. Reconciled balance: $${result.newBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })} USD.`,
          newBalance: result.newBalance,
          txs: [result.tx]
        });

        onSuccess?.({
          operation: "credit",
          amount: parsedAmount,
          email: selectedEmail,
          bulk: false,
          tx: result.tx
        });
      } else {
        const result = await db.executeAdminDebit({
          userEmail: selectedEmail,
          accountId: selectedAccountId || undefined,
          amount: parsedAmount,
          description: reason || "Sovereign Administrative Debit",
          destination: institution || "Sovereign Central Clearing",
          category: category || "Administrative Ledger Deduction",
          adminEmail: adminEmail || "treasury@firstpacific.com",
          notifyUser,
          allowOverdraft: false
        });

        Haptics.success();
        setExecutionResult({
          success: true,
          title: "Real-Time Debit Settled Successfully",
          summary: `-$${parsedAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })} USD has been debited directly from ${selectedEmail}. Reconciled balance: $${result.newBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })} USD.`,
          newBalance: result.newBalance,
          txs: [result.tx]
        });

        onSuccess?.({
          operation: "debit",
          amount: parsedAmount,
          email: selectedEmail,
          bulk: false,
          tx: result.tx
        });
      }
    } catch (err: any) {
      console.error("[Ledger Terminal Error]", err);
      Haptics.error();
      addToast?.(
        "error",
        "Operation Failed",
        err.message || "Failed to execute ledger operation."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExecuteBulk = async () => {
    if (!bulkConfirmed) {
      addToast?.(
        "warning",
        "Supreme Authorization Required",
        "Please check the supreme administrative confirmation checkbox before executing bulk operations."
      );
      return;
    }

    if (parsedAmount <= 0) {
      addToast?.(
        "warning",
        "Invalid Amount",
        "Please provide a valid adjustment amount for all users."
      );
      return;
    }

    setIsProcessing(true);
    setProgressState({
      current: 0,
      total: allUsers.length,
      userEmail: "Initiating Sovereign Bulk Dispatch...",
      status: "Preparing atomic batch ledger transactions..."
    });

    try {
      const res = await db.executeAdminBulkAdjustAll({
        operation,
        amount: parsedAmount,
        description: reason || `Sovereign Global ${operation === "credit" ? "Dividend Allocation" : "Maintenance Settlement"}`,
        sourceOrDest: institution,
        category: category,
        accountType: accountTypeFilter,
        adminEmail: adminEmail || "admin@firstpacific.com",
        notifyUsers: notifyUser,
        onProgress: (prog) => {
          setProgressState(prog);
        }
      });

      Haptics.success();
      setExecutionResult({
        success: true,
        title: `Bulk ${operation.toUpperCase()} Across All Users Completed!`,
        summary: `Successfully executed real-time ${operation} of $${parsedAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })} USD across ${res.processedUsers} users. Total capital moved: $${res.totalAmountAdjusted.toLocaleString("en-US", { minimumFractionDigits: 2 })} USD.`,
        txs: res.transactions
      });

      onSuccess?.({
        operation,
        amount: parsedAmount,
        bulk: true
      });
    } catch (err: any) {
      console.error("[Bulk Ledger Terminal Error]", err);
      Haptics.error();
      addToast?.(
        "error",
        "Bulk Execution Failed",
        err.message || "Bulk adjustment encountered an error."
      );
    } finally {
      setIsProcessing(false);
      setProgressState(null);
    }
  };

  const filteredUsers = allUsers.filter((u) => {
    const q = userSearchTerm.toLowerCase();
    const email = (u.email || u.profile?.email || "").toLowerCase();
    const name = (u.profile?.name || "").toLowerCase();
    return email.includes(q) || name.includes(q);
  });

  return (
    <div
      id="sovereign-ledger-terminal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 15 }}
        className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-black/10 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden text-zinc-950 dark:text-white my-8"
      >
        {/* Header */}
        <div className="p-6 border-b border-black/5 dark:border-white/5 bg-slate-50/80 dark:bg-slate-950/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-md ${
                operation === "credit"
                  ? "bg-emerald-500 text-white shadow-emerald-500/20"
                  : "bg-rose-500 text-white shadow-rose-500/20"
              }`}
            >
              {operation === "credit" ? <ArrowDownRight className="w-6 h-6" /> : <ArrowUpRight className="w-6 h-6" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black uppercase tracking-wider">
                  Sovereign Real-Time Ledger Terminal
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20">
                  ADMIN SUPERIOR CORE
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Direct balance injection, deduction, and instant WebSocket synchronization
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Selector Tabs (Single User vs Bulk All Users) */}
        <div className="px-6 pt-4 pb-0 flex gap-2 border-b border-black/5 dark:border-white/5 bg-slate-100/50 dark:bg-slate-950/40">
          <button
            onClick={() => {
              setActiveTab("single");
              setExecutionResult(null);
            }}
            className={`px-4 py-2.5 rounded-t-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 border-b-2 ${
              activeTab === "single"
                ? "border-primary text-primary bg-white dark:bg-slate-900 shadow-sm"
                : "border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Single User Real-Time</span>
          </button>
          <button
            onClick={() => {
              setActiveTab("bulk");
              setExecutionResult(null);
            }}
            className={`px-4 py-2.5 rounded-t-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 border-b-2 ${
              activeTab === "bulk"
                ? "border-amber-500 text-amber-500 bg-white dark:bg-slate-900 shadow-sm"
                : "border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Global Bulk (All Users)</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500/20 text-amber-500 font-mono">
              {allUsers.length}
            </span>
          </button>
        </div>

        {/* Operation Type Switch: CREDIT vs DEBIT */}
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 gap-3 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl border border-black/5 dark:border-white/5">
            <button
              onClick={() => {
                setOperation("credit");
                setInstitution("First Pacific Sovereign Central Facility");
                setCategory("Treasury Liquidity Injection");
                setReason("Sovereign Treasury Liquidity Injection");
              }}
              className={`py-3 rounded-lg text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                operation === "credit"
                  ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/30"
                  : "text-slate-500 dark:text-slate-400 hover:text-emerald-500"
              }`}
            >
              <ArrowDownRight className="w-4 h-4" />
              <span>[+] Credit / Capital Injection</span>
            </button>
            <button
              onClick={() => {
                setOperation("debit");
                setInstitution("First Pacific Bank Central Clearing");
                setCategory("Administrative Ledger Deduction");
                setReason("Administrative Ledger Settlement");
              }}
              className={`py-3 rounded-lg text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                operation === "debit"
                  ? "bg-rose-500 text-white shadow-lg shadow-rose-500/30"
                  : "text-slate-500 dark:text-slate-400 hover:text-rose-500"
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              <span>[-] Debit / Direct Deduction</span>
            </button>
          </div>

          {/* Execution Result Banner if completed */}
          {executionResult && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 space-y-2"
            >
              <div className="flex items-center gap-2 font-black uppercase text-xs">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>{executionResult.title}</span>
              </div>
              <p className="text-xs text-emerald-300/90 leading-relaxed font-sans">
                {executionResult.summary}
              </p>
              {executionResult.txs && executionResult.txs.length > 0 && (
                <div className="text-[11px] font-mono text-emerald-400/80 pt-1 flex items-center gap-2">
                  <span>REF ID: {executionResult.txs[0].id}</span>
                  <span className="text-slate-500">|</span>
                  <span>TIME: {new Date().toLocaleTimeString()}</span>
                </div>
              )}
            </motion.div>
          )}

          {/* SINGLE USER MODE */}
          {activeTab === "single" && (
            <div className="space-y-4">
              {/* User Selection */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Target Sovereign Client
                </label>
                <div className="relative">
                  <select
                    value={selectedEmail}
                    onChange={(e) => setSelectedEmail(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-black/10 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-medium text-zinc-900 dark:text-white focus:outline-none focus:border-primary appearance-none"
                  >
                    {allUsers.map((u) => {
                      const email = u.email || u.profile?.email || "";
                      const name = u.profile?.name || email;
                      return (
                        <option key={email} value={email}>
                          {name} — ({email})
                        </option>
                      );
                    })}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-400">
                    <Users className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* Target Account Selection */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Target Account & Live Balance
                </label>
                {isLoadingAccounts ? (
                  <div className="p-4 rounded-xl border border-black/5 dark:border-white/5 bg-slate-50 dark:bg-slate-950 flex items-center gap-2 text-xs text-slate-400">
                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                    <span>Synchronizing client account ledgers in real-time...</span>
                  </div>
                ) : userAccounts.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {userAccounts.map((acc) => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setSelectedAccountId(acc.id)}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          selectedAccountId === acc.id
                            ? "border-primary bg-primary/10 shadow-sm"
                            : "border-black/5 dark:border-white/5 bg-slate-50/50 dark:bg-slate-950/40 hover:border-black/20"
                        }`}
                      >
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-200 capitalize">
                            {acc.type}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            {acc.accountNumber}
                          </span>
                        </div>
                        <div className="text-sm font-black font-mono text-primary">
                          ${Number(acc.balance).toLocaleString("en-US", { minimumFractionDigits: 2 })} {acc.currency || "USD"}
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 rounded-xl border border-amber-500/20 bg-amber-500/5 text-amber-500 text-xs">
                    No discrete sub-accounts configured. Defaulting to Primary Checking ledger.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* BULK ALL USERS MODE */}
          {activeTab === "bulk" && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-500 dark:text-amber-400 space-y-2">
                <div className="flex items-center gap-2 text-xs font-black uppercase">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-amber-500" />
                  <span>Supreme Universal Operation Warning</span>
                </div>
                <p className="text-xs text-amber-400/90 leading-relaxed">
                  You are preparing to <strong>{operation.toUpperCase()}</strong> all{" "}
                  <strong>{allUsers.length} active registered users</strong> simultaneously. Each user's ledger will be atomically adjusted in Firestore, generating permanent transaction audit logs and dispatching zero-latency WebSocket notifications.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Target Account Type Across All Users
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["all", "checking", "savings"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setAccountTypeFilter(t)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold uppercase transition-all border ${
                        accountTypeFilter === t
                          ? "bg-amber-500 text-white border-amber-500 shadow-md shadow-amber-500/20"
                          : "border-black/5 dark:border-white/5 bg-slate-50 dark:bg-slate-950 text-slate-400 hover:text-white"
                      }`}
                    >
                      {t === "all" ? "Core Primary" : t}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Amount & Presets */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {operation === "credit" ? "Credit Amount (USD)" : "Debit Amount (USD)"}
              </label>
              {activeTab === "single" && currentSelectedAccount && (
                <div className="text-xs font-mono">
                  <span className="text-slate-400">Projected: </span>
                  <span
                    className={`font-black ${
                      operation === "credit" ? "text-emerald-500" : "text-rose-500"
                    }`}
                  >
                    ${projectedBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              )}
            </div>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400 font-mono text-lg font-bold">
                $
              </div>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-black/10 dark:border-white/10 rounded-xl pl-9 pr-4 py-3 text-lg font-black font-mono text-zinc-900 dark:text-white focus:outline-none focus:border-primary"
              />
            </div>
            {/* Quick Presets */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {presetAmounts.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(preset)}
                  className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-primary/20 hover:text-primary transition-colors border border-black/5 dark:border-white/5"
                >
                  ${Number(preset).toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          {/* Institution & Memo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                {operation === "credit" ? "Source Institution" : "Clearing Facility"}
              </label>
              <input
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-black/10 dark:border-white/10 rounded-xl px-4 py-2.5 text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Audit Ledger Memo / Reason
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={operation === "credit" ? "Sovereign Treasury Injection" : "Administrative Settlement"}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-black/10 dark:border-white/10 rounded-xl px-4 py-2.5 text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          {/* Notification & WebSocket Toggles */}
          <div className="p-4 rounded-xl border border-black/5 dark:border-white/5 bg-slate-50 dark:bg-slate-950 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-primary" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Dispatch Official Email Receipt
                </span>
              </div>
              <input
                type="checkbox"
                checked={notifyUser}
                onChange={(e) => setNotifyUser(e.target.checked)}
                className="w-4 h-4 rounded text-primary accent-primary"
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-500" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Zero-Latency Real-Time Screen Push (Socket)
                </span>
              </div>
              <input
                type="checkbox"
                checked={forceSocket}
                onChange={(e) => setForceSocket(e.target.checked)}
                className="w-4 h-4 rounded text-amber-500 accent-amber-500"
              />
            </div>
          </div>

          {/* Bulk Confirmation Safety Switch */}
          {activeTab === "bulk" && (
            <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 flex items-start gap-3">
              <input
                type="checkbox"
                id="bulk-confirm"
                checked={bulkConfirmed}
                onChange={(e) => setBulkConfirmed(e.target.checked)}
                className="w-5 h-5 rounded text-rose-500 accent-rose-500 mt-0.5"
              />
              <label htmlFor="bulk-confirm" className="text-xs font-bold text-rose-400 cursor-pointer">
                I hereby assert Supreme Administrative Authority to execute this real-time {operation.toUpperCase()} of ${parsedAmount.toLocaleString()} USD across all {allUsers.length} users in First Pacific Bank.
              </label>
            </div>
          )}

          {/* Real-time Streaming Progress Bar */}
          {progressState && (
            <div className="p-4 rounded-xl border border-primary/30 bg-primary/10 space-y-2">
              <div className="flex justify-between items-center text-xs font-mono font-bold">
                <span className="text-primary flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {progressState.status}
                </span>
                <span className="text-slate-400">
                  {progressState.current} / {progressState.total}
                </span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-primary h-full transition-all duration-200"
                  style={{
                    width: `${Math.min(100, Math.round((progressState.current / (progressState.total || 1)) * 100))}%`
                  }}
                />
              </div>
              <div className="text-[11px] font-mono text-slate-400 truncate">
                Current: {progressState.userEmail}
              </div>
            </div>
          )}

          {/* Execution Button */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3.5 rounded-xl border border-black/10 dark:border-white/10 text-xs font-bold uppercase tracking-wider hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isProcessing}
              onClick={activeTab === "single" ? handleExecuteSingle : handleExecuteBulk}
              className={`flex-[2] py-3.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 text-white shadow-xl transition-all ${
                isProcessing
                  ? "bg-slate-600 opacity-60 cursor-not-allowed"
                  : operation === "credit"
                  ? "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/30 active:scale-[0.98]"
                  : "bg-rose-600 hover:bg-rose-500 shadow-rose-600/30 active:scale-[0.98]"
              }`}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Clearing Ledger Real-Time...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>
                    {activeTab === "single"
                      ? `Execute Real-Time ${operation.toUpperCase()} ($${parsedAmount.toLocaleString()})`
                      : `Execute BULK ${operation.toUpperCase()} on ALL ${allUsers.length} Users`}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
