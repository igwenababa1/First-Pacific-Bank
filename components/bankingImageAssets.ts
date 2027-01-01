/**
 * Institutional Banking & Atmospheric Media Catalog
 * Unified vault mapping all 15 verified local banking graphics & real photo scenes
 * alongside contextual banners for emails, documents, receipts, KYC, and vaults.
 */

export const OFFICIAL_ASSET_ORIGIN =
  typeof window !== 'undefined' && window.location?.origin
    ? window.location.origin
    : 'https://ais-dev-jxjaqzbtle6ty3ekrmhqox-57129186097.europe-west2.run.app';

export type OfficialAssetFraming =
  | 'seal-round'
  | 'seal-ribbon'
  | 'stamp-ink'
  | 'stamp-parchment-crop'
  | 'handshake-crop'
  | 'photo-cover'
  | 'badge-card'
  | 'verified-blue';

export interface OfficialBankingMediaItem {
  id: string;
  label: string;
  category: 'trust' | 'approval' | 'verification' | 'treasury' | 'location' | 'partnership';
  path: string;
  framing: OfficialAssetFraming;
  alt: string;
}

export const OFFICIAL_BANKING_MEDIA = {
  verifiedReviewsSeal: {
    id: 'verifiedReviewsSeal',
    label: 'Verified Reviews Gold Seal',
    category: 'trust',
    path: '/assets/aistudio/c4ee0e3e4b8da97e05c9cf0c84d4b939_9bd1df64.jpg',
    framing: 'seal-round',
    alt: 'Verified Client Reviews Gold Seal',
  },
  satisfactionGuaranteedSeal: {
    id: 'satisfactionGuaranteedSeal',
    label: '100% Satisfaction Guaranteed',
    category: 'trust',
    path: '/assets/aistudio/5f1bf4068ee3730071b325f5af1b9a8b_c187c374.jpg',
    framing: 'seal-ribbon',
    alt: '100% Satisfaction Guaranteed Laurel Seal',
  },
  checkmark3DGreen: {
    id: 'checkmark3DGreen',
    label: 'Completed Execution Mark',
    category: 'verification',
    path: '/assets/aistudio/e57a3eb0f3cac229ff3d171de0c66b50_6dda6723.jpg',
    framing: 'seal-round',
    alt: 'Verified Completion Checkmark',
  },
  partnershipHandshake: {
    id: 'partnershipHandshake',
    label: 'Private Advisory Partnership',
    category: 'partnership',
    path: '/assets/aistudio/ec03ee5eddd020f2279b17f0ca754969_e3d03379.jpg',
    framing: 'handshake-crop',
    alt: 'Institutional Banking Partnership Handshake',
  },
  bestQualitySeal: {
    id: 'bestQualitySeal',
    label: 'Guaranteed 100% Best Quality',
    category: 'trust',
    path: '/assets/aistudio/e5ec5eb02c4fd5fe1183cfb4d9b3950f_be5e1ced.jpg',
    framing: 'seal-ribbon',
    alt: 'Guaranteed 100% Best Quality Sovereign Seal',
  },
  approvedParchmentStamp: {
    id: 'approvedParchmentStamp',
    label: 'Executive Parchment Approved Stamp',
    category: 'approval',
    path: '/assets/aistudio/13c9b8a565eff5786a2209dbf4d28998_579d14cd.jpg',
    framing: 'stamp-parchment-crop',
    alt: 'Official Red Approved Ink Impression on Parchment',
  },
  treasuryCashStacks: {
    id: 'treasuryCashStacks',
    label: 'Treasury Reserve USD Currency Stacks',
    category: 'treasury',
    path: '/assets/aistudio/7c625469b48d97cafdba6ace3ea6b36b_e9cf17b0.jpg',
    framing: 'photo-cover',
    alt: 'Strapped Federal Reserve Currency Stacks on Oak Desk',
  },
  mapPinLocator: {
    id: 'mapPinLocator',
    label: 'Branch & Address Geolocation Pin',
    category: 'location',
    path: '/assets/aistudio/2159cfb9574b396aadecbd30ca51f5ec_adb2050c.jpg',
    framing: 'badge-card',
    alt: 'Verified Branch and Address Geolocation Map Pin',
  },
  mobileCashDesk: {
    id: 'mobileCashDesk',
    label: 'Mobile Treasury & Instant Settlement Desk',
    category: 'treasury',
    path: '/assets/aistudio/9833a0d186182c7efe283a1739e997f6_e26e1886.jpg',
    framing: 'photo-cover',
    alt: 'Mobile Banking Device with Reserve USD Currency Notes',
  },
  paymentConfirmedBadge: {
    id: 'paymentConfirmedBadge',
    label: 'Payment Confirmed Clearing Badge',
    category: 'approval',
    path: '/assets/aistudio/1621b5128635d9ebf79a7163e7e7f2e0_c5cb2c6e.jpg',
    framing: 'badge-card',
    alt: 'Payment Confirmed Verification Stamp',
  },
  trusted100Badge: {
    id: 'trusted100Badge',
    label: '100% Trusted Custody Emblem',
    category: 'trust',
    path: '/assets/aistudio/48234478af25802f678397eca44af09d_ce176717.jpg',
    framing: 'seal-ribbon',
    alt: '100% Trusted Security Compliance Badge',
  },
  approvedInkRound: {
    id: 'approvedInkRound',
    label: 'Round Green Approved Clearing Ink',
    category: 'approval',
    path: '/assets/aistudio/bc8424320c4ea43bf0bc807b155714bc_7d6d6e4e.jpg',
    framing: 'stamp-ink',
    alt: 'Circular Green Approved Depository Stamp',
  },
  approvedInkOval: {
    id: 'approvedInkOval',
    label: 'Oval Green Approved Authorization Stamp',
    category: 'approval',
    path: '/assets/aistudio/a84a1b4f1dbe1623692d22602a84f720_bc56fdd7.jpg',
    framing: 'stamp-ink',
    alt: 'Oval Green Approved Endorsement Stamp',
  },
  verifiedBlueBadge: {
    id: 'verifiedBlueBadge',
    label: 'Certified Blue Verified Seal',
    category: 'verification',
    path: '/assets/aistudio/3fbf4075b391e07eaa00ec5a87647cb5_e5ed0ec4.jpg',
    framing: 'verified-blue',
    alt: 'Certified KYC Blue Verified Badge',
  },
  abundantVaultCash: {
    id: 'abundantVaultCash',
    label: 'Institutional Reserve Vault Liquidity',
    category: 'treasury',
    path: '/assets/aistudio/d51771f838f0ea0d1cea8c9dad2c6100_00eef216.jpg',
    framing: 'photo-cover',
    alt: 'Institutional Cash Liquidity Reserve Packs',
  },
} as const satisfies Record<string, OfficialBankingMediaItem>;

