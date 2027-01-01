import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Globe, Smartphone, ArrowUpRight, CheckCircle2, FileText, ChevronRight } from 'lucide-react';
import { Account, NotificationType } from '../types';

export interface DashboardInsurancePolicy {
  id: string;
  title: string;
  category: string;
  underwriter: string;
  coverageAmount: string;
  coverageValueUsd: number;
  deductible: string;
  monthlyPremium: number;
  status: 'Active' | 'Eligible';
  summary: string;
  features: string[];
}

export const SHARED_INSURANCE_STORAGE_KEY = 'fpb_insurance_policies_v1';
export const SHARED_CLAIMS_STORAGE_KEY = 'fpb_insurance_claims_v1';

export const DEFAULT_SHARED_POLICIES: DashboardInsurancePolicy[] = [
  {
    id: 'pol_travel',
    title: 'Sovereign Travel Shield',
    category: 'Global Medical & Evacuation',
    underwriter: 'AXA Global',
    coverageAmount: '$5,000,000',
    coverageValueUsd: 5000000,
    deductible: '$0.00',
    monthlyPremium: 85,
    status: 'Active',
    summary: 'Worldwide emergency medical evacuation, private aviation transport, and trip protection.',
    features: ['Private Jet Evacuation', 'Trip Cancellation (Any Reason)', 'Lost Luggage Concierge'],
  },
  {
    id: 'pol_cyber',
    title: 'Cyber-Vault Assurance',
    category: 'Wire Fraud & Identity Theft',
    underwriter: 'Chubb Cyber',
    coverageAmount: '$1,000,000',
    coverageValueUsd: 1000000,
    deductible: '$500.00',
    monthlyPremium: 120,
    status: 'Active',
    summary: 'Unauthorized wire reversal indemnity, legal defense coverage, and dark web surveillance.',
    features: ['Unauthorized Wire Reversal', 'Legal Defense Costs', 'Dark Web Monitoring'],
  },
  {
    id: 'pol_device',
    title: 'Purchase Protection Elite',
    category: 'Luxury Goods & Electronics',
    underwriter: 'Asurion Black',
    coverageAmount: '$50,000 / claim',
    coverageValueUsd: 50000,
    deductible: '$100.00',
    monthlyPremium: 45,
    status: 'Eligible',
    summary: '120-day theft and accidental damage protection with extended 2-year hardware warranty.',
    features: ['120-Day Accident Protection', 'Extended Warranty (+2 Years)', 'Porch Piracy Cover'],
  },
];

interface DashboardInsuranceWidgetProps {
  accounts: Account[];
  totalNetWorth?: number;
  addNotification?: (type: NotificationType, title: string, message: string) => void;
}

const getPolicyIcon = (id: string) => {
  if (id === 'pol_travel') return Globe;
  if (id === 'pol_cyber') return Lock;
  if (id === 'pol_device') return Smartphone;
  return ShieldCheck;
};

