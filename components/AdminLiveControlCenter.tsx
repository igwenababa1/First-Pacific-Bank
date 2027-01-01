import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RefreshCw,
  RotateCcw,
  Megaphone,
  SlidersHorizontal,
  Type,
  Palette,
  History,
  Code2,
  ShieldCheck,
  Check,
  AlertTriangle,
  Search,
} from 'lucide-react';
import { authFetch } from '../services/authSession';
import { socket } from '../services/socket';

interface AdminLiveControlCenterProps {
  onOptionsSynced?: (nextOptions: any) => void;
  addToast?: (type: 'info' | 'warning' | 'error' | 'success', title: string, message: string) => void;
}

type ControlTab = 'modules' | 'copy' | 'announcement' | 'rates' | 'design' | 'revisions' | 'json';

interface ControlledModule {
  key: string;
  label: string;
  category: string;
  description: string;
}

interface RevisionMeta {
  revisionId: string;
  version: number;
  summary: string;
  changedKeys: string[];
  updatedBy: string;
  updatedAt: string;
}

const DEFAULT_MODULES: ControlledModule[] = [
  { key: 'loans', label: 'Loans & Credit', category: 'Core Banking', description: 'Loan showcase, calculator, and credit application desk.' },
  { key: 'transfers', label: 'Transfers & Wires', category: 'Core Banking', description: 'Internal transfers, ACH, Fedwire, and peer payouts.' },
  { key: 'bill-pay', label: 'Bill Pay', category: 'Core Banking', description: 'Recurring bill payments and payee management.' },
  { key: 'cards', label: 'Cards & Controls', category: 'Core Banking', description: 'Virtual and physical card management and freeze controls.' },
  { key: 'invest', label: 'Investments & Crypto', category: 'Wealth & Payments', description: 'Wealth management, stocks, and digital asset desks.' },
  { key: 'gift-cards', label: 'Gift Cards', category: 'Wealth & Payments', description: 'Retail gift card catalog and distributor checkout.' },
  { key: 'utility-bills', label: 'Utility Bills', category: 'Wealth & Payments', description: 'US carrier, energy, water, and telecom bill settlement.' },
  { key: 'wallets', label: 'Virtual Wallets', category: 'Wealth & Payments', description: 'External card rails and virtual wallet accounts.' },
  { key: 'rewards', label: 'Rewards & Perks', category: 'Wealth & Payments', description: 'Cashback offers, partner perks, and seasonal gifts.' },
  { key: 'id-me', label: 'ID.me Identity Hub', category: 'Identity & Services', description: 'Identity verification, credentials, and regional filing.' },
  { key: 'support', label: 'Support & Concierge', category: 'Identity & Services', description: 'Live chat, secure mailbox, and case filing.' },
  { key: 'security', label: 'Security Center', category: 'Security', description: 'MFA, device trust, and login protection controls.' },
];

const FEATURE_FLAGS: { key: string; label: string; description: string }[] = [
  { key: 'fedNowInstantRailEnabled', label: 'FedNow Instant Rail', description: 'Enable instant 24/7 settlement routing notices.' },
  { key: 'instantBtcSwapEnabled', label: 'Instant BTC Swap', description: 'Allow zero-fee BTC settlement swaps on eligible rails.' },
  { key: 'qrFinalConfirmationGuard', label: 'QR Confirmation Guard', description: 'Require an explicit final review screen before QR payments.' },
  { key: 'multiBankFdicSweepEnabled', label: 'Multi-Bank FDIC Sweep', description: 'Show swept depository protection coverage details.' },
  { key: 'metalCardInstantVirtualProvision', label: 'Instant Virtual Card', description: 'Provision virtual card credentials immediately after approval.' },
  { key: 'fedwireAutoClearanceUnder50k', label: 'Fedwire Auto-Clear (<$50k)', description: 'Route qualifying wires under $50,000 through expedited review.' },
  { key: 'iso20022SwiftGpiTelemetry', label: 'ISO-20022 SWIFT Tracking', description: 'Include structured remittance references on wire flows.' },
  { key: 'customerServiceDirectDeskEnabled', label: 'Direct Concierge Desk', description: 'Expose direct client support desk triggers in portal.' },
];

const TABS: { id: ControlTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'modules', label: 'Modules & Policies', icon: SlidersHorizontal },
  { id: 'copy', label: 'Identity & Copy', icon: Type },
  { id: 'announcement', label: 'Live Banner', icon: Megaphone },
  { id: 'rates', label: 'Rates & Features', icon: ShieldCheck },
  { id: 'design', label: 'Design & Theme', icon: Palette },
  { id: 'revisions', label: 'Revisions & Rollback', icon: History },
  { id: 'json', label: 'JSON Patch', icon: Code2 },
];

