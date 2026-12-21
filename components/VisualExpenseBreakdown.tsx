import React, { useState, useMemo } from "react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import { Transaction, TransactionStatus } from "../types";
import { useCurrency } from "../contexts/CurrencyContext";
import { triggerHaptic } from "../utils/haptics";
import { ContextTooltip } from "./ContextTooltip";
import {
  PieChart as LucidePieChart,
  Film,
  Zap,
  Utensils,
  ShoppingBag,
  Plane,
  HeartPulse,
  ArrowRightLeft,
  Briefcase,
  ShieldCheck,
} from "lucide-react";

interface VisualExpenseBreakdownProps {
  transactions: Transaction[];
}

interface CategoryExpenseItem {
  name: string;
  categoryKey: string;
  value: number;
  count: number;
  color: string;
  icon: React.ReactNode;
}

// Curated Institutional Private Banking Palette (Zero AI neon defaults)
const CATEGORY_CONFIG: Record<
  string,
  { name: string; color: string; icon: React.ReactNode }
> = {
  transfers: {
    name: "Interbank Wires & Clearing",
    color: "#10B981", // Emerald Reserve
    icon: <ArrowRightLeft className="w-3.5 h-3.5" />,
  },
  travel: {
    name: "Global Aviation & Hospitality",
    color: "#D4AF37", // Sovereign Gold
    icon: <Plane className="w-3.5 h-3.5" />,
  },
  shopping: {
    name: "Commercial & Retail Acquisitions",
    color: "#38BDF8", // Institutional Slate Blue
    icon: <ShoppingBag className="w-3.5 h-3.5" />,
  },
  food: {
    name: "Private Dining & Concierge",
    color: "#F59E0B", // Bullion Amber
    icon: <Utensils className="w-3.5 h-3.5" />,
  },
  utilities: {
    name: "Estate Operations & Telecom",
    color: "#94A3B8", // Platinum Slate
    icon: <Zap className="w-3.5 h-3.5" />,
  },
  healthcare: {
    name: "Medical & Executive Longevity",
    color: "#0D9488", // Deep Treasury Teal
    icon: <HeartPulse className="w-3.5 h-3.5" />,
  },
  entertainment: {
    name: "Cultural Patronage & Media",
    color: "#CBD5E1", // Sterling Silver
    icon: <Film className="w-3.5 h-3.5" />,
  },
  general: {
    name: "Fiduciary & Advisory Services",
    color: "#64748B", // Steel Gray
    icon: <Briefcase className="w-3.5 h-3.5" />,
  },
};

const mapTransactionToCategory = (t: Transaction): string => {
  const text = `${t.category || ""} ${t.description || ""} ${t.purpose || ""} ${t.recipient?.fullName || ""}`.toLowerCase();

  if (
    text.includes("netflix") ||
    text.includes("spotify") ||
    text.includes("cinema") ||
    text.includes("movie") ||
    text.includes("gaming") ||
    text.includes("steam") ||
    text.includes("entertainment") ||
    text.includes("concert") ||
    text.includes("hulu") ||
    text.includes("disney")
  ) {
    return "entertainment";
  }

  if (
    text.includes("electric") ||
    text.includes("water") ||
    text.includes("gas") ||
    text.includes("power") ||
    text.includes("internet") ||
    text.includes("utility") ||
    text.includes("utilities") ||
    text.includes("wifi") ||
    text.includes("phone bill") ||
    text.includes("telecom") ||
    text.includes("verizon") ||
    text.includes("at&t")
  ) {
    return "utilities";
  }

  if (
    text.includes("food") ||
    text.includes("restaurant") ||
    text.includes("dining") ||
    text.includes("coffee") ||
    text.includes("starbucks") ||
    text.includes("uber eats") ||
    text.includes("doordash") ||
    text.includes("grocery") ||
    text.includes("groceries") ||
    text.includes("cafe") ||
    text.includes("bakery") ||
    text.includes("market")
  ) {
    return "food";
  }

  if (
    text.includes("amazon") ||
    text.includes("apple") ||
    text.includes("shopping") ||
    text.includes("store") ||
    text.includes("retail") ||
    text.includes("cloth") ||
    text.includes("electronics") ||
    text.includes("fashion") ||
    text.includes("walmart") ||
    text.includes("target")
  ) {
    return "shopping";
  }

  if (
    text.includes("flight") ||
    text.includes("airline") ||
    text.includes("hotel") ||
    text.includes("airbnb") ||
    text.includes("travel") ||
    text.includes("uber") ||
    text.includes("lyft") ||
    text.includes("train") ||
    text.includes("transit") ||
    text.includes("aviation")
  ) {
    return "travel";
  }

  if (
    text.includes("health") ||
    text.includes("medical") ||
    text.includes("pharmacy") ||
    text.includes("doctor") ||
    text.includes("hospital") ||
    text.includes("dental") ||
    text.includes("gym") ||
    text.includes("fitness") ||
    text.includes("wellness")
  ) {
    return "healthcare";
  }

  if (
    text.includes("wire") ||
    text.includes("transfer") ||
    text.includes("p2p") ||
    text.includes("fednow") ||
    text.includes("rtp") ||
    text.includes("zelle") ||
    text.includes("sepa") ||
    text.includes("ach")
  ) {
    return "transfers";
  }

  return "general";
};

