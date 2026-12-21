import React, { useState, useEffect } from "react";
import {
  DollarSign,
  ArrowDownRight,
  ArrowUpRight,
  Zap,
  Users,
  Building2,
  Layers,
  Search,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  Activity,
  CreditCard,
  FileCheck
} from "lucide-react";
import { motion } from "motion/react";
import { Account, Transaction } from "../types";
import { db, UserRecord } from "../services/database";
import { Haptics } from "../utils/haptics";

interface AdminSovereignLedgerViewProps {
  allUsers: UserRecord[];
  allTransactions: Transaction[];
  onOpenLedgerTerminal: (params?: { email?: string; operation?: "credit" | "debit" }) => void;
  onRefreshData?: () => void;
  addToast?: (type: "success" | "error" | "info" | "warning", title: string, message: string) => void;
}

export const AdminSovereignLedgerView: React.FC<AdminSovereignLedgerViewProps> = ({
  allUsers,
  allTransactions,
  onOpenLedgerTerminal,
  onRefreshData,
  addToast
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [userAccountMap, setUserAccountMap] = useState<Record<string, Account[]>>({});
  const [isLoadingLedgers, setIsLoadingLedgers] = useState(false);

  // Load accounts for all users
  const loadAllAccounts = async () => {
    setIsLoadingLedgers(true);
    const map: Record<string, Account[]> = {};
    for (const u of allUsers) {
      const email = u.email || u.profile?.email;
      if (email) {
        try {
          const acts = await db.getAccounts(email);
          map[email.toLowerCase().trim()] = acts || [];
        } catch (e) {
          console.warn("Error fetching accounts for user", email, e);
        }
      }
    }
    setUserAccountMap(map);
    setIsLoadingLedgers(false);
  };

  useEffect(() => {
    loadAllAccounts();
  }, [allUsers]);

  // Compute aggregate metrics
  let totalLiquidity = 0;
  let totalUsersWithAccounts = 0;
  Object.values(userAccountMap).forEach((accts) => {
    if (accts.length > 0) totalUsersWithAccounts++;
    accts.forEach((a) => {
      totalLiquidity += Number(a.balance) || 0;
    });
  });

  const totalCredits = allTransactions
    .filter((tx) => tx.type === "credit" || tx.isAdjustment)
    .reduce((acc, tx) => acc + (Number(tx.sendAmount) || 0), 0);

  const totalDebits = allTransactions
    .filter((tx) => tx.type === "debit")
    .reduce((acc, tx) => acc + (Number(tx.sendAmount) || 0), 0);

  const filteredUsers = allUsers.filter((u) => {
    const q = searchTerm.toLowerCase();
    const email = (u.email || u.profile?.email || "").toLowerCase();
    const name = (u.profile?.name || "").toLowerCase();
    return email.includes(q) || name.includes(q);
  });

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-black/10 dark:border-white/10 text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-xl font-black uppercase tracking-wider text-white">
              Sovereign Ledger & Liquidity Engine
            </h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              ZERO-LATENCY REAL-TIME
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Omnipotent Administrative Control: Credit, debit, adjust or bulk-settle any user ledger instantaneously across Firestore and WebSockets.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => onOpenLedgerTerminal({ operation: "credit" })}
            className="px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/40 flex items-center gap-2 transition-all active:scale-95"
          >
            <ArrowDownRight className="w-4 h-4" />
            <span>[+] Credit User</span>
          </button>
          <button
            onClick={() => onOpenLedgerTerminal({ operation: "debit" })}
            className="px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-950/40 flex items-center gap-2 transition-all active:scale-95"
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>[-] Debit User</span>
          </button>
          <button
            onClick={() => onOpenLedgerTerminal()}
            className="px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-lg shadow-amber-950/40 flex items-center gap-2 transition-all active:scale-95"
          >
            <Layers className="w-4 h-4" />
            <span>🌐 Bulk ALL Users</span>
          </button>
        </div>
      </div>

      {/* Aggregate Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-black/5 dark:border-white/5 shadow-sm">
          <div className="flex justify-between items-center text-xs font-bold uppercase text-slate-400 mb-2">
            <span>Total First Pacific Bank Deposits</span>
            <Building2 className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-black font-mono text-zinc-900 dark:text-white">
            ${totalLiquidity.toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Across {allUsers.length} enrolled sovereign accounts
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-black/5 dark:border-white/5 shadow-sm">
          <div className="flex justify-between items-center text-xs font-bold uppercase text-slate-400 mb-2">
            <span>Credited Volume</span>
            <ArrowDownRight className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black font-mono text-emerald-500">
            ${totalCredits.toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Total capital injected by sovereign treasury
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-black/5 dark:border-white/5 shadow-sm">
          <div className="flex justify-between items-center text-xs font-bold uppercase text-slate-400 mb-2">
            <span>Debited Volume</span>
            <ArrowUpRight className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black font-mono text-rose-500">
            ${totalDebits.toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Direct settlements & administrative debits
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-black/5 dark:border-white/5 shadow-sm">
          <div className="flex justify-between items-center text-xs font-bold uppercase text-slate-400 mb-2">
            <span>Real-Time Sync Engine</span>
            <Zap className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black font-mono text-amber-500">
            ACTIVE
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Zero-latency WebSocket & Firestore listener
          </div>
        </div>
      </div>

      {/* Real-time Ledger Accounts Table */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-black/5 dark:border-white/5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black uppercase tracking-wider text-zinc-900 dark:text-white">
              Sovereign Client Ledgers
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live balances and immediate 1-click administrative credit & debit actions
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <input
                type="text"
                placeholder="Search user or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-xl text-xs bg-slate-100 dark:bg-slate-800 border border-black/5 dark:border-white/5 text-zinc-900 dark:text-white focus:outline-none focus:border-primary w-48 sm:w-64"
              />
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400 pointer-events-none" />
            </div>
            <button
              onClick={loadAllAccounts}
              className="p-2 rounded-xl border border-black/5 dark:border-white/5 hover:bg-black/5 dark:hover:bg-white/5 text-slate-400 transition-colors"
              title="Refresh All Ledgers"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingLedgers ? "animate-spin text-primary" : ""}`} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-black/5 dark:border-white/5 text-slate-400 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4">Account Type & Number</th>
                <th className="py-3 px-4">KYC / Role</th>
                <th className="py-3 px-4 text-right">Available Balance</th>
                <th className="py-3 px-4 text-center">Real-Time Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5 dark:divide-white/5">
              {filteredUsers.map((user) => {
                const email = (user.email || user.profile?.email || "").toLowerCase().trim();
                const name = user.profile?.name || email.split("@")[0];
                const accounts = userAccountMap[email] || [];
                const primaryAct = accounts[0];
                const totalBal = accounts.reduce((acc, a) => acc + (Number(a.balance) || 0), 0);

                return (
                  <tr key={user.id || email} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs uppercase">
                          {name.substring(0, 2)}
                        </div>
                        <div>
                          <div className="font-bold text-zinc-900 dark:text-white">{name}</div>
                          <div className="text-[11px] font-mono text-slate-400">{email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {primaryAct ? (
                        <div>
                          <span className="font-bold text-slate-700 dark:text-slate-300 capitalize">
                            {primaryAct.type}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400 ml-1.5">
                            {primaryAct.accountNumber}
                          </span>
                          {accounts.length > 1 && (
                            <span className="ml-1 text-[10px] font-mono text-primary">
                              (+{accounts.length - 1} more)
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Core Checking</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                            user.profile?.kycStatus === "verified"
                              ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                              : "bg-amber-500/10 text-amber-500 border border-amber-500/20"
                          }`}
                        >
                          {user.profile?.kycStatus || "unverified"}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 uppercase">
                          {user.profile?.role || "client"}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-black text-sm text-zinc-900 dark:text-white">
                      ${totalBal.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => onOpenLedgerTerminal({ email, operation: "credit" })}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-emerald-500/10 hover:bg-emerald-500 hover:text-white text-emerald-500 border border-emerald-500/20 transition-all flex items-center gap-1"
                        >
                          <ArrowDownRight className="w-3 h-3" />
                          <span>Credit</span>
                        </button>
                        <button
                          onClick={() => onOpenLedgerTerminal({ email, operation: "debit" })}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-rose-500/10 hover:bg-rose-500 hover:text-white text-rose-500 border border-rose-500/20 transition-all flex items-center gap-1"
                        >
                          <ArrowUpRight className="w-3 h-3" />
                          <span>Debit</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