function formatRelativeTime(iso?: string): string {
  if (!iso) return '—';
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return iso;
  const diffSec = Math.floor((Date.now() - ms) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export const AdminLiveControlCenter: React.FC<AdminLiveControlCenterProps> = ({
  onOptionsSynced,
  addToast,
}) => {
  const [activeTab, setActiveTab] = useState<ControlTab>('modules');
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const [options, setOptions] = useState<any>({});
  const [configVersion, setConfigVersion] = useState<number>(1);
  const [connectedClients, setConnectedClients] = useState<number>(0);
  const [onlineRegisteredUsers, setOnlineRegisteredUsers] = useState<number>(0);
  const [modules, setModules] = useState<ControlledModule[]>(DEFAULT_MODULES);
  const [revisions, setRevisions] = useState<RevisionMeta[]>([]);
  const [moduleQuery, setModuleQuery] = useState('');

  // Editable form states
  const [copyDraft, setCopyDraft] = useState({
    brandName: '',
    bankTagline: '',
    maintenanceTitle: '',
    maintenanceMessage: '',
    maintenanceEta: '',
    supportEmail: '',
    supportPhone: '',
    complianceFooter: '',
    featureLockedTitle: '',
    featureLockedMessage: '',
    customIssuer: '',
    executiveBannerHeadline: '',
  });

  const [announcementDraft, setAnnouncementDraft] = useState({
    enabled: false,
    title: '',
    message: '',
    severity: 'info' as 'info' | 'upgrade' | 'warning' | 'critical',
    ctaLabel: '',
    ctaHref: '',
    dismissible: true,
    expiresAt: '',
  });

  const [ratesDraft, setRatesDraft] = useState({
    sovereignYieldApy: '5.25',
    fdicCoverageLimitMillions: '25',
    btcCustodyFeeBps: '0',
    primaryColor: '#0f172a',
  });

  const [designDraft, setDesignDraft] = useState({
    themeOverride: 'client-choice',
    fontPreset: 'jakarta-editorial',
    surfaceStyle: 'titanium-graphite',
    visualEffect: 'minimal-architectural',
    borderStyle: 'sharp-institutional',
    densityMode: 'standard',
    accentColorPreset: 'platinum',
    accentHex: '#96B3CA',
  });

  const [jsonDraft, setJsonDraft] = useState('{\n  \n}');
  const [jsonSummary, setJsonSummary] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [confirmRollbackId, setConfirmRollbackId] = useState<string | null>(null);

  const hydrateDraftsFromOptions = useCallback((opts: any) => {
    if (!opts || typeof opts !== 'object') return;
    const pc = opts.platformCopy || {};
    const uf = opts.ultraModernBankFeatures || {};
    const gd = opts.globalDesignEngine || {};
    const ann = opts.liveAnnouncement || {};

    setCopyDraft({
      brandName: pc.brandName || opts.customIssuer || 'First Pacific Bank',
      bankTagline: pc.bankTagline || '',
      maintenanceTitle: pc.maintenanceTitle || 'System Maintenance',
      maintenanceMessage: pc.maintenanceMessage || 'We are currently upgrading our core banking systems. Please check back shortly.',
      maintenanceEta: pc.maintenanceEta || 'Core upgrade in progress',
      supportEmail: pc.supportEmail || '',
      supportPhone: pc.supportPhone || '',
      complianceFooter: pc.complianceFooter || '',
      featureLockedTitle: pc.featureLockedTitle || '',
      featureLockedMessage: pc.featureLockedMessage || '',
      customIssuer: opts.customIssuer || 'First Pacific Bank',
      executiveBannerHeadline: uf.executiveBannerHeadline || '',
    });

    setAnnouncementDraft({
      enabled: Boolean(ann.enabled),
      title: ann.title || '',
      message: ann.message || '',
      severity: ann.severity || 'info',
      ctaLabel: ann.ctaLabel || '',
      ctaHref: ann.ctaHref || '',
      dismissible: ann.dismissible !== false,
      expiresAt: ann.expiresAt ? String(ann.expiresAt).slice(0, 16) : '',
    });

    setRatesDraft({
      sovereignYieldApy: String(uf.sovereignYieldApy ?? '5.25'),
      fdicCoverageLimitMillions: String(uf.fdicCoverageLimitMillions ?? '25'),
      btcCustodyFeeBps: String(uf.btcCustodyFeeBps ?? '0'),
      primaryColor: String(opts.primaryColor || '#0f172a'),
    });

    setDesignDraft({
      themeOverride: gd.themeOverride || 'client-choice',
      fontPreset: gd.fontPreset || 'jakarta-editorial',
      surfaceStyle: gd.surfaceStyle || 'titanium-graphite',
      visualEffect: gd.visualEffect || 'minimal-architectural',
      borderStyle: gd.borderStyle || 'sharp-institutional',
      densityMode: gd.densityMode || 'standard',
      accentColorPreset: gd.accentColorPreset || 'platinum',
      accentHex: gd.accentHex || '#96B3CA',
    });
  }, []);

  const flashNote = useCallback((msg: string) => {
    setStatusNote(msg);
    setTimeout(() => {
      setStatusNote((prev) => (prev === msg ? null : prev));
    }, 4500);
  }, []);

  const loadState = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await authFetch('/api/admin/live-control/state');
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Unable to load live controls (${res.status}).`);
      }
      setOptions(data.options || {});
      setConfigVersion(Number(data.configVersion || 1));
      setConnectedClients(Number(data.connectedClients || 0));
      setOnlineRegisteredUsers(Number(data.onlineRegisteredUsers || 0));
      if (Array.isArray(data.modules) && data.modules.length) setModules(data.modules);
      if (Array.isArray(data.revisions)) setRevisions(data.revisions);
      hydrateDraftsFromOptions(data.options || {});
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to reach live control server.');
    } finally {
      setLoading(false);
    }
  }, [hydrateDraftsFromOptions]);

  useEffect(() => {
    loadState();
  }, [loadState]);

  useEffect(() => {
    const onOptions = (nextOpts: any) => {
      if (nextOpts && typeof nextOpts === 'object' && Object.keys(nextOpts).length > 0) {
        setOptions(nextOpts);
        if (typeof nextOpts.configVersion === 'number') setConfigVersion(nextOpts.configVersion);
      }
    };
    const onRevision = (payload: any) => {
      if (payload?.revision) {
        setRevisions((prev) => {
          const filtered = prev.filter((r) => r.revisionId !== payload.revision.revisionId);
          return [payload.revision, ...filtered].slice(0, 30);
        });
      }
      if (typeof payload?.configVersion === 'number') setConfigVersion(payload.configVersion);
    };
    const onPresence = (entries: any) => {
      if (Array.isArray(entries)) setOnlineRegisteredUsers(entries.length);
    };

    socket.on('admin:system_options_updated', onOptions);
    socket.on('admin:live_control_revision', onRevision);
    socket.on('presence_update', onPresence);
    return () => {
      socket.off('admin:system_options_updated', onOptions);
      socket.off('admin:live_control_revision', onRevision);
      socket.off('presence_update', onPresence);
    };
  }, []);

  const applyPatch = async (patch: Record<string, any>, summary: string, key: string) => {
    setBusyKey(key);
    setErrorMsg(null);
    try {
      const res = await authFetch('/api/admin/live-control/patch', {
        method: 'PATCH',
        body: JSON.stringify({ patch, summary }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Update rejected (${res.status}).`);
      }
      setOptions(data.options || {});
      setConfigVersion(Number(data.configVersion || configVersion + 1));
      if (typeof data.connectedClients === 'number') setConnectedClients(data.connectedClients);
      hydrateDraftsFromOptions(data.options || {});
      onOptionsSynced?.(data.options);
      if (data.revision) {
        setRevisions((prev) => [data.revision, ...prev.filter((r) => r.revisionId !== data.revision.revisionId)].slice(0, 30));
      }
      flashNote(`Live update pushed · v${data.configVersion}`);
      addToast?.('success', 'Live update applied', `${summary} broadcast to connected sessions.`);
      return true;
    } catch (err: any) {
      const msg = err?.message || 'Failed to apply live update.';
      setErrorMsg(msg);
      addToast?.('error', 'Live update failed', msg);
      return false;
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleModule = async (modKey: string, label: string) => {
    const current: string[] = Array.isArray(options?.globalDisabledFeatures)
      ? options.globalDisabledFeatures
      : [];
    const isCurrentlyDisabled = current.includes(modKey);
    const next = isCurrentlyDisabled
      ? current.filter((k) => k !== modKey)
      : [...current, modKey];
    await applyPatch(
      { globalDisabledFeatures: next },
      `${isCurrentlyDisabled ? 'Enabled' : 'Disabled'} ${label} module`,
      `mod:${modKey}`
    );
  };

  const handleSaveCopy = async (e: React.FormEvent) => {
    e.preventDefault();
    await applyPatch(
      {
        customIssuer: copyDraft.customIssuer.trim() || copyDraft.brandName.trim() || 'First Pacific Bank',
        platformCopy: {
          brandName: copyDraft.brandName,
          bankTagline: copyDraft.bankTagline,
          maintenanceTitle: copyDraft.maintenanceTitle,
          maintenanceMessage: copyDraft.maintenanceMessage,
          maintenanceEta: copyDraft.maintenanceEta,
          supportEmail: copyDraft.supportEmail,
          supportPhone: copyDraft.supportPhone,
          complianceFooter: copyDraft.complianceFooter,
          featureLockedTitle: copyDraft.featureLockedTitle,
          featureLockedMessage: copyDraft.featureLockedMessage,
        },
        ultraModernBankFeatures: {
          executiveBannerHeadline: copyDraft.executiveBannerHeadline,
        },
      },
      'Updated brand identity, copy & maintenance messaging',
      'save:copy'
    );
  };

  const handlePublishAnnouncement = async (enabled: boolean) => {
    setBusyKey('save:announcement');
    setErrorMsg(null);
    try {
      const res = await authFetch('/api/admin/live-control/announcement', {
        method: 'POST',
        body: JSON.stringify({
          ...announcementDraft,
          enabled,
          id: enabled ? `ann_${Date.now()}` : options?.liveAnnouncement?.id || `ann_${Date.now()}`,
          expiresAt: announcementDraft.expiresAt ? new Date(announcementDraft.expiresAt).toISOString() : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'Unable to publish live announcement.');
      }
      setOptions(data.options || {});
      setConfigVersion(Number(data.configVersion || configVersion + 1));
      if (typeof data.connectedClients === 'number') setConnectedClients(data.connectedClients);
      hydrateDraftsFromOptions(data.options || {});
      onOptionsSynced?.(data.options);
      flashNote(enabled ? 'Live banner published to all sessions' : 'Live banner cleared');
      addToast?.('success', enabled ? 'Banner published' : 'Banner cleared', enabled ? 'Visible across active client sessions immediately.' : 'Removed from active client sessions.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to update banner.');
      addToast?.('error', 'Banner update failed', err?.message || 'Unable to update banner.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleSaveRates = async (e: React.FormEvent) => {
    e.preventDefault();
    const limitNum = Number(ratesDraft.fdicCoverageLimitMillions);
    await applyPatch(
      {
        primaryColor: ratesDraft.primaryColor,
        ultraModernBankFeatures: {
          sovereignYieldApy: ratesDraft.sovereignYieldApy.trim(),
          fdicCoverageLimitMillions: Number.isFinite(limitNum) && limitNum > 0 ? limitNum : 25,
          btcCustodyFeeBps: ratesDraft.btcCustodyFeeBps.trim(),
        },
      },
      'Updated live rates, limits & brand accent',
      'save:rates'
    );
  };

  const handleSaveDesign = async (e: React.FormEvent) => {
    e.preventDefault();
    await applyPatch(
      {
        globalDesignEngine: {
          themeOverride: designDraft.themeOverride,
          fontPreset: designDraft.fontPreset,
          surfaceStyle: designDraft.surfaceStyle,
          visualEffect: designDraft.visualEffect,
          borderStyle: designDraft.borderStyle,
          densityMode: designDraft.densityMode,
          accentColorPreset: designDraft.accentColorPreset,
          accentHex: designDraft.accentHex,
          updatedAt: new Date().toISOString(),
        },
      },
      `Updated global design engine (${designDraft.themeOverride}, ${designDraft.fontPreset})`,
      'save:design'
    );
  };

  const handleRollback = async (revisionId: string) => {
    setBusyKey(`rollback:${revisionId}`);
    setErrorMsg(null);
    try {
      const res = await authFetch(`/api/admin/live-control/rollback/${encodeURIComponent(revisionId)}`, {
        method: 'POST',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'Rollback failed.');
      }
      setOptions(data.options || {});
      setConfigVersion(Number(data.configVersion || configVersion + 1));
      hydrateDraftsFromOptions(data.options || {});
      onOptionsSynced?.(data.options);
      setConfirmRollbackId(null);
      await loadState();
      flashNote(`Rolled back · now on v${data.configVersion}`);
      addToast?.('success', 'Configuration rolled back', `Restored snapshot ${revisionId} and broadcast live.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Rollback failed.');
      addToast?.('error', 'Rollback failed', err?.message || 'Could not restore snapshot.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleForceSync = async () => {
    setBusyKey('force-sync');
    try {
      const res = await authFetch('/api/admin/live-control/force-refresh', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) throw new Error(data?.message || 'Sync broadcast failed.');
      if (typeof data.connectedClients === 'number') setConnectedClients(data.connectedClients);
      flashNote(`Broadcast sync sent to ${data.connectedClients} active connection(s)`);
      addToast?.('info', 'Force sync sent', `Synced live config v${data.configVersion} across active tabs.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Force sync failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleApplyJsonPatch = async () => {
    setJsonError(null);
    let parsed: any;
    try {
      parsed = JSON.parse(jsonDraft);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Root JSON value must be an object.');
      }
    } catch (err: any) {
      setJsonError(err?.message || 'Invalid JSON syntax.');
      return;
    }
    const ok = await applyPatch(
      parsed,
      jsonSummary.trim() || `JSON patch (${Object.keys(parsed).slice(0, 4).join(', ')})`,
      'save:json'
    );
    if (ok) setJsonSummary('');
  };

  const disabledModules: string[] = Array.isArray(options?.globalDisabledFeatures)
    ? options.globalDisabledFeatures
    : [];

  const filteredModules = useMemo(() => {
    const q = moduleQuery.trim().toLowerCase();
    if (!q) return modules;
    return modules.filter(
      (m) =>
        m.label.toLowerCase().includes(q) ||
        m.key.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q)
    );
  }, [modules, moduleQuery]);

  const inputCls =
    'w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/20 dark:focus:ring-slate-100/20';
  const labelCls = 'block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5';
  const btnPrimary =
    'inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap shrink-0 cursor-pointer';
  const btnGhost =
    'inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer';

  return (
    <div className="w-full max-w-6xl mx-auto px-2 sm:px-4 pb-16 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">
            Live Platform Control
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Authoritative real-time configuration, feature gating, messaging, and instant rollback synced to every connected session.
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums pt-1">
            <span>Version v{configVersion}</span>
            <span aria-hidden="true">·</span>
            <span>{connectedClients} active connection{connectedClients === 1 ? '' : 's'}</span>
            <span aria-hidden="true">·</span>
            <span>{onlineRegisteredUsers} signed-in user{onlineRegisteredUsers === 1 ? '' : 's'}</span>
            <span aria-hidden="true">·</span>
            <span>{disabledModules.length} module{disabledModules.length === 1 ? '' : 's'} paused</span>
            {options?.updatedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span>Updated {formatRelativeTime(options.updatedAt)}</span>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={loadState} disabled={loading} className={btnGhost}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Reload
          </button>
          <button type="button" onClick={handleForceSync} disabled={busyKey === 'force-sync'} className={btnPrimary}>
            <RefreshCw className={`w-3.5 h-3.5 ${busyKey === 'force-sync' ? 'animate-spin' : ''}`} />
            Push Sync to All
          </button>
        </div>
      </div>

      {statusNote && (
        <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400 border-b border-emerald-500/20 pb-3">
          <Check className="w-4 h-4 shrink-0" />
          <span>{statusNote}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 text-xs font-medium text-rose-700 dark:text-rose-400 border border-rose-500/25 rounded-lg px-3.5 py-2.5 bg-rose-50/70 dark:bg-rose-950/30">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Underline Tab Bar */}
      <div className="flex items-center gap-5 overflow-x-auto border-b border-slate-200 dark:border-slate-800 -mx-2 px-2">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative inline-flex items-center gap-2 py-3 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'text-slate-950 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
              {active && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-slate-950 dark:bg-white" />
              )}
            </button>
          );
        })}
      </div>

      {loading && Object.keys(options).length === 0 ? (
        <div className="space-y-3 py-6">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-12 rounded-lg bg-slate-100 dark:bg-slate-800/50 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* MODULES & POLICIES */}
          {activeTab === 'modules' && (
            <div className="space-y-8">
              <section className="space-y-3">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Global Platform Policies
                </h2>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
                  {[
                    {
                      key: 'maintenanceMode',
                      label: 'Maintenance Mode',
                      description: 'Displays the live upgrade screen to non-admin accounts and pauses outgoing actions.',
                      value: Boolean(options?.maintenanceMode),
                      invertTone: true,
                    },
                    {
                      key: 'allowNewRegistrations',
                      label: 'Allow New Client Registrations',
                      description: 'Controls whether prospective customers can open new accounts from the portal.',
                      value: options?.allowNewRegistrations !== false,
                      invertTone: false,
                    },
                    {
                      key: 'forceMFAOnAll',
                      label: 'Require MFA for All Sessions',
                      description: 'Enforces multi-factor verification policy across eligible user accounts.',
                      value: Boolean(options?.forceMFAOnAll),
                      invertTone: false,
                    },
                    {
                      key: 'globalHighContrastAccessibilityMode',
                      label: 'Global High-Contrast Mode',
                      description: 'Pushes enhanced WCAG contrast weights and focus rings across all screens.',
                      value: Boolean(options?.globalHighContrastAccessibilityMode),
                      invertTone: false,
                    },
                  ].map((policy) => (
                    <div key={policy.key} className="flex items-center justify-between gap-4 py-3.5">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{policy.label}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{policy.description}</p>
                      </div>
                      <button
                        type="button"
                        disabled={busyKey === `policy:${policy.key}`}
                        onClick={() =>
                          applyPatch(
                            { [policy.key]: !policy.value },
                            `${!policy.value ? 'Enabled' : 'Disabled'} ${policy.label}`,
                            `policy:${policy.key}`
                          )
                        }
                        className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer disabled:opacity-50 ${
                          policy.value
                            ? policy.invertTone
                              ? 'bg-amber-600'
                              : 'bg-emerald-600'
                            : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                        aria-label={`Toggle ${policy.label}`}
                        aria-pressed={policy.value}
                      >
                        <span
                          className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                            policy.value ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Live Module Access Gates
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Disabled modules lock immediately for standard users while administrators keep full access.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={moduleQuery}
                      onChange={(e) => setModuleQuery(e.target.value)}
                      placeholder="Filter modules..."
                      className={`${inputCls} pl-8`}
                    />
                  </div>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
                  {filteredModules.map((mod) => {
                    const isDisabled = disabledModules.includes(mod.key);
                    return (
                      <div key={mod.key} className="flex items-center justify-between gap-4 py-3.5">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span className="text-sm font-medium text-slate-900 dark:text-slate-100">{mod.label}</span>
                            <span aria-hidden="true">·</span>
                            <span>{mod.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className={isDisabled ? 'text-rose-600 dark:text-rose-400 font-medium' : 'text-emerald-600 dark:text-emerald-400 font-medium'}>
                              {isDisabled ? 'Disabled' : 'Live'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{mod.description}</p>
                        </div>
                        <button
                          type="button"
                          disabled={busyKey === `mod:${mod.key}`}
                          onClick={() => handleToggleModule(mod.key, mod.label)}
                          className={btnGhost}
                        >
                          {isDisabled ? 'Restore' : 'Disable'}
                        </button>
                      </div>
                    );
                  })}
                  {filteredModules.length === 0 && (
                    <p className="py-6 text-sm text-slate-500 dark:text-slate-400 text-center">
                      No modules match "{moduleQuery}".
                    </p>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* IDENTITY & COPY */}
          {activeTab === 'copy' && (
            <form onSubmit={handleSaveCopy} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className={labelCls}>Brand Display Name</label>
                  <input
                    className={inputCls}
                    value={copyDraft.brandName}
                    onChange={(e) => setCopyDraft((p) => ({ ...p, brandName: e.target.value }))}
                    placeholder="First Pacific Bank"
                  />
                </div>
                <div>
                  <label className={labelCls}>Document & Email Issuer Name</label>
                  <input
                    className={inputCls}
                    value={copyDraft.customIssuer}
                    onChange={(e) => setCopyDraft((p) => ({ ...p, customIssuer: e.target.value }))}
                    placeholder="First Pacific Bank"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className={labelCls}>Executive Headline Banner</label>
                  <input
                    className={inputCls}
                    value={copyDraft.executiveBannerHeadline}
                    onChange={(e) => setCopyDraft((p) => ({ ...p, executiveBannerHeadline: e.target.value }))}
                    placeholder="Real-time settlement and treasury reserve headline..."
                  />
                </div>
                <div>
                  <label className={labelCls}>Support Email</label>
                  <input
                    type="email"
                    className={inputCls}
                    value={copyDraft.supportEmail}
                    onChange={(e) => setCopyDraft((p) => ({ ...p, supportEmail: e.target.value }))}
                    placeholder="support@example.com"
                  />
                </div>
                <div>
                  <label className={labelCls}>Support Phone</label>
                  <input
                    className={inputCls}
                    value={copyDraft.supportPhone}
                    onChange={(e) => setCopyDraft((p) => ({ ...p, supportPhone: e.target.value }))}
                    placeholder="+1 (800) 555-0199"
                  />
                </div>
              </div>

              <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Maintenance & Locked Module Screens
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className={labelCls}>Maintenance Screen Heading</label>
                    <input
                      className={inputCls}
                      value={copyDraft.maintenanceTitle}
                      onChange={(e) => setCopyDraft((p) => ({ ...p, maintenanceTitle: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Maintenance Status / ETA Line</label>
                    <input
                      className={inputCls}
                      value={copyDraft.maintenanceEta}
                      onChange={(e) => setCopyDraft((p) => ({ ...p, maintenanceEta: e.target.value }))}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelCls}>Maintenance Message</label>
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={copyDraft.maintenanceMessage}
                      onChange={(e) => setCopyDraft((p) => ({ ...p, maintenanceMessage: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Disabled Module Heading (optional override)</label>
                    <input
                      className={inputCls}
                      value={copyDraft.featureLockedTitle}
                      onChange={(e) => setCopyDraft((p) => ({ ...p, featureLockedTitle: e.target.value }))}
                      placeholder="Leave blank to use module name"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Compliance Footer Copy</label>
                    <input
                      className={inputCls}
                      value={copyDraft.complianceFooter}
                      onChange={(e) => setCopyDraft((p) => ({ ...p, complianceFooter: e.target.value }))}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelCls}>Disabled Module Message (optional override)</label>
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={copyDraft.featureLockedMessage}
                      onChange={(e) => setCopyDraft((p) => ({ ...p, featureLockedMessage: e.target.value }))}
                      placeholder="Leave blank to display standard compliance notice"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="submit" disabled={busyKey === 'save:copy'} className={btnPrimary}>
                  {busyKey === 'save:copy' ? 'Publishing...' : 'Save & Broadcast Copy'}
                </button>
              </div>
            </form>
          )}

          {/* LIVE ANNOUNCEMENT BANNER */}
          {activeTab === 'announcement' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className={labelCls}>Banner Title</label>
                  <input
                    className={inputCls}
                    value={announcementDraft.title}
                    onChange={(e) => setAnnouncementDraft((p) => ({ ...p, title: e.target.value }))}
                    placeholder="Scheduled Fedwire Upgrade"
                  />
                </div>
                <div>
                  <label className={labelCls}>Tone</label>
                  <select
                    className={inputCls}
                    value={announcementDraft.severity}
                    onChange={(e) => setAnnouncementDraft((p) => ({ ...p, severity: e.target.value as any }))}
                  >
                    <option value="info">Information</option>
                    <option value="upgrade">Upgrade Notice</option>
                    <option value="warning">Warning</option>
                    <option value="critical">Critical Alert</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className={labelCls}>Message</label>
                  <textarea
                    rows={3}
                    className={inputCls}
                    value={announcementDraft.message}
                    onChange={(e) => setAnnouncementDraft((p) => ({ ...p, message: e.target.value }))}
                    placeholder="Explain the update, offer, or advisory visible immediately to active users."
                  />
                </div>
                <div>
                  <label className={labelCls}>Action Button Label (optional)</label>
                  <input
                    className={inputCls}
                    value={announcementDraft.ctaLabel}
                    onChange={(e) => setAnnouncementDraft((p) => ({ ...p, ctaLabel: e.target.value }))}
                    placeholder="View Loans"
                  />
                </div>
                <div>
                  <label className={labelCls}>Action Destination (/route or https://...)</label>
                  <input
                    className={inputCls}
                    value={announcementDraft.ctaHref}
                    onChange={(e) => setAnnouncementDraft((p) => ({ ...p, ctaHref: e.target.value }))}
                    placeholder="/loans"
                  />
                </div>
                <div>
                  <label className={labelCls}>Expires At (optional)</label>
                  <input
                    type="datetime-local"
                    className={inputCls}
                    value={announcementDraft.expiresAt}
                    onChange={(e) => setAnnouncementDraft((p) => ({ ...p, expiresAt: e.target.value }))}
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={announcementDraft.dismissible}
                      onChange={(e) => setAnnouncementDraft((p) => ({ ...p, dismissible: e.target.checked }))}
                    />
                    Allow users to dismiss this banner
                  </label>
                </div>
              </div>

              {/* Preview */}
              {(announcementDraft.title || announcementDraft.message) && (
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Live Banner Preview</p>
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                    <div>
                      {announcementDraft.title && (
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">{announcementDraft.title}</p>
                      )}
                      {announcementDraft.message && (
                        <p className="text-xs text-slate-600 dark:text-slate-300">{announcementDraft.message}</p>
                      )}
                    </div>
                    {announcementDraft.ctaLabel && (
                      <span className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900">
                        {announcementDraft.ctaLabel}
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Current status: {options?.liveAnnouncement?.enabled ? 'Active on all client sessions' : 'Inactive'}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyKey === 'save:announcement'}
                    onClick={() => handlePublishAnnouncement(false)}
                    className={btnGhost}
                  >
                    Clear Active Banner
                  </button>
                  <button
                    type="button"
                    disabled={busyKey === 'save:announcement' || (!announcementDraft.title.trim() && !announcementDraft.message.trim())}
                    onClick={() => handlePublishAnnouncement(true)}
                    className={btnPrimary}
                  >
                    {busyKey === 'save:announcement' ? 'Publishing...' : 'Publish Live Banner'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* RATES & FEATURES */}
          {activeTab === 'rates' && (
            <div className="space-y-8">
              <form onSubmit={handleSaveRates} className="space-y-5">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Live Rates & Thresholds
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label className={labelCls}>Treasury Yield APY (%)</label>
                    <input
                      className={`${inputCls} font-mono tabular-nums`}
                      value={ratesDraft.sovereignYieldApy}
                      onChange={(e) => setRatesDraft((p) => ({ ...p, sovereignYieldApy: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>FDIC Sweep Coverage ($M)</label>
                    <input
                      type="number"
                      min="1"
                      max="500"
                      className={`${inputCls} font-mono tabular-nums`}
                      value={ratesDraft.fdicCoverageLimitMillions}
                      onChange={(e) => setRatesDraft((p) => ({ ...p, fdicCoverageLimitMillions: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>BTC Custody Fee (bps)</label>
                    <input
                      className={`${inputCls} font-mono tabular-nums`}
                      value={ratesDraft.btcCustodyFeeBps}
                      onChange={(e) => setRatesDraft((p) => ({ ...p, btcCustodyFeeBps: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Email Brand Primary Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={ratesDraft.primaryColor}
                        onChange={(e) => setRatesDraft((p) => ({ ...p, primaryColor: e.target.value }))}
                        className="w-10 h-9 rounded border border-slate-200 dark:border-slate-700 bg-transparent cursor-pointer"
                      />
                      <input
                        className={`${inputCls} font-mono`}
                        value={ratesDraft.primaryColor}
                        onChange={(e) => setRatesDraft((p) => ({ ...p, primaryColor: e.target.value }))}
                      />
                    </div>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button type="submit" disabled={busyKey === 'save:rates'} className={btnPrimary}>
                    {busyKey === 'save:rates' ? 'Saving...' : 'Apply Live Rates'}
                  </button>
                </div>
              </form>

              <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Real-Time Banking Feature Flags
                </h2>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
                  {FEATURE_FLAGS.map((flag) => {
                    const enabled = Boolean(options?.ultraModernBankFeatures?.[flag.key] ?? true);
                    return (
                      <div key={flag.key} className="flex items-center justify-between gap-4 py-3.5">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{flag.label}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{flag.description}</p>
                        </div>
                        <button
                          type="button"
                          disabled={busyKey === `flag:${flag.key}`}
                          onClick={() =>
                            applyPatch(
                              { ultraModernBankFeatures: { [flag.key]: !enabled } },
                              `${!enabled ? 'Enabled' : 'Disabled'} ${flag.label}`,
                              `flag:${flag.key}`
                            )
                          }
                          className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer disabled:opacity-50 ${
                            enabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                          }`}
                          aria-label={`Toggle ${flag.label}`}
                          aria-pressed={enabled}
                        >
                          <span
                            className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                              enabled ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* DESIGN & THEME */}
          {activeTab === 'design' && (
            <form onSubmit={handleSaveDesign} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                <div>
                  <label className={labelCls}>Global Theme Mode</label>
                  <select
                    className={inputCls}
                    value={designDraft.themeOverride}
                    onChange={(e) => setDesignDraft((p) => ({ ...p, themeOverride: e.target.value }))}
                  >
                    <option value="client-choice">Client Choice</option>
                    <option value="force-light">Force Light Theme</option>
                    <option value="force-dark">Force Dark Theme</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Typography Preset</label>
                  <select
                    className={inputCls}
                    value={designDraft.fontPreset}
                    onChange={(e) => setDesignDraft((p) => ({ ...p, fontPreset: e.target.value }))}
                  >
                    <option value="jakarta-editorial">Plus Jakarta Editorial</option>
                    <option value="sovereign-serif">Sovereign Serif</option>
                    <option value="cinzel-reserve">Cinzel Reserve</option>
                    <option value="sora-geometric">Sora Geometric</option>
                    <option value="ibm-terminal">IBM Terminal</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Surface Style</label>
                  <select
                    className={inputCls}
                    value={designDraft.surfaceStyle}
                    onChange={(e) => setDesignDraft((p) => ({ ...p, surfaceStyle: e.target.value }))}
                  >
                    <option value="titanium-graphite">Titanium Graphite</option>
                    <option value="swiss-alabaster">Swiss Alabaster</option>
                    <option value="obsidian-bullion">Obsidian Bullion</option>
                    <option value="emerald-clearing">Emerald Clearing</option>
                    <option value="royal-sapphire">Royal Sapphire</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Visual Effect</label>
                  <select
                    className={inputCls}
                    value={designDraft.visualEffect}
                    onChange={(e) => setDesignDraft((p) => ({ ...p, visualEffect: e.target.value }))}
                  >
                    <option value="minimal-architectural">Minimal Architectural</option>
                    <option value="frosted-crystal">Frosted Crystal</option>
                    <option value="specular-3d">Specular 3D</option>
                    <option value="bullion-engraved">Bullion Engraved</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Border Style</label>
                  <select
                    className={inputCls}
                    value={designDraft.borderStyle}
                    onChange={(e) => setDesignDraft((p) => ({ ...p, borderStyle: e.target.value }))}
                  >
                    <option value="sharp-institutional">Sharp Institutional</option>
                    <option value="neatly-framed">Neatly Framed</option>
                    <option value="bold-vault">Bold Vault</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Layout Density</label>
                  <select
                    className={inputCls}
                    value={designDraft.densityMode}
                    onChange={(e) => setDesignDraft((p) => ({ ...p, densityMode: e.target.value }))}
                  >
                    <option value="compact">Compact</option>
                    <option value="standard">Standard</option>
                    <option value="comfortable">Comfortable</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Accent Palette</label>
                  <select
                    className={inputCls}
                    value={designDraft.accentColorPreset}
                    onChange={(e) => setDesignDraft((p) => ({ ...p, accentColorPreset: e.target.value }))}
                  >
                    <option value="platinum">Platinum</option>
                    <option value="emerald">Emerald</option>
                    <option value="gold">Gold</option>
                    <option value="cobalt">Cobalt</option>
                    <option value="slate">Slate</option>
                    <option value="burgundy">Burgundy</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Custom Accent Hex</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={designDraft.accentHex}
                      onChange={(e) => setDesignDraft((p) => ({ ...p, accentHex: e.target.value }))}
                      className="w-10 h-9 rounded border border-slate-200 dark:border-slate-700 bg-transparent cursor-pointer"
                    />
                    <input
                      className={`${inputCls} font-mono`}
                      value={designDraft.accentHex}
                      onChange={(e) => setDesignDraft((p) => ({ ...p, accentHex: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="flex justify-end">
                <button type="submit" disabled={busyKey === 'save:design'} className={btnPrimary}>
                  {busyKey === 'save:design' ? 'Applying...' : 'Apply Theme Live'}
                </button>
              </div>
            </form>
          )}

          {/* REVISIONS & ROLLBACK */}
          {activeTab === 'revisions' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Every saved configuration creates a server-backed snapshot that can be restored across all live sessions instantly.
                </p>
              </div>
              {revisions.length === 0 ? (
                <div className="py-12 text-center border-t border-b border-slate-200 dark:border-slate-800">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    No configuration revisions recorded yet.
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Apply any toggle or live update to create your first rollback snapshot.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
                  {revisions.map((rev) => (
                    <div key={rev.revisionId} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                            v{rev.version}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {rev.summary}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
                          <span>{rev.updatedBy}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatRelativeTime(rev.updatedAt)}</span>
                          {rev.changedKeys?.length > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate max-w-md">{rev.changedKeys.join(', ')}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {confirmRollbackId === rev.revisionId ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setConfirmRollbackId(null)}
                              className={btnGhost}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={busyKey === `rollback:${rev.revisionId}`}
                              onClick={() => handleRollback(rev.revisionId)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Confirm Restore
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRollbackId(rev.revisionId)}
                            className={btnGhost}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Restore v{rev.version}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* JSON PATCH POWER EDITOR */}
          {activeTab === 'json' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Apply a validated deep-merge JSON patch directly to the live authoritative platform configuration.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setJsonDraft(JSON.stringify(options || {}, null, 2));
                    setJsonError(null);
                  }}
                  className={btnGhost}
                >
                  Load Current Config
                </button>
              </div>
              <input
                className={inputCls}
                value={jsonSummary}
                onChange={(e) => setJsonSummary(e.target.value)}
                placeholder="Change summary (recorded in revision history)..."
              />
              <textarea
                rows={14}
                spellCheck={false}
                className={`${inputCls} font-mono text-xs leading-relaxed`}
                value={jsonDraft}
                onChange={(e) => {
                  setJsonDraft(e.target.value);
                  if (jsonError) setJsonError(null);
                }}
              />
              {jsonError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{jsonError}</p>
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={busyKey === 'save:json'}
                  onClick={handleApplyJsonPatch}
                  className={btnPrimary}
                >
                  {busyKey === 'save:json' ? 'Applying Patch...' : 'Validate & Push JSON Patch'}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