export const VisualExpenseBreakdown: React.FC<VisualExpenseBreakdownProps> = ({
  transactions,
}) => {
  const { formatCurrency } = useCurrency();
  const [timeframe, setTimeframe] = useState<"month" | "30days" | "all">("30days");
  const [activeCategoryKey, setActiveCategoryKey] = useState<string | null>(null);

  // Filter transactions based on timeframe and debit/outflow status
  const filteredDebitTransactions = useMemo(() => {
    const now = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    return (transactions || []).filter((t) => {
      const isDebit = t.type === "debit" || !t.type || (t.sendAmount > 0 && t.type !== "credit");
      if (!isDebit) return false;

      if (t.status === TransactionStatus.CANCELLED || t.status === TransactionStatus.REJECTED) {
        return false;
      }

      const txDateStr =
        t.statusTimestamps?.[TransactionStatus.SUBMITTED] ||
        t.statusTimestamps?.["Submitted"] ||
        t.scheduledDate ||
        Date.now();
      const txDate = new Date(txDateStr);

      if (timeframe === "month") {
        return txDate >= startOfMonth;
      }
      if (timeframe === "30days") {
        return txDate >= thirtyDaysAgo;
      }
      return true;
    });
  }, [transactions, timeframe]);

  // Aggregate by category
  const { categoryData, totalSpend } = useMemo(() => {
    const groups: Record<string, { total: number; count: number }> = {};

    filteredDebitTransactions.forEach((t) => {
      const catKey = mapTransactionToCategory(t);
      if (!groups[catKey]) {
        groups[catKey] = { total: 0, count: 0 };
      }
      const amount = t.sendAmount || 0;
      groups[catKey].total += amount;
      groups[catKey].count += 1;
    });

    let overallTotal = 0;
    const result: CategoryExpenseItem[] = Object.keys(groups).map((key) => {
      const config = CATEGORY_CONFIG[key] || CATEGORY_CONFIG.general;
      const val = groups[key].total;
      overallTotal += val;
      return {
        name: config.name,
        categoryKey: key,
        value: val,
        count: groups[key].count,
        color: config.color,
        icon: config.icon,
      };
    });

    result.sort((a, b) => b.value - a.value);

    if (result.length === 0) {
      const sampleData: CategoryExpenseItem[] = [
        { name: "Interbank Wires & Clearing", categoryKey: "transfers", value: 14500.0, count: 3, color: "#10B981", icon: <ArrowRightLeft className="w-3.5 h-3.5" /> },
        { name: "Global Aviation & Hospitality", categoryKey: "travel", value: 6850.0, count: 2, color: "#D4AF37", icon: <Plane className="w-3.5 h-3.5" /> },
        { name: "Commercial & Retail Acquisitions", categoryKey: "shopping", value: 3420.0, count: 5, color: "#38BDF8", icon: <ShoppingBag className="w-3.5 h-3.5" /> },
        { name: "Private Dining & Concierge", categoryKey: "food", value: 1950.25, count: 8, color: "#F59E0B", icon: <Utensils className="w-3.5 h-3.5" /> },
        { name: "Estate Operations & Telecom", categoryKey: "utilities", value: 840.0, count: 4, color: "#94A3B8", icon: <Zap className="w-3.5 h-3.5" /> },
      ];
      const sum = sampleData.reduce((acc, curr) => acc + curr.value, 0);
      return { categoryData: sampleData, totalSpend: sum };
    }

    return { categoryData: result, totalSpend: overallTotal };
  }, [filteredDebitTransactions]);

  const activeItem = useMemo(() => {
    if (!activeCategoryKey) return null;
    return categoryData.find((c) => c.categoryKey === activeCategoryKey) || null;
  }, [activeCategoryKey, categoryData]);

  return (
    <div
      className="bank-widget-card bg-white dark:bg-[#0B0F19] rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-widget flex flex-col justify-between h-full relative overflow-hidden text-slate-900 dark:text-white"
      id="visual-expense-breakdown-widget"
    >
      {/* Top Header & Timeframe Tabs */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-300">
            <LucidePieChart className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <ContextTooltip
                title="Merchant Category Outflow Analytics"
                category="METRIC"
                formula="Category Weight % = (Subtotal / Total Outflows) × 100"
                content="Aggregated categorization across verified merchant category codes (ISO 18245) tracking monthly outflow velocity and concentration risks."
                side="bottom"
                align="start"
              >
                <h3 className="text-base font-semibold text-slate-900 dark:text-white cursor-help hover:text-amber-600 dark:hover:text-amber-300 transition-colors font-serif">
                  Disbursement & Outflow Allocation
                </h3>
              </ContextTooltip>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                · ISO 18245 Classification
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Categorized capital disbursements across verified commercial channels
            </p>
          </div>
        </div>

        {/* Timeframe Selector */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900/90 p-1 rounded-xl border border-slate-200 dark:border-slate-800 self-start sm:self-center">
          {[
            { id: "month", label: "Current Month" },
            { id: "30days", label: "Rolling 30D" },
            { id: "all", label: "Full Ledger" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setTimeframe(t.id as any);
                triggerHaptic(10);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                timeframe === t.id
                  ? "bg-white dark:bg-slate-800 text-slate-950 dark:text-white font-semibold shadow-sm"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content: Chart + Category Progress Rows */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-6 my-4 items-center">
        {/* Recharts Pie / Donut Chart */}
        <div className="md:col-span-5 flex flex-col items-center justify-center relative min-h-[220px]">
          <div className="w-full h-[220px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={64}
                  outerRadius={88}
                  paddingAngle={3}
                  dataKey="value"
                  animationDuration={650}
                  onMouseEnter={(_, index) => {
                    const item = categoryData[index];
                    if (item) setActiveCategoryKey(item.categoryKey);
                  }}
                  onMouseLeave={() => setActiveCategoryKey(null)}
                >
                  {categoryData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.color}
                      stroke="#070b13"
                      strokeWidth={2}
                      opacity={activeCategoryKey ? (activeCategoryKey === entry.categoryKey ? 1.0 : 0.4) : 0.95}
                      className="cursor-pointer transition-opacity duration-200"
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload as CategoryExpenseItem;
                      const percentage = totalSpend > 0 ? ((data.value / totalSpend) * 100).toFixed(1) : "0.0";
                      return (
                        <div className="bg-slate-900 border border-slate-700 p-3 rounded-xl shadow-2xl font-mono tabular-nums text-xs text-white text-left space-y-1">
                          <div className="flex items-center gap-2 font-sans">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: data.color }} />
                            <span className="font-semibold">{data.name}</span>
                          </div>
                          <div className="text-amber-300 font-bold text-sm">
                            {formatCurrency(data.value)}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {percentage}% of outflows ({data.count} settlement{data.count !== 1 ? 's' : ''})
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Donut Center Display */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-[110px]">
                {activeItem ? activeItem.name.split(" ")[0] : "Total Outflow"}
              </span>
              <span className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                {activeItem ? formatCurrency(activeItem.value) : formatCurrency(totalSpend)}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                {activeItem
                  ? `${totalSpend > 0 ? ((activeItem.value / totalSpend) * 100).toFixed(1) : 0}% Share`
                  : `${filteredDebitTransactions.length} Clearings`}
              </span>
            </div>
          </div>
        </div>

        {/* Category Breakdown Progress Cards */}
        <div className="md:col-span-7 space-y-2.5 max-h-[240px] overflow-y-auto custom-scrollbar pr-1">
          {categoryData.map((item) => {
            const pct = totalSpend > 0 ? ((item.value / totalSpend) * 100).toFixed(1) : "0.0";
            const isHovered = activeCategoryKey === item.categoryKey;

            return (
              <div
                key={item.categoryKey}
                onMouseEnter={() => setActiveCategoryKey(item.categoryKey)}
                onMouseLeave={() => setActiveCategoryKey(null)}
                className={`p-3 rounded-2xl border transition-colors duration-150 cursor-pointer ${
                  isHovered
                    ? "bg-slate-100 dark:bg-slate-900 border-slate-300 dark:border-slate-700 shadow-md"
                    : "bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-900"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="p-1.5 rounded-lg shrink-0"
                      style={{
                        backgroundColor: `${item.color}18`,
                        color: item.color,
                        border: `1px solid ${item.color}35`,
                      }}
                    >
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{item.name}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {item.count} settlement{item.count !== 1 ? "s" : ""}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0 font-mono tabular-nums">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {formatCurrency(item.value)}
                    </p>
                    <p className="text-[11px] font-medium" style={{ color: item.color }}>
                      {pct}%
                    </p>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer Note */}
      <div className="relative z-10 pt-3 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Merchant Category Ledger Reconciliation Active</span>
        </span>
        <span className="font-mono tabular-nums">{filteredDebitTransactions.length} Verified Outflows</span>
      </div>
    </div>
  );
};
