import React, { createContext, useState, useContext, ReactNode, useEffect, useCallback } from 'react';
import {
  db,
  GlobalDesignEngineConfig,
  UltraModernBankFeaturesConfig,
  DEFAULT_GLOBAL_DESIGN_ENGINE,
  DEFAULT_ULTRA_MODERN_BANK_FEATURES
} from '../services/database';
import { socket } from '../services/socket';
import { AccessibilitySettings } from '../types';
import { applyDynamicBankFaviconToDOM } from '../utils/dynamicFavicon';
import { applyThemeColor } from '../utils/themeColor';

type Theme = 'dark' | 'light' | 'system';

export interface ThemeContextType {
  theme: Theme;
  isDark: boolean;
  setTheme: (theme: Theme) => void;
  isHighContrast: boolean;
  accessibilitySettings: AccessibilitySettings;
  updateGlobalAccessibilityMode: (newSettings: Partial<AccessibilitySettings>, adminEmail?: string) => Promise<void>;
  refreshAccessibility: () => Promise<void>;
  globalDesignEngine: GlobalDesignEngineConfig;
  ultraModernBankFeatures: UltraModernBankFeaturesConfig;
}

const DEFAULT_ACCESSIBILITY_SETTINGS: AccessibilitySettings = {
  enabled: false,
  textWeightBoost: 'high',
  borderThickness: 'standard_2px',
  outlineFocusRings: true,
  monochromeHighContrast: true,
  lastEnforcedAt: undefined,
  enforcedBy: undefined,
  enforcedReason: 'Enterprise Sovereign Accessibility Directive'
};

