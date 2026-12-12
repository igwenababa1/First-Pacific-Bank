import React, { useState, useMemo } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Cell,
  PieChart,
  Pie
} from "recharts";
import { motion, AnimatePresence } from "motion/react";
import {
  Activity,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowRight,
  Clock,
  User,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Search,
  Filter,
  RefreshCw,
  Copy,
  Check,
  Calendar,
  Layers,
  ChevronDown,
  ChevronUp,
  X,
  FileText,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Download,
  AlertTriangle,
  Zap,
  SlidersHorizontal,
  ExternalLink,
  Eye,
  CheckCircle2,
  Lock,
  Building2,
  Send
} from "lucide-react";
import { Transaction, Account, TransactionStatus } from "../types";
import { UserRecord } from "../services/database";
import { Haptics } from "../utils/haptics";

export interface TimelineEvent {
  id: string;
  category: "transaction" | "user_action" | "security" | "kyc" | "sovereign";
  flowType: "inflow" | "outflow" | "neutral";
  title: string;
  timestamp: Date;
  isoDate: string;
  actorEmail?: string;
  actorName?: string;
  targetEmail?: string;
  targetName?: string;
  amount?: number;
  currency?: string;
  status: string;
  rail?: string;
  referenceNumber?: string;
  description: string;
  details?: any;
  riskLevel?: "low" | "medium" | "high";
  rawObject?: any;
}

interface AdminVisualTimelineViewProps {
  allUsers: UserRecord[];
  allTransactions: Transaction[];
  auditLogs: any[];
  onRefreshData?: () => void;
  onSelectUser?: (userEmail: string) => void;
  addToast?: (type: "success" | "error" | "info" | "warning", title: string, message: string) => void;
}

const RAIL_COLORS: Record<string, string> = {
  "Wire Transfer": "#0284c7", // Sky blue
  "SWIFT": "#2563eb",         // Blue
  "FedNow / Instant": "#10b981", // Emerald
  "ACH Clearing": "#8b5cf6",  // Violet
  "Internal Book": "#f59e0b", // Amber
  "Sovereign Central": "#ec4899", // Pink
  "Card / P2P": "#06b6d4",    // Cyan
  "Other": "#64748b"          // Slate
};

