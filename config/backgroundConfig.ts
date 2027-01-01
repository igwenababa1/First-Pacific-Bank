/**
 * Background & Media Asset Configuration
 * Categorizes all institutional banking images, previous wallpapers,
 * module backgrounds, email banners, and security backdrops.
 */

import { NEW_BANKING_IMAGE_URLS, PREVIOUS_BACKGROUND_IMAGES, MASTER_WALLPAPERS } from '../components/bankingImageAssets';

export type AppSection = 
  | 'WelcomePage' 
  | 'Auth' 
  | 'BannerSystem' 
  | 'Headers'
  | 'Dashboard'
  | 'Accounts'
  | 'Transactions'
  | 'Transfers'
  | 'Payments'
  | 'Cards'
  | 'Statements'
  | 'Profile'
  | 'Settings'
  | 'Security'
  | 'Support'
  | 'AtmLocator'
  | 'Investments'
  | 'Corporate'
  | 'Vault';

export interface SectionBackgroundTheme {
  label: string;
  pattern: 'horizon-grid' | 'vault-tessellation' | 'ledger-matrix' | 'meridian-arcs' | 'velocity-mesh' | 'guilloche-waves' | 'certificate-lines' | 'crest-hex' | 'control-grid';
  lightGradient: string;
  darkGradient: string;
  lightOrbPrimary: string;
  lightOrbSecondary: string;
  darkOrbPrimary: string;
  darkOrbSecondary: string;
  accentStrokeLight: string;
  accentStrokeDark: string;
}