export type OfficialBankingMediaKey = keyof typeof OFFICIAL_BANKING_MEDIA;

export const OFFICIAL_BANKING_MEDIA_LIST: OfficialBankingMediaItem[] = Object.values(
  OFFICIAL_BANKING_MEDIA
);

/**
 * Resolves a local `/assets/...` path into a full URL usable in both in-app views,
 * iframe email previews, and outbound emails.
 */
export const resolvePublicAssetUrl = (pathOrUrl: string): string => {
  if (!pathOrUrl) return '';
  if (/^(https?:|data:|blob:)/i.test(pathOrUrl)) return pathOrUrl;
  const cleanPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://ais-dev-jxjaqzbtle6ty3ekrmhqox-57129186097.europe-west2.run.app';
  return `${origin}${cleanPath}`;
};

export const NEW_BANKING_IMAGE_URLS = [
  '/assets/banners/boardroom_banner.jpg',
  '/assets/banners/payments_desk_banner.jpg',
  '/assets/banners/wealth_lounge_banner.jpg',
  '/assets/banners/atrium_banner.jpg',
  '/assets/banners/metal_card_banner.jpg',
  '/assets/banners/travel_lounge_banner.jpg',
  '/assets/banners/skyline_banner.jpg',
  '/assets/banners/vault_banner.jpg',
  '/assets/banners/marble_banner.jpg',
  '/assets/banners/concierge_banner.jpg',
  '/assets/banners/monolith_banner.jpg',
  '/assets/banners/brass_plaque_banner.jpg',
  OFFICIAL_BANKING_MEDIA.treasuryCashStacks.path,
  OFFICIAL_BANKING_MEDIA.mobileCashDesk.path,
  OFFICIAL_BANKING_MEDIA.abundantVaultCash.path,
  "https://www.housingfinance.co.ug/wp-content/uploads/2022/11/hfb-Safety-precautions-at-the-ATM-1024x768.jpg",
  "https://www.temenos.com/wp-content/uploads/2025/04/Temenos-digital-banking-scaled.jpg",
  "https://www.datocms-assets.com/163939/1760200402-titelbild-mas-banking-finance-hwz.jpg?w=1920",
  "https://www.investopedia.com/thmb/jkQJy7DLbDtBqS-odz8YW8vFTq8=/1500x0/filters:no_upscale():max_bytes(150000):strip_icc()/investmentbank-final-1bbd4ca5d3904dbba5b8b8b19d7d65b8.jpg",
  "https://www.theforage.com/blog/wp-content/uploads/2023/05/what-explains-the-difference-between-retail-and-commercial-banking-1-1024x768.jpg",
  "https://cms-assets.themuse.com/media/lead/is-my-money-safe-in-the-bank.png",
  "https://cdn.corporatefinanceinstitute.com/assets/mobile-banking.jpeg"
];

