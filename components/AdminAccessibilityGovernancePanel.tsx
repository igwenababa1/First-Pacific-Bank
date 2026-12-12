import React, { useState, useEffect } from 'react';
import { 
  EyeIcon, 
  ShieldCheckIcon, 
  SparklesIcon, 
  CheckCircleIcon, 
  ArrowPathIcon,
  ExclamationTriangleIcon,
  LockClosedIcon,
  InfoIcon,
  SunIcon,
  MoonIcon,
  DocumentCheckIcon,
  BoltIcon
} from './Icons';
import { useTheme } from '../contexts/ThemeContext';
import { db } from '../services/database';
import { AccessibilitySettings } from '../types';
import { logAdminEvent } from '../services/adminEventLogger';

interface AdminAccessibilityGovernancePanelProps {
  addToast?: (type: 'success' | 'error' | 'info' | 'warning', title: string, message: string) => void;
  adminEmail?: string;
}

export const AdminAccessibilityGovernancePanel: React.FC<AdminAccessibilityGovernancePanelProps> = ({
  addToast,
  adminEmail = 'admin@firstpacific.com'
}) => {
  const { isHighContrast, accessibilitySettings, updateGlobalAccessibilityMode, refreshAccessibility } = useTheme();
  
  const [isEnabled, setIsEnabled] = useState<boolean>(accessibilitySettings?.enabled ?? isHighContrast);
  const [textWeightBoost, setTextWeightBoost] = useState<'medium' | 'high' | 'ultra'>(accessibilitySettings?.textWeightBoost ?? 'high');
  const [borderThickness, setBorderThickness] = useState<'standard_2px' | 'heavy_3px' | 'maximum_4px'>(accessibilitySettings?.borderThickness ?? 'standard_2px');
  const [outlineFocusRings, setOutlineFocusRings] = useState<boolean>(accessibilitySettings?.outlineFocusRings ?? true);
  const [monochromeHighContrast, setMonochromeHighContrast] = useState<boolean>(accessibilitySettings?.monochromeHighContrast ?? true);
  const [enforcedReason, setEnforcedReason] = useState<string>(accessibilitySettings?.enforcedReason ?? 'Institutional Accessibility & Enhanced Contrast Directive');
  
  const [isDeploying, setIsDeploying] = useState<boolean>(false);
  const [sandboxTheme, setSandboxTheme] = useState<'dark' | 'light'>('dark');
  const [previewSampleInput, setPreviewSampleInput] = useState<string>('US89 FPBK 0092 1104 8839');
  const [sampleAmount, setSampleAmount] = useState<string>('250,000.00');

  // Keep local state in sync with context
  useEffect(() => {
    if (accessibilitySettings) {
      setIsEnabled(accessibilitySettings.enabled);
      setTextWeightBoost(accessibilitySettings.textWeightBoost || 'high');
      setBorderThickness(accessibilitySettings.borderThickness || 'standard_2px');
      setOutlineFocusRings(accessibilitySettings.outlineFocusRings ?? true);
      setMonochromeHighContrast(accessibilitySettings.monochromeHighContrast ?? true);
      if (accessibilitySettings.enforcedReason) {
        setEnforcedReason(accessibilitySettings.enforcedReason);
      }
    }
  }, [accessibilitySettings]);

  const handleDeployPolicy = async () => {
    setIsDeploying(true);
    try {
      const updatedSettings: Partial<AccessibilitySettings> = {
        enabled: isEnabled,
        textWeightBoost,
        borderThickness,
        outlineFocusRings,
        monochromeHighContrast,
        enforcedReason: enforcedReason.trim() || 'Institutional Accessibility & High Contrast Directive',
        enforcedBy: adminEmail,
        lastEnforcedAt: new Date().toISOString()
      };

      await updateGlobalAccessibilityMode(updatedSettings, adminEmail);
      
      // Log admin audit event
      logAdminEvent({
        category: 'SYSTEM',
        action: isEnabled ? 'HIGH_CONTRAST_POLICY_ENFORCED' : 'HIGH_CONTRAST_POLICY_DEACTIVATED',
        actor: adminEmail,
        target: 'GLOBAL_SYSTEM_OPTIONS',
        status: 'SUCCESS',
        details: `Global High-Contrast Accessibility Mode set to ${isEnabled ? 'ENABLED' : 'DISABLED'} across all banking clients. (Text: ${textWeightBoost}, Borders: ${borderThickness})`,
        payload: { ...updatedSettings },
        sourceComponent: 'AdminAccessibilityGovernancePanel'
      });

      if (addToast) {
        addToast(
          'success',
          isEnabled ? 'Accessibility Mode Enforced' : 'Standard Contrast Restored',
          `Policy successfully broadcast to 100% of user and treasury sessions via real-time sync.`
        );
      }
    } catch (err: any) {
      console.error('[AdminAccessibility] Policy deployment failed:', err);
      if (addToast) {
        addToast('error', 'Deployment Error', err.message || 'Failed to deploy global accessibility policy.');
      }
    } finally {
      setIsDeploying(false);
    }
  };

  const handleQuickToggle = async (newEnabled: boolean) => {
    setIsEnabled(newEnabled);
    setIsDeploying(true);
    try {
      const updatedSettings: Partial<AccessibilitySettings> = {
        enabled: newEnabled,
        textWeightBoost,
        borderThickness,
        outlineFocusRings,
        monochromeHighContrast,
        enforcedReason: enforcedReason.trim() || 'Institutional Master Switch Toggle',
        enforcedBy: adminEmail,
        lastEnforcedAt: new Date().toISOString()
      };

      await updateGlobalAccessibilityMode(updatedSettings, adminEmail);
      
      if (addToast) {
        addToast(
          'success',
          newEnabled ? 'Global High-Contrast Activated' : 'Standard Contrast Restored',
          `Institutional high-contrast mode applied system-wide.`
        );
      }
    } catch (err: any) {
      console.error('[AdminAccessibility] Quick toggle failed:', err);
      if (addToast) {
        addToast('error', 'Update Failed', 'Could not update system accessibility mode.');
      }
    } finally {
      setIsDeploying(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-slate-900/90 p-6 shadow-sm backdrop-blur-md">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <EyeIcon className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black uppercase tracking-wider text-zinc-950 dark:text-white">
                  Institutional High-Contrast Accessibility Governance
                </h2>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                  <ShieldCheckIcon className="h-3 w-3" />
                  Admin Exclusive Override
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl font-medium">
                Enforces bold font weights, crisp vector text strokes, and high-visibility borders across all banking interface elements (account balances, wire transfer forms, net worth summaries, and ledger entries) across all client sessions in real-time.
              </p>
            </div>
          </div>

          {/* Master Global Switch */}
          <div className="flex items-center gap-3 bg-slate-100 dark:bg-slate-950/80 p-3 rounded-xl border border-black/5 dark:border-white/10 shrink-0">
            <div className="text-right">
              <div className="text-xs font-black uppercase tracking-wider text-zinc-950 dark:text-white">
                Global Policy Status
              </div>
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {isEnabled ? 'Enforced Across All Users' : 'Standard Contrast Active'}
              </div>
            </div>
            <button
              onClick={() => handleQuickToggle(!isEnabled)}
              disabled={isDeploying}
              className={`relative inline-flex h-8 w-16 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ${
                isEnabled ? 'bg-emerald-500 shadow-md shadow-emerald-500/20' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                  isEnabled ? 'translate-x-9' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Calibration on Left, Live Interactive Sandbox on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Calibration Controls (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-slate-900/90 p-6 shadow-sm">
            <h3 className="text-sm font-black uppercase tracking-wider text-zinc-950 dark:text-white flex items-center gap-2 mb-4">
              <SparklesIcon className="h-4 w-4 text-primary" />
              Optical Contrast & Typography Calibration
            </h3>

            <div className="space-y-5">
              {/* Text Thickness Boost Level */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
                  Text Thickness & Font Weight Boost
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'medium', label: 'Medium Bold', desc: 'Weight 700+ (Subtle boost)' },
                    { id: 'high', label: 'High Contrast Bold', desc: 'Weight 800/900 + 0.35px stroke (Recommended)' },
                    { id: 'ultra', label: 'Ultra Max Contrast', desc: 'Weight 900+ + 0.5px stroke (Maximum optical density)' },
                  ].map(option => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setTextWeightBoost(option.id as any)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        textWeightBoost === option.id
                          ? 'border-primary bg-primary/5 dark:bg-primary/10 shadow-sm'
                          : 'border-black/10 dark:border-white/10 hover:border-black/20 dark:hover:border-white/20'
                      }`}
                    >
                      <div className="text-xs font-black text-zinc-950 dark:text-white">
                        {option.label}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                        {option.desc}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Border Visibility Thickness */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
                  Banking Card & Boundary Border Thickness
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'standard_2px', label: 'Enhanced 2px', desc: 'Crisp 2.0px solid borders on cards, inputs, tables' },
                    { id: 'heavy_3px', label: 'Heavy 3px', desc: '3.0px solid borders for high-visibility visual boundaries' },
                    { id: 'maximum_4px', label: 'Maximum 4px', desc: '4.0px ultra-bold institutional frames' },
                  ].map(option => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setBorderThickness(option.id as any)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        borderThickness === option.id
                          ? 'border-primary bg-primary/5 dark:bg-primary/10 shadow-sm'
                          : 'border-black/10 dark:border-white/10 hover:border-black/20 dark:hover:border-white/20'
                      }`}
                    >
                      <div className="text-xs font-black text-zinc-950 dark:text-white">
                        {option.label}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                        {option.desc}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Secondary Contrast Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-black/5 dark:border-white/5">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-black/5 dark:border-white/5">
                  <input
                    type="checkbox"
                    id="outlineFocusRings"
                    checked={outlineFocusRings}
                    onChange={(e) => setOutlineFocusRings(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <label htmlFor="outlineFocusRings" className="text-xs cursor-pointer">
                    <span className="font-bold text-zinc-950 dark:text-white block">Prominent 3px Focus Rings</span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">Forces 3px high-contrast outline on active inputs, buttons, and selectable items.</span>
                  </label>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-black/5 dark:border-white/5">
                  <input
                    type="checkbox"
                    id="monochromeHighContrast"
                    checked={monochromeHighContrast}
                    onChange={(e) => setMonochromeHighContrast(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <label htmlFor="monochromeHighContrast" className="text-xs cursor-pointer">
                    <span className="font-bold text-zinc-950 dark:text-white block">Pure Contrast Monochromes</span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">Converts subtle muted text to high-contrast pure white/black to eliminate visual eye-strain.</span>
                  </label>
                </div>
              </div>

              {/* Enforcement Reason & Audit Metadata */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                  Administrative Directive / Enforcement Directive Note
                </label>
                <input
                  type="text"
                  value={enforcedReason}
                  onChange={(e) => setEnforcedReason(e.target.value)}
                  placeholder="e.g., ADA Section 508 Institutional Compliance Directive"
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs font-medium bg-slate-50 dark:bg-slate-950 border border-black/10 dark:border-white/10 text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-4 border-t border-black/5 dark:border-white/5">
                <button
                  type="button"
                  onClick={handleDeployPolicy}
                  disabled={isDeploying}
                  className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider bg-primary text-white dark:text-zinc-950 hover:bg-primary/90 shadow-md shadow-primary/20 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {isDeploying ? (
                    <>
                      <ArrowPathIcon className="h-4 w-4 animate-spin" />
                      Deploying Policy...
                    </>
                  ) : (
                    <>
                      <BoltIcon className="h-4 w-4" />
                      Deploy Policy Across Entire Bank Portal
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickToggle(false)}
                  disabled={isDeploying || !isEnabled}
                  className="px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5 text-slate-600 dark:text-slate-300 transition-all disabled:opacity-40"
                >
                  Restore Standard
                </button>
              </div>
            </div>
          </div>

          {/* Compliance & Real-Time Sync Status Card */}
          <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-slate-50 dark:bg-slate-900/50 p-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center sm:text-left">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Target User Scope
                </div>
                <div className="text-xs font-black text-zinc-950 dark:text-white mt-0.5">
                  100% of Active User Sessions
                </div>
                <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">
                  Instant WebSocket Sync
                </div>
              </div>

              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  WCAG Accessibility
                </div>
                <div className="text-xs font-black text-zinc-950 dark:text-white mt-0.5">
                  WCAG 2.2 AAA (7:1 Contrast)
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Section 508 Compliant
                </div>
              </div>

              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Last Admin Enforcement
                </div>
                <div className="text-xs font-black text-zinc-950 dark:text-white mt-0.5 truncate">
                  {accessibilitySettings?.enforcedBy || adminEmail}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {accessibilitySettings?.lastEnforcedAt
                    ? new Date(accessibilitySettings.lastEnforcedAt).toLocaleString()
                    : 'System Default'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Interactive Sandbox Preview (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-slate-900/90 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-black/5 dark:border-white/5">
              <div className="flex items-center gap-2">
                <DocumentCheckIcon className="h-4 w-4 text-primary" />
                <h4 className="text-xs font-black uppercase tracking-wider text-zinc-950 dark:text-white">
                  Real-Time Banking Sandbox
                </h4>
              </div>

              {/* Theme Toggle for Sandbox */}
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setSandboxTheme('light')}
                  className={`p-1.5 rounded-md text-xs transition-colors ${
                    sandboxTheme === 'light'
                      ? 'bg-white text-zinc-950 shadow-xs font-bold'
                      : 'text-slate-500 hover:text-zinc-950'
                  }`}
                  title="Preview in Light Mode"
                >
                  <SunIcon className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSandboxTheme('dark')}
                  className={`p-1.5 rounded-md text-xs transition-colors ${
                    sandboxTheme === 'dark'
                      ? 'bg-slate-950 text-white shadow-xs font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Preview in Dark Mode"
                >
                  <MoonIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Sandbox Container (simulates the applied high-contrast styles) */}
            <div
              className={`p-4 rounded-xl transition-all ${
                sandboxTheme === 'dark' ? 'bg-black text-white' : 'bg-slate-50 text-zinc-950'
              } ${isEnabled ? 'high-contrast-mode' : ''}`}
              data-high-contrast={isEnabled ? 'true' : 'false'}
              data-contrast-intensity={textWeightBoost}
              data-border-thickness={borderThickness}
            >
              {/* Sandbox Card 1: Account Balance Overview */}
              <div
                className={`p-4 rounded-xl mb-3 transition-all ${
                  sandboxTheme === 'dark' ? 'bg-zinc-900/90' : 'bg-white'
                }`}
                style={{
                  borderWidth: isEnabled ? (borderThickness === 'maximum_4px' ? '4px' : borderThickness === 'heavy_3px' ? '3px' : '2px') : '1px',
                  borderStyle: 'solid',
                  borderColor: isEnabled 
                    ? (sandboxTheme === 'dark' ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.85)')
                    : (sandboxTheme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)')
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-[11px] uppercase tracking-wider ${
                    isEnabled ? 'font-black text-white dark:text-white' : 'font-semibold text-slate-400'
                  }`}>
                    Private Wealth Reserve •••• 9904
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                    isEnabled 
                      ? 'bg-emerald-500/20 text-emerald-400 border-2 border-emerald-400' 
                      : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                  }`}>
                    SECURED
                  </span>
                </div>

                <div className={`text-2xl font-mono tracking-tight my-1 ${
                  isEnabled ? 'font-black' : 'font-bold'
                }`} style={{
                  WebkitTextStroke: isEnabled ? (textWeightBoost === 'ultra' ? '0.5px currentColor' : '0.35px currentColor') : 'normal'
                }}>
                  ${sampleAmount} USD
                </div>

                <div className={`text-[11px] ${
                  isEnabled ? 'font-bold text-slate-200 dark:text-slate-100' : 'text-slate-500 dark:text-slate-400'
                }`}>
                  Yield-Bearing Liquidity (4.50% APY Guaranteed)
                </div>
              </div>

              {/* Sandbox Card 2: Interactive Wire Transfer Input */}
              <div
                className={`p-4 rounded-xl mb-3 ${
                  sandboxTheme === 'dark' ? 'bg-zinc-900/90' : 'bg-white'
                }`}
                style={{
                  borderWidth: isEnabled ? (borderThickness === 'maximum_4px' ? '4px' : borderThickness === 'heavy_3px' ? '3px' : '2px') : '1px',
                  borderStyle: 'solid',
                  borderColor: isEnabled 
                    ? (sandboxTheme === 'dark' ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.85)')
                    : (sandboxTheme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)')
                }}
              >
                <label className={`block text-[11px] uppercase tracking-wider mb-1.5 ${
                  isEnabled ? 'font-black text-zinc-950 dark:text-white' : 'font-bold text-slate-700 dark:text-slate-300'
                }`}>
                  Direct Wire Clearance Destination
                </label>
                <input
                  type="text"
                  value={previewSampleInput}
                  onChange={(e) => setPreviewSampleInput(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg text-xs font-mono mb-3 ${
                    sandboxTheme === 'dark' ? 'bg-zinc-950 text-white' : 'bg-slate-50 text-zinc-950'
                  }`}
                  style={{
                    borderWidth: isEnabled ? '2px' : '1px',
                    borderStyle: 'solid',
                    borderColor: isEnabled
                      ? (sandboxTheme === 'dark' ? '#ffffff' : '#000000')
                      : 'rgba(128,128,128,0.3)',
                    fontWeight: isEnabled ? 800 : 500
                  }}
                />

                <div className="flex gap-2">
                  <button
                    type="button"
                    className="flex-1 py-2 px-3 rounded-lg text-xs font-black uppercase tracking-wider bg-primary text-white dark:text-zinc-950"
                    style={{
                      borderWidth: isEnabled ? '2px' : '0px',
                      borderColor: isEnabled ? (sandboxTheme === 'dark' ? '#ffffff' : '#000000') : 'transparent',
                      fontWeight: isEnabled ? 900 : 700
                    }}
                  >
                    Execute Wire Clearance
                  </button>
                </div>
              </div>

              {/* Sandbox Card 3: Transaction Row */}
              <div
                className={`p-3 rounded-xl flex items-center justify-between ${
                  sandboxTheme === 'dark' ? 'bg-zinc-900/90' : 'bg-white'
                }`}
                style={{
                  borderWidth: isEnabled ? (borderThickness === 'maximum_4px' ? '4px' : borderThickness === 'heavy_3px' ? '3px' : '2px') : '1px',
                  borderStyle: 'solid',
                  borderColor: isEnabled 
                    ? (sandboxTheme === 'dark' ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.85)')
                    : (sandboxTheme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)')
                }}
              >
                <div>
                  <div className={`text-xs ${
                    isEnabled ? 'font-black text-zinc-950 dark:text-white' : 'font-bold'
                  }`}>
                    Fedwire Institutional Inflow
                  </div>
                  <div className={`text-[10px] ${
                    isEnabled ? 'font-bold text-slate-300 dark:text-slate-200' : 'text-slate-400'
                  }`}>
                    Ref: #TX-9981-CLEAR • Today 14:32
                  </div>
                </div>

                <div className={`text-sm font-mono text-emerald-500 dark:text-emerald-400 ${
                  isEnabled ? 'font-black' : 'font-bold'
                }`} style={{
                  WebkitTextStroke: isEnabled ? '0.35px currentColor' : 'normal'
                }}>
                  +$125,000.00
                </div>
              </div>
            </div>

            <div className="mt-3 text-[11px] text-slate-500 dark:text-slate-400 text-center font-medium">
              💡 Live sandbox renders the exact vector stroke thickness and border bounds applied across all clients.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
