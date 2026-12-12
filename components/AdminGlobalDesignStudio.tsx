import React, { useState, useEffect } from 'react';
import {
  Type,
  Sparkles,
  Palette,
  Layers,
  Image as ImageIcon,
  ShieldCheck,
  Zap,
  Check,
  RefreshCw,
  Sliders,
  Eye,
  Sun,
  Moon,
  Monitor,
  Award,
  Globe,
  Lock,
  TrendingUp,
  Cpu
} from 'lucide-react';
import {
  GlobalDesignEngineConfig,
  UltraModernBankFeaturesConfig,
  DEFAULT_GLOBAL_DESIGN_ENGINE,
  DEFAULT_ULTRA_MODERN_BANK_FEATURES
} from '../services/database';
import { applyGlobalDesignEngineToDOM, useTheme } from '../contexts/ThemeContext';
import { socket } from '../services/socket';

interface AdminGlobalDesignStudioProps {
  systemOptions: any;
  onSaveSystemOptions: (nextOpts: any) => Promise<void>;
  addToast: (type: 'success' | 'info' | 'warning' | 'error', title: string, message: string) => void;
  adminEmail: string;
}

const FONT_PRESETS: Array<{
  id: GlobalDesignEngineConfig['fontPreset'];
  name: string;
  badge: string;
  displaySample: string;
  fontFamilyPreview: string;
  description: string;
}> = [
  {
    id: 'jakarta-editorial',
    name: 'Plus Jakarta Sans + Playfair Editorial',
    badge: 'US TIER-1 DEFAULT',
    displaySample: 'Aa Bb Cc · $14,850,920.00',
    fontFamilyPreview: "'Plus Jakarta Sans', sans-serif",
    description: 'Modern American private wealth typography with razor-sharp geometric legibility.'
  },
  {
    id: 'sovereign-serif',
    name: 'Cormorant Garamond + IBM Plex Mono',
    badge: 'ZURICH PRIVATE VAULT',
    displaySample: 'Aa Bb Cc · CHF 28,400,000',
    fontFamilyPreview: "'Cormorant Garamond', Georgia, serif",
    description: 'High-contrast European sovereign serif headlines paired with Swiss precision numerals.'
  },
  {
    id: 'architectural-syne',
    name: 'Syne Architectural + Outfit + JetBrains',
    badge: 'AVANT-GARDE WEALTH',
    displaySample: 'Aa Bb Cc · ₿ 142.8500',
    fontFamilyPreview: "'Syne', sans-serif",
    description: 'Bold architectural display geometry engineered for modern sovereign digital asset desks.'
  },
  {
    id: 'cinzel-reserve',
    name: 'Cinzel Bullion Crest + Inter Corporate',
    badge: 'FEDERAL RESERVE CLASSIC',
    displaySample: 'AA BB CC · SOVEREIGN',
    fontFamilyPreview: "'Cinzel', serif",
    description: 'Engraved classical Roman bullion capitals for institutional authority and treasury seals.'
  },
  {
    id: 'sora-geometric',
    name: 'Sora + Outfit + JetBrains Mono',
    badge: 'ULTRA-MODERN NEOBANK',
    displaySample: 'Aa Bb Cc · 0.04s FEDNOW',
    fontFamilyPreview: "'Sora', sans-serif",
    description: 'Crisp fintech-grade geometric proportions for high-velocity trading and instant clearing.'
  },
  {
    id: 'ibm-terminal',
    name: 'IBM Plex Mono Quantitative Terminal',
    badge: 'INSTITUTIONAL DESK',
    displaySample: '01 02 03 · ISO-20022',
    fontFamilyPreview: "'IBM Plex Mono', monospace",
    description: 'Full-spectrum quantitative institutional terminal typography with strict tabular alignment.'
  }
];

const BOLDNESS_PRESETS: Array<{
  id: GlobalDesignEngineConfig['boldnessPreset'];
  label: string;
  weightTag: string;
  desc: string;
}> = [
  {
    id: 'refined',
    label: 'Refined Institutional',
    weightTag: '600 / 500',
    desc: 'Balanced semi-bold headings and calm executive body weight.'
  },
  {
    id: 'neatly-bold',
    label: 'Neatly Bold (Recommended)',
    weightTag: '800 / 700',
    desc: 'Crisp, authoritative 800 headings with neatly bold 700 controls & labels.'
  },
  {
    id: 'executive-heavy',
    label: 'Executive Ultra-Bold',
    weightTag: '900 / 800',
    desc: 'Maximum visual command across all balances, headers, and action buttons.'
  },
  {
    id: 'surgical-crisp',
    label: 'Surgical High-Contrast',
    weightTag: '800 + WIDE TRACKING',
    desc: 'Tight display headlines paired with wide-tracked (+0.13em) bold micro-labels.'
  }
];

const TINY_TEXT_MODES: Array<{
  id: GlobalDesignEngineConfig['tinyTextMode'];
  label: string;
  spec: string;
  desc: string;
}> = [
  {
    id: 'ultra-crisp-9px',
    label: 'Ultra-Crisp Tiny (9.5px)',
    spec: '9.5px · 800 Wt · +0.14em',
    desc: 'Surgical micro-kickers, routing codes, and compact institutional badges.'
  },
  {
    id: 'neatly-bold-10px',
    label: 'Neatly Bold Micro (10.5px)',
    spec: '10.5px · 800 Wt · +0.11em',
    desc: 'Signature modern US bank micro-typography — tiny, razor-sharp, and neatly bold.'
  },
  {
    id: 'executive-11px',
    label: 'Executive Legible (11.5px)',
    spec: '11.5px · 700 Wt · +0.08em',
    desc: 'Slightly larger micro-labels for effortless readability on high-DPI displays.'
  }
];