export const PREVIOUS_BACKGROUND_IMAGES = [
  '/assets/banners/boardroom_banner.jpg',
  '/assets/banners/atrium_banner.jpg',
  '/assets/banners/wealth_lounge_banner.jpg',
  '/assets/banners/travel_lounge_banner.jpg',
  '/assets/banners/payments_desk_banner.jpg',
  '/assets/banners/metal_card_banner.jpg',
  '/assets/banners/skyline_banner.jpg',
  '/assets/banners/marble_banner.jpg'
];

export const MASTER_WALLPAPERS: string[] = Array.from(new Set([
  ...NEW_BANKING_IMAGE_URLS,
  ...PREVIOUS_BACKGROUND_IMAGES
]));

export const BANKING_CATEGORIZED_ASSETS = {
  atmAndSecurity: [
    OFFICIAL_BANKING_MEDIA.treasuryCashStacks.path,
    OFFICIAL_BANKING_MEDIA.abundantVaultCash.path,
    "https://www.housingfinance.co.ug/wp-content/uploads/2022/11/hfb-Safety-precautions-at-the-ATM-1024x768.jpg",
    "https://cms-assets.themuse.com/media/lead/is-my-money-safe-in-the-bank.png"
  ],
  commercialAndRetail: [
    OFFICIAL_BANKING_MEDIA.mobileCashDesk.path,
    "https://www.temenos.com/wp-content/uploads/2025/04/Temenos-digital-banking-scaled.jpg",
    "https://www.theforage.com/blog/wp-content/uploads/2023/05/what-explains-the-difference-between-retail-and-commercial-banking-1-1024x768.jpg",
    "https://www.datocms-assets.com/163939/1760200402-titelbild-mas-banking-finance-hwz.jpg?w=1920"
  ],
  uaeAndGlobalWealth: [
    OFFICIAL_BANKING_MEDIA.abundantVaultCash.path,
    "https://smartzone.ae/wp-content/uploads/2026/02/Can-Foreigners-Start-a-Business-in-Dubai.jpg",
    "https://gfmag.com/wp-content/uploads/2023/07/islamic-2022-1200-1651781115-1.jpg"
  ],
  investmentAndCorporate: [
    OFFICIAL_BANKING_MEDIA.treasuryCashStacks.path,
    "https://www.investopedia.com/thmb/jkQJy7DLbDtBqS-odz8YW8vFTq8=/1500x0/filters:no_upscale():max_bytes(150000):strip_icc()/investmentbank-final-1bbd4ca5d3904dbba5b8b8b19d7d65b8.jpg"
  ],
  tellerAndCustomerHub: [
    OFFICIAL_BANKING_MEDIA.mobileCashDesk.path,
    "https://cdn.corporatefinanceinstitute.com/assets/mobile-banking.jpeg"
  ]
};