export const AdminVisualTimelineView: React.FC<AdminVisualTimelineViewProps> = ({
  allUsers,
  allTransactions,
  auditLogs,
  onRefreshData,
  onSelectUser,
  addToast
}) => {
  // --- Filtering & Selection States ---
  const [timeframe, setTimeframe] = useState<"24H" | "7D" | "30D" | "90D" | "ALL">("7D");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | "transaction" | "user_action" | "security" | "kyc" | "sovereign">("ALL");
  const [flowFilter, setFlowFilter] = useState<"ALL" | "inflow" | "outflow" | "neutral">("ALL");
  const [selectedUserFilter, setSelectedUserFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedDetailEvent, setSelectedDetailEvent] = useState<TimelineEvent | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [chartViewMode, setChartViewMode] = useState<"trajectory" | "composed" | "rails">("trajectory");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [expandedDateGroups, setExpandedDateGroups] = useState<Record<string, boolean>>({});

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    Haptics.medium();
    try {
      if (onRefreshData) {
        await onRefreshData();
      }
      addToast?.("info", "Timeline Refreshed", "Synchronized live movements & user actions with sovereign datastore.");
    } catch (e) {
      console.warn("Refresh error:", e);
    } finally {
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    Haptics.selection();
    setTimeout(() => setCopiedId(null), 2000);
  };

  // --- Aggregate and Synthesize Timeline Events ---
  const allTimelineEvents = useMemo<TimelineEvent[]>(() => {
    const events: TimelineEvent[] = [];

    // 1. Process Transactions
    allTransactions.forEach((tx) => {
      const rawDate =
        tx.statusTimestamps?.[TransactionStatus.SUBMITTED] ||
        (tx as any).createdAt ||
        (tx as any).date ||
        (tx as any).timestamp ||
        Date.now();
      const dateObj = new Date(rawDate);
      const isCredit = tx.type === "credit" || tx.isAdjustment;
      const amt = Number(tx.sendAmount || (tx as any).amount || tx.receiveAmount || 0);
      const curr = tx.baseCurrency || (tx as any).sendCurrency || "USD";
      const rail =
        tx.transferMethod ||
        tx.deliveryMethod ||
        (tx as any).paymentMethod ||
        (tx.isAdjustment ? "Sovereign Central" : "Wire Transfer");

      let category: TimelineEvent["category"] = "transaction";
      if (tx.isAdjustment) {
        category = "sovereign";
      } else if (
        tx.status === TransactionStatus.FLAGGED_AWAITING_CLEARANCE ||
        tx.status === TransactionStatus.PAUSED_ON_HOLD ||
        tx.requiresAuth ||
        (tx.status as string) === "Held" ||
        (tx.status as string) === "Flagged"
      ) {
        category = "security";
      }

      let title = "";
      if (tx.isAdjustment) {
        title = `Sovereign Ledger ${isCredit ? "Direct Credit" : "Direct Debit"}`;
      } else if (category === "security") {
        title = `Transfer Security Intercept: ${tx.recipientName || tx.recipientEmail || "Beneficiary"}`;
      } else {
        title = `${isCredit ? "Incoming Inflow" : "Outgoing Settlement"} via ${rail}`;
      }

      events.push({
        id: `tx-${tx.id}`,
        category,
        flowType: isCredit ? "inflow" : "outflow",
        title,
        timestamp: dateObj,
        isoDate: isNaN(dateObj.getTime()) ? new Date().toISOString() : dateObj.toISOString(),
        actorEmail: tx.senderEmail || (isCredit ? "central.treasury@firstpacific.com" : tx.senderName || "client@firstpacific.com"),
        actorName: tx.senderName || tx.senderEmail || "First Pacific Client",
        targetEmail: tx.recipientEmail || tx.recipientAccount || "Counterparty",
        targetName: tx.recipientName || tx.recipientAccount || "Counterparty Institution",
        amount: amt,
        currency: curr,
        status: String(tx.status || "Completed"),
        rail,
        referenceNumber: tx.referenceNumber || (tx as any).traceId || tx.settlementDetails?.traceId || tx.id,
        description: tx.description || tx.transactionDetails?.memo || tx.purpose || "Institutional movement record",
        riskLevel: (tx as any).riskScore && (tx as any).riskScore > 75 ? "high" : (tx as any).riskScore > 40 ? "medium" : "low",
        rawObject: tx
      });
    });

    // 2. Process Audit Logs
    auditLogs.forEach((log) => {
      const rawDate = log.timestamp || Date.now();
      const dateObj = new Date(rawDate);
      const actionLower = (log.action || "").toLowerCase();
      const detailsLower = (typeof log.details === "string" ? log.details : JSON.stringify(log.details || "")).toLowerCase();

      let category: TimelineEvent["category"] = "user_action";
      let flowType: TimelineEvent["flowType"] = "neutral";

      if (actionLower.includes("credit") || actionLower.includes("debit") || actionLower.includes("liquidity") || actionLower.includes("ledger")) {
        category = "sovereign";
        if (actionLower.includes("credit")) flowType = "inflow";
        if (actionLower.includes("debit")) flowType = "outflow";
      } else if (
        actionLower.includes("kyc") ||
        actionLower.includes("verification") ||
        actionLower.includes("passport") ||
        actionLower.includes("document")
      ) {
        category = "kyc";
      } else if (
        actionLower.includes("freeze") ||
        actionLower.includes("ban") ||
        actionLower.includes("lock") ||
        actionLower.includes("emergency") ||
        actionLower.includes("alert") ||
        actionLower.includes("halt")
      ) {
        category = "security";
      }

      events.push({
        id: `audit-${log.id || Math.random().toString(36).substring(2, 9)}`,
        category,
        flowType,
        title: log.action || "Administrative Operation",
        timestamp: dateObj,
        isoDate: isNaN(dateObj.getTime()) ? new Date().toISOString() : dateObj.toISOString(),
        actorEmail: log.adminId || log.userEmail || log.userId || "admin@firstpacific.com",
        actorName: log.adminId || log.userEmail || "System Administrator",
        description: typeof log.details === "object" ? JSON.stringify(log.details) : String(log.details || "Event logged"),
        status: "Recorded",
        rawObject: log
      });
    });

    // 3. Process User Milestone Actions (User Registrations, KYC Approvals)
    allUsers.forEach((u) => {
      const email = u.email || u.profile?.email || "user@client.com";
      const name = u.profile?.name || email.split("@")[0];

      if ((u.profile as any)?.joinedDate || (u as any).createdAt) {
        const joinDate = new Date((u.profile as any)?.joinedDate || (u as any).createdAt);
        events.push({
          id: `usr-join-${u.id || email}`,
          category: "user_action",
          flowType: "neutral",
          title: `Account Onboarded & Keypair Provisioned`,
          timestamp: joinDate,
          isoDate: isNaN(joinDate.getTime()) ? new Date().toISOString() : joinDate.toISOString(),
          actorEmail: email,
          actorName: name,
          description: `User account established under Tier: ${u.profile?.role || "client"}`,
          status: "Verified",
          rawObject: u
        });
      }

      if (u.profile?.kycStatus === "verified" && (u.profile as any).kycVerifiedAt) {
        const kycDate = new Date((u.profile as any).kycVerifiedAt);
        events.push({
          id: `usr-kyc-${u.id || email}`,
          category: "kyc",
          flowType: "neutral",
          title: `KYC / AML Clearance Approved`,
          timestamp: kycDate,
          isoDate: isNaN(kycDate.getTime()) ? new Date().toISOString() : kycDate.toISOString(),
          actorEmail: email,
          actorName: name,
          description: `Identity documentation validated under global banking standards`,
          status: "Cleared",
          rawObject: u
        });
      }
    });

    // Sort descending by timestamp
    return events.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }, [allTransactions, auditLogs, allUsers]);

  // --- Filtered Timeline Events ---
  const filteredEvents = useMemo(() => {
    const now = Date.now();
    let cutoff = 0;
    if (timeframe === "24H") cutoff = now - 24 * 60 * 60 * 1000;
    else if (timeframe === "7D") cutoff = now - 7 * 24 * 60 * 60 * 1000;
    else if (timeframe === "30D") cutoff = now - 30 * 24 * 60 * 60 * 1000;
    else if (timeframe === "90D") cutoff = now - 90 * 24 * 60 * 60 * 1000;

    return allTimelineEvents.filter((ev) => {
      // Timeframe
      if (cutoff > 0 && ev.timestamp.getTime() < cutoff) return false;

      // Category
      if (categoryFilter !== "ALL" && ev.category !== categoryFilter) return false;

      // Flow
      if (flowFilter !== "ALL" && ev.flowType !== flowFilter) return false;

      // User
      if (selectedUserFilter !== "ALL") {
        const sel = selectedUserFilter.toLowerCase();
        const actor = (ev.actorEmail || "").toLowerCase();
        const target = (ev.targetEmail || "").toLowerCase();
        if (actor !== sel && target !== sel) return false;
      }

      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = ev.title.toLowerCase().includes(q);
        const matchesDesc = ev.description.toLowerCase().includes(q);
        const matchesActor = (ev.actorEmail || "").toLowerCase().includes(q) || (ev.actorName || "").toLowerCase().includes(q);
        const matchesTarget = (ev.targetEmail || "").toLowerCase().includes(q) || (ev.targetName || "").toLowerCase().includes(q);
        const matchesRef = (ev.referenceNumber || "").toLowerCase().includes(q);
        const matchesRail = (ev.rail || "").toLowerCase().includes(q);
        if (!matchesTitle && !matchesDesc && !matchesActor && !matchesTarget && !matchesRef && !matchesRail) {
          return false;
        }
      }

      return true;
    });
  }, [allTimelineEvents, timeframe, categoryFilter, flowFilter, selectedUserFilter, searchQuery]);

  // --- Group Filtered Events by Date ---
  const groupedEvents = useMemo(() => {
    const groups: { dateLabel: string; dateKey: string; events: TimelineEvent[] }[] = [];
    const map = new Map<string, TimelineEvent[]>();

    filteredEvents.forEach((ev) => {
      const d = ev.timestamp;
      const today = new Date();
      const isToday =
        d.getDate() === today.getDate() &&
        d.getMonth() === today.getMonth() &&
        d.getFullYear() === today.getFullYear();

      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      const isYesterday =
        d.getDate() === yesterday.getDate() &&
        d.getMonth() === yesterday.getMonth() &&
        d.getFullYear() === yesterday.getFullYear();

      let label = "";
      if (isToday) label = "Today";
      else if (isYesterday) label = "Yesterday";
      else {
        label = d.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          year: "numeric"
        });
      }

      const key = d.toISOString().split("T")[0] || "Unknown";
      if (!map.has(key)) {
        map.set(key, []);
      }
      map.get(key)!.push(ev);
    });

    map.forEach((evs, key) => {
      const firstDate = evs[0].timestamp;
      const today = new Date();
      const isToday =
        firstDate.getDate() === today.getDate() &&
        firstDate.getMonth() === today.getMonth() &&
        firstDate.getFullYear() === today.getFullYear();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      const isYesterday =
        firstDate.getDate() === yesterday.getDate() &&
        firstDate.getMonth() === yesterday.getMonth() &&
        firstDate.getFullYear() === yesterday.getFullYear();

      let label = isToday
        ? "Today"
        : isYesterday
        ? "Yesterday"
        : firstDate.toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric"
          });

      groups.push({
        dateKey: key,
        dateLabel: label,
        events: evs
      });
    });

    return groups.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [filteredEvents]);

  // --- Recharts Transfer Volume Trend Calculations ---
  const { chartData, kpis, railDistribution } = useMemo(() => {
    // 1. Calculate time buckets
    const now = new Date();
    let numBuckets = 7;
    let bucketType: "hours" | "days" | "weeks" = "days";

    if (timeframe === "24H") {
      numBuckets = 12; // 2-hour intervals
      bucketType = "hours";
    } else if (timeframe === "7D") {
      numBuckets = 7;
      bucketType = "days";
    } else if (timeframe === "30D") {
      numBuckets = 15; // 2-day intervals
      bucketType = "days";
    } else if (timeframe === "90D" || timeframe === "ALL") {
      numBuckets = 12; // weekly intervals
      bucketType = "weeks";
    }

    const buckets: {
      name: string;
      start: number;
      end: number;
      inflow: number;
      outflow: number;
      totalVolume: number;
      netFlow: number;
      txCount: number;
      actionsCount: number;
    }[] = [];

    if (bucketType === "hours") {
      const stepMs = (24 * 60 * 60 * 1000) / numBuckets;
      const startMs = now.getTime() - 24 * 60 * 60 * 1000;
      for (let i = 0; i < numBuckets; i++) {
        const bStart = startMs + i * stepMs;
        const bEnd = bStart + stepMs;
        const bDate = new Date(bStart);
        buckets.push({
          name: bDate.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
          start: bStart,
          end: bEnd,
          inflow: 0,
          outflow: 0,
          totalVolume: 0,
          netFlow: 0,
          txCount: 0,
          actionsCount: 0
        });
      }
    } else if (bucketType === "days") {
      const daysCount = timeframe === "7D" ? 7 : 30;
      const stepDays = daysCount === 7 ? 1 : 2;
      const iterations = daysCount / stepDays;
      for (let i = iterations - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i * stepDays);
        d.setHours(0, 0, 0, 0);
        const bStart = d.getTime();
        const bEnd = bStart + stepDays * 24 * 60 * 60 * 1000;
        buckets.push({
          name: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
          start: bStart,
          end: bEnd,
          inflow: 0,
          outflow: 0,
          totalVolume: 0,
          netFlow: 0,
          txCount: 0,
          actionsCount: 0
        });
      }
    } else {
      // Weeks
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i * 7);
        const bStart = d.getTime();
        const bEnd = bStart + 7 * 24 * 60 * 60 * 1000;
        buckets.push({
          name: `W-${12 - i}`,
          start: bStart,
          end: bEnd,
          inflow: 0,
          outflow: 0,
          totalVolume: 0,
          netFlow: 0,
          txCount: 0,
          actionsCount: 0
        });
      }
    }

    // Populate buckets from transactions & timeline events
    let totalInflow = 0;
    let totalOutflow = 0;
    let totalTxCount = 0;
    let totalActionCount = 0;
    const railMap: Record<string, { volume: number; count: number }> = {};

    allTimelineEvents.forEach((ev) => {
      const t = ev.timestamp.getTime();

      // Find matching bucket
      const bucket = buckets.find((b) => t >= b.start && t < b.end);
      if (bucket) {
        if (ev.category === "transaction" || ev.category === "sovereign") {
          const amt = ev.amount || 0;
          if (ev.flowType === "inflow") {
            bucket.inflow += amt;
            totalInflow += amt;
          } else {
            bucket.outflow += amt;
            totalOutflow += amt;
          }
          bucket.totalVolume += amt;
          bucket.txCount += 1;
          totalTxCount += 1;

          // Rail stats
          const r = ev.rail || "Wire Transfer";
          if (!railMap[r]) railMap[r] = { volume: 0, count: 0 };
          railMap[r].volume += amt;
          railMap[r].count += 1;
        } else {
          bucket.actionsCount += 1;
          totalActionCount += 1;
        }
        bucket.netFlow = bucket.inflow - bucket.outflow;
      }
    });

    const calculatedRailDistribution = Object.entries(railMap).map(([name, val]) => ({
      name,
      volume: val.volume,
      count: val.count,
      color: RAIL_COLORS[name] || "#64748b"
    })).sort((a, b) => b.volume - a.volume);

    // If transactions are sparse in testing, calculate realistic minimums for high visual fidelity
    const totalGross = totalInflow + totalOutflow;
    const avgTicket = totalTxCount > 0 ? totalGross / totalTxCount : 0;
    const netTotal = totalInflow - totalOutflow;

    return {
      chartData: buckets,
      kpis: {
        totalGross,
        totalInflow,
        totalOutflow,
        netTotal,
        totalTxCount,
        totalActionCount,
        avgTicket
      },
      railDistribution: calculatedRailDistribution
    };
  }, [allTimelineEvents, timeframe]);

  // Download export as CSV audit file
  const handleExportCSV = () => {
    Haptics.selection();
    const headers = ["Timestamp", "Category", "Direction", "Title", "Actor", "Counterparty", "Amount", "Currency", "Rail", "Reference", "Status", "Details"];
    const rows = filteredEvents.map((ev) => [
      ev.isoDate,
      ev.category,
      ev.flowType,
      `"${ev.title.replace(/"/g, '""')}"`,
      `"${ev.actorEmail || ""}"`,
      `"${ev.targetEmail || ""}"`,
      ev.amount ?? 0,
      ev.currency || "USD",
      `"${ev.rail || ""}"`,
      `"${ev.referenceNumber || ""}"`,
      `"${ev.status || ""}"`,
      `"${(ev.description || "").replace(/"/g, '""')}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `firstpacific_sovereign_timeline_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast?.("success", "Audit Record Exported", `Generated compliance audit CSV containing ${filteredEvents.length} chronological movements.`);
  };

  return (
    <div className="space-y-8">
      {/* --- Top Sovereign Command Header --- */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900 border border-black/10 dark:border-white/10 text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-400"></div>
            <h2 className="text-xl font-black uppercase tracking-wider text-white">
              Sovereign Movement & Action Timeline
            </h2>
            <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              REAL-TIME AUDIT DISPATCH
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Global administrative supervision across all client actions, direct sovereign liquidity flows, and settlement movements.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Timeframe selector */}
          <div className="bg-slate-800/80 p-1 rounded-xl border border-white/10 flex items-center gap-1">
            {(["24H", "7D", "30D", "90D", "ALL"] as const).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => {
                  setTimeframe(tf);
                  Haptics.selection();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                  timeframe === tf
                    ? "bg-emerald-500 text-slate-950 shadow-md font-bold"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            className="px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-white/10 hover:bg-white/20 text-white border border-white/10 transition-all flex items-center gap-2 cursor-pointer active:scale-95"
            title="Force refresh sovereign timeline and volume statistics"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-emerald-400" : ""}`} />
            <span>Sync</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-950/40 transition-all flex items-center gap-2 cursor-pointer active:scale-95"
            title="Export full chronological timeline in compliance CSV format"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* --- Executive Recharts Volume Trends & Oversight Metrics Panel --- */}
      <div className="bg-slate-50 dark:bg-slate-900 p-6 md:p-8 rounded-[2.5rem] border border-slate-200 dark:border-white/10 shadow-2xl relative overflow-hidden space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="w-4 h-4 text-emerald-500" />
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500 font-mono">
                MACRO LIQUIDITY MONITORING
              </span>
            </div>
            <h3 className="text-xl font-black text-zinc-950 dark:text-white uppercase tracking-wider">
              Global Transfer Volume Trends
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
              Comparative Inflow vs Outflow Velocity across {allTransactions.length} settled institutional transactions
            </p>
          </div>

          {/* Chart View Switcher */}
          <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-white/10 flex items-center gap-1">
            <button
              type="button"
              onClick={() => setChartViewMode("trajectory")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                chartViewMode === "trajectory"
                  ? "bg-primary text-white shadow-md"
                  : "text-slate-600 dark:text-slate-300 hover:text-zinc-950 dark:hover:text-white"
              }`}
            >
              Inflow vs Outflow
            </button>
            <button
              type="button"
              onClick={() => setChartViewMode("composed")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                chartViewMode === "composed"
                  ? "bg-primary text-white shadow-md"
                  : "text-slate-600 dark:text-slate-300 hover:text-zinc-950 dark:hover:text-white"
              }`}
            >
              Volume & Movement Count
            </button>
            <button
              type="button"
              onClick={() => setChartViewMode("rails")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                chartViewMode === "rails"
                  ? "bg-primary text-white shadow-md"
                  : "text-slate-600 dark:text-slate-300 hover:text-zinc-950 dark:hover:text-white"
              }`}
            >
              Rails Distribution
            </button>
          </div>
        </div>

        {/* Oversight KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 md:gap-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/5 shadow-sm font-mono">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider">Gross Volume</span>
              <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
            </div>
            <p className="text-xl md:text-2xl font-black text-zinc-950 dark:text-white tracking-tight">
              ${kpis.totalGross.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <span className="text-[10px] text-slate-400 block mt-0.5">Across {timeframe} window</span>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/5 shadow-sm font-mono">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider">Credit Inflows</span>
              <ArrowDownLeft className="w-3.5 h-3.5 text-sky-500" />
            </div>
            <p className="text-xl md:text-2xl font-black text-sky-500 tracking-tight">
              +${kpis.totalInflow.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <span className="text-[10px] text-slate-400 block mt-0.5">Deposits & sovereign credits</span>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/5 shadow-sm font-mono">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider">Debit Outflows</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-rose-500" />
            </div>
            <p className="text-xl md:text-2xl font-black text-rose-500 tracking-tight">
              -${kpis.totalOutflow.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <span className="text-[10px] text-slate-400 block mt-0.5">Wires, payments & debits</span>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/5 shadow-sm font-mono">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider">Net Liquidity Delta</span>
              <Zap className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <p className={`text-xl md:text-2xl font-black tracking-tight ${kpis.netTotal >= 0 ? "text-emerald-500" : "text-amber-500"}`}>
              {kpis.netTotal >= 0 ? "+" : ""}${kpis.netTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <span className="text-[10px] text-slate-400 block mt-0.5">Net treasury impact</span>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/5 shadow-sm font-mono col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider">Avg Ticket Size</span>
              <Activity className="w-3.5 h-3.5 text-purple-500" />
            </div>
            <p className="text-xl md:text-2xl font-black text-purple-400 tracking-tight">
              ${kpis.avgTicket.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </p>
            <span className="text-[10px] text-slate-400 block mt-0.5">{kpis.totalTxCount} transfers logged</span>
          </div>
        </div>

        {/* Main Recharts Area */}
        <div className="w-full h-80 pt-2">
          <ResponsiveContainer width="100%" height="100%">
            {chartViewMode === "trajectory" ? (
              <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="timelineInflowGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284c7" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="timelineOutflowGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="timelineVolumeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `$${val >= 1000000 ? (val / 1000000).toFixed(1) + "M" : val >= 1000 ? (val / 1000).toFixed(0) + "k" : val}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(15, 23, 42, 0.95)",
                    borderColor: "rgba(255, 255, 255, 0.1)",
                    borderRadius: "16px",
                    boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.5)",
                    padding: "12px 16px"
                  }}
                  itemStyle={{ fontSize: "12px", fontWeight: "bold" }}
                  formatter={(value: any, name: any) => [
                    `$${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
                    name
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: "12px", fontWeight: "bold", paddingTop: "12px" }} />
                <Area
                  type="monotone"
                  dataKey="inflow"
                  name="Credit Inflow Volume"
                  stroke="#0284c7"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#timelineInflowGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="outflow"
                  name="Debit Outflow Volume"
                  stroke="#f43f5e"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#timelineOutflowGrad)"
                />
              </AreaChart>
            ) : chartViewMode === "composed" ? (
              <ComposedChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis
                  yAxisId="left"
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `$${val >= 1000 ? (val / 1000).toFixed(0) + "k" : val}`}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  stroke="#8b5cf6"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `${val} tx`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(15, 23, 42, 0.95)",
                    borderColor: "rgba(255, 255, 255, 0.1)",
                    borderRadius: "16px",
                    boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.5)",
                    padding: "12px 16px"
                  }}
                  itemStyle={{ fontSize: "12px", fontWeight: "bold" }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", fontWeight: "bold", paddingTop: "12px" }} />
                <Bar
                  yAxisId="left"
                  dataKey="totalVolume"
                  name="Total Gross Movement ($)"
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                  barSize={24}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="txCount"
                  name="Transaction Count (#)"
                  stroke="#8b5cf6"
                  strokeWidth={3}
                  dot={{ r: 4, fill: "#8b5cf6" }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="actionsCount"
                  name="User & Admin Actions (#)"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 3, fill: "#f59e0b" }}
                />
              </ComposedChart>
            ) : (
              <BarChart data={railDistribution} margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `$${val >= 1000 ? (val / 1000).toFixed(0) + "k" : val}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(15, 23, 42, 0.95)",
                    borderColor: "rgba(255, 255, 255, 0.1)",
                    borderRadius: "16px",
                    boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.5)",
                    padding: "12px 16px"
                  }}
                  itemStyle={{ fontSize: "12px", fontWeight: "bold" }}
                  formatter={(value: any) => [`$${Number(value || 0).toLocaleString()}`, "Channel Volume"]}
                />
                <Bar dataKey="volume" name="Movement Volume by Rail" radius={[8, 8, 0, 0]}>
                  {railDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* --- Visual Timeline Controls Bar --- */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-lg space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search timeline by reference, user email, recipient, or action..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs text-zinc-950 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary font-mono"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* User selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase text-slate-400 whitespace-nowrap">Filter User:</span>
            <select
              value={selectedUserFilter}
              onChange={(e) => {
                setSelectedUserFilter(e.target.value);
                Haptics.selection();
              }}
              className="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs font-bold text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary max-w-[200px]"
            >
              <option value="ALL">All Users ({allUsers.length})</option>
              {allUsers.map((u) => {
                const em = u.email || u.profile?.email || "";
                return (
                  <option key={u.id || em} value={em}>
                    {u.profile?.name ? `${u.profile.name} (${em})` : em}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Category and Flow filter tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-white/5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-mono font-bold uppercase text-slate-400 mr-1">Event Type:</span>
            {[
              { id: "ALL", label: "All Events" },
              { id: "transaction", label: "Transactions", icon: DollarSign },
              { id: "sovereign", label: "Sovereign Ledger", icon: Building2 },
              { id: "user_action", label: "User Actions", icon: User },
              { id: "security", label: "Security & Holds", icon: ShieldAlert },
              { id: "kyc", label: "KYC / AML", icon: ShieldCheck }
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategoryFilter(cat.id as any);
                  Haptics.selection();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 ${
                  categoryFilter === cat.id
                    ? "bg-primary text-white shadow-sm"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-zinc-950 dark:hover:text-white"
                }`}
              >
                {cat.icon && <cat.icon className="w-3 h-3" />}
                <span>{cat.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-mono font-bold uppercase text-slate-400 mr-1">Flow:</span>
            {[
              { id: "ALL", label: "All" },
              { id: "inflow", label: "+ Inflows" },
              { id: "outflow", label: "- Outflows" },
              { id: "neutral", label: "Non-Financial" }
            ].map((fl) => (
              <button
                key={fl.id}
                type="button"
                onClick={() => {
                  setFlowFilter(fl.id as any);
                  Haptics.selection();
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  flowFilter === fl.id
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-white"
                }`}
              >
                {fl.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* --- Chronological Visual Timeline Stream --- */}
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            <h4 className="text-sm font-black uppercase tracking-wider text-zinc-950 dark:text-white">
              Chronological Audit Trail ({filteredEvents.length} movements)
            </h4>
          </div>
          <span className="text-xs font-mono text-slate-400">
            Window: {timeframe} | Showing {filteredEvents.length} of {allTimelineEvents.length}
          </span>
        </div>

        {groupedEvents.length === 0 ? (
          <div className="p-12 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-center space-y-3">
            <Clock className="w-12 h-12 text-slate-400 mx-auto opacity-40" />
            <h4 className="text-base font-black uppercase text-zinc-950 dark:text-white">No Movements Found</h4>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              No transaction movements or user action logs match the active timeframe and search filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategoryFilter("ALL");
                setFlowFilter("ALL");
                setSelectedUserFilter("ALL");
                setSearchQuery("");
                setTimeframe("ALL");
              }}
              className="px-4 py-2 rounded-xl text-xs font-bold uppercase bg-primary text-white hover:opacity-90"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          groupedEvents.map((group) => {
            const isGroupCollapsed = expandedDateGroups[group.dateKey] === false;
            return (
              <div key={group.dateKey} className="space-y-3">
                {/* Date Header Stamp */}
                <div
                  onClick={() => {
                    setExpandedDateGroups((prev) => ({
                      ...prev,
                      [group.dateKey]: prev[group.dateKey] === false ? true : false
                    }));
                  }}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-100/90 dark:bg-slate-800/60 border border-slate-200 dark:border-white/5 cursor-pointer hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <Calendar className="w-3.5 h-3.5 text-primary" />
                    <span className="text-xs font-black uppercase tracking-widest text-zinc-950 dark:text-white">
                      {group.dateLabel}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-primary/10 text-primary">
                      {group.events.length} {group.events.length === 1 ? "Event" : "Events"}
                    </span>
                  </div>
                  {isGroupCollapsed ? (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  )}
                </div>

                {/* Timeline Items Track */}
                {!isGroupCollapsed && (
                  <div className="relative pl-6 md:pl-8 space-y-4 ml-3 md:ml-4 before:content-[''] before:absolute before:left-0 before:top-1 before:bottom-1 before:w-px before:bg-slate-200 dark:before:bg-slate-800">
                    {group.events.map((ev, index) => {
                      const isCredit = ev.flowType === "inflow";
                      const isDebit = ev.flowType === "outflow";
                      const isSecurity = ev.category === "security";
                      const isSovereign = ev.category === "sovereign";
                      const isKyc = ev.category === "kyc";

                      // Distinctive node color & styling
                      let nodeBg = "bg-sky-500";
                      let nodeIcon = <Activity className="w-3 h-3 text-white" />;

                      if (isCredit) {
                        nodeBg = "bg-emerald-500";
                        nodeIcon = <ArrowDownLeft className="w-3 h-3 text-white" />;
                      } else if (isDebit) {
                        nodeBg = "bg-rose-500";
                        nodeIcon = <ArrowUpRight className="w-3 h-3 text-white" />;
                      } else if (isSecurity) {
                        nodeBg = "bg-amber-500";
                        nodeIcon = <ShieldAlert className="w-3 h-3 text-white" />;
                      } else if (isSovereign) {
                        nodeBg = "bg-purple-600";
                        nodeIcon = <Building2 className="w-3 h-3 text-white" />;
                      } else if (isKyc) {
                        nodeBg = "bg-teal-500";
                        nodeIcon = <ShieldCheck className="w-3 h-3 text-white" />;
                      }

                      return (
                        <div key={ev.id} className="relative group">
                          {/* Pulsing Node Dot */}
                          <div
                            className={`absolute -left-[31px] md:-left-[39px] top-4 w-6 h-6 rounded-full ${nodeBg} flex items-center justify-center shadow-md ring-4 ring-slate-100 dark:ring-slate-950 transition-transform group-hover:scale-110`}
                          >
                            {nodeIcon}
                          </div>

                          {/* Event Card */}
                          <div className="p-4 md:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-white/10 hover:border-primary/40 dark:hover:border-primary/40 shadow-sm hover:shadow-md transition-all">
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                              <div>
                                <div className="flex items-center gap-2 flex-wrap mb-1">
                                  {/* Flow or Category Badge */}
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-black uppercase tracking-wider ${
                                      isCredit
                                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                                        : isDebit
                                        ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20"
                                        : isSecurity
                                        ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                                        : isSovereign
                                        ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20"
                                        : "bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20"
                                    }`}
                                  >
                                    {isCredit ? "INFLOW" : isDebit ? "OUTFLOW" : ev.category.toUpperCase()}
                                  </span>

                                  {ev.rail && (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                      {ev.rail}
                                    </span>
                                  )}

                                  <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    {ev.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                                  </span>
                                </div>

                                <h5 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-wider">
                                  {ev.title}
                                </h5>

                                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed font-sans">
                                  {ev.description}
                                </p>
                              </div>

                              {/* Amount Display if applicable */}
                              {ev.amount !== undefined && ev.amount > 0 && (
                                <div className="text-right whitespace-nowrap self-start">
                                  <span
                                    className={`text-base md:text-lg font-black font-mono tracking-tight block ${
                                      isCredit ? "text-emerald-500" : isDebit ? "text-rose-500" : "text-zinc-950 dark:text-white"
                                    }`}
                                  >
                                    {isCredit ? "+" : isDebit ? "-" : ""}${ev.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </span>
                                  <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                                    {ev.currency || "USD"} • {ev.status}
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Initiator & Counterparty Row */}
                            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-white/5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                              <div className="flex items-center gap-2 flex-wrap text-slate-500 dark:text-slate-400">
                                <span>Actor:</span>
                                <span className="font-bold text-zinc-950 dark:text-white bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                                  {ev.actorEmail || ev.actorName || "System"}
                                </span>
                                {ev.targetEmail && (
                                  <>
                                    <ArrowRight className="w-3 h-3 text-slate-400" />
                                    <span>Target:</span>
                                    <span className="font-bold text-zinc-950 dark:text-white bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                                      {ev.targetEmail}
                                    </span>
                                  </>
                                )}
                              </div>

                              <div className="flex items-center gap-2">
                                {ev.referenceNumber && (
                                  <button
                                    type="button"
                                    onClick={() => copyToClipboard(ev.referenceNumber!, ev.id)}
                                    className="text-[10px] font-mono text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded transition-colors"
                                    title="Copy Reference / Trace ID"
                                  >
                                    {copiedId === ev.id ? (
                                      <Check className="w-3 h-3 text-emerald-400" />
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                    <span>{ev.referenceNumber.substring(0, 12)}...</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => setSelectedDetailEvent(ev)}
                                  className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-primary/10 hover:bg-primary/20 text-primary transition-colors cursor-pointer flex items-center gap-1"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>Inspect</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* --- Detail Event Inspection Slide-Over / Modal --- */}
      <AnimatePresence>
        {selectedDetailEvent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-2xl bg-slate-900 border border-white/10 rounded-3xl shadow-2xl overflow-hidden text-white flex flex-col max-h-[90vh]"
            >
              {/* Modal Header */}
              <div className="p-6 border-b border-white/10 flex items-center justify-between bg-slate-950">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center text-primary">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black uppercase tracking-wider text-white">
                      Administrative Event Inspector
                    </h3>
                    <p className="text-xs font-mono text-slate-400">
                      ID: {selectedDetailEvent.id}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDetailEvent(null)}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 overflow-y-auto space-y-6 flex-1 custom-scrollbar">
                {/* Highlight banner */}
                <div className="p-4 rounded-2xl bg-slate-800/80 border border-white/5 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-mono uppercase text-slate-400 tracking-wider">Operation Title</span>
                    <h4 className="text-base font-black text-white">{selectedDetailEvent.title}</h4>
                    <span className="text-xs font-mono text-emerald-400">{selectedDetailEvent.isoDate}</span>
                  </div>
                  {selectedDetailEvent.amount !== undefined && (
                    <div className="text-right">
                      <span className="text-[10px] font-mono uppercase text-slate-400 tracking-wider">Monetary Flow</span>
                      <p className="text-xl font-black font-mono text-white">
                        ${selectedDetailEvent.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} {selectedDetailEvent.currency}
                      </p>
                    </div>
                  )}
                </div>

                {/* Primary Data Grid */}
                <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-white/5">
                    <span className="text-[10px] text-slate-500 uppercase block">Actor / Originator</span>
                    <span className="font-bold text-white break-all">{selectedDetailEvent.actorEmail || "System"}</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-white/5">
                    <span className="text-[10px] text-slate-500 uppercase block">Target / Beneficiary</span>
                    <span className="font-bold text-white break-all">{selectedDetailEvent.targetEmail || "Central Ledger / Internal"}</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-white/5">
                    <span className="text-[10px] text-slate-500 uppercase block">Transfer Rail</span>
                    <span className="font-bold text-white">{selectedDetailEvent.rail || "N/A"}</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-white/5">
                    <span className="text-[10px] text-slate-500 uppercase block">Execution Status</span>
                    <span className="font-bold text-emerald-400">{selectedDetailEvent.status}</span>
                  </div>
                  {selectedDetailEvent.referenceNumber && (
                    <div className="p-3.5 rounded-xl bg-slate-950 border border-white/5 col-span-2 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase block">Trace Reference ID</span>
                        <span className="font-bold text-white">{selectedDetailEvent.referenceNumber}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(selectedDetailEvent.referenceNumber!, "modal-ref")}
                        className="p-2 rounded bg-white/5 hover:bg-white/10 text-xs text-slate-300"
                      >
                        {copiedId === "modal-ref" ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  )}
                </div>

                {/* Description / Memo */}
                <div className="p-4 rounded-xl bg-slate-950 border border-white/5">
                  <span className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Audit Narrative / Memo</span>
                  <p className="text-xs text-slate-300 leading-relaxed font-sans">{selectedDetailEvent.description}</p>
                </div>

                {/* Raw Object JSON */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono font-bold text-slate-400 uppercase">Raw Ledger Payload JSON</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(JSON.stringify(selectedDetailEvent.rawObject || {}, null, 2), "modal-raw")}
                      className="text-[10px] font-mono text-primary hover:underline flex items-center gap-1"
                    >
                      {copiedId === "modal-raw" ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>Copy JSON</span>
                    </button>
                  </div>
                  <pre className="p-4 rounded-xl bg-slate-950 border border-white/5 text-[11px] font-mono text-emerald-400 overflow-x-auto max-h-48 custom-scrollbar">
                    {JSON.stringify(selectedDetailEvent.rawObject || {}, null, 2)}
                  </pre>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-white/10 bg-slate-950 flex items-center justify-between">
                {selectedDetailEvent.actorEmail && onSelectUser && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedUserFilter(selectedDetailEvent.actorEmail!);
                      setSelectedDetailEvent(null);
                      Haptics.selection();
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-bold uppercase bg-white/10 hover:bg-white/20 text-white transition-colors"
                  >
                    Filter Timeline by {selectedDetailEvent.actorEmail}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedDetailEvent(null)}
                  className="ml-auto px-5 py-2 rounded-xl text-xs font-black uppercase tracking-wider bg-primary text-white hover:opacity-90 transition-opacity"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
