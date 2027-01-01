import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Tag,
  Plus,
  Pencil,
  Trash2,
  Star,
  CheckCircle2,
  AlertTriangle,
  Users,
  X,
  Wand2,
  DollarSign,
  Ban,
  ShieldCheck,
} from 'lucide-react';
import {
  HolidayId,
  SeasonalPromo,
  SeasonalPromoCategory,
  PromoBenefitType,
  PromoEnrollmentRecord,
  PROMO_CATEGORY_LABELS,
  formatPromoExpiry,
  getPromoCategoryLabel,
  generateRealisticOfferCode,
  HOLIDAY_PRESETS,
} from '../utils/celebrations';
import { authFetch } from '../services/authSession';

interface AdminPromosManagerProps {
  selectedHoliday: HolidayId;
  onPromosChanged?: (promos: SeasonalPromo[]) => void;
  notify?: (text: string, type?: 'success' | 'error' | 'info') => void;
}

const ACCOUNT_TYPE_OPTIONS = [
  { id: 'checking', label: 'Checking' },
  { id: 'savings', label: 'Savings' },
  { id: 'cd', label: 'Term CD' },
  { id: 'business', label: 'Business' },
  { id: 'credit', label: 'Credit / Card' },
];

const BENEFIT_TYPE_LABELS: Record<PromoBenefitType, string> = {
  apy_boost: 'APY Rate Boost',
  cash_bonus: 'Cash Bonus Credit',
  fee_waiver: 'Wire / Fee Waiver',
  cashback: 'Card Cashback',
  referral: 'Referral Bonus',
  fixed_cd: 'Fixed CD Rate',
};

const ENROLLMENT_STATUS_BADGE: Record<string, string> = {
  enrolled: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-700/50',
  qualifying: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-700/50',
  qualified: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-700/50',
  rewarded: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-900/40 dark:text-emerald-200 dark:border-emerald-600/60',
  expired: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
  revoked: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-700/50',
};

const EMPTY_DRAFT: Omit<SeasonalPromo, 'id'> = {
  holidayId: 'christmas',
  category: 'savings',
  benefitType: 'apy_boost',
  headlineValue: '',
  headlineLabel: '',
  title: '',
  subtitle: '',
  promoCode: '',
  minimumDeposit: '',
  validFrom: '',
  validThrough: '2027-12-31',
  maxRedemptions: 0,
  minAmountUsd: 0,
  bonusAmountUsd: 0,
  boostedApyPercent: 0,
  feeWaiverCount: 0,
  durationDays: 90,
  eligibleAccountTypes: ['checking', 'savings'],
  eligibleCountries: [],
  singleUsePerUser: true,
  eligibility: 'Personal & Private Banking clients',
  termsSummary:
    'Promotional terms apply to eligible accounts in good standing. Variable APYs may change without notice. Member FDIC.',
  highlights: [
    'Member FDIC insured up to applicable limits',
    'Real-time digital enrollment confirmation',
    'No hidden setup or maintenance fees',
  ],
  ctaLabel: 'Enroll in Offer',
  isFeatured: false,
  active: true,
};