export const EMAIL_HEADER_BANNERS = {
  skyline: '/assets/banners/skyline_banner.jpg',
  vault: '/assets/banners/vault_banner.jpg',
  marble: '/assets/banners/marble_banner.jpg',
  concierge: '/assets/banners/concierge_banner.jpg',
  monolith: '/assets/banners/monolith_banner.jpg',
  brassPlaque: '/assets/banners/brass_plaque_banner.jpg',
  boardroom: '/assets/banners/boardroom_banner.jpg',
  paymentsDesk: '/assets/banners/payments_desk_banner.jpg',
  wealthLounge: '/assets/banners/wealth_lounge_banner.jpg',
  atrium: '/assets/banners/atrium_banner.jpg',
  metalCard: '/assets/banners/metal_card_banner.jpg',
  travelLounge: '/assets/banners/travel_lounge_banner.jpg',
  treasuryCash: '/assets/banners/concierge_banner.jpg',
  mobileDesk: '/assets/banners/payments_desk_banner.jpg',
  abundantVault: '/assets/banners/wealth_lounge_banner.jpg',
} as const;

export const SEASONAL_BANNER_ASSETS = {
  christmas: '/assets/seasonal/christmas.jpg',
  new_year: '/assets/seasonal/new_year.jpg',
  valentines: '/assets/seasonal/valentines.jpg',
  easter: '/assets/seasonal/easter.jpg',
  womens_day: '/assets/seasonal/womens_day.jpg',
  independence: '/assets/seasonal/independence.jpg',
  halloween: '/assets/seasonal/halloween.jpg',
  thanksgiving: '/assets/seasonal/thanksgiving.jpg',
  lunar_new_year: '/assets/seasonal/lunar_new_year.jpg',
  diwali: '/assets/seasonal/diwali.jpg',
  eid: '/assets/seasonal/eid.jpg',
  summer_festive: '/assets/seasonal/summer_festive.jpg',
} as const;

export const TRANSACTION_BANNER_ASSETS = {
  creditDeposit: '/assets/transactions/credit_deposit.jpg',
  debitTransfer: '/assets/transactions/debit_transfer.jpg',
  wireSwift: '/assets/transactions/wire_swift.jpg',
  cardSecurity: '/assets/transactions/card_security.jpg',
  reserveVault: '/assets/transactions/reserve_vault.jpg',
} as const;

/**
 * Returns a realistic architectural backdrop photograph for the outer email frame,
 * keeping inner correspondence crisp and high-contrast while framing every message richly.
 */