const SURFACE_STYLES: Array<{
  id: GlobalDesignEngineConfig['surfaceStyle'];
  label: string;
  swatch: string;
  desc: string;
}> = [
  {
    id: 'obsidian-bullion',
    label: 'Obsidian & 24K Bullion',
    swatch: 'from-zinc-950 via-zinc-900 to-amber-950',
    desc: 'Deep carbon obsidian surfaces with warm 24K gold border highlights.'
  },
  {
    id: 'emerald-clearing',
    label: 'Emerald Clearing Reserve',
    swatch: 'from-emerald-950 via-zinc-950 to-teal-950',
    desc: 'First Pacific signature institutional emerald tint with sovereign dark depth.'
  },
  {
    id: 'titanium-graphite',
    label: 'Wall Street Brushed Titanium',
    swatch: 'from-slate-900 via-zinc-900 to-slate-950',
    desc: 'Cool aerospace titanium slate with metallic silver-steel hairlines.'
  },
  {
    id: 'royal-sapphire',
    label: 'Diplomatic Royal Sapphire',
    swatch: 'from-blue-950 via-slate-950 to-indigo-950',
    desc: 'Private wealth navy-sapphire enclave inspired by global reserve banks.'
  },
  {
    id: 'swiss-alabaster',
    label: 'Zurich Alabaster & Platinum',
    swatch: 'from-stone-100 via-white to-amber-50',
    desc: 'Warm architectural stone and pure alabaster ivory for light-mode precision.'
  }
];

const VISUAL_EFFECTS: Array<{
  id: GlobalDesignEngineConfig['visualEffect'];
  label: string;
  tag: string;
  desc: string;
}> = [
  {
    id: 'specular-3d',
    label: '3D Specular Bevel & Tactile Lift',
    tag: 'TOP 1PX SHEEN',
    desc: 'Multi-layered elevation shadows with top specular metallic highlights.'
  },
  {
    id: 'frosted-crystal',
    label: 'Frosted Crystal Glass (28px Blur)',
    tag: '190% SATURATION',
    desc: 'Ultra-deep optical backdrop blur across all cards, headers, and modals.'
  },
  {
    id: 'bullion-engraved',
    label: 'Bullion Engraved Double-Frame',
    tag: '24K GOLD RING',
    desc: 'Luminous gold double-line inset border framing every banking widget.'
  },
  {
    id: 'minimal-architectural',
    label: 'Minimal Architectural Hairline',
    tag: 'ZERO-GLOW 1PX',
    desc: 'Pure, flat Swiss grid discipline with crisp 1px structural borders.'
  }
];

const ACCENT_PALETTES: Array<{
  id: GlobalDesignEngineConfig['accentColorPreset'];
  label: string;
  hex: string;
}> = [
  { id: 'platinum', label: 'Platinum Blue (Surface)', hex: '#96B3CA' },
  { id: 'sage', label: 'Sage Gray (Surface)', hex: '#8C8F89' },
  { id: 'graphite', label: 'Graphite (Surface)', hex: '#545657' },
  { id: 'slate', label: 'Slate Blue (Surface)', hex: '#969FB3' },
  { id: 'burgundy', label: 'Muted Burgundy (Surface)', hex: '#704C4A' },
  { id: 'emerald', label: 'Sovereign Emerald', hex: '#059669' },
  { id: 'gold', label: '24K Bullion Gold', hex: '#D4AF37' },
  { id: 'cobalt', label: 'Wall Street Cobalt', hex: '#2563EB' },
  { id: 'crimson', label: 'Swiss Citadel Crimson', hex: '#E11D48' },
  { id: 'amethyst', label: 'Centurion Amethyst', hex: '#7C3AED' },
  { id: 'cyan', label: 'Quantum Clearing Cyan', hex: '#0891B2' }
];

const ARCHITECTURAL_BACKGROUNDS = [
  {
    id: 'zurich-vault',
    title: 'Zurich Sovereign Bullion Vault',
    location: 'Paradeplatz, Zurich · Switzerland',
    imageUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1600&q=80',
    pattern: 'horizon-grid' as const
  },
  {
    id: 'manhattan-treasury',
    title: 'Manhattan Institutional Trading Atrium',
    location: 'Wall Street, New York · USA',
    imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1600&q=80',
    pattern: 'ledger-matrix' as const
  },
  {
    id: 'singapore-wealth',
    title: 'Marina Bay Sovereign Wealth Lounge',
    location: 'Marina Bay Financial Centre · Singapore',
    imageUrl: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1600&q=80',
    pattern: 'meridian-arcs' as const
  },
  {
    id: 'geneva-obsidian',
    title: 'Geneva Alpine Private Reserve',
    location: 'Rue du Rhône, Geneva · Switzerland',
    imageUrl: 'https://images.unsplash.com/photo-1554469384-e58fac16e23a?auto=format&fit=crop&w=1600&q=80',
    pattern: 'guilloche-waves' as const
  },
  {
    id: 'london-canary',
    title: 'London Canary Wharf Clearing Citadel',
    location: 'One Canada Square, London · UK',
    imageUrl: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1600&q=80',
    pattern: 'vault-tessellation' as const
  },
  {
    id: 'tokyo-marunouchi',
    title: 'Tokyo Marunouchi Institutional Tower',
    location: 'Chiyoda-ku, Tokyo · Japan',
    imageUrl: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=1600&q=80',
    pattern: 'velocity-mesh' as const
  },
  {
    id: 'dubai-difc',
    title: 'Dubai DIFC Royal Treasury Gate',
    location: 'Gate Village, DIFC · UAE',
    imageUrl: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1600&q=80',
    pattern: 'crest-hex' as const
  },
  {
    id: 'fed-gold-reserve',
    title: 'Federal Reserve Sovereign Custody',
    location: '33 Liberty Street, New York · USA',
    imageUrl: 'https://images.unsplash.com/photo-1541354329998-f4d9a9f9297f?auto=format&fit=crop&w=1600&q=80',
    pattern: 'certificate-lines' as const
  }
];