export const AdminPromosManager: React.FC<AdminPromosManagerProps> = ({
  selectedHoliday,
  onPromosChanged,
  notify,
}) => {
  const effectiveHoliday: Exclude<HolidayId, 'none'> =
    selectedHoliday && selectedHoliday !== 'none' ? selectedHoliday : 'christmas';

  const [allPromos, setAllPromos] = useState<SeasonalPromo[]>([]);
  const [recentEnrollments, setRecentEnrollments] = useState<PromoEnrollmentRecord[]>([]);
  const [totalEnrollments, setTotalEnrollments] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [busyEnrollmentId, setBusyEnrollmentId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [editorOpen, setEditorOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [countriesInput, setCountriesInput] = useState<string>('');
  const [draft, setDraft] = useState<Omit<SeasonalPromo, 'id'>>({
    ...EMPTY_DRAFT,
    holidayId: effectiveHoliday,
  });

  const emitChange = useCallback(
    (list: SeasonalPromo[]) => {
      if (onPromosChanged) onPromosChanged(list);
    },
    [onPromosChanged]
  );

  const loadPromos = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await authFetch('/api/admin/promos');
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Unable to load seasonal promotions.');
      }
      const list: SeasonalPromo[] = Array.isArray(data.promos) ? data.promos : [];
      setAllPromos(list);
      setRecentEnrollments(Array.isArray(data.recentEnrollments) ? data.recentEnrollments : []);
      setTotalEnrollments(Number(data.totalEnrollments || 0));
      emitChange(list);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to load promotions.');
    } finally {
      setIsLoading(false);
    }
  }, [emitChange]);

  useEffect(() => {
    void loadPromos();
  }, [loadPromos]);

  const holidayPromos = useMemo(
    () =>
      allPromos
        .filter((p) => p.holidayId === effectiveHoliday)
        .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured)),
    [allPromos, effectiveHoliday]
  );

  const openCreate = () => {
    setEditingId(null);
    setCountriesInput('');
    setDraft({
      ...EMPTY_DRAFT,
      holidayId: effectiveHoliday,
      promoCode: generateRealisticOfferCode(effectiveHoliday),
      isFeatured: holidayPromos.length === 0,
    });
    setErrorMsg(null);
    setEditorOpen(true);
  };

  const openEdit = (promo: SeasonalPromo) => {
    setEditingId(promo.id);
    setCountriesInput((promo.eligibleCountries || []).join(', '));
    setDraft({
      holidayId: promo.holidayId,
      category: promo.category,
      benefitType: promo.benefitType || 'cash_bonus',
      headlineValue: promo.headlineValue,
      headlineLabel: promo.headlineLabel,
      title: promo.title,
      subtitle: promo.subtitle,
      promoCode: promo.promoCode,
      minimumDeposit: promo.minimumDeposit,
      validFrom: promo.validFrom || '',
      validThrough: promo.validThrough,
      maxRedemptions: promo.maxRedemptions || 0,
      minAmountUsd: promo.minAmountUsd || 0,
      bonusAmountUsd: promo.bonusAmountUsd || 0,
      boostedApyPercent: promo.boostedApyPercent || 0,
      feeWaiverCount: promo.feeWaiverCount || 0,
      durationDays: promo.durationDays || 90,
      eligibleAccountTypes: promo.eligibleAccountTypes || ['checking', 'savings'],
      eligibleCountries: promo.eligibleCountries || [],
      singleUsePerUser: promo.singleUsePerUser !== false,
      eligibility: promo.eligibility,
      termsSummary: promo.termsSummary,
      highlights: promo.highlights || [],
      ctaLabel: promo.ctaLabel,
      isFeatured: promo.isFeatured,
      active: promo.active,
    });
    setErrorMsg(null);
    setEditorOpen(true);
  };

  const toggleAccountType = (typeId: string) => {
    setDraft((prev) => {
      const current = prev.eligibleAccountTypes || [];
      const exists = current.includes(typeId);
      const next = exists ? current.filter((t) => t !== typeId) : [...current, typeId];
      return { ...prev, eligibleAccountTypes: next };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!draft.title.trim() || !draft.headlineValue.trim() || !draft.promoCode.trim()) {
      setErrorMsg('Please enter an offer title, headline rate/bonus, and offer code.');
      return;
    }

    const parsedCountries = countriesInput
      .split(',')
      .map((c) => c.trim().toUpperCase())
      .filter((c) => /^[A-Z]{2}$/.test(c));

    setIsSaving(true);
    try {
      const res = await authFetch('/api/admin/promos/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          ...draft,
          holidayId: effectiveHoliday,
          promoCode: draft.promoCode.trim().toUpperCase(),
          eligibleCountries: parsedCountries,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Unable to save promotion.');
      }
      if (Array.isArray(data.promos)) {
        setAllPromos(data.promos);
        emitChange(data.promos);
      } else {
        await loadPromos();
      }
      setEditorOpen(false);
      notify?.(
        editingId
          ? `Updated "${draft.title}" and synced live to customers.`
          : `Published "${draft.title}" (${draft.promoCode}) live for ${HOLIDAY_PRESETS[effectiveHoliday]?.shortTitle || effectiveHoliday}.`,
        'success'
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to save promotion.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggle = async (promo: SeasonalPromo, field: 'active' | 'isFeatured') => {
    setErrorMsg(null);
    try {
      const res = await authFetch('/api/admin/promos/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: promo.id,
          field,
          value: !promo[field],
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Unable to update offer.');
      }
      if (Array.isArray(data.promos)) {
        setAllPromos(data.promos);
        emitChange(data.promos);
      }
      notify?.(
        field === 'isFeatured'
          ? `"${promo.title}" is now the featured offer for emails and dashboard.`
          : `"${promo.title}" is now ${!promo.active ? 'active' : 'paused'}.`,
        'success'
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to update offer.');
    }
  };

  const handleDelete = async (promo: SeasonalPromo) => {
    setErrorMsg(null);
    try {
      const res = await authFetch(`/api/admin/promos/${encodeURIComponent(promo.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Unable to delete offer.');
      }
      if (Array.isArray(data.promos)) {
        setAllPromos(data.promos);
        emitChange(data.promos);
      }
      notify?.(`Removed "${promo.title}".`, 'info');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to delete offer.');
    }
  };

  const handleEnrollmentAction = async (
    enr: PromoEnrollmentRecord,
    action: 'mark_qualified' | 'issue_bonus' | 'revoke'
  ) => {
    setErrorMsg(null);
    setBusyEnrollmentId(enr.id);
    try {
      const res = await authFetch(`/api/admin/promos/enrollments/${encodeURIComponent(enr.id)}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          amount: action === 'issue_bonus' ? (enr.bonusAmountUsd || undefined) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || `Failed to run ${action}.`);
      }
      if (data.enrollment) {
        setRecentEnrollments((prev) =>
          prev.map((item) => (item.id === enr.id ? (data.enrollment as PromoEnrollmentRecord) : item))
        );
      }
      notify?.(
        action === 'issue_bonus'
          ? `Credited bonus to ${enr.userName} (Tx: ${data.txId || 'posted'}).`
          : action === 'mark_qualified'
          ? `Marked ${enr.referenceId} as qualified.`
          : `Revoked enrollment ${enr.referenceId}.`,
        'success'
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Enrollment action failed.');
      notify?.(err?.message || 'Enrollment action failed.', 'error');
    } finally {
      setBusyEnrollmentId(null);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-slate-600 dark:text-slate-300" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Seasonal Offer Codes — {HOLIDAY_PRESETS[effectiveHoliday]?.shortTitle || effectiveHoliday}
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Configure authentic banking offer codes with caps, validity windows, account rules, automated qualification checks, and real ledger bonus payouts.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium tabular-nums text-slate-600 dark:text-slate-300">
            <Users className="w-3.5 h-3.5 text-slate-400" />
            {totalEnrollments} active enrollments
          </span>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Offer Code
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 dark:border-rose-700/60 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Promo List */}
      {isLoading && holidayPromos.length === 0 ? (
        <div className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
          Loading seasonal offer codes...
        </div>
      ) : holidayPromos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
          No offer codes configured for this holiday yet. Click &ldquo;Add Offer Code&rdquo; to publish one live.
        </div>
      ) : (
        <div className="divide-y divide-slate-200/80 dark:divide-slate-800 border-t border-b border-slate-200/80 dark:border-slate-800">
          {holidayPromos.map((promo) => (
            <div
              key={promo.id}
              className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <span>{getPromoCategoryLabel(promo.category)}</span>
                  <span>·</span>
                  <span className="font-mono text-slate-800 dark:text-slate-100 font-bold">
                    {promo.promoCode}
                  </span>
                  <span>·</span>
                  <span className="tabular-nums">Ends {formatPromoExpiry(promo.validThrough)}</span>
                  <span>·</span>
                  <span className="tabular-nums text-slate-700 dark:text-slate-300">
                    {promo.enrollmentCount || 0}
                    {promo.maxRedemptions && promo.maxRedemptions > 0 ? ` / ${promo.maxRedemptions}` : ''} redeemed
                  </span>
                  {promo.eligibleCountries && promo.eligibleCountries.length > 0 && (
                    <>
                      <span>·</span>
                      <span>{promo.eligibleCountries.join(', ')}</span>
                    </>
                  )}
                  {!promo.active && (
                    <>
                      <span>·</span>
                      <span className="text-amber-700 dark:text-amber-400 font-semibold">Paused</span>
                    </>
                  )}
                </div>
                <div className="flex flex-wrap items-baseline gap-2.5 mt-1">
                  <span className="text-base font-serif font-bold tabular-nums text-slate-950 dark:text-white">
                    {promo.headlineValue}
                  </span>
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {promo.title}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-1">
                  {promo.subtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleToggle(promo, 'isFeatured')}
                  title={promo.isFeatured ? 'Featured in emails & hero' : 'Set as featured offer'}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                    promo.isFeatured
                      ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-600/50'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
                >
                  <Star className={`w-3 h-3 ${promo.isFeatured ? 'fill-current' : ''}`} />
                  {promo.isFeatured ? 'Featured' : 'Feature'}
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={promo.active}
                  onClick={() => void handleToggle(promo, 'active')}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    promo.active ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                  title={promo.active ? 'Pause offer' : 'Activate offer'}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                      promo.active ? 'translate-x-4' : 'translate-x-1'
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => openEdit(promo)}
                  aria-label={`Edit ${promo.title}`}
                  className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => void handleDelete(promo)}
                  aria-label={`Delete ${promo.title}`}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Advanced Offer Code Editor Form */}
      {editorOpen && (
        <form
          onSubmit={handleSave}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              {editingId ? 'Edit Offer Code Rules' : 'New Banking Offer Code'}
            </h4>
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="p-1 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={draft.category}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, category: e.target.value as SeasonalPromoCategory }))
                }
                className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-2.5 py-2"
              >
                {(Object.keys(PROMO_CATEGORY_LABELS) as SeasonalPromoCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {PROMO_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Benefit Mechanic
              </label>
              <select
                value={draft.benefitType || 'cash_bonus'}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, benefitType: e.target.value as PromoBenefitType }))
                }
                className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-2.5 py-2"
              >
                {(Object.keys(BENEFIT_TYPE_LABELS) as PromoBenefitType[]).map((bt) => (
                  <option key={bt} value={bt}>
                    {BENEFIT_TYPE_LABELS[bt]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Headline Rate / Bonus *
              </label>
              <input
                type="text"
                required
                placeholder="e.g., 4.85% APY or $500"
                value={draft.headlineValue}
                onChange={(e) => setDraft((prev) => ({ ...prev, headlineValue: e.target.value }))}
                className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Offer Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g., Holiday Premier Savings Boost"
                value={draft.title}
                onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Offer Code *
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="FPB-HOL-8K4M"
                  value={draft.promoCode}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, promoCode: e.target.value.toUpperCase() }))
                  }
                  className="flex-1 text-xs font-mono font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2"
                />
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      promoCode: generateRealisticOfferCode(effectiveHoliday),
                    }))
                  }
                  title="Generate unique bank offer code"
                  className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  Generate
                </button>
              </div>
            </div>
          </div>

          {/* Numeric Bank Rules */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Valid From
              </label>
              <input
                type="date"
                value={draft.validFrom || ''}
                onChange={(e) => setDraft((prev) => ({ ...prev, validFrom: e.target.value }))}
                className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-2.5 py-2"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Valid Through *
              </label>
              <input
                type="date"
                required
                value={draft.validThrough}
                onChange={(e) => setDraft((prev) => ({ ...prev, validThrough: e.target.value }))}
                className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-2.5 py-2"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Max Uses (0 = ∞)
              </label>
              <input
                type="number"
                min={0}
                value={draft.maxRedemptions ?? 0}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, maxRedemptions: Math.max(0, Number(e.target.value) || 0) }))
                }
                className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Term (Days)
              </label>
              <input
                type="number"
                min={7}
                max={730}
                value={draft.durationDays ?? 90}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, durationDays: Math.max(7, Number(e.target.value) || 90) }))
                }
                className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Min Balance ($)
              </label>
              <input
                type="number"
                min={0}
                step="1"
                value={draft.minAmountUsd ?? 0}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, minAmountUsd: Math.max(0, Number(e.target.value) || 0) }))
                }
                className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Bonus Payout ($)
              </label>
              <input
                type="number"
                min={0}
                step="1"
                value={draft.bonusAmountUsd ?? 0}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, bonusAmountUsd: Math.max(0, Number(e.target.value) || 0) }))
                }
                className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Boosted APY (%)
              </label>
              <input
                type="number"
                min={0}
                step="0.05"
                value={draft.boostedApyPercent ?? 0}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, boostedApyPercent: Math.max(0, Number(e.target.value) || 0) }))
                }
                className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Fee Waivers
              </label>
              <input
                type="number"
                min={0}
                max={20}
                value={draft.feeWaiverCount ?? 0}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, feeWaiverCount: Math.max(0, Number(e.target.value) || 0) }))
                }
                className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Eligible Account Types
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ACCOUNT_TYPE_OPTIONS.map((opt) => {
                  const selected = (draft.eligibleAccountTypes || []).includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleAccountType(opt.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#012169] text-white border-[#012169] dark:bg-white dark:text-slate-900 dark:border-white'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Eligible Countries (ISO-2, blank = Global)
              </label>
              <input
                type="text"
                placeholder="e.g., US, GB, CA"
                value={countriesInput}
                onChange={(e) => setCountriesInput(e.target.value.toUpperCase())}
                className="w-full text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Headline Label
              </label>
              <input
                type="text"
                placeholder="e.g., High-Yield Savings"
                value={draft.headlineLabel}
                onChange={(e) => setDraft((prev) => ({ ...prev, headlineLabel: e.target.value }))}
                className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Minimum Label
              </label>
              <input
                type="text"
                placeholder="e.g., $5,000 minimum"
                value={draft.minimumDeposit}
                onChange={(e) => setDraft((prev) => ({ ...prev, minimumDeposit: e.target.value }))}
                className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Button Label
              </label>
              <input
                type="text"
                placeholder="Enroll in Offer"
                value={draft.ctaLabel}
                onChange={(e) => setDraft((prev) => ({ ...prev, ctaLabel: e.target.value }))}
                className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Short Offer Summary
            </label>
            <textarea
              rows={2}
              value={draft.subtitle}
              onChange={(e) => setDraft((prev) => ({ ...prev, subtitle: e.target.value }))}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Terms &amp; APY/APR Disclosures
            </label>
            <textarea
              rows={2}
              value={draft.termsSummary}
              onChange={(e) => setDraft((prev) => ({ ...prev, termsSummary: e.target.value }))}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 dark:text-slate-200">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.isFeatured}
                  onChange={(e) => setDraft((prev) => ({ ...prev, isFeatured: e.target.checked }))}
                />
                Feature in Email &amp; Hero
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.singleUsePerUser !== false}
                  onChange={(e) => setDraft((prev) => ({ ...prev, singleUsePerUser: e.target.checked }))}
                />
                One per Client
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.active}
                  onChange={(e) => setDraft((prev) => ({ ...prev, active: e.target.checked }))}
                />
                Active Live
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 cursor-pointer disabled:opacity-60"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isSaving ? 'Saving...' : editingId ? 'Save Rules' : 'Publish Offer Code'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Recent Real-Time Enrollments & Treasury Payout Actions */}
      {recentEnrollments.length > 0 && (
        <div className="pt-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
            Client Offer Redemptions &amp; Payout Controls
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3 font-semibold">Reference</th>
                  <th className="py-2 pr-3 font-semibold">Client &amp; Account</th>
                  <th className="py-2 pr-3 font-semibold">Code</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 pr-3 font-semibold">Progress</th>
                  <th className="py-2 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {recentEnrollments.slice(0, 15).map((enr) => {
                  const statusCls = ENROLLMENT_STATUS_BADGE[enr.status] || ENROLLMENT_STATUS_BADGE.enrolled;
                  const busy = busyEnrollmentId === enr.id;
                  const canPayBonus =
                    enr.status !== 'rewarded' &&
                    enr.status !== 'revoked' &&
                    (Number(enr.bonusAmountUsd || 0) > 0 || enr.benefitType === 'cash_bonus' || enr.benefitType === 'referral');
                  return (
                    <tr key={enr.id}>
                      <td className="py-2.5 pr-3 font-mono font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {enr.referenceId}
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="font-medium text-slate-900 dark:text-white">{enr.userName}</div>
                        <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                          {enr.accountLast4 ? `${enr.accountLabel || 'Acct'} ••••${enr.accountLast4}` : enr.userEmail}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {enr.promoCode}
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${statusCls}`}>
                          {enr.status}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {enr.rewardTxId ? (
                          <span className="font-mono text-[10.5px] text-emerald-700 dark:text-emerald-400">
                            {enr.rewardTxId}
                          </span>
                        ) : (
                          `${enr.qualifyingProgressPct ?? 0}%`
                        )}
                      </td>
                      <td className="py-2.5 text-right whitespace-nowrap">
                        {enr.status !== 'rewarded' && enr.status !== 'revoked' ? (
                          <div className="inline-flex items-center gap-1.5">
                            {enr.status !== 'qualified' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleEnrollmentAction(enr, 'mark_qualified')}
                                title="Mark Qualified"
                                className="px-2 py-1 rounded border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-[10.5px] font-semibold text-emerald-800 dark:text-emerald-300 cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
                              >
                                <ShieldCheck className="w-3 h-3" />
                                Qualify
                              </button>
                            )}
                            {canPayBonus && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleEnrollmentAction(enr, 'issue_bonus')}
                                title="Post real bonus credit to customer ledger"
                                className="px-2 py-1 rounded bg-[#012169] hover:bg-[#00184D] text-[10.5px] font-semibold text-white cursor-pointer disabled:opacity-50 inline-flex items-center gap-0.5"
                              >
                                <DollarSign className="w-3 h-3" />
                                Pay Bonus
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleEnrollmentAction(enr, 'revoke')}
                              title="Revoke enrollment"
                              className="p-1 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer disabled:opacity-50"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10.5px] text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPromosManager;
