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
} from 'lucide-react';
import {
  HolidayId,
  SeasonalPromo,
  SeasonalPromoCategory,
  PromoEnrollmentRecord,
  PROMO_CATEGORY_LABELS,
  formatPromoExpiry,
  getPromoCategoryLabel,
  HOLIDAY_PRESETS,
} from '../utils/celebrations';
import { authFetch } from '../services/authSession';

interface AdminPromosManagerProps {
  selectedHoliday: HolidayId;
  onPromosChanged?: (promos: SeasonalPromo[]) => void;
  notify?: (text: string, type?: 'success' | 'error' | 'info') => void;
}

const EMPTY_DRAFT: Omit<SeasonalPromo, 'id'> = {
  holidayId: 'christmas',
  category: 'savings',
  headlineValue: '',
  headlineLabel: '',
  title: '',
  subtitle: '',
  promoCode: '',
  minimumDeposit: '',
  validThrough: '2026-12-31',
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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [editorOpen, setEditorOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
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
    setDraft({
      ...EMPTY_DRAFT,
      holidayId: effectiveHoliday,
      isFeatured: holidayPromos.length === 0,
    });
    setErrorMsg(null);
    setEditorOpen(true);
  };

  const openEdit = (promo: SeasonalPromo) => {
    setEditingId(promo.id);
    setDraft({
      holidayId: promo.holidayId,
      category: promo.category,
      headlineValue: promo.headlineValue,
      headlineLabel: promo.headlineLabel,
      title: promo.title,
      subtitle: promo.subtitle,
      promoCode: promo.promoCode,
      minimumDeposit: promo.minimumDeposit,
      validThrough: promo.validThrough,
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!draft.title.trim() || !draft.headlineValue.trim() || !draft.promoCode.trim()) {
      setErrorMsg('Please enter an offer title, headline rate/bonus, and promo code.');
      return;
    }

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
          : `Published "${draft.title}" live for ${HOLIDAY_PRESETS[effectiveHoliday]?.shortTitle || effectiveHoliday}.`,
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

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-slate-600 dark:text-slate-300" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Seasonal Banking Promotions — {HOLIDAY_PRESETS[effectiveHoliday]?.shortTitle || effectiveHoliday}
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage APY boosts, bonuses, and fee waivers. The featured offer automatically appears in holiday emails and the live HTML preview.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium tabular-nums text-slate-600 dark:text-slate-300">
            <Users className="w-3.5 h-3.5 text-slate-400" />
            {totalEnrollments} total enrollments
          </span>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Offer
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
          Loading seasonal promotions...
        </div>
      ) : holidayPromos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
          No offers configured for this holiday yet. Click &ldquo;Add Offer&rdquo; to publish one live.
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
                  <span className="font-mono text-slate-700 dark:text-slate-200 font-semibold">
                    {promo.promoCode}
                  </span>
                  <span>·</span>
                  <span className="tabular-nums">Ends {formatPromoExpiry(promo.validThrough)}</span>
                  <span>·</span>
                  <span className="tabular-nums text-slate-700 dark:text-slate-300">
                    {promo.enrollmentCount || 0} enrolled
                  </span>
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

      {/* Inline Editor Form */}
      {editorOpen && (
        <form
          onSubmit={handleSave}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              {editingId ? 'Edit Seasonal Promotion' : 'New Seasonal Promotion'}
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
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Promo Code *
                </label>
                <input
                  type="text"
                  required
                  placeholder="FPBHOLIDAY26"
                  value={draft.promoCode}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, promoCode: e.target.value.toUpperCase() }))
                  }
                  className="w-full text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Valid Through
                </label>
                <input
                  type="date"
                  value={draft.validThrough}
                  onChange={(e) => setDraft((prev) => ({ ...prev, validThrough: e.target.value }))}
                  className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-2.5 py-2"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Minimum Deposit / Spend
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
            <div className="flex items-center gap-4 text-xs text-slate-700 dark:text-slate-200">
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
                {isSaving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Offer'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Recent Real-Time Enrollments */}
      {recentEnrollments.length > 0 && (
        <div className="pt-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
            Recent Customer Enrollments
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3 font-semibold">Reference</th>
                  <th className="py-2 pr-3 font-semibold">Client</th>
                  <th className="py-2 pr-3 font-semibold">Offer</th>
                  <th className="py-2 font-semibold text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {recentEnrollments.slice(0, 8).map((enr) => (
                  <tr key={enr.id}>
                    <td className="py-2 pr-3 font-mono font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {enr.referenceId}
                    </td>
                    <td className="py-2 pr-3">
                      <span className="font-medium text-slate-900 dark:text-white">{enr.userName}</span>{' '}
                      <span className="text-slate-500 dark:text-slate-400">({enr.userEmail})</span>
                    </td>
                    <td className="py-2 pr-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {enr.headlineValue} · {enr.promoCode}
                    </td>
                    <td className="py-2 text-right tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {new Date(enr.enrolledAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPromosManager;
