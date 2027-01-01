export type FaviconThemeMode = 'light' | 'dark' | 'system';

export interface FaviconPaletteSpec {
  mode: FaviconThemeMode;
  effectiveTheme: 'light' | 'dark';
  isInverted: boolean;
  label: string;
  badge: string;
  bgPrimary: string;
  bgSecondary: string;
  borderStroke: string;
  crestLeft: string;
  crestRight: string;
  ledgerBar: string;
  statusPip: string;
  themeColorMeta: string;
  svgDataUri: string;
}

/**
 * Generates an institutional First Pacific Bank SVG favicon with dynamic color palette
 * inversion based on active theme mode (Light, Dark, System) and high-contrast/inversion state.
 */
export function buildDynamicBankFavicon(
  mode: FaviconThemeMode,
  systemPrefersDark: boolean,
  options?: { isHighContrast?: boolean; forceInvert?: boolean }
): FaviconPaletteSpec {
  const effectiveTheme: 'light' | 'dark' =
    mode === 'system' ? (systemPrefersDark ? 'dark' : 'light') : mode;

  // In light mode, we invert the dark obsidian icon palette to crisp ivory + deep navy.
  // If forceInvert is enabled, we flip the effective polarity on demand.
  const isInverted = Boolean(
    options?.forceInvert ? effectiveTheme === 'dark' : effectiveTheme === 'light'
  );

  let bgPrimary: string;
  let bgSecondary: string;
  let borderStroke: string;
  let crestLeft: string;
  let crestRight: string;
  let ledgerBar: string;
  let statusPip: string;
  let themeColorMeta: string;
  let label: string;
  let badge: string;

  if (options?.isHighContrast) {
    if (effectiveTheme === 'dark') {
      bgPrimary = '#000000';
      bgSecondary = '#090D16';
      borderStroke = '#FACC15';
      crestLeft = '#FFFFFF';
      crestRight = '#FACC15';
      ledgerBar = '#22D3EE';
      statusPip = '#4ADE80';
      themeColorMeta = '#000000';
      label = 'AAA High-Contrast Obsidian';
      badge = 'HC-DARK';
    } else {
      bgPrimary = '#FFFFFF';
      bgSecondary = '#F8FAFC';
      borderStroke = '#000000';
      crestLeft = '#000000';
      crestRight = '#1D4ED8';
      ledgerBar = '#000000';
      statusPip = '#15803D';
      themeColorMeta = '#FFFFFF';
      label = 'AAA High-Contrast Daylight (Inverted)';
      badge = 'HC-LIGHT';
    }
  } else if (mode === 'system') {
    if (!isInverted) {
      // System Dark Resolved
      bgPrimary = '#07111E';
      bgSecondary = '#0F2238';
      borderStroke = '#10B981';
      crestLeft = '#38BDF8';
      crestRight = '#10B981';
      ledgerBar = '#E2E8F0';
      statusPip = '#34D399';
      themeColorMeta = '#07111e';
      label = 'System Adaptive · Obsidian Emerald';
      badge = 'SYS-DARK';
    } else {
      // System Light Resolved (Inverted Palette)
      bgPrimary = '#F8FAFC';
      bgSecondary = '#E2E8F0';
      borderStroke = '#059669';
      crestLeft = '#0F172A';
      crestRight = '#059669';
      ledgerBar = '#1E293B';
      statusPip = '#10B981';
      themeColorMeta = '#f8fafc';
      label = 'System Adaptive · Ivory Emerald (Inverted)';
      badge = 'SYS-LIGHT';
    }
  } else if (!isInverted) {
    // Dark Mode — Sovereign Obsidian & 24K Gold / Cyan Crest
    bgPrimary = '#080E1A';
    bgSecondary = '#131F37';
    borderStroke = '#D4AF37';
    crestLeft = '#38BDF8';
    crestRight = '#F8FAFC';
    ledgerBar = '#D4AF37';
    statusPip = '#38BDF8';
    themeColorMeta = '#080e1a';
    label = 'Sovereign Obsidian & Gold Crest';
    badge = 'OBSIDIAN';
  } else {
    // Light Mode — Inverted Daylight Ivory & Deep Navy Royal Crest
    bgPrimary = '#FFFFFF';
    bgSecondary = '#F1F5F9';
    borderStroke = '#0F172A';
    crestLeft = '#1D4ED8';
    crestRight = '#0F172A';
    ledgerBar = '#B45309';
    statusPip = '#2563EB';
    themeColorMeta = '#f8fafc';
    label = 'Daylight Ivory & Navy Crest (Inverted)';
    badge = 'INVERTED';
  }

  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
  <defs>
    <linearGradient id="fpbBg" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${bgPrimary}" />
      <stop offset="100%" stop-color="${bgSecondary}" />
    </linearGradient>
    <linearGradient id="fpbCrest" x1="20" y1="22" x2="88" y2="82" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${crestRight}" />
      <stop offset="100%" stop-color="${crestLeft}" />
    </linearGradient>
  </defs>
  <rect x="4" y="4" width="92" height="92" rx="24" fill="url(#fpbBg)" stroke="${borderStroke}" stroke-width="4.5" />
  <rect x="11" y="11" width="78" height="78" rx="18" stroke="${borderStroke}" stroke-opacity="0.24" stroke-width="1.5" />
  <path d="M18 74L42 26L64 74H18Z" fill="${crestLeft}" fill-opacity="0.78" />
  <path d="M40 74L64 26L86 74H40Z" fill="url(#fpbCrest)" />
  <path d="M18 82H82" stroke="${ledgerBar}" stroke-width="5" stroke-linecap="round" />
  <circle cx="80" cy="20" r="6" fill="${statusPip}" stroke="${bgPrimary}" stroke-width="2.5" />
</svg>`;

  const svgDataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svgMarkup)}`;

  return {
    mode,
    effectiveTheme,
    isInverted,
    label,
    badge,
    bgPrimary,
    bgSecondary,
    borderStroke,
    crestLeft,
    crestRight,
    ledgerBar,
    statusPip,
    themeColorMeta,
    svgDataUri,
  };
}