export const SECTION_BACKGROUND_THEMES: Record<AppSection, SectionBackgroundTheme> = {
  Dashboard: {
    label: 'Executive Sovereign Horizon',
    pattern: 'horizon-grid',
    lightGradient: 'from-[#E6E6EE] via-[#CDD1F6]/50 to-[#F0F0F0]',
    darkGradient: 'from-[#252729] via-[#1E2022] to-[#2E3134]',
    lightOrbPrimary: 'rgba(150, 179, 202, 0.22)',
    lightOrbSecondary: 'rgba(205, 209, 246, 0.35)',
    darkOrbPrimary: 'rgba(150, 179, 202, 0.16)',
    darkOrbSecondary: 'rgba(205, 209, 246, 0.14)',
    accentStrokeLight: 'rgba(84, 86, 87, 0.12)',
    accentStrokeDark: 'rgba(150, 179, 202, 0.12)',
  },
  Accounts: {
    label: 'Treasury Vault Matrix',
    pattern: 'vault-tessellation',
    lightGradient: 'from-[#E6E6EE] via-[#CDD1F6]/45 to-[#F0F0F0]',
    darkGradient: 'from-[#252729] via-[#1E2022] to-[#2E3134]',
    lightOrbPrimary: 'rgba(150, 179, 202, 0.22)',
    lightOrbSecondary: 'rgba(150, 159, 179, 0.25)',
    darkOrbPrimary: 'rgba(150, 179, 202, 0.16)',
    darkOrbSecondary: 'rgba(150, 159, 179, 0.14)',
    accentStrokeLight: 'rgba(84, 86, 87, 0.12)',
    accentStrokeDark: 'rgba(150, 179, 202, 0.12)',
  },
  Transactions: {
    label: 'Clearinghouse Telemetry Ledger',
    pattern: 'ledger-matrix',
    lightGradient: 'from-[#E6E6EE] via-[#CDD1F6]/50 to-[#F0F0F0]',
    darkGradient: 'from-[#252729] via-[#1E2022] to-[#2E3134]',
    lightOrbPrimary: 'rgba(150, 179, 202, 0.22)',
    lightOrbSecondary: 'rgba(205, 209, 246, 0.35)',
    darkOrbPrimary: 'rgba(150, 179, 202, 0.16)',
    darkOrbSecondary: 'rgba(205, 209, 246, 0.14)',
    accentStrokeLight: 'rgba(84, 86, 87, 0.12)',
    accentStrokeDark: 'rgba(150, 179, 202, 0.12)',
  },
  Transfers: {
    label: 'Global Settlement Network',
    pattern: 'meridian-arcs',
    lightGradient: 'from-[#E6E6EE] via-[#CDD1F6]/50 to-[#F0F0F0]',
    darkGradient: 'from-[#252729] via-[#1E2022] to-[#2E3134]',
    lightOrbPrimary: 'rgba(150, 179, 202, 0.22)',
    lightOrbSecondary: 'rgba(205, 209, 246, 0.35)',
    darkOrbPrimary: 'rgba(150, 179, 202, 0.16)',
    darkOrbSecondary: 'rgba(205, 209, 246, 0.14)',
    accentStrokeLight: 'rgba(84, 86, 87, 0.12)',
    accentStrokeDark: 'rgba(150, 179, 202, 0.12)',
  },
  Payments: {
    label: 'Instant Clearing Rail',
    pattern: 'velocity-mesh',
    lightGradient: 'from-[#E6E6EE] via-[#CDD1F6]/55 to-[#F0F0F0]',
    darkGradient: 'from-[#252729] via-[#1E2022] to-[#2E3134]',
    lightOrbPrimary: 'rgba(150, 179, 202, 0.22)',
    lightOrbSecondary: 'rgba(205, 209, 246, 0.35)',
    darkOrbPrimary: 'rgba(150, 179, 202, 0.16)',
    darkOrbSecondary: 'rgba(205, 209, 246, 0.14)',
    accentStrokeLight: 'rgba(84, 86, 87, 0.12)',
    accentStrokeDark: 'rgba(150, 179, 202, 0.12)',
  },
  Cards: {
    label: 'Metallic Guilloche Surface',
    pattern: 'guilloche-waves',
    lightGradient: 'from-[#E6E6EE] via-[#CDD1F6]/45 to-[#F0F0F0]',
    darkGradient: 'from-[#252729] via-[#1E2022] to-[#2E3134]',
    lightOrbPrimary: 'rgba(150, 179, 202, 0.22)',
    lightOrbSecondary: 'rgba(150, 159, 179, 0.25)',
    darkOrbPrimary: 'rgba(150, 179, 202, 0.16)',
    darkOrbSecondary: 'rgba(150, 159, 179, 0.14)',
    accentStrokeLight: 'rgba(84, 86, 87, 0.12)',
    accentStrokeDark: 'rgba(150, 179, 202, 0.12)',
  },
  Statements: {
    label: 'Archival Certificate Registry',
    pattern: 'certificate-lines',
    lightGradient: 'from-[#E6E6EE] via-[#CDD1F6]/40 to-[#F0F0F0]',
    darkGradient: 'from-[#252729] via-[#1E2022] to-[#2E3134]',
    lightOrbPrimary: 'rgba(150, 179, 202, 0.22)',
    lightOrbSecondary: 'rgba(205, 209, 246, 0.30)',
    darkOrbPrimary: 'rgba(150, 179, 202, 0.16)',
    darkOrbSecondary: 'rgba(205, 209, 246, 0.14)',
    accentStrokeLight: 'rgba(84, 86, 87, 0.12)',
    accentStrokeDark: 'rgba(150, 179, 202, 0.12)',
  },
  Profile: {
    label: 'First Pacific Bank Client Profile',
    pattern: 'crest-hex',
    lightGradient: 'from-[#E6E6EE] via-[#CDD1F6]/50 to-[#F0F0F0]',
    darkGradient: 'from-[#252729] via-[#1E2022] to-[#2E3134]',
    lightOrbPrimary: 'rgba(150, 179, 202, 0.22)',
    lightOrbSecondary: 'rgba(205, 209, 246, 0.35)',
    darkOrbPrimary: 'rgba(150, 179, 202, 0.16)',
    darkOrbSecondary: 'rgba(205, 209, 246, 0.14)',
    accentStrokeLight: 'rgba(84, 86, 87, 0.12)',
    accentStrokeDark: 'rgba(150, 179, 202, 0.12)',
  },
  Settings: {
    label: 'System Control Architecture',
    pattern: 'control-grid',
    lightGradient: 'from-[#E6E6EE] via-[#CDD1F6]/45 to-[#F0F0F0]',
    darkGradient: 'from-[#252729] via-[#1E2022] to-[#2E3134]',
    lightOrbPrimary: 'rgba(84, 86, 87, 0.15)',
    lightOrbSecondary: 'rgba(150, 179, 202, 0.22)',
    darkOrbPrimary: 'rgba(84, 86, 87, 0.16)',
    darkOrbSecondary: 'rgba(150, 179, 202, 0.16)',
    accentStrokeLight: 'rgba(84, 86, 87, 0.12)',
    accentStrokeDark: 'rgba(150, 179, 202, 0.12)',
  },
  Security: {
    label: 'Cryptographic Defense Core',
    pattern: 'crest-hex',
    lightGradient: 'from-[#E6E6EE] via-[#CDD1F6]/50 to-[#F0F0F0]',
    darkGradient: 'from-[#252729] via-[#1E2022] to-[#2E3134]',
    lightOrbPrimary: 'rgba(150, 179, 202, 0.22)',
    lightOrbSecondary: 'rgba(205, 209, 246, 0.35)',
    darkOrbPrimary: 'rgba(150, 179, 202, 0.16)',
    darkOrbSecondary: 'rgba(205, 209, 246, 0.14)',
    accentStrokeLight: 'rgba(84, 86, 87, 0.12)',
    accentStrokeDark: 'rgba(150, 179, 202, 0.12)',
  },
  Support: {
    label: 'Concierge Advisory Desk',
    pattern: 'meridian-arcs',
    lightGradient: 'from-[#E6E6EE] via-[#CDD1F6]/50 to-[#F0F0F0]',
    darkGradient: 'from-[#252729] via-[#1E2022] to-[#2E3134]',
    lightOrbPrimary: 'rgba(150, 179, 202, 0.22)',
    lightOrbSecondary: 'rgba(205, 209, 246, 0.35)',
    darkOrbPrimary: 'rgba(150, 179, 202, 0.16)',
    darkOrbSecondary: 'rgba(205, 209, 246, 0.14)',
    accentStrokeLight: 'rgba(84, 86, 87, 0.12)',
    accentStrokeDark: 'rgba(150, 179, 202, 0.12)',
  },
  Auth: {
    label: 'Sovereign Authentication Gateway',
    pattern: 'guilloche-waves',
    lightGradient: 'from-[#E6E6EE] via-[#CDD1F6]/50 to-[#F0F0F0]',
    darkGradient: 'from-[#252729] via-[#1E2022] to-[#2E3134]',
    lightOrbPrimary: 'rgba(150, 179, 202, 0.22)',
    lightOrbSecondary: 'rgba(205, 209, 246, 0.35)',
    darkOrbPrimary: 'rgba(150, 179, 202, 0.16)',
    darkOrbSecondary: 'rgba(205, 209, 246, 0.14)',
    accentStrokeLight: 'rgba(84, 86, 87, 0.12)',
    accentStrokeDark: 'rgba(150, 179, 202, 0.12)',
  },
  WelcomePage: {
    label: 'Global Institutional Gateway',
    pattern: 'horizon-grid',
    lightGradient: 'from-[#E6E6EE] via-[#CDD1F6]/50 to-[#F0F0F0]',
    darkGradient: 'from-[#252729] via-[#1E2022] to-[#2E3134]',
    lightOrbPrimary: 'rgba(150, 179, 202, 0.22)',
    lightOrbSecondary: 'rgba(205, 209, 246, 0.35)',
    darkOrbPrimary: 'rgba(150, 179, 202, 0.16)',
    darkOrbSecondary: 'rgba(205, 209, 246, 0.14)',
    accentStrokeLight: 'rgba(84, 86, 87, 0.12)',
    accentStrokeDark: 'rgba(150, 179, 202, 0.12)',
  },
  BannerSystem: {
    label: 'Institutional Banner Surface',
    pattern: 'horizon-grid',
    lightGradient: 'from-[#E6E6EE] via-[#CDD1F6]/50 to-[#F0F0F0]',
    darkGradient: 'from-[#252729] via-[#1E2022] to-[#2E3134]',
    lightOrbPrimary: 'rgba(150, 179, 202, 0.22)',
    lightOrbSecondary: 'rgba(205, 209, 246, 0.35)',
    darkOrbPrimary: 'rgba(150, 179, 202, 0.16)',
    darkOrbSecondary: 'rgba(205, 209, 246, 0.14)',
    accentStrokeLight: 'rgba(84, 86, 87, 0.12)',
    accentStrokeDark: 'rgba(150, 179, 202, 0.12)',
  },
  Headers: {
    label: 'Executive Header Surface',
    pattern: 'guilloche-waves',
    lightGradient: 'from-[#E6E6EE] via-[#CDD1F6]/50 to-[#F0F0F0]',
    darkGradient: 'from-[#252729] via-[#1E2022] to-[#2E3134]',
    lightOrbPrimary: 'rgba(150, 179, 202, 0.22)',
    lightOrbSecondary: 'rgba(150, 159, 179, 0.25)',
    darkOrbPrimary: 'rgba(150, 179, 202, 0.16)',
    darkOrbSecondary: 'rgba(150, 159, 179, 0.14)',
    accentStrokeLight: 'rgba(84, 86, 87, 0.12)',
    accentStrokeDark: 'rgba(150, 179, 202, 0.12)',
  },
  AtmLocator: {
    label: 'Global Branch & ATM Telemetry',
    pattern: 'meridian-arcs',
    lightGradient: 'from-[#E6E6EE] via-[#CDD1F6]/50 to-[#F0F0F0]',
    darkGradient: 'from-[#252729] via-[#1E2022] to-[#2E3134]',
    lightOrbPrimary: 'rgba(150, 179, 202, 0.22)',
    lightOrbSecondary: 'rgba(205, 209, 246, 0.35)',
    darkOrbPrimary: 'rgba(150, 179, 202, 0.16)',
    darkOrbSecondary: 'rgba(205, 209, 246, 0.14)',
    accentStrokeLight: 'rgba(84, 86, 87, 0.12)',
    accentStrokeDark: 'rgba(150, 179, 202, 0.12)',
  },
  Investments: {
    label: 'Capital Markets & Wealth Desk',
    pattern: 'horizon-grid',
    lightGradient: 'from-[#E6E6EE] via-[#CDD1F6]/50 to-[#F0F0F0]',
    darkGradient: 'from-[#252729] via-[#1E2022] to-[#2E3134]',
    lightOrbPrimary: 'rgba(150, 179, 202, 0.22)',
    lightOrbSecondary: 'rgba(205, 209, 246, 0.35)',
    darkOrbPrimary: 'rgba(150, 179, 202, 0.16)',
    darkOrbSecondary: 'rgba(205, 209, 246, 0.14)',
    accentStrokeLight: 'rgba(84, 86, 87, 0.12)',
    accentStrokeDark: 'rgba(150, 179, 202, 0.12)',
  },
  Corporate: {
    label: 'Institutional Treasury Division',
    pattern: 'vault-tessellation',
    lightGradient: 'from-[#E6E6EE] via-[#CDD1F6]/50 to-[#F0F0F0]',
    darkGradient: 'from-[#252729] via-[#1E2022] to-[#2E3134]',
    lightOrbPrimary: 'rgba(150, 179, 202, 0.22)',
    lightOrbSecondary: 'rgba(150, 159, 179, 0.25)',
    darkOrbPrimary: 'rgba(150, 179, 202, 0.16)',
    darkOrbSecondary: 'rgba(150, 159, 179, 0.14)',
    accentStrokeLight: 'rgba(84, 86, 87, 0.12)',
    accentStrokeDark: 'rgba(150, 179, 202, 0.12)',
  },
  Vault: {
    label: 'Sovereign Custody Vault',
    pattern: 'vault-tessellation',
    lightGradient: 'from-[#E6E6EE] via-[#CDD1F6]/45 to-[#F0F0F0]',
    darkGradient: 'from-[#252729] via-[#1E2022] to-[#2E3134]',
    lightOrbPrimary: 'rgba(150, 179, 202, 0.22)',
    lightOrbSecondary: 'rgba(205, 209, 246, 0.35)',
    darkOrbPrimary: 'rgba(150, 179, 202, 0.16)',
    darkOrbSecondary: 'rgba(205, 209, 246, 0.14)',
    accentStrokeLight: 'rgba(84, 86, 87, 0.12)',
    accentStrokeDark: 'rgba(150, 179, 202, 0.12)',
  },
};