const MASTER_EXECUTIVE_PRESETS: Array<{
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  design: Partial<GlobalDesignEngineConfig>;
  features?: Partial<UltraModernBankFeaturesConfig>;
}> = [
  {
    id: 'us-private-bank-flagship',
    title: 'US Tier-1 Private Wealth Flagship',
    subtitle: 'Plus Jakarta + Neatly Bold 10px + Emerald & Bullion + Specular 3D',
    badge: 'RECOMMENDED DEFAULT',
    design: {
      fontPreset: 'jakarta-editorial',
      boldnessPreset: 'neatly-bold',
      tinyTextMode: 'neatly-bold-10px',
      numericStyle: 'tabular-mono',
      surfaceStyle: 'obsidian-bullion',
      visualEffect: 'specular-3d',
      borderStyle: 'neatly-framed',
      accentColorPreset: 'emerald',
      accentHex: '#059669',
      densityMode: 'standard',
      backgroundPresetId: 'zurich-vault',
      backgroundImageUrl: ARCHITECTURAL_BACKGROUNDS[0].imageUrl,
      backgroundTitle: ARCHITECTURAL_BACKGROUNDS[0].title,
      backgroundLocation: ARCHITECTURAL_BACKGROUNDS[0].location,
      backgroundPattern: 'horizon-grid',
      backgroundIntensity: 'balanced'
    }
  },
  {
    id: 'zurich-bullion-centurion',
    title: 'Zurich 24K Bullion Centurion',
    subtitle: 'Cormorant Serif + Executive Heavy + Engraved Gold Borders',
    badge: 'SWISS SOVEREIGN',
    design: {
      fontPreset: 'sovereign-serif',
      boldnessPreset: 'executive-heavy',
      tinyTextMode: 'ultra-crisp-9px',
      numericStyle: 'swiss-ledger',
      surfaceStyle: 'obsidian-bullion',
      visualEffect: 'bullion-engraved',
      borderStyle: 'bold-vault',
      accentColorPreset: 'gold',
      accentHex: '#D4AF37',
      densityMode: 'comfortable',
      backgroundPresetId: 'geneva-obsidian',
      backgroundImageUrl: ARCHITECTURAL_BACKGROUNDS[3].imageUrl,
      backgroundTitle: ARCHITECTURAL_BACKGROUNDS[3].title,
      backgroundLocation: ARCHITECTURAL_BACKGROUNDS[3].location,
      backgroundPattern: 'guilloche-waves',
      backgroundIntensity: 'vivid'
    }
  },
  {
    id: 'wall-street-quant-terminal',
    title: 'Wall Street Quantitative Terminal',
    subtitle: 'IBM Plex Mono + Surgical High-Contrast + Sharp 1px Grid',
    badge: 'INSTITUTIONAL DESK',
    design: {
      fontPreset: 'ibm-terminal',
      boldnessPreset: 'surgical-crisp',
      tinyTextMode: 'ultra-crisp-9px',
      numericStyle: 'tabular-mono',
      surfaceStyle: 'titanium-graphite',
      visualEffect: 'minimal-architectural',
      borderStyle: 'sharp-institutional',
      accentColorPreset: 'cobalt',
      accentHex: '#2563EB',
      densityMode: 'compact',
      backgroundPresetId: 'manhattan-treasury',
      backgroundImageUrl: ARCHITECTURAL_BACKGROUNDS[1].imageUrl,
      backgroundTitle: ARCHITECTURAL_BACKGROUNDS[1].title,
      backgroundLocation: ARCHITECTURAL_BACKGROUNDS[1].location,
      backgroundPattern: 'ledger-matrix',
      backgroundIntensity: 'subtle'
    }
  },
  {
    id: 'neobank-crystal-velocity',
    title: 'Ultra-Modern Neobank Crystal',
    subtitle: 'Sora Geometric + Frosted 28px Crystal Glass + Quantum Cyan',
    badge: 'NEXT-GEN FINTECH',
    design: {
      fontPreset: 'sora-geometric',
      boldnessPreset: 'neatly-bold',
      tinyTextMode: 'neatly-bold-10px',
      numericStyle: 'display-bold',
      surfaceStyle: 'royal-sapphire',
      visualEffect: 'frosted-crystal',
      borderStyle: 'neatly-framed',
      accentColorPreset: 'cyan',
      accentHex: '#0891B2',
      densityMode: 'standard',
      backgroundPresetId: 'singapore-wealth',
      backgroundImageUrl: ARCHITECTURAL_BACKGROUNDS[2].imageUrl,
      backgroundTitle: ARCHITECTURAL_BACKGROUNDS[2].title,
      backgroundLocation: ARCHITECTURAL_BACKGROUNDS[2].location,
      backgroundPattern: 'meridian-arcs',
      backgroundIntensity: 'cinematic'
    }
  }
];