export const getEmailBackdropForContext = (contextText = '', theme = 'classic'): string => {
  const ctx = (contextText || '').toLowerCase();
  const activeTheme = (theme || 'classic').toLowerCase();

  if (ctx.includes('card') || ctx.includes('security') || ctx.includes('otp') || ctx.includes('pin') || ctx.includes('lock') || ctx.includes('mfa')) {
    return resolvePublicAssetUrl(EMAIL_HEADER_BANNERS.metalCard);
  }
  if (ctx.includes('travel') || ctx.includes('flight') || ctx.includes('international') || ctx.includes('global') || ctx.includes('swift') || ctx.includes('forex')) {
    return resolvePublicAssetUrl(EMAIL_HEADER_BANNERS.travelLounge);
  }
  if (ctx.includes('invest') || ctx.includes('wealth') || ctx.includes('portfolio') || ctx.includes('loan') || ctx.includes('mortgage')) {
    return resolvePublicAssetUrl(EMAIL_HEADER_BANNERS.wealthLounge);
  }
  if (ctx.includes('credit') || ctx.includes('debit') || ctx.includes('deposit') || ctx.includes('wire') || ctx.includes('transfer') || ctx.includes('payment')) {
    return resolvePublicAssetUrl(EMAIL_HEADER_BANNERS.paymentsDesk);
  }
  if (ctx.includes('welcome') || ctx.includes('approv') || ctx.includes('onboard') || ctx.includes('support') || ctx.includes('care')) {
    return resolvePublicAssetUrl(EMAIL_HEADER_BANNERS.atrium);
  }
  if (activeTheme === 'bofa' || activeTheme === 'chase') {
    return resolvePublicAssetUrl(EMAIL_HEADER_BANNERS.atrium);
  }
  return resolvePublicAssetUrl(EMAIL_HEADER_BANNERS.boardroom);
};

/**
 * Returns contextual banner for email alerts, receipts, onboarding, and reserve notices.
 */
export const getEmailBannerForContext = (contextText = '', _theme = 'classic'): string => {
  const ctx = (contextText || '').toLowerCase();

  if (ctx.includes('wire') || ctx.includes('swift') || ctx.includes('fedwire') || ctx.includes('sepa') || ctx.includes('chips') || ctx.includes('correspondent') || ctx.includes('international') || ctx.includes('external') || ctx.includes('routing')) {
    return resolvePublicAssetUrl(TRANSACTION_BANNER_ASSETS.wireSwift);
  }
  if (ctx.includes('card') || ctx.includes('metal') || ctx.includes('wallet') || ctx.includes('visa') || ctx.includes('mastercard') || ctx.includes('apple pay') || ctx.includes('google pay') || ctx.includes('security') || ctx.includes('otp') || ctx.includes('mfa') || ctx.includes('pin') || ctx.includes('fraud')) {
    return resolvePublicAssetUrl(TRANSACTION_BANNER_ASSETS.cardSecurity);
  }
  if (ctx.includes('vault') || ctx.includes('reserve') || ctx.includes('certificate') || ctx.includes('solvency') || ctx.includes('liquidity') || ctx.includes(' cd ')) {
    return resolvePublicAssetUrl(TRANSACTION_BANNER_ASSETS.reserveVault);
  }
  if (ctx.includes('credit') || ctx.includes('deposit') || ctx.includes('incoming') || ctx.includes('payroll') || ctx.includes('refund') || ctx.includes('funding') || ctx.includes('received')) {
    return resolvePublicAssetUrl(TRANSACTION_BANNER_ASSETS.creditDeposit);
  }
  if (ctx.includes('debit') || ctx.includes('transfer') || ctx.includes('payment') || ctx.includes('outbound') || ctx.includes('withdraw') || ctx.includes('sweep') || ctx.includes('sent')) {
    return resolvePublicAssetUrl(TRANSACTION_BANNER_ASSETS.debitTransfer);
  }
  if (ctx.includes('travel') || ctx.includes('flight') || ctx.includes('airport') || ctx.includes('lounge')) {
    return resolvePublicAssetUrl(EMAIL_HEADER_BANNERS.travelLounge);
  }
  if (ctx.includes('invest') || ctx.includes('wealth') || ctx.includes('advisor') || ctx.includes('portfolio')) {
    return resolvePublicAssetUrl(EMAIL_HEADER_BANNERS.wealthLounge);
  }
  if (ctx.includes('atm') || ctx.includes('cash') || ctx.includes('dispense')) {
    return resolvePublicAssetUrl(TRANSACTION_BANNER_ASSETS.cardSecurity);
  }

  return resolvePublicAssetUrl(TRANSACTION_BANNER_ASSETS.creditDeposit);
};