const safeStorage = {
  getItem: (key: string): string | null => {
    try {
      return typeof window !== 'undefined' && window.localStorage ? window.localStorage.getItem(key) : null;
    } catch {
      return null;
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch {}
  }
};

export function applyGlobalDesignEngineToDOM(
  design?: Partial<GlobalDesignEngineConfig>,
  features?: Partial<UltraModernBankFeaturesConfig>
) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const mergedDesign: GlobalDesignEngineConfig = {
    ...DEFAULT_GLOBAL_DESIGN_ENGINE,
    ...(design || {})
  };
  const mergedFeatures: UltraModernBankFeaturesConfig = {
    ...DEFAULT_ULTRA_MODERN_BANK_FEATURES,
    ...(features || {})
  };

  root.setAttribute('data-bank-font', mergedDesign.fontPreset || 'jakarta-editorial');
  root.setAttribute('data-bank-boldness', mergedDesign.boldnessPreset || 'refined');
  root.setAttribute('data-bank-tiny', mergedDesign.tinyTextMode || 'executive-11px');
  root.setAttribute('data-bank-numeric', mergedDesign.numericStyle || 'tabular-mono');
  root.setAttribute('data-bank-style', mergedDesign.surfaceStyle || 'titanium-graphite');
  root.setAttribute('data-bank-effect', mergedDesign.visualEffect || 'minimal-architectural');
  root.setAttribute('data-bank-border', mergedDesign.borderStyle || 'sharp-institutional');
  root.setAttribute('data-bank-accent', mergedDesign.accentColorPreset || 'platinum');
  root.setAttribute('data-density', mergedDesign.densityMode || 'standard');
  root.setAttribute('data-alpha-badges', mergedFeatures.showAlphabeticalBadges !== false ? 'true' : 'false');

  if (mergedDesign.accentHex) {
    applyThemeColor(mergedDesign.accentHex);
  }
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>(() => {
    const stored = safeStorage.getItem('fpb_theme') as Theme | null;
    if (stored === 'light' || stored === 'dark' || stored === 'system') {
      return stored;
    }
    try {
      const platformRaw = safeStorage.getItem('platform_settings');
      if (platformRaw) {
        const parsed = JSON.parse(platformRaw);
        if (parsed?.themeMode === 'light' || parsed?.themeMode === 'dark' || parsed?.themeMode === 'system') {
          return parsed.themeMode;
        }
      }
    } catch {}
    return 'light';
  });

  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  const [accessibilitySettings, setAccessibilitySettings] = useState<AccessibilitySettings>(() => {
    try {
      const stored = safeStorage.getItem('fpb_accessibility_settings');
      if (stored) return JSON.parse(stored);
      const isHighContrast = safeStorage.getItem('fpb_global_high_contrast') === 'true';
      return { ...DEFAULT_ACCESSIBILITY_SETTINGS, enabled: isHighContrast };
    } catch {
      return DEFAULT_ACCESSIBILITY_SETTINGS;
    }
  });

  const [globalDesignEngine, setGlobalDesignEngine] = useState<GlobalDesignEngineConfig>(() => {
    try {
      const stored = safeStorage.getItem('fpb_global_design_engine');
      if (stored) return { ...DEFAULT_GLOBAL_DESIGN_ENGINE, ...JSON.parse(stored) };
    } catch {}
    return DEFAULT_GLOBAL_DESIGN_ENGINE;
  });

  const [ultraModernBankFeatures, setUltraModernBankFeatures] = useState<UltraModernBankFeaturesConfig>(() => {
    try {
      const stored = safeStorage.getItem('fpb_ultra_modern_features');
      if (stored) return { ...DEFAULT_ULTRA_MODERN_BANK_FEATURES, ...JSON.parse(stored) };
    } catch {}
    return DEFAULT_ULTRA_MODERN_BANK_FEATURES;
  });

  const isHighContrast = accessibilitySettings.enabled;

  const syncAccessibilityFromOptions = useCallback(async () => {
    try {
      const options = await db.getSystemOptions();
      if (options) {
        if (options.accessibilitySettings) {
          setAccessibilitySettings(options.accessibilitySettings);
          safeStorage.setItem('fpb_accessibility_settings', JSON.stringify(options.accessibilitySettings));
          safeStorage.setItem('fpb_global_high_contrast', options.accessibilitySettings.enabled ? 'true' : 'false');
        }
        if (options.globalDesignEngine) {
          const nextDesign = { ...DEFAULT_GLOBAL_DESIGN_ENGINE, ...options.globalDesignEngine };
          setGlobalDesignEngine(nextDesign);
          safeStorage.setItem('fpb_global_design_engine', JSON.stringify(nextDesign));
          if (nextDesign.themeOverride === 'force-dark') {
            setThemeState('dark');
          } else if (nextDesign.themeOverride === 'force-light') {
            setThemeState('light');
          }
        }
        if (options.ultraModernBankFeatures) {
          const nextFeatures = { ...DEFAULT_ULTRA_MODERN_BANK_FEATURES, ...options.ultraModernBankFeatures };
          setUltraModernBankFeatures(nextFeatures);
          safeStorage.setItem('fpb_ultra_modern_features', JSON.stringify(nextFeatures));
        }
        applyGlobalDesignEngineToDOM(options.globalDesignEngine, options.ultraModernBankFeatures);
      }
    } catch (e) {
      console.warn('[ThemeContext] System options sync note:', e);
    }
  }, []);

  useEffect(() => {
    syncAccessibilityFromOptions();
  }, [syncAccessibilityFromOptions]);

  useEffect(() => {
    applyGlobalDesignEngineToDOM(globalDesignEngine, ultraModernBankFeatures);
  }, [globalDesignEngine, ultraModernBankFeatures]);

  useEffect(() => {
    const handleExternalThemeChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ theme?: Theme }>;
      const nextTheme = customEvent.detail?.theme;
      if (nextTheme === 'light' || nextTheme === 'dark' || nextTheme === 'system') {
        setThemeState(prev => (prev === nextTheme ? prev : nextTheme));
      }
    };
    window.addEventListener('fpb_theme_changed', handleExternalThemeChange);
    return () => window.removeEventListener('fpb_theme_changed', handleExternalThemeChange);
  }, []);

  // Sync Theme class to document root
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const matchMedia = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    
    const applyTheme = () => {
      const sysDark = Boolean(matchMedia?.matches);
      setSystemPrefersDark(sysDark);
      const isDarkEffective = theme === 'dark' || (theme === 'system' && sysDark);
      if (isDarkEffective) {
        root.classList.add('dark');
        root.classList.remove('light');
        root.setAttribute('data-theme', 'dark');
        if (document.body) {
          document.body.classList.add('dark');
          document.body.classList.remove('light');
          document.body.setAttribute('data-theme', 'dark');
        }
      } else {
        root.classList.remove('dark');
        root.classList.add('light');
        root.setAttribute('data-theme', 'light');
        if (document.body) {
          document.body.classList.remove('dark');
          document.body.classList.add('light');
          document.body.setAttribute('data-theme', 'light');
        }
      }
      root.setAttribute('data-theme-mode', theme);

      const forceInvert = safeStorage.getItem('fpb_favicon_invert') === 'true';
      applyDynamicBankFaviconToDOM(theme, sysDark, {
        isHighContrast: accessibilitySettings.enabled,
        forceInvert,
      });
    };

    applyTheme();
    safeStorage.setItem('fpb_theme', theme);
    try {
      const platformRaw = safeStorage.getItem('platform_settings');
      const parsed = platformRaw ? JSON.parse(platformRaw) : {};
      if (parsed.themeMode !== theme) {
        parsed.themeMode = theme;
        safeStorage.setItem('platform_settings', JSON.stringify(parsed));
      }
    } catch {}

    if (matchMedia) {
      matchMedia.addEventListener('change', applyTheme);
      return () => matchMedia.removeEventListener('change', applyTheme);
    }
  }, [theme, accessibilitySettings.enabled]);

  // Apply High Contrast Accessibility Classes & Attributes to document root
  useEffect(() => {
    const root = document.documentElement;
    if (accessibilitySettings.enabled) {
      root.classList.add('high-contrast-mode');
      root.setAttribute('data-high-contrast', 'true');
      root.setAttribute('data-contrast-intensity', accessibilitySettings.textWeightBoost || 'high');
      root.setAttribute('data-border-thickness', accessibilitySettings.borderThickness || 'standard_2px');
      root.setAttribute('data-outline-focus', accessibilitySettings.outlineFocusRings ? 'true' : 'false');
      root.setAttribute('data-monochrome-contrast', accessibilitySettings.monochromeHighContrast ? 'true' : 'false');
    } else {
      root.classList.remove('high-contrast-mode');
      root.removeAttribute('data-high-contrast');
      root.removeAttribute('data-contrast-intensity');
      root.removeAttribute('data-border-thickness');
      root.removeAttribute('data-outline-focus');
      root.removeAttribute('data-monochrome-contrast');
    }
  }, [accessibilitySettings]);

  // Listen to Global Socket & Window Events for High-Contrast & Design Engine Updates
  useEffect(() => {
    const handleWindowAccessibilityUpdate = (e: any) => {
      const detail = e.detail;
      if (detail) {
        if (typeof detail.enabled === 'boolean') {
          setAccessibilitySettings(prev => ({
            ...prev,
            ...detail,
            enabled: detail.enabled
          }));
        } else if (typeof detail === 'boolean') {
          setAccessibilitySettings(prev => ({ ...prev, enabled: detail }));
        }
      }
    };

    const handleSocketOptionsUpdate = (options: any) => {
      if (options) {
        if (options.accessibilitySettings) {
          setAccessibilitySettings(options.accessibilitySettings);
          safeStorage.setItem('fpb_accessibility_settings', JSON.stringify(options.accessibilitySettings));
          safeStorage.setItem('fpb_global_high_contrast', options.accessibilitySettings.enabled ? 'true' : 'false');
        } else if (options.globalHighContrastAccessibilityMode !== undefined) {
          setAccessibilitySettings(prev => ({
            ...prev,
            enabled: !!options.globalHighContrastAccessibilityMode
          }));
          safeStorage.setItem('fpb_global_high_contrast', options.globalHighContrastAccessibilityMode ? 'true' : 'false');
        }

        if (options.globalDesignEngine) {
          const nextDesign: GlobalDesignEngineConfig = {
            ...DEFAULT_GLOBAL_DESIGN_ENGINE,
            ...options.globalDesignEngine
          };
          setGlobalDesignEngine(nextDesign);
          safeStorage.setItem('fpb_global_design_engine', JSON.stringify(nextDesign));
          if (nextDesign.themeOverride === 'force-dark') {
            setThemeState('dark');
          } else if (nextDesign.themeOverride === 'force-light') {
            setThemeState('light');
          }
        }

        if (options.ultraModernBankFeatures) {
          const nextFeatures: UltraModernBankFeaturesConfig = {
            ...DEFAULT_ULTRA_MODERN_BANK_FEATURES,
            ...options.ultraModernBankFeatures
          };
          setUltraModernBankFeatures(nextFeatures);
          safeStorage.setItem('fpb_ultra_modern_features', JSON.stringify(nextFeatures));
        }

        applyGlobalDesignEngineToDOM(options.globalDesignEngine, options.ultraModernBankFeatures);
      }
    };

    const handleSocketAccessibilityUpdate = (settings: any) => {
      if (settings) {
        setAccessibilitySettings(prev => {
          const updated = typeof settings === 'boolean' 
            ? { ...prev, enabled: settings }
            : { ...prev, ...settings };
          safeStorage.setItem('fpb_accessibility_settings', JSON.stringify(updated));
          safeStorage.setItem('fpb_global_high_contrast', updated.enabled ? 'true' : 'false');
          return updated;
        });
      }
    };

    const handleWindowOptionsEvent = (e: any) => handleSocketOptionsUpdate(e.detail);

    window.addEventListener('fpb_accessibility_mode_updated', handleWindowAccessibilityUpdate);
    window.addEventListener('admin_system_options_updated', handleWindowOptionsEvent);
    window.addEventListener('fpb_design_engine_updated', handleWindowOptionsEvent);
    
    socket.on('admin:system_options_updated', handleSocketOptionsUpdate);
    socket.on('admin:design_engine_updated', handleSocketOptionsUpdate);
    socket.on('admin:accessibility_mode_updated', handleSocketAccessibilityUpdate);

    return () => {
      window.removeEventListener('fpb_accessibility_mode_updated', handleWindowAccessibilityUpdate);
      window.removeEventListener('admin_system_options_updated', handleWindowOptionsEvent);
      window.removeEventListener('fpb_design_engine_updated', handleWindowOptionsEvent);
      socket.off('admin:system_options_updated', handleSocketOptionsUpdate);
      socket.off('admin:design_engine_updated', handleSocketOptionsUpdate);
      socket.off('admin:accessibility_mode_updated', handleSocketAccessibilityUpdate);
    };
  }, []);

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    safeStorage.setItem('fpb_theme', newTheme);
    try {
      const platformRaw = safeStorage.getItem('platform_settings');
      const parsed = platformRaw ? JSON.parse(platformRaw) : {};
      parsed.themeMode = newTheme;
      safeStorage.setItem('platform_settings', JSON.stringify(parsed));
    } catch {}
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      const sysDark = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)').matches : false;
      const isDarkEffective = newTheme === 'dark' || (newTheme === 'system' && sysDark);
      if (isDarkEffective) {
        root.classList.add('dark');
        root.classList.remove('light');
        root.setAttribute('data-theme', 'dark');
        if (document.body) {
          document.body.classList.add('dark');
          document.body.classList.remove('light');
          document.body.setAttribute('data-theme', 'dark');
        }
      } else {
        root.classList.remove('dark');
        root.classList.add('light');
        root.setAttribute('data-theme', 'light');
        if (document.body) {
          document.body.classList.remove('dark');
          document.body.classList.add('light');
          document.body.setAttribute('data-theme', 'light');
        }
      }
      root.setAttribute('data-theme-mode', newTheme);
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('fpb_theme_changed', { detail: { theme: newTheme } }));
    }
  };

  const updateGlobalAccessibilityMode = async (newSettings: Partial<AccessibilitySettings>, adminEmail: string = 'admin@firstpacific.com') => {
    const updated = await db.updateAccessibilitySettings(newSettings, adminEmail);
    setAccessibilitySettings(updated);
    safeStorage.setItem('fpb_accessibility_settings', JSON.stringify(updated));
    safeStorage.setItem('fpb_global_high_contrast', updated.enabled ? 'true' : 'false');
  };

  const isDark = theme === 'dark' || (theme === 'system' && systemPrefersDark);

  return (
    <ThemeContext.Provider value={{ 
      theme, 
      isDark,
      setTheme, 
      isHighContrast, 
      accessibilitySettings, 
      updateGlobalAccessibilityMode, 
      refreshAccessibility: syncAccessibilityFromOptions,
      globalDesignEngine,
      ultraModernBankFeatures
    }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