export const AdminGlobalDesignStudio: React.FC<AdminGlobalDesignStudioProps> = ({
  systemOptions,
  onSaveSystemOptions,
  addToast,
  adminEmail
}) => {
  const { theme, setTheme } = useTheme();

  const [design, setDesign] = useState<GlobalDesignEngineConfig>(() => ({
    ...DEFAULT_GLOBAL_DESIGN_ENGINE,
    ...(systemOptions?.globalDesignEngine || {})
  }));

  const [features, setFeatures] = useState<UltraModernBankFeaturesConfig>(() => ({
    ...DEFAULT_ULTRA_MODERN_BANK_FEATURES,
    ...(systemOptions?.ultraModernBankFeatures || {})
  }));

  const [customBgUrlInput, setCustomBgUrlInput] = useState<string>(
    systemOptions?.globalDesignEngine?.backgroundImageUrl || DEFAULT_GLOBAL_DESIGN_ENGINE.backgroundImageUrl
  );
  const [isBroadcasting, setIsBroadcasting] = useState<boolean>(false);

  // Keep local state synced when systemOptions updates externally
  useEffect(() => {
    if (systemOptions?.globalDesignEngine) {
      setDesign(prev => ({ ...prev, ...systemOptions.globalDesignEngine }));
    }
    if (systemOptions?.ultraModernBankFeatures) {
      setFeatures(prev => ({ ...prev, ...systemOptions.ultraModernBankFeatures }));
    }
  }, [systemOptions]);

  // Real-Time Instant Broadcast Helper
  const broadcastLiveUpdate = async (
    nextDesign: GlobalDesignEngineConfig,
    nextFeatures: UltraModernBankFeaturesConfig,
    toastTitle: string,
    toastMessage: string
  ) => {
    const stampedDesign: GlobalDesignEngineConfig = {
      ...nextDesign,
      updatedAt: new Date().toISOString(),
      updatedBy: adminEmail
    };
    setDesign(stampedDesign);
    setFeatures(nextFeatures);

    // 1. Apply immediately to current DOM with zero latency
    applyGlobalDesignEngineToDOM(stampedDesign, nextFeatures);

    if (stampedDesign.themeOverride === 'force-dark') {
      setTheme('dark');
    } else if (stampedDesign.themeOverride === 'force-light') {
      setTheme('light');
    }

    // 2. Persist & broadcast across Socket.IO + Firestore + CustomEvents
    const nextSystemOptions = {
      ...(systemOptions || {}),
      primaryColor: stampedDesign.accentHex,
      activeBankingBackgroundId: stampedDesign.backgroundPresetId,
      activeBankingBackgroundUrl: stampedDesign.backgroundImageUrl,
      activeBankingBackgroundTitle: stampedDesign.backgroundTitle,
      globalDesignEngine: stampedDesign,
      ultraModernBankFeatures: nextFeatures
    };

    try {
      await onSaveSystemOptions(nextSystemOptions);
    } catch {
      // local fallback handled by db
    }

    socket.emit('admin:design_engine_updated', nextSystemOptions);
    socket.emit('admin:banking_suite_event', {
      category: 'Global Front, Styles & Bank Features',
      type: 'DESIGN_ENGINE_SYNCED',
      backgroundId: stampedDesign.backgroundPresetId,
      summary: `${toastTitle}: ${toastMessage}`
    });

    addToast('success', toastTitle, toastMessage);
  };

  const handleUpdateDesignField = <K extends keyof GlobalDesignEngineConfig>(
    key: K,
    value: GlobalDesignEngineConfig[K],
    label: string
  ) => {
    const updated = { ...design, [key]: value };
    broadcastLiveUpdate(
      updated,
      features,
      'Real-Time Style & Front Synchronized',
      `Applied ${label} across all client and executive portals.`
    );
  };

  const handleUpdateFeatureField = <K extends keyof UltraModernBankFeaturesConfig>(
    key: K,
    value: UltraModernBankFeaturesConfig[K],
    label: string
  ) => {
    const updated = { ...features, [key]: value };
    broadcastLiveUpdate(
      design,
      updated,
      'Ultra-Modern Bank Feature Updated',
      `${label} is now ${typeof value === 'boolean' ? (value ? 'ACTIVE' : 'PAUSED') : value} across the entire web app.`
    );
  };

  const handleApplyMasterPreset = (preset: (typeof MASTER_EXECUTIVE_PRESETS)[number]) => {
    const nextDesign: GlobalDesignEngineConfig = {
      ...design,
      ...preset.design
    };
    const nextFeatures: UltraModernBankFeaturesConfig = {
      ...features,
      ...(preset.features || {})
    };
    setCustomBgUrlInput(nextDesign.backgroundImageUrl);
    broadcastLiveUpdate(
      nextDesign,
      nextFeatures,
      `Master Preset Activated: ${preset.title}`,
      `Synchronized ${preset.subtitle} across the entire application in real time.`
    );
  };

  const handleResetDefaults = () => {
    setCustomBgUrlInput(DEFAULT_GLOBAL_DESIGN_ENGINE.backgroundImageUrl);
    broadcastLiveUpdate(
      DEFAULT_GLOBAL_DESIGN_ENGINE,
      DEFAULT_ULTRA_MODERN_BANK_FEATURES,
      'Restored Sovereign Flagship Defaults',
      'Reset all Fronts, Boldness & Tiny scales, Effects, Backgrounds, and Bank Features to flagship defaults.'
    );
  };

  return (
    <div className="space-y-6">
      {/* EXECUTIVE HEADER & LIVE REAL-TIME TELEMETRY */}
      <div className="relative rounded-3xl overflow-hidden border border-amber-500/30 bg-slate-950 text-white shadow-2xl">
        <img
          src={design.backgroundImageUrl}
          alt={design.backgroundTitle}
          className="absolute inset-0 w-full h-full object-cover opacity-30 transition-all duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/90 to-slate-950/70" />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-[10px] font-mono font-black uppercase tracking-widest bg-amber-500 text-slate-950">
                <Sparkles className="w-3.5 h-3.5" />
                REAL-TIME GLOBAL FRONT, STYLES, EFFECTS & ULTRA BANK ENGINE
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                ZERO-LATENCY DOM + SOCKET.IO SYNC
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Global Fronts, Boldness & Tiny Text, Visual Effects, Backgrounds & Ultra-Modern Bank Features
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Every adjustment below immediately updates typography fronts, micro-label boldness, 3D specular card effects, architectural backgrounds, and live institutional banking rails across the entire web app in real time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reset Flagship Defaults
            </button>
            <button
              type="button"
              disabled={isBroadcasting}
              onClick={async () => {
                setIsBroadcasting(true);
                await broadcastLiveUpdate(
                  design,
                  features,
                  'Global Configuration Broadcasted',
                  'Committed all active Fronts, Styles, Effects, Backgrounds & Ultra Bank Features across all connected sessions.'
                );
                setIsBroadcasting(false);
              }}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-500 hover:from-amber-400 hover:to-emerald-400 text-slate-950 font-black text-xs uppercase tracking-widest shadow-lg flex items-center gap-2 cursor-pointer transition-all"
            >
              <Zap className="w-4 h-4" />
              {isBroadcasting ? 'Broadcasting Live...' : 'Broadcast All Live Now'}
            </button>
          </div>
        </div>

        {/* 1-CLICK EXECUTIVE MASTER PRESETS STRIP */}
        <div className="relative z-10 px-6 sm:px-8 py-4 bg-slate-900/90 border-t border-white/10">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono font-black uppercase tracking-widest text-amber-400">
              1-Click Complete Institutional Master Presets (Instant Global Transform)
            </span>
            <span className="text-[10px] font-mono text-slate-400">
              Active Font: <strong className="text-white">{design.fontPreset}</strong> · Boldness: <strong className="text-white">{design.boldnessPreset}</strong> · Tiny: <strong className="text-white">{design.tinyTextMode}</strong>
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            {MASTER_EXECUTIVE_PRESETS.map((preset) => {
              const isCurrent =
                design.fontPreset === preset.design.fontPreset &&
                design.surfaceStyle === preset.design.surfaceStyle &&
                design.visualEffect === preset.design.visualEffect;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyMasterPreset(preset)}
                  className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                    isCurrent
                      ? 'bg-amber-500/15 border-amber-400 text-white shadow-lg'
                      : 'bg-slate-950/80 hover:bg-slate-950 border-white/10 text-slate-200 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono font-black uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      {preset.badge}
                    </span>
                    {isCurrent && (
                      <span className="text-[10px] font-mono font-black text-emerald-400 flex items-center gap-1">
                        <Check className="w-3 h-3" /> Active
                      </span>
                    )}
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-white">{preset.title}</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">{preset.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* SECTION 1 & 2: GLOBAL FRONTS (FONTS) + BOLDNESS & TINY TEXT PRECISION ENGINE */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 7 Cols: Global Front (Font Family) Architecture */}
        <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                <Type className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">
                  1. Global Fronts & Typography Architecture
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Switch display headlines, body prose, and tabular numeral fonts across the entire web app in real time
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {FONT_PRESETS.map((fp) => {
              const active = design.fontPreset === fp.id;
              return (
                <button
                  key={fp.id}
                  type="button"
                  onClick={() => handleUpdateDesignField('fontPreset', fp.id, `Font Architecture "${fp.name}"`)}
                  className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                    active
                      ? 'bg-slate-900 text-white border-amber-500 shadow-lg'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-white/10 hover:border-amber-500/50 text-slate-900 dark:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono font-black uppercase bg-amber-500/15 text-amber-500 border border-amber-500/30">
                      {fp.badge}
                    </span>
                    {active && (
                      <span className="text-[10px] font-mono font-black text-emerald-400 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> LIVE
                      </span>
                    )}
                  </div>

                  <div
                    style={{ fontFamily: fp.fontFamilyPreview }}
                    className={`text-base font-black tracking-tight ${
                      active ? 'text-amber-300' : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {fp.displaySample}
                  </div>

                  <div>
                    <h4 className={`text-xs font-black ${active ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                      {fp.name}
                    </h4>
                    <p className={`text-[11px] mt-0.5 leading-snug ${active ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}`}>
                      {fp.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right 5 Cols: Boldness, Tiny Words & Numeric Precision Engine */}
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                <Sliders className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">
                  2. Boldness, Tiny Words & Density Scale
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Fine-tune headline boldness, tiny neatly-bold micro-labels, and numeric discipline
                </p>
              </div>
            </div>
          </div>

          {/* Boldness Weight Selector */}
          <div className="space-y-2">
            <label className="text-[10px] font-mono font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 block">
              Global Boldness Weight Profile
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {BOLDNESS_PRESETS.map((bp) => {
                const active = design.boldnessPreset === bp.id;
                return (
                  <button
                    key={bp.id}
                    type="button"
                    onClick={() => handleUpdateDesignField('boldnessPreset', bp.id, `Boldness Profile "${bp.label}"`)}
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      active
                        ? 'bg-emerald-500/15 border-emerald-500 text-slate-900 dark:text-white'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-black">{bp.label}</span>
                      <span className="text-[9px] font-mono font-black text-emerald-600 dark:text-emerald-400">
                        {bp.weightTag}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">{bp.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tiny & Neatly Bold Micro-Typography Scale */}
          <div className="space-y-2">
            <label className="text-[10px] font-mono font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 block">
              Tiny & Neatly Bold Micro-Words Scale
            </label>
            <div className="space-y-2">
              {TINY_TEXT_MODES.map((tm) => {
                const active = design.tinyTextMode === tm.id;
                return (
                  <button
                    key={tm.id}
                    type="button"
                    onClick={() => handleUpdateDesignField('tinyTextMode', tm.id, `Tiny Micro-Typography "${tm.label}"`)}
                    className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      active
                        ? 'bg-amber-500/15 border-amber-500 text-slate-900 dark:text-white'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black">{tm.label}</span>
                        <span className="px-2 py-0.5 rounded bg-slate-900 text-amber-400 text-[9px] font-mono font-black">
                          {tm.spec}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{tm.desc}</p>
                    </div>
                    {active && <Check className="w-4 h-4 text-amber-500 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Numeric Style & Display Density */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="text-[10px] font-mono font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 block mb-1.5">
                Numeric Balance Style
              </label>
              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-white/10">
                {[
                  { id: 'tabular-mono', label: 'Mono' },
                  { id: 'display-bold', label: 'Bold' },
                  { id: 'swiss-ledger', label: 'Swiss' }
                ].map((num) => (
                  <button
                    key={num.id}
                    type="button"
                    onClick={() => handleUpdateDesignField('numericStyle', num.id as any, `Numeric Style "${num.label}"`)}
                    className={`py-1.5 px-2 rounded-lg text-[10px] font-black uppercase transition-all cursor-pointer ${
                      design.numericStyle === num.id
                        ? 'bg-primary text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {num.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[10px] font-mono font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 block mb-1.5">
                Global Viewport Density
              </label>
              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-white/10">
                {[
                  { id: 'compact', label: 'Compact' },
                  { id: 'standard', label: 'Standard' },
                  { id: 'comfortable', label: 'Spacious' }
                ].map((den) => (
                  <button
                    key={den.id}
                    type="button"
                    onClick={() => handleUpdateDesignField('densityMode', den.id as any, `Viewport Density "${den.label}"`)}
                    className={`py-1.5 px-2 rounded-lg text-[10px] font-black uppercase transition-all cursor-pointer ${
                      design.densityMode === den.id
                        ? 'bg-amber-500 text-slate-950 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {den.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3: SURFACE STYLES, 3D EFFECTS, BORDERS, ACCENT COLORS & LIVE SPECIMEN PREVIEW */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/30">
              <Palette className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">
                3. Surface Styles, Visual Effects, Borders & Brand Accent Engine
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Control 3D specular card bevels, frosted crystal blur, border geometry, and primary accent colors across the entire app
              </p>
            </div>
          </div>

          {/* Real-Time Light / Dark Theme Override Switcher */}
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200 dark:border-white/10">
            <button
              type="button"
              onClick={() => {
                setTheme('dark');
                handleUpdateDesignField('themeOverride', 'force-dark', 'Sovereign Dark Mode');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                theme === 'dark'
                  ? 'bg-slate-950 text-amber-400 shadow-sm border border-amber-500/30'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Dark Obsidian
            </button>
            <button
              type="button"
              onClick={() => {
                setTheme('light');
                handleUpdateDesignField('themeOverride', 'force-light', 'Alabaster Light Mode');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                theme === 'light'
                  ? 'bg-white text-slate-950 shadow-sm border border-slate-300'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Light Alabaster
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Surface Styles & Visual Effects (8 Cols) */}
          <div className="lg:col-span-8 space-y-5">
            {/* Surface Styles */}
            <div className="space-y-2">
              <label className="text-[10px] font-mono font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 block">
                Architectural Surface Palette
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {SURFACE_STYLES.map((st) => {
                  const active = design.surfaceStyle === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => handleUpdateDesignField('surfaceStyle', st.id, `Surface Style "${st.label}"`)}
                      className={`text-left p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                        active
                          ? 'border-amber-500 bg-amber-500/10 shadow-md'
                          : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/50 hover:border-amber-500/40'
                      }`}
                    >
                      <div className={`w-full h-7 rounded-lg bg-gradient-to-r ${st.swatch} border border-white/20`} />
                      <div>
                        <p className="text-xs font-black text-slate-900 dark:text-white">{st.label}</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">{st.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Visual Effects */}
            <div className="space-y-2">
              <label className="text-[10px] font-mono font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 block">
                Card & Button Optical Effect Engine
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {VISUAL_EFFECTS.map((ef) => {
                  const active = design.visualEffect === ef.id;
                  return (
                    <button
                      key={ef.id}
                      type="button"
                      onClick={() => handleUpdateDesignField('visualEffect', ef.id, `Visual Effect "${ef.label}"`)}
                      className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white border-amber-500 shadow-lg'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black">{ef.label}</span>
                        <span className="px-2 py-0.5 rounded text-[9px] font-mono font-black bg-amber-500/20 text-amber-400 border border-amber-500/30">
                          {ef.tag}
                        </span>
                      </div>
                      <p className={`text-[10px] mt-1 ${active ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}`}>
                        {ef.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Border Geometry & Accent Color Swatches */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="text-[10px] font-mono font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 block mb-2">
                  Border & Corner Geometry
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'neatly-framed', label: 'Neatly Framed', sub: '1.5px · 20px' },
                    { id: 'sharp-institutional', label: 'Sharp Grid', sub: '1px · 12px' },
                    { id: 'bold-vault', label: 'Bold Vault', sub: '2px · 24px' }
                  ].map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => handleUpdateDesignField('borderStyle', b.id as any, `Border Geometry "${b.label}"`)}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                        design.borderStyle === b.id
                          ? 'border-amber-500 bg-amber-500/15 text-slate-900 dark:text-white'
                          : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <p className="text-[11px] font-black">{b.label}</p>
                      <p className="text-[9px] font-mono text-slate-500 dark:text-slate-400">{b.sub}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 block mb-2">
                  Global Primary Brand Accent
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {ACCENT_PALETTES.map((ac) => {
                    const active = design.accentColorPreset === ac.id;
                    return (
                      <button
                        key={ac.id}
                        type="button"
                        onClick={() => {
                          const next = { ...design, accentColorPreset: ac.id, accentHex: ac.hex };
                          broadcastLiveUpdate(
                            next,
                            features,
                            `Brand Accent: ${ac.label}`,
                            `Updated global primary accent color to ${ac.label} (${ac.hex}).`
                          );
                        }}
                        className={`px-2.5 py-1.5 rounded-xl border text-[10px] font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                          active
                            ? 'border-amber-500 bg-slate-900 text-white shadow-md'
                            : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: ac.hex }} />
                        <span>{ac.label.split(' ')[1] || ac.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Live Specimen Preview Card (4 Cols) */}
          <div className="lg:col-span-4 flex flex-col justify-between bank-frame-premium rounded-3xl p-5 sm:p-6 bg-surface-card border border-stroke-DEFAULT space-y-4">
            <div className="flex items-center justify-between border-b border-stroke-divider pb-3">
              <div className="flex items-center gap-2">
                <span className="bank-alpha-badge">A</span>
                <div>
                  <span className="text-[9px] font-mono uppercase tracking-widest text-amber-500 block font-black">
                    LIVE SPECIMEN PREVIEW
                  </span>
                  <h4 className="text-sm font-black text-content-primary">
                    Sovereign Reserve Card
                  </h4>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[9px] font-mono font-black bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                {features.sovereignYieldApy}% APY
              </span>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-widest text-content-muted block">
                CONSOLIDATED LIQUIDITY
              </span>
              <p className="text-2xl font-black tabular-nums text-content-primary">
                $24,890,450.00
              </p>
              <p className="text-[10px] font-mono text-emerald-500">
                +{features.fedNowInstantRailEnabled ? 'FedNow® 0.04s Instant' : 'Standard Wire'} · ${features.fdicCoverageLimitMillions}M FDIC Sweep
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button type="button" className="bank-btn-gold py-2 px-3 rounded-xl text-[10px]">
                Gold Bullion CTA
              </button>
              <button type="button" className="bank-btn-primary py-2 px-3 rounded-xl text-[10px]">
                Primary Action
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 4: GLOBAL ARCHITECTURAL BACKGROUNDS & VECTOR GEOMETRY */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30">
              <ImageIcon className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">
                4. Global Architectural Backgrounds & Vector Canvas Geometry
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Broadcast high-definition private banking architectural backgrounds and precision SVG patterns across all screens
              </p>
            </div>
          </div>

          {/* Background Watermark Intensity & Pattern Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={design.backgroundPattern}
              onChange={(e) =>
                handleUpdateDesignField('backgroundPattern', e.target.value as any, `Canvas Pattern "${e.target.value}"`)
              }
              className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-white/15 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
            >
              <option value="horizon-grid">Pattern: Horizon Grid</option>
              <option value="vault-tessellation">Pattern: Vault Tessellation</option>
              <option value="ledger-matrix">Pattern: Ledger Matrix</option>
              <option value="meridian-arcs">Pattern: Meridian Arcs</option>
              <option value="velocity-mesh">Pattern: Velocity Mesh</option>
              <option value="guilloche-waves">Pattern: Guilloche Waves</option>
              <option value="certificate-lines">Pattern: Certificate Lines</option>
              <option value="crest-hex">Pattern: Sovereign Crest Hex</option>
              <option value="control-grid">Pattern: Control Grid</option>
              <option value="none">Pattern: Clean (None)</option>
            </select>

            <select
              value={design.backgroundIntensity}
              onChange={(e) =>
                handleUpdateDesignField('backgroundIntensity', e.target.value as any, `Background Intensity "${e.target.value}"`)
              }
              className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-white/15 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
            >
              <option value="subtle">Intensity: Subtle Watermark</option>
              <option value="balanced">Intensity: Balanced Default</option>
              <option value="vivid">Intensity: Vivid Architectural</option>
              <option value="cinematic">Intensity: Cinematic HD</option>
              <option value="pure-minimal">Intensity: Pure Minimal Solid</option>
            </select>
          </div>
        </div>

        {/* 8 Architectural Background Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ARCHITECTURAL_BACKGROUNDS.map((bg) => {
            const active = design.backgroundPresetId === bg.id;
            return (
              <div
                key={bg.id}
                onClick={() => {
                  setCustomBgUrlInput(bg.imageUrl);
                  const next: GlobalDesignEngineConfig = {
                    ...design,
                    backgroundPresetId: bg.id,
                    backgroundImageUrl: bg.imageUrl,
                    backgroundTitle: bg.title,
                    backgroundLocation: bg.location,
                    backgroundPattern: bg.pattern
                  };
                  broadcastLiveUpdate(
                    next,
                    features,
                    `Background Activated: ${bg.title}`,
                    `Broadcasted "${bg.title}" (${bg.location}) across all client and admin portals.`
                  );
                }}
                className={`group relative rounded-2xl overflow-hidden border-2 transition-all cursor-pointer aspect-[16/10] flex flex-col justify-end p-3.5 ${
                  active ? 'border-amber-500 shadow-xl scale-[1.01]' : 'border-transparent hover:border-amber-500/50'
                }`}
              >
                <img
                  src={bg.imageUrl}
                  alt={bg.title}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/55 to-transparent" />
                <div className="relative z-10 text-white">
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[9px] font-mono uppercase tracking-wider text-amber-400 font-bold">
                      {bg.pattern}
                    </span>
                    {active && (
                      <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[8px] font-mono font-black uppercase">
                        LIVE BG
                      </span>
                    )}
                  </div>
                  <h4 className="text-xs font-black leading-snug">{bg.title}</h4>
                  <p className="text-[10px] text-slate-300 font-mono truncate">{bg.location}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Custom HD Background Image URL Input */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-slate-200 dark:border-white/10">
          <input
            type="text"
            value={customBgUrlInput}
            onChange={(e) => setCustomBgUrlInput(e.target.value)}
            placeholder="Paste custom HD architectural wallpaper URL (https://...)"
            className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-white/15 rounded-xl px-4 py-2.5 text-xs font-mono text-slate-900 dark:text-white outline-none focus:border-amber-500"
          />
          <button
            type="button"
            onClick={() => {
              if (!customBgUrlInput.trim()) return;
              const next: GlobalDesignEngineConfig = {
                ...design,
                backgroundPresetId: 'custom-wallpaper',
                backgroundImageUrl: customBgUrlInput.trim(),
                backgroundTitle: 'Custom Sovereign Architectural Canvas',
                backgroundLocation: 'Global Institutional Broadcast'
              };
              broadcastLiveUpdate(
                next,
                features,
                'Custom Wallpaper Broadcasted',
                'Applied custom high-definition background image across the entire web application.'
              );
            }}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer shrink-0"
          >
            Apply Custom Wallpaper Live
          </button>
        </div>
      </div>

      {/* SECTION 5: ULTRA-MODERN BANKING FEATURES & REAL-TIME RAIL GOVERNANCE */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
              <Cpu className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">
                5. Ultra-Modern Banking Features & Real-Time Institutional Controls
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Toggle live FedNow® sub-second settlement, Sovereign Treasury APY, $25M–$100M FDIC sweep limits, A–Z bank monograms, and QR payment guards
              </p>
            </div>
          </div>

          {/* Sovereign APY & FDIC Coverage Quick Selectors */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10">
              <span className="text-[10px] font-mono font-black uppercase text-slate-500 dark:text-slate-400">
                Treasury APY:
              </span>
              {['4.85', '5.25', '5.50', '6.00'].map((apy) => (
                <button
                  key={apy}
                  type="button"
                  onClick={() => handleUpdateFeatureField('sovereignYieldApy', apy, `Sovereign Treasury Yield (${apy}% APY)`)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-mono font-black cursor-pointer transition-all ${
                    features.sovereignYieldApy === apy
                      ? 'bg-emerald-500 text-slate-950 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {apy}%
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10">
              <span className="text-[10px] font-mono font-black uppercase text-slate-500 dark:text-slate-400">
                FDIC Sweep:
              </span>
              {[25, 50, 100].map((lim) => (
                <button
                  key={lim}
                  type="button"
                  onClick={() =>
                    handleUpdateFeatureField('fdicCoverageLimitMillions', lim, `Multi-Bank FDIC/SIPC Sweep ($${lim}M)`)
                  }
                  className={`px-2 py-1 rounded-lg text-[10px] font-mono font-black cursor-pointer transition-all ${
                    features.fdicCoverageLimitMillions === lim
                      ? 'bg-amber-500 text-slate-950 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/10'
                  }`}
                >
                  ${lim}M
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10">
              <span className="text-[10px] font-mono font-black uppercase text-slate-500 dark:text-slate-400">
                Card Skin:
              </span>
              {[
                { id: 'titanium-black', label: 'Titanium' },
                { id: 'gold-mirror', label: '24K Gold' },
                { id: 'platinum-damascus', label: 'Platinum' },
                { id: 'emerald-sovereign', label: 'Emerald' },
                { id: 'obsidian-carbon', label: 'Obsidian' }
              ].map((skin) => (
                <button
                  key={skin.id}
                  type="button"
                  onClick={() =>
                    handleUpdateFeatureField('photorealisticCardSkin', skin.id as any, `Photorealistic Card Skin (${skin.label})`)
                  }
                  className={`px-2 py-1 rounded-lg text-[10px] font-mono font-black cursor-pointer transition-all ${
                    (features.photorealisticCardSkin || 'titanium-black') === skin.id
                      ? 'bg-amber-500 text-slate-950 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {skin.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 16 Real-Time Ultra-Modern Banking Feature Toggles */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            {
              key: 'fedNowInstantRailEnabled' as const,
              title: 'FedNow® & RTP® 0.04s Rail',
              desc: 'Sub-second 24/7/365 US clearing across Net Worth & Transfers'
            },
            {
              key: 'quantumBiometricGuardEnabled' as const,
              title: 'Quantum Biometric Guard',
              desc: 'Hardware passkey & behavioral fraud telemetry shield on all rails'
            },
            {
              key: 'multiBankFdicSweepEnabled' as const,
              title: 'Multi-Bank FDIC/SIPC Sweep',
              desc: `Automated overnight sweep across Tier-1 partner banks ($${features.fdicCoverageLimitMillions}M)`
            },
            {
              key: 'showAlphabeticalBadges' as const,
              title: 'Alphabetical A–Z Bank Badges',
              desc: 'Show signature A–Z monogram badges & vector crests across directories'
            },
            {
              key: 'cardDeductionSimulationEnabled' as const,
              title: 'Real-Time Card Deduction & POS Terminal',
              desc: 'Live balance deduction on card swipes, merchant charges & debits'
            },
            {
              key: 'christmasPresentsAndGiftsEnabled' as const,
              title: 'Christmas Presents & Holiday Gifts Desk',
              desc: 'Annual $500 holiday bonus boxes, client presents & rewards redemption'
            },
            {
              key: 'staffAwardsAndCommendationsEnabled' as const,
              title: 'Staff Awards & Banker Recognition',
              desc: 'Banker of the quarter, compliance merit trophies & commendations'
            },
            {
              key: 'realBettingCorridorEnabled' as const,
              title: 'Regulated Sportsbook & Betting Rail',
              desc: 'Direct gaming liquidity wallet with instant debit funding & settlement'
            },
            {
              key: 'officialBankLetterheadEnabled' as const,
              title: 'Official Bank Letterhead & Statements',
              desc: 'Printable executive letterheads with verified addresses & signatures'
            },
            {
              key: 'customerServiceDirectDeskEnabled' as const,
              title: '24/7 Priority Customer Concierge',
              desc: 'Direct private banker phone routing, fraud hotline & 60s callback desk'
            },
            {
              key: 'qrFinalConfirmationGuard' as const,
              title: 'QR Payment Final Click Guard',
              desc: 'Mandatory final review & confirmation step before QR settlement'
            },
            {
              key: 'instantBtcSwapEnabled' as const,
              title: 'Zero-Fee Atomic BTC Rail',
              desc: 'Instant 0.00% fee USD ↔ Bitcoin conversion and cold vault custody'
            },
            {
              key: 'liveExecutiveTickerEnabled' as const,
              title: 'Live Header Telemetry Ribbon',
              desc: 'Display live APY, FedNow® status, and FDIC sweep bar in Client Header'
            },
            {
              key: 'iso20022SwiftGpiTelemetry' as const,
              title: 'ISO-20022 SWIFT gpi Tracker',
              desc: 'Real-time UETR cryptographic tracking on international corridors'
            },
            {
              key: 'aiTreasuryAutopilotEnabled' as const,
              title: 'Autonomous Treasury Sweep',
              desc: 'Auto-allocate idle checking liquidity into high-yield reserve vaults'
            },
            {
              key: 'metalCardInstantVirtualProvision' as const,
              title: 'Instant Virtual Metal Card',
              desc: 'Provision Apple Pay & Google Pay tokens immediately upon issuance'
            }
          ].map((item) => {
            const enabled = Boolean(features[item.key]);
            return (
              <div
                key={item.key}
                onClick={() => handleUpdateFeatureField(item.key, !enabled, item.title)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                  enabled
                    ? 'bg-emerald-500/10 border-emerald-500/40 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-white/10 opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-black text-slate-900 dark:text-white leading-snug">
                    {item.title}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[9px] font-mono font-black shrink-0 ${
                      enabled
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {enabled ? 'LIVE' : 'OFF'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>

        {/* Live Executive Telemetry Headline Broadcaster */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-slate-200 dark:border-white/10">
          <div className="flex-1">
            <label className="text-[10px] font-mono font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 block mb-1">
              Live Client Header Institutional Status Ribbon Headline
            </label>
            <input
              type="text"
              value={features.executiveBannerHeadline || ''}
              onChange={(e) => setFeatures(prev => ({ ...prev, executiveBannerHeadline: e.target.value }))}
              placeholder="SOVEREIGN CLEARING ACTIVE · FEDNOW® & ISO-20022 INSTANT SETTLEMENT · 5.25% APY TREASURY RESERVE"
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-white/15 rounded-xl px-4 py-2.5 text-xs font-mono font-bold text-slate-900 dark:text-white outline-none focus:border-emerald-500"
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() =>
                handleUpdateFeatureField(
                  'executiveBannerHeadline',
                  features.executiveBannerHeadline || 'SOVEREIGN CLEARING ACTIVE',
                  'Executive Header Telemetry Headline'
                )
              }
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer shrink-0"
            >
              Broadcast Ribbon Text
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