export const DashboardInsuranceWidget: React.FC<DashboardInsuranceWidgetProps> = ({
  accounts,
  totalNetWorth = 0,
  addNotification,
}) => {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<'all' | 'Active' | 'Eligible'>('all');
  const [expandedPolicyId, setExpandedPolicyId] = useState<string | null>(null);
  const [activatingId, setActivatingId] = useState<string | null>(null);

  const [policies, setPolicies] = useState<DashboardInsurancePolicy[]>(() => {
    try {
      const saved = localStorage.getItem(SHARED_INSURANCE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return DEFAULT_SHARED_POLICIES.map((def) => {
            const match = parsed.find((p: any) => p.id === def.id);
            return match ? { ...def, status: match.status === 'Active' ? 'Active' : 'Eligible' } : def;
          });
        }
      }
    } catch {
      // Fallback to defaults
    }
    return DEFAULT_SHARED_POLICIES;
  });

  useEffect(() => {
    const syncFromStorage = () => {
      try {
        const saved = localStorage.getItem(SHARED_INSURANCE_STORAGE_KEY);
        if (!saved) return;
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setPolicies(
            DEFAULT_SHARED_POLICIES.map((def) => {
              const match = parsed.find((p: any) => p.id === def.id);
              return match ? { ...def, status: match.status === 'Active' ? 'Active' : 'Eligible' } : def;
            }),
          );
        }
      } catch {
        // Ignore parse failure
      }
    };
    window.addEventListener('fpb_insurance_updated', syncFromStorage);
    return () => window.removeEventListener('fpb_insurance_updated', syncFromStorage);
  }, []);

  const cashReservesUsd = useMemo(() => {
    return (accounts || []).reduce((sum, acc) => sum + Math.max(0, Number(acc?.balance || 0)), 0);
  }, [accounts]);

  const fdicStatutoryCap = 250000;
  const intraFiIcsCap = 2500000;
  const insuredDepositLimit = cashReservesUsd > fdicStatutoryCap ? intraFiIcsCap : fdicStatutoryCap;
  const protectedDeposits = Math.min(cashReservesUsd, insuredDepositLimit);
  const coverageRatio = cashReservesUsd > 0 ? Math.min(100, Math.round((protectedDeposits / cashReservesUsd) * 100)) : 100;

  const activePolicies = useMemo(() => policies.filter((p) => p.status === 'Active'), [policies]);
  const totalPolicyCoverage = useMemo(
    () => activePolicies.reduce((sum, p) => sum + p.coverageValueUsd, 0),
    [activePolicies],
  );
  const totalMonthlyPremium = useMemo(
    () => activePolicies.reduce((sum, p) => sum + p.monthlyPremium, 0),
    [activePolicies],
  );

  const visiblePolicies = useMemo(() => {
    if (filter === 'all') return policies;
    return policies.filter((p) => p.status === filter);
  }, [policies, filter]);

  const handleActivatePolicy = (policy: DashboardInsurancePolicy) => {
    if (policy.status === 'Active') return;
    setActivatingId(policy.id);
    const updated = policies.map((p) => (p.id === policy.id ? { ...p, status: 'Active' as const } : p));
    setPolicies(updated);
    try {
      localStorage.setItem(
        SHARED_INSURANCE_STORAGE_KEY,
        JSON.stringify(updated.map((p) => ({ id: p.id, status: p.status }))),
      );
      window.dispatchEvent(new CustomEvent('fpb_insurance_updated'));
    } catch {
      // Ignore storage write error
    }
    if (addNotification) {
      addNotification(
        NotificationType.INSURANCE,
        'Coverage Bound',
        `${policy.title} (${policy.coverageAmount}) is now active on your account.`,
      );
    }
    setTimeout(() => setActivatingId(null), 300);
  };

  return (
    <section
      aria-label="Insurance and Asset Protection"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-7 text-slate-900 dark:text-slate-100 shadow-sm"
    >
      {/* Top Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
              Insurance &amp; Asset Protection
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400 mt-1">
              <span>Member FDIC &amp; IntraFi ICS Sweep</span>
              <span aria-hidden="true">·</span>
              <span>
                {activePolicies.length} of {policies.length} policies active
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-medium text-emerald-700 dark:text-emerald-400">
                {coverageRatio}% deposit coverage
              </span>
            </div>
          </div>
        </div>

        {/* Interactive Controls */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div
            role="tablist"
            aria-label="Filter insurance policies"
            className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700"
          >
            {(['all', 'Active', 'Eligible'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={filter === tab}
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab === 'all' ? 'All' : tab}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => navigate('/insurance?action=claim')}
            className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 min-h-[40px] cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>File a Claim</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/insurance')}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 min-h-[40px] cursor-pointer"
          >
            <span>Open Insurance Hub</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Key Protection Metrics Strip (Unnested, Hairline Divided) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 py-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Protected Cash Reserves</p>
          <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white tabular-nums font-mono">
            ${protectedDeposits.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            Limit ${insuredDepositLimit.toLocaleString('en-US')}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Policy Underwriting</p>
          <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white tabular-nums font-mono">
            ${totalPolicyCoverage.toLocaleString('en-US')}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Combined aggregate limit
          </p>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Monthly Protection Cost</p>
          <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white tabular-nums font-mono">
            ${totalMonthlyPremium.toFixed(2)}
            <span className="text-xs font-sans font-normal text-slate-500 dark:text-slate-400"> / mo</span>
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Auto-settled from checking
          </p>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Covered Net Worth</p>
          <p className="mt-1 text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums font-mono">
            ${Number(totalNetWorth || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            24-hour concierge claims SLA
          </p>
        </div>
      </div>

      {/* Policies Ledger List */}
      <div className="divide-y divide-slate-200 dark:divide-slate-800">
        {visiblePolicies.map((policy) => {
          const IconComponent = getPolicyIcon(policy.id);
          const isExpanded = expandedPolicyId === policy.id;
          const isActive = policy.status === 'Active';

          return (
            <div key={policy.id} className="py-4 first:pt-5 last:pb-1">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setExpandedPolicyId(isExpanded ? null : policy.id)}
                  className="flex items-start sm:items-center gap-3.5 text-left min-w-0 flex-1 cursor-pointer group"
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 shrink-0">
                    <IconComponent className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white group-hover:underline">
                        {policy.title}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                      <span className="text-xs text-slate-600 dark:text-slate-400">
                        {policy.underwriter}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {policy.category} — {policy.summary}
                    </p>
                  </div>
                </button>

                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between md:justify-end gap-5 shrink-0">
                  <div className="text-left md:text-right">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Coverage</p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums font-mono">
                      {policy.coverageAmount}
                    </p>
                  </div>

                  <div className="text-left md:text-right">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Premium</p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums font-mono">
                      ${policy.monthlyPremium.toFixed(2)}/mo
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {isActive ? (
                      <button
                        type="button"
                        onClick={() => navigate('/insurance')}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 min-h-[36px] px-2 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Active</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={activatingId === policy.id}
                        onClick={() => handleActivatePolicy(policy)}
                        className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 min-h-[36px] cursor-pointer disabled:opacity-60"
                      >
                        {activatingId === policy.id ? 'Activating...' : 'Activate Policy'}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {isExpanded && (
                <div className="mt-3 pl-0 sm:pl-[54px] flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      Deductible: <span className="font-mono tabular-nums">{policy.deductible}</span>
                    </span>
                    {policy.features.map((feat) => (
                      <React.Fragment key={feat}>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                        <span>{feat}</span>
                      </React.Fragment>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/insurance')}
                    className="text-xs font-semibold text-slate-900 dark:text-white hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    View certificate &amp; beneficiaries →
                  </button>
                </div>
              )}
            </div>
          );
        })}

        {visiblePolicies.length === 0 && (
          <div className="py-8 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No policies match the selected filter.
            </p>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="mt-3 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              Show All Policies
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default DashboardInsuranceWidget;