export interface BackgroundAsset {
  id: string;
  url: string;
  title: string;
  description: string;
  category: AppSection;
  overlayType?: 'subtle' | 'medium' | 'deep' | 'gradient' | 'glass';
}

export const CATEGORIZED_BACKGROUNDS: Record<AppSection, string[]> = {
  Accounts: [
    "/assets/banners/boardroom_banner.jpg",
    "/assets/banners/vault_banner.jpg",
    "/assets/banners/marble_banner.jpg",
    "/assets/banners/skyline_banner.jpg",
    "https://www.temenos.com/wp-content/uploads/2025/04/Temenos-digital-banking-scaled.jpg",
    "https://www.datocms-assets.com/163939/1760200402-titelbild-mas-banking-finance-hwz.jpg?w=1920"
  ],
  Transactions: [
    "/assets/banners/payments_desk_banner.jpg",
    "/assets/banners/marble_banner.jpg",
    "/assets/banners/monolith_banner.jpg",
    "/assets/banners/boardroom_banner.jpg",
    "https://cdn.corporatefinanceinstitute.com/assets/mobile-banking.jpeg"
  ],
  Payments: [
    "/assets/banners/payments_desk_banner.jpg",
    "/assets/banners/metal_card_banner.jpg",
    "/assets/banners/concierge_banner.jpg",
    "/assets/banners/boardroom_banner.jpg",
    "https://cdn.corporatefinanceinstitute.com/assets/mobile-banking.jpeg"
  ],
  Statements: [
    "/assets/banners/atrium_banner.jpg",
    "/assets/banners/brass_plaque_banner.jpg",
    "/assets/banners/marble_banner.jpg",
    "/assets/banners/wealth_lounge_banner.jpg",
    "/cert_ledger_banner.png"
  ],
  Profile: [
    "/assets/banners/wealth_lounge_banner.jpg",
    "/assets/banners/atrium_banner.jpg",
    "/assets/banners/boardroom_banner.jpg",
    "/assets/banners/marble_banner.jpg"
  ],
  Security: [
    "/assets/banners/metal_card_banner.jpg",
    "/assets/banners/vault_banner.jpg",
    "/assets/banners/monolith_banner.jpg",
    "/assets/banners/brass_plaque_banner.jpg",
    "https://cms-assets.themuse.com/media/lead/is-my-money-safe-in-the-bank.png"
  ],
  Support: [
    "/assets/banners/atrium_banner.jpg",
    "/assets/banners/wealth_lounge_banner.jpg",
    "/assets/banners/concierge_banner.jpg",
    "/assets/banners/boardroom_banner.jpg"
  ],
  WelcomePage: [
    "/assets/banners/boardroom_banner.jpg",
    "/assets/banners/atrium_banner.jpg",
    "/assets/banners/wealth_lounge_banner.jpg",
    "/assets/banners/travel_lounge_banner.jpg",
    "/assets/banners/payments_desk_banner.jpg",
    "/assets/banners/metal_card_banner.jpg",
    ...PREVIOUS_BACKGROUND_IMAGES,
    "https://www.datocms-assets.com/163939/1760200402-titelbild-mas-banking-finance-hwz.jpg?w=1920",
    "https://fullerengr.com/app/uploads/2022/06/banking-financing-img.jpg",
    "https://capaciteam.com/wp-content/uploads/2025/02/industry-finance-and-banking-image.jpg"
  ],
  Auth: [
    "/assets/banners/metal_card_banner.jpg",
    "/assets/banners/boardroom_banner.jpg",
    "/assets/banners/vault_banner.jpg",
    "/assets/banners/atrium_banner.jpg",
    "https://www.temenos.com/wp-content/uploads/2025/04/Temenos-digital-banking-scaled.jpg",
    "https://cms-assets.themuse.com/media/lead/is-my-money-safe-in-the-bank.png"
  ],
  BannerSystem: [
    "/assets/banners/boardroom_banner.jpg",
    "/assets/banners/payments_desk_banner.jpg",
    "/assets/banners/wealth_lounge_banner.jpg",
    "/assets/banners/atrium_banner.jpg",
    "/assets/banners/metal_card_banner.jpg",
    "/assets/banners/travel_lounge_banner.jpg",
    "/assets/banners/skyline_banner.jpg",
    "/assets/banners/vault_banner.jpg",
    "/assets/banners/marble_banner.jpg",
    "/assets/banners/concierge_banner.jpg",
    "/assets/banners/monolith_banner.jpg",
    "/assets/banners/brass_plaque_banner.jpg",
    "https://cdn.corporatefinanceinstitute.com/assets/mobile-banking.jpeg"
  ],
  Headers: [
    "/assets/banners/boardroom_banner.jpg",
    "/assets/banners/atrium_banner.jpg",
    "/assets/banners/marble_banner.jpg",
    "/assets/banners/skyline_banner.jpg",
    "https://www.firstbankms.com/assets/files/EYOHeMqn/hero-dw.jpeg"
  ],
  Dashboard: [
    "/assets/banners/boardroom_banner.jpg",
    "/assets/banners/atrium_banner.jpg",
    "/assets/banners/wealth_lounge_banner.jpg",
    "/assets/banners/payments_desk_banner.jpg",
    "/assets/banners/skyline_banner.jpg",
    "/assets/banners/marble_banner.jpg",
    "https://www.datocms-assets.com/163939/1760200402-titelbild-mas-banking-finance-hwz.jpg?w=1920"
  ],
  Transfers: [
    "/assets/banners/payments_desk_banner.jpg",
    "/assets/banners/travel_lounge_banner.jpg",
    "/assets/banners/boardroom_banner.jpg",
    "/assets/banners/marble_banner.jpg",
    "https://www.temenos.com/wp-content/uploads/2025/04/Temenos-digital-banking-scaled.jpg",
    "https://wise.com/imaginary-v2/98070557aeeaabfd3fe0aef4b985f6d2.jpg?width=1200"
  ],
  Cards: [
    "/assets/banners/metal_card_banner.jpg",
    "/assets/banners/payments_desk_banner.jpg",
    "/assets/banners/wealth_lounge_banner.jpg",
    "/assets/banners/vault_banner.jpg",
    "/debit_ledger_banner.png"
  ],
  AtmLocator: [
    "/assets/banners/travel_lounge_banner.jpg",
    "/assets/banners/atrium_banner.jpg",
    "/assets/banners/skyline_banner.jpg",
    "/assets/banners/brass_plaque_banner.jpg",
    "https://www.housingfinance.co.ug/wp-content/uploads/2022/11/hfb-Safety-precautions-at-the-ATM-1024x768.jpg"
  ],
  Investments: [
    "/assets/banners/wealth_lounge_banner.jpg",
    "/assets/banners/boardroom_banner.jpg",
    "/assets/banners/travel_lounge_banner.jpg",
    "/assets/banners/skyline_banner.jpg",
    "https://www.investopedia.com/thmb/jkQJy7DLbDtBqS-odz8YW8vFTq8=/1500x0/filters:no_upscale():max_bytes(150000):strip_icc()/investmentbank-final-1bbd4ca5d3904dbba5b8b8b19d7d65b8.jpg"
  ],
  Corporate: [
    "/assets/banners/boardroom_banner.jpg",
    "/assets/banners/atrium_banner.jpg",
    "/assets/banners/wealth_lounge_banner.jpg",
    "/assets/banners/marble_banner.jpg",
    "https://personal-finance.bnpparibas/app/uploads/sites/4/2024/11/starting-partnership-2023-11-27-05-27-01-utc-scaled.jpg",
    "https://www.theforage.com/blog/wp-content/uploads/2023/05/what-explains-the-difference-between-retail-and-commercial-banking-1-1024x768.jpg"
  ],
  Settings: [
    "/assets/banners/atrium_banner.jpg",
    "/assets/banners/monolith_banner.jpg",
    "/assets/banners/metal_card_banner.jpg",
    "/assets/banners/marble_banner.jpg",
    "https://cms-assets.themuse.com/media/lead/is-my-money-safe-in-the-bank.png"
  ],
  Vault: [
    "/assets/banners/vault_banner.jpg",
    "/assets/banners/metal_card_banner.jpg",
    "/assets/banners/brass_plaque_banner.jpg",
    "/assets/banners/boardroom_banner.jpg",
    "/assets/banners/marble_banner.jpg"
  ]
};

export const DEFAULT_ROTATION_INTERVAL_MS = 8000;
export const PRELOAD_PRIORITY_COUNT = 6;