/**
 * Returns ONE single distinct First Pacific Bank, N.A. banner per email category
 * so each email type has its own clean, mature editorial banner without multi-image collages.
 */
export const getSingleEmailBannerForContext = (
  contextText = '',
  theme = 'classic',
  customBannerUrl?: string
): string => {
  const ctx = (contextText || '').toLowerCase();
  const activeTheme = (theme || 'classic').toLowerCase();

  let selectedBanner: string = TRANSACTION_BANNER_ASSETS.creditDeposit;
  if (/\b(cert|certificate|cd|solvency|vault|reserve)\b/.test(ctx)) {
    selectedBanner = TRANSACTION_BANNER_ASSETS.reserveVault;
  } else if (/\b(wire|swift|fedwire|sepa|chips|correspondent|external|international)\b/.test(ctx)) {
    selectedBanner = TRANSACTION_BANNER_ASSETS.wireSwift;
  } else if (/\b(card|cards|wallet|mastercard|visa|apple pay|google pay|security|lock|mfa|reset|token|otp|halt|itcc|freeze|fraud|pin|atm)\b/.test(ctx)) {
    selectedBanner = TRANSACTION_BANNER_ASSETS.cardSecurity;
  } else if (/\b(credit|deposit|incoming|payroll|funding|refund|received)\b/.test(ctx)) {
    selectedBanner = TRANSACTION_BANNER_ASSETS.creditDeposit;
  } else if (/\b(debit|transfer|payment|outbound|sweep|withdraw|withdrawal|sent)\b/.test(ctx)) {
    selectedBanner = TRANSACTION_BANNER_ASSETS.debitTransfer;
  } else if (/\b(travel|flight|airport|lounge|global)\b/.test(ctx)) {
    selectedBanner = TRANSACTION_BANNER_ASSETS.wireSwift;
  } else if (ctx.includes('invest') || ctx.includes('wealth') || ctx.includes('portfolio') || ctx.includes('advisor') || ctx.includes('dividend')) {
    selectedBanner = EMAIL_HEADER_BANNERS.wealthLounge;
  } else if (ctx.includes('pending') || ctx.includes('customer care') || ctx.includes('customer service') || ctx.includes('kyc') || ctx.includes('verification') || ctx.includes('support') || ctx.includes('welcome') || ctx.includes('onboard') || ctx.includes('approv')) {
    selectedBanner = TRANSACTION_BANNER_ASSETS.creditDeposit;
  } else if (activeTheme === 'bofa') {
    selectedBanner = TRANSACTION_BANNER_ASSETS.debitTransfer;
  } else if (activeTheme === 'chase') {
    selectedBanner = TRANSACTION_BANNER_ASSETS.creditDeposit;
  }

  if (
    customBannerUrl &&
    !customBannerUrl.includes('placeholder') &&
    !customBannerUrl.includes('skyline_banner') &&
    !customBannerUrl.includes('boardroom_banner')
  ) {
    const isValidCustom =
      customBannerUrl.startsWith('http') ||
      customBannerUrl.startsWith('/assets/') ||
      customBannerUrl.endsWith('.png') ||
      customBannerUrl.endsWith('.jpg') ||
      customBannerUrl.endsWith('.jpeg') ||
      customBannerUrl.endsWith('.webp');
    if (isValidCustom) {
      return resolvePublicAssetUrl(customBannerUrl);
    }
  }

  return resolvePublicAssetUrl(selectedBanner);
};

/**
 * Legacy helper retained for backward compatibility; now resolves single-category banner pool cleanly.
 */
export const getEmailBannerGalleryForContext = (
  contextText = '',
  theme = 'classic',
  customBannerUrl?: string
): string[] => {
  return [getSingleEmailBannerForContext(contextText, theme, customBannerUrl)];
};