/**
 * Applies the generated dynamic SVG favicon to the document head (<link rel="icon">,
 * <link rel="shortcut icon">, <link rel="apple-touch-icon">, and <meta name="theme-color">).
 */
export function applyDynamicBankFaviconToDOM(
  mode: FaviconThemeMode,
  systemPrefersDark: boolean,
  options?: { isHighContrast?: boolean; forceInvert?: boolean }
): FaviconPaletteSpec {
  const spec = buildDynamicBankFavicon(mode, systemPrefersDark, options);

  if (typeof document === 'undefined') {
    return spec;
  }

  const head = document.head || document.getElementsByTagName('head')[0];
  if (!head) return spec;

  // Update all icon link tags or create primary icon link if missing
  const iconSelectors = [
    'link[rel="icon"]',
    'link[rel="shortcut icon"]',
    'link[rel="apple-touch-icon"]',
  ];

  let updatedAny = false;
  iconSelectors.forEach((selector) => {
    const links = head.querySelectorAll<HTMLLinkElement>(selector);
    links.forEach((link) => {
      link.type = 'image/svg+xml';
      link.href = spec.svgDataUri;
      link.setAttribute('data-favicon-theme', spec.mode);
      link.setAttribute('data-favicon-effective', spec.effectiveTheme);
      link.setAttribute('data-favicon-inverted', String(spec.isInverted));
      updatedAny = true;
    });
  });

  if (!updatedAny) {
    const newLink = document.createElement('link');
    newLink.rel = 'icon';
    newLink.type = 'image/svg+xml';
    newLink.href = spec.svgDataUri;
    newLink.setAttribute('data-favicon-theme', spec.mode);
    newLink.setAttribute('data-favicon-effective', spec.effectiveTheme);
    newLink.setAttribute('data-favicon-inverted', String(spec.isInverted));
    head.appendChild(newLink);
  }

  // Sync browser <meta name="theme-color"> for mobile & desktop PWA chrome
  let themeMeta = head.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!themeMeta) {
    themeMeta = document.createElement('meta');
    themeMeta.name = 'theme-color';
    head.appendChild(themeMeta);
  }
  themeMeta.content = spec.themeColorMeta;

  return spec;
}
