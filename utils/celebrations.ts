export type HolidayId =
  | 'christmas'
  | 'new_year'
  | 'valentines'
  | 'easter'
  | 'womens_day'
  | 'independence'
  | 'halloween'
  | 'thanksgiving'
  | 'none';

export type CelebrationMode = 'auto' | HolidayId;

export interface CelebrationWishContent {
  holidayId: HolidayId;
  holidayName: string;
  emailSubject: string;
  emailHeadline: string;
  emailParagraphs: string[];
  smsMessage: string;
  noticeTitle: string;
  noticeMessage: string;
  source?: 'gemini' | 'curated' | 'custom';
  generatedAt?: string;
  generatedForDate?: string;
  editionDay?: number;
}

export interface CelebrationConfig {
  mode: CelebrationMode;
  autoSendEmail: boolean;
  autoSendSms: boolean;
  autoCreateNotice: boolean;
  showAmbientEffects: boolean;
  updatedAt?: string;
  updatedBy?: string;
}

export type SeasonalPromoCategory =
  | 'savings'
  | 'checking'
  | 'cd'
  | 'wire_fx'
  | 'cashback'
  | 'referral'
  | 'credit';

export type PromoBenefitType =
  | 'apy_boost'
  | 'cash_bonus'
  | 'fee_waiver'
  | 'cashback'
  | 'referral'
  | 'fixed_cd';

export type PromoEnrollmentStatus =
  | 'enrolled'
  | 'qualifying'
  | 'qualified'
  | 'rewarded'
  | 'expired'
  | 'revoked';

export interface PromoAuditEntry {
  at: string;
  event: string;
  detail: string;
  actor?: string;
}

export interface SeasonalPromo {
  id: string;
  holidayId: Exclude<HolidayId, 'none'>;
  category: SeasonalPromoCategory;
  headlineValue: string;
  headlineLabel: string;
  title: string;
  subtitle: string;
  promoCode: string;
  minimumDeposit: string;
  validFrom?: string;
  validThrough: string;
  eligibility: string;
  termsSummary: string;
  highlights: string[];
  ctaLabel: string;
  isFeatured: boolean;
  active: boolean;
  enrollmentCount?: number;
  updatedAt?: string;
  isCustom?: boolean;
  // Advanced real-bank offer code rules
  benefitType?: PromoBenefitType;
  maxRedemptions?: number; // 0 or undefined = unlimited
  minAmountUsd?: number; // numeric qualifying balance/deposit/spend requirement
  bonusAmountUsd?: number; // cash bonus payout amount when qualified
  boostedApyPercent?: number; // promotional APY %
  feeWaiverCount?: number; // number of waived wire/fee transactions
  durationDays?: number; // promotional term length in days
  eligibleAccountTypes?: string[]; // e.g. ['checking', 'savings']
  eligibleCountries?: string[]; // ISO-2 codes, empty/undefined = global
  singleUsePerUser?: boolean;
}

export interface PromoEnrollmentRecord {
  id: string;
  promoId: string;
  holidayId: Exclude<HolidayId, 'none'>;
  promoTitle: string;
  promoCode: string;
  headlineValue: string;
  headlineLabel?: string;
  userEmail: string;
  userName: string;
  referenceId: string;
  enrolledAt: string;
  status: PromoEnrollmentStatus;
  // Real-bank linkage & lifecycle tracking
  accountId?: string;
  accountLabel?: string;
  accountLast4?: string;
  accountType?: string;
  redemptionMethod?: 'code_entry' | 'email_link' | 'direct_enroll' | 'admin_grant';
  sourceCodeEntered?: string;
  benefitType?: PromoBenefitType;
  qualifyingTargetUsd?: number;
  qualifyingCurrentUsd?: number;
  qualifyingProgressPct?: number;
  bonusAmountUsd?: number;
  boostedApyPercent?: number;
  feeWaiversTotal?: number;
  feeWaiversUsed?: number;
  validThrough?: string;
  expiresAt?: string;
  termsAcceptedAt?: string;
  qualifiedAt?: string;
  rewardedAt?: string;
  rewardTxId?: string;
  revokedAt?: string;
  revokeReason?: string;
  lastCheckedAt?: string;
  auditLog?: PromoAuditEntry[];
}


export interface HolidayPreset {
  id: Exclude<HolidayId, 'none'>;
  name: string;
  shortTitle: string;
  ornamentLabel: string;
  seasonWindowLabel: string;
  tagline: string;
  badgeText: string;
  // Color tokens
  accentHex: string;
  secondaryHex: string;
  goldHex: string;
  // Tailwind light/dark classes for UI surfaces (zero pill clutter, zero border-l-4)
  surfaceClass: string;
  borderClass: string;
  accentTextClass: string;
  subTextClass: string;
  buttonClass: string;
  topAccentGradient: string;
  // Seasonal photographic banner & editorial email palette (shared across email, dashboard, promos & admin preview)
  bannerImageUrl: string;
  bannerAlt: string;
  bannerCaption: string;
  emailKickerLabel: string;
  emailCanvasBg: string;
  emailTintBg: string;
  emailTintBorder: string;
  emailAccentText: string;
  scrimGradientClass: string;
  particleStyle: 'snow' | 'sparkle' | 'hearts' | 'petals' | 'autumn' | 'stars';
  defaultWish: Omit<CelebrationWishContent, 'holidayId' | 'holidayName' | 'generatedAt' | 'source'>;
}

export const HOLIDAY_PRESETS: Record<Exclude<HolidayId, 'none'>, HolidayPreset> = {
  christmas: {
    id: 'christmas',
    name: 'Christmas & Festive Season',
    shortTitle: 'Merry Christmas',
    ornamentLabel: 'Santa Cap & Gift Box Crest',
    seasonWindowLabel: 'Dec 18 – Dec 26',
    tagline: 'Warmest holiday wishes from First Pacific Bank',
    badgeText: 'Season of Goodwill',
    accentHex: '#B91C1C',
    secondaryHex: '#047857',
    goldHex: '#D4AF37',
    surfaceClass:
      'bg-gradient-to-br from-white via-rose-50/60 to-emerald-50/50 dark:from-[#120d11] dark:via-[#0d1614] dark:to-[#0b0f19]',
    borderClass: 'border-rose-200/90 dark:border-emerald-500/30',
    accentTextClass: 'text-rose-700 dark:text-amber-300',
    subTextClass: 'text-slate-700 dark:text-slate-200',
    buttonClass:
      'bg-rose-700 hover:bg-rose-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white',
    topAccentGradient: 'from-rose-600 via-amber-400 to-emerald-600',
    bannerImageUrl: '/assets/seasonal/christmas.jpg',
    bannerAlt: 'First Pacific Bank grand marble atrium illuminated with a Christmas evergreen tree and warm gold lights',
    bannerCaption: 'Winter Atrium · Festive Season Edition',
    emailKickerLabel: 'Season’s Greetings · Private Client Letter',
    emailCanvasBg: '#f6f4f1',
    emailTintBg: '#fdf8f6',
    emailTintBorder: '#e8d7d2',
    emailAccentText: '#8f1d1d',
    scrimGradientClass: 'from-slate-950/88 via-slate-950/65 to-slate-950/25',
    particleStyle: 'snow',
    defaultWish: {
      emailSubject: 'Merry Christmas from First Pacific Bank — Warmest Season’s Greetings',
      emailHeadline: 'Wishing You Joy, Peace & Enduring Prosperity This Christmas',
      emailParagraphs: [
        'As festive lights brighten the season, everyone at First Pacific Bank extends our heartfelt wishes for a joyful Merry Christmas surrounded by the people who matter most.',
        'Thank you for entrusting us with your financial milestones throughout the year. May the holidays bring warmth to your home, clarity to your ambitions, and abundant good fortune into the coming year.',
        'Our private client desk and global settlement rails remain quietly at your service 24/7 throughout the holiday season.'
      ],
      smsMessage:
        'Merry Christmas from First Pacific Bank! May your home be filled with warmth, joy, and lasting prosperity this festive season. Warm wishes to you and your loved ones.',
      noticeTitle: 'Merry Christmas from First Pacific Bank',
      noticeMessage:
        'Wishing you warmth, joy, and enduring prosperity this Christmas season. All global transfer and concierge desks remain open 24/7 for your peace of mind.'
    }
  },
  new_year: {
    id: 'new_year',
    name: 'New Year Celebration',
    shortTitle: 'Happy New Year',
    ornamentLabel: 'Golden Starburst Crest',
    seasonWindowLabel: 'Dec 27 – Jan 4',
    tagline: 'New horizons & continued success',
    badgeText: 'New Year Edition',
    accentHex: '#B45309',
    secondaryHex: '#1D4ED8',
    goldHex: '#F59E0B',
    surfaceClass:
      'bg-gradient-to-br from-white via-amber-50/70 to-slate-50 dark:from-[#12100a] dark:via-[#0e1320] dark:to-[#0b0f19]',
    borderClass: 'border-amber-200/90 dark:border-amber-400/30',
    accentTextClass: 'text-amber-700 dark:text-amber-300',
    subTextClass: 'text-slate-700 dark:text-slate-200',
    buttonClass:
      'bg-slate-900 hover:bg-slate-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950',
    topAccentGradient: 'from-amber-400 via-yellow-300 to-sky-500',
    bannerImageUrl: '/assets/seasonal/new_year.jpg',
    bannerAlt: 'Golden New Year fireworks illuminating a metropolitan financial district skyline over calm harbor water',
    bannerCaption: 'Global Skyline · New Year Edition',
    emailKickerLabel: 'New Year Letter · Private Client Relations',
    emailCanvasBg: '#f5f4f0',
    emailTintBg: '#fcfaf2',
    emailTintBorder: '#e6dcc0',
    emailAccentText: '#8a4c09',
    scrimGradientClass: 'from-slate-950/90 via-slate-950/68 to-slate-950/30',
    particleStyle: 'sparkle',
    defaultWish: {
      emailSubject: 'Happy New Year from First Pacific Bank — Here is to a Remarkable Year Ahead',
      emailHeadline: 'Stepping Into the New Year With Confidence & Clarity',
      emailParagraphs: [
        'Happy New Year from all of us at First Pacific Bank! As a fresh chapter begins, we thank you sincerely for your partnership and trust.',
        'May the new year unlock bold opportunities, steady growth, and moments of celebration for you, your family, and your enterprise.',
        'Whenever your ambitions take you across borders, our global treasury and wealth teams are ready beside you.'
      ],
      smsMessage:
        'Happy New Year from First Pacific Bank! Wishing you a radiant year of health, clarity, and extraordinary milestones ahead.',
      noticeTitle: 'Happy New Year from First Pacific Bank',
      noticeMessage:
        'Cheers to a prosperous new year ahead. Thank you for banking with First Pacific Bank as we enter another year together.'
    }
  },
  valentines: {
    id: 'valentines',
    name: "Valentine's & Lover's Day",
    shortTitle: "Happy Lover's Day",
    ornamentLabel: 'Crimson Heart & Ribbon Seal',
    seasonWindowLabel: 'Feb 10 – Feb 16',
    tagline: 'Celebrating devotion, warmth & shared futures',
    badgeText: "Lover's Day Edition",
    accentHex: '#BE123C',
    secondaryHex: '#E11D48',
    goldHex: '#F43F5E',
    surfaceClass:
      'bg-gradient-to-br from-white via-rose-50/75 to-pink-50/50 dark:from-[#170b12] dark:via-[#140d18] dark:to-[#0b0f19]',
    borderClass: 'border-rose-200 dark:border-rose-500/30',
    accentTextClass: 'text-rose-700 dark:text-rose-300',
    subTextClass: 'text-slate-700 dark:text-slate-200',
    buttonClass:
      'bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-400 text-white',
    topAccentGradient: 'from-rose-500 via-pink-400 to-amber-300',
    bannerImageUrl: '/assets/seasonal/valentines.jpg',
    bannerAlt: 'Deep crimson and blush garden roses with warm brass candlelight on a walnut and marble concierge table',
    bannerCaption: 'Private Lounge · Valentine’s Edition',
    emailKickerLabel: 'Seasonal Note · Valentine’s & Lover’s Day',
    emailCanvasBg: '#f7f4f5',
    emailTintBg: '#fdf6f7',
    emailTintBorder: '#ebd6db',
    emailAccentText: '#961333',
    scrimGradientClass: 'from-slate-950/88 via-slate-950/64 to-slate-950/25',
    particleStyle: 'hearts',
    defaultWish: {
      emailSubject: "Happy Lover's Day from First Pacific Bank",
      emailHeadline: 'Celebrating Love, Partnership & Treasured Moments',
      emailParagraphs: [
        "Happy Valentine's & Lover's Day from First Pacific Bank. Today celebrates connection, generosity, and the futures we build with the people we cherish.",
        'Whether you are planning a special getaway, gifting someone dear, or building shared goals together, we are honored to support every step.',
        'Wishing you an unforgettable day filled with warmth, affection, and joy.'
      ],
      smsMessage:
        "Happy Lover's Day from First Pacific Bank! May today bring warmth, cherished moments, and joy to you and everyone you hold dear.",
      noticeTitle: "Happy Valentine's & Lover's Day",
      noticeMessage:
        'Celebrating love, generosity, and shared journeys. Warm wishes from First Pacific Bank to you and yours today.'
    }
  },
  easter: {
    id: 'easter',
    name: 'Easter & Spring Renewal',
    shortTitle: 'Happy Easter',
    ornamentLabel: 'Spring Botanical & Egg Crest',
    seasonWindowLabel: 'Easter Week (Spring)',
    tagline: 'Renewal, hope & brighter horizons',
    badgeText: 'Easter Celebration',
    accentHex: '#047857',
    secondaryHex: '#0D9488',
    goldHex: '#EAB308',
    surfaceClass:
      'bg-gradient-to-br from-white via-emerald-50/70 to-amber-50/40 dark:from-[#0b1512] dark:via-[#0d161b] dark:to-[#0b0f19]',
    borderClass: 'border-emerald-200 dark:border-emerald-400/30',
    accentTextClass: 'text-emerald-700 dark:text-emerald-300',
    subTextClass: 'text-slate-700 dark:text-slate-200',
    buttonClass:
      'bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950',
    topAccentGradient: 'from-emerald-500 via-teal-400 to-amber-300',
    bannerImageUrl: '/assets/seasonal/easter.jpg',
    bannerAlt: 'Sunlit classical marble courtyard terrace adorned with white spring lilies and cherry blossoms',
    bannerCaption: 'Spring Courtyard · Easter Renewal Edition',
    emailKickerLabel: 'Spring Letter · Easter Greetings',
    emailCanvasBg: '#f4f6f4',
    emailTintBg: '#f4faf7',
    emailTintBorder: '#cfe2d9',
    emailAccentText: '#065f46',
    scrimGradientClass: 'from-slate-950/86 via-slate-950/60 to-slate-950/20',
    particleStyle: 'petals',
    defaultWish: {
      emailSubject: 'Happy Easter from First Pacific Bank — Wishes of Peace & Renewal',
      emailHeadline: 'Warm Wishes for a Joyful & Restful Easter',
      emailParagraphs: [
        'Warmest Easter greetings from First Pacific Bank! As spring arrives, we celebrate renewal, hope, and gratitude with our valued clients.',
        'May your Easter gathering be peaceful and bright, bringing renewed energy to your family, community, and endeavors.',
        'Our digital banking and global wire services remain available seamlessly throughout the holiday weekend.'
      ],
      smsMessage:
        'Happy Easter from First Pacific Bank! Wishing you peace, renewal, and joyful time with loved ones this spring season.',
      noticeTitle: 'Happy Easter from First Pacific Bank',
      noticeMessage:
        'Wishing you hope, renewal, and a wonderful Easter celebration with family and friends.'
    }
  },
  womens_day: {
    id: 'womens_day',
    name: "International Women's Day",
    shortTitle: "Happy Women's Day",
    ornamentLabel: 'Violet & Gold Laurel Crest',
    seasonWindowLabel: 'Mar 7 – Mar 9',
    tagline: 'Honoring leadership, vision & achievement',
    badgeText: "Women's Day",
    accentHex: '#6D28D9',
    secondaryHex: '#A855F7',
    goldHex: '#F59E0B',
    surfaceClass:
      'bg-gradient-to-br from-white via-violet-50/70 to-amber-50/40 dark:from-[#130d1d] dark:via-[#121024] dark:to-[#0b0f19]',
    borderClass: 'border-violet-200 dark:border-violet-400/30',
    accentTextClass: 'text-violet-700 dark:text-violet-300',
    subTextClass: 'text-slate-700 dark:text-slate-200',
    buttonClass:
      'bg-violet-700 hover:bg-violet-800 dark:bg-violet-500 dark:hover:bg-violet-400 text-white',
    topAccentGradient: 'from-violet-500 via-fuchsia-400 to-amber-400',
    bannerImageUrl: '/assets/seasonal/womens_day.jpg',
    bannerAlt: 'Sunlit architectural gallery displaying golden mimosa blossoms and royal violet irises on travertine stone',
    bannerCaption: 'Heritage Gallery · International Women’s Day',
    emailKickerLabel: 'Honoring Excellence · Women’s Day Edition',
    emailCanvasBg: '#f5f4f7',
    emailTintBg: '#f8f5fc',
    emailTintBorder: '#ddd3ec',
    emailAccentText: '#5521b5',
    scrimGradientClass: 'from-slate-950/86 via-slate-950/62 to-slate-950/25',
    particleStyle: 'petals',
    defaultWish: {
      emailSubject: "Celebrating International Women's Day — First Pacific Bank",
      emailHeadline: 'Honoring Vision, Leadership & Extraordinary Impact',
      emailParagraphs: [
        "Happy International Women's Day from First Pacific Bank! Today we celebrate the founders, leaders, caregivers, and innovators shaping stronger communities worldwide.",
        'Thank you for being a valued part of the First Pacific Bank family. Here is to bold ambition, lasting equality, and continued success.'
      ],
      smsMessage:
        "Happy International Women's Day from First Pacific Bank! Celebrating vision, strength, and inspiration today and every day.",
      noticeTitle: "International Women's Day",
      noticeMessage:
        'Honoring leadership, resilience, and achievement across our global client community today.'
    }
  },
  independence: {
    id: 'independence',
    name: 'Independence Celebration',
    shortTitle: 'Happy Fourth of July',
    ornamentLabel: 'Heritage Star Ribbon Crest',
    seasonWindowLabel: 'Jul 1 – Jul 5',
    tagline: 'Celebrating heritage, enterprise & liberty',
    badgeText: 'Heritage Edition',
    accentHex: '#1D4ED8',
    secondaryHex: '#DC2626',
    goldHex: '#F59E0B',
    surfaceClass:
      'bg-gradient-to-br from-white via-blue-50/70 to-rose-50/40 dark:from-[#0b1222] dark:via-[#111524] dark:to-[#0b0f19]',
    borderClass: 'border-blue-200 dark:border-blue-400/30',
    accentTextClass: 'text-blue-700 dark:text-sky-300',
    subTextClass: 'text-slate-700 dark:text-slate-200',
    buttonClass:
      'bg-blue-700 hover:bg-blue-800 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950',
    topAccentGradient: 'from-blue-600 via-slate-200 to-rose-600',
    bannerImageUrl: '/assets/seasonal/independence.jpg',
    bannerAlt: 'Red, white, and blue fireworks rising over a historic neoclassical marble harbor pavilion at twilight',
    bannerCaption: 'Harbor Pavilion · Independence Day Edition',
    emailKickerLabel: 'Holiday Notice · Independence Celebration',
    emailCanvasBg: '#f3f5f8',
    emailTintBg: '#f4f7fc',
    emailTintBorder: '#cfdbec',
    emailAccentText: '#1e3a8a',
    scrimGradientClass: 'from-slate-950/88 via-slate-950/64 to-slate-950/25',
    particleStyle: 'stars',
    defaultWish: {
      emailSubject: 'Happy Independence Day from First Pacific Bank',
      emailHeadline: 'Warm Wishes for a Safe & Bright Holiday Celebration',
      emailParagraphs: [
        'Happy Fourth of July from First Pacific Bank! Wishing you a memorable celebration filled with community spirit, fireworks, and time with friends and family.',
        'While US clearing markets observe the holiday schedule, our digital vault and 24/7 customer desk remain accessible anytime.'
      ],
      smsMessage:
        'Happy Independence Day from First Pacific Bank! Wishing you a joyful, safe, and bright celebration today.',
      noticeTitle: 'Happy Independence Day',
      noticeMessage:
        'Warm holiday greetings from First Pacific Bank. Digital vaults and instant internal transfers remain available 24/7.'
    }
  },
  halloween: {
    id: 'halloween',
    name: 'Autumn & Halloween Night',
    shortTitle: 'Happy Halloween',
    ornamentLabel: 'Midnight Crescent Lantern Crest',
    seasonWindowLabel: 'Oct 28 – Nov 1',
    tagline: 'Crisp autumn nights & timeless hospitality',
    badgeText: 'Autumn Edition',
    accentHex: '#C2410C',
    secondaryHex: '#6D28D9',
    goldHex: '#F97316',
    surfaceClass:
      'bg-gradient-to-br from-white via-orange-50/60 to-violet-50/40 dark:from-[#170f0b] dark:via-[#140e1a] dark:to-[#0b0f19]',
    borderClass: 'border-orange-200 dark:border-orange-500/30',
    accentTextClass: 'text-orange-700 dark:text-orange-300',
    subTextClass: 'text-slate-700 dark:text-slate-200',
    buttonClass:
      'bg-orange-700 hover:bg-orange-800 dark:bg-orange-500 dark:hover:bg-orange-400 text-white dark:text-slate-950',
    topAccentGradient: 'from-orange-500 via-amber-400 to-violet-600',
    bannerImageUrl: '/assets/seasonal/halloween.jpg',
    bannerAlt: 'Warm brass carriage lanterns illuminating stone steps with autumn leaves and heirloom pumpkins at dusk',
    bannerCaption: 'Autumn Terrace · October Evening Edition',
    emailKickerLabel: 'Autumn Dispatch · Seasonal Security & Greetings',
    emailCanvasBg: '#f5f3f1',
    emailTintBg: '#fdf7f2',
    emailTintBorder: '#e8d7c8',
    emailAccentText: '#9a3412',
    scrimGradientClass: 'from-slate-950/88 via-slate-950/64 to-slate-950/25',
    particleStyle: 'autumn',
    defaultWish: {
      emailSubject: 'Festive Autumn & Halloween Greetings — First Pacific Bank',
      emailHeadline: 'Wishing You a Spirited & Safe Halloween Evening',
      emailParagraphs: [
        'Happy Halloween from First Pacific Bank! Enjoy the crisp autumn atmosphere, creative festivities, and sweet moments with family and neighbors.',
        'While ghosts may haunt the night, our real-time fraud protection quietly watches over your accounts around the clock.'
      ],
      smsMessage:
        'Happy Halloween from First Pacific Bank! Wishing you a fun, safe, and spirited autumn evening — protected 24/7 by our security team.',
      noticeTitle: 'Happy Halloween from First Pacific Bank',
      noticeMessage:
        'Enjoy a spirited autumn celebration! Your accounts remain protected by round-the-clock security monitoring.'
    }
  },
  thanksgiving: {
    id: 'thanksgiving',
    name: 'Thanksgiving & Gratitude',
    shortTitle: 'Happy Thanksgiving',
    ornamentLabel: 'Harvest Leaf & Gold Seal',
    seasonWindowLabel: 'Late November',
    tagline: 'Gratitude for your trust & enduring partnership',
    badgeText: 'Harvest Gratitude',
    accentHex: '#B45309',
    secondaryHex: '#9A3412',
    goldHex: '#D97706',
    surfaceClass:
      'bg-gradient-to-br from-white via-amber-50/75 to-orange-50/50 dark:from-[#161009] dark:via-[#19110d] dark:to-[#0b0f19]',
    borderClass: 'border-amber-200 dark:border-amber-500/30',
    accentTextClass: 'text-amber-800 dark:text-amber-300',
    subTextClass: 'text-slate-700 dark:text-slate-200',
    buttonClass:
      'bg-amber-700 hover:bg-amber-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950',
    topAccentGradient: 'from-amber-600 via-orange-500 to-yellow-400',
    bannerImageUrl: '/assets/seasonal/thanksgiving.jpg',
    bannerAlt: 'Warm golden-hour harvest table centerpiece with wheat stalks, ivory roses, and softly glowing brass candles',
    bannerCaption: 'Harvest Table · Gratitude Edition',
    emailKickerLabel: 'With Gratitude · Thanksgiving Letter',
    emailCanvasBg: '#f7f4ef',
    emailTintBg: '#fcf8f1',
    emailTintBorder: '#e6d8c0',
    emailAccentText: '#8c4308',
    scrimGradientClass: 'from-slate-950/88 via-slate-950/64 to-slate-950/25',
    particleStyle: 'autumn',
    defaultWish: {
      emailSubject: 'With Gratitude — Happy Thanksgiving from First Pacific Bank',
      emailHeadline: 'Thank You for Trusting Us With What Matters Most',
      emailParagraphs: [
        'Happy Thanksgiving from everyone at First Pacific Bank. This season of gratitude reminds us how fortunate we are to serve clients like you.',
        'May your table be full of laughter, warmth, and cherished memories with the people you love.'
      ],
      smsMessage:
        'Happy Thanksgiving from First Pacific Bank! We are deeply grateful for your trust. Wishing you warmth, abundance, and joyful gatherings.',
      noticeTitle: 'Happy Thanksgiving from First Pacific Bank',
      noticeMessage:
        'With sincere gratitude for your partnership. Wishing you a warm and abundant Thanksgiving holiday.'
    }
  }
};

export const ALL_HOLIDAY_OPTIONS: Array<{ id: CelebrationMode; label: string; windowLabel: string }> = [
  { id: 'auto', label: 'Automatic Calendar Mode', windowLabel: 'Live date detection' },
  { id: 'christmas', label: 'Christmas (Santa Cap & Gift)', windowLabel: 'Dec 18 – Dec 26' },
  { id: 'new_year', label: 'New Year Celebration', windowLabel: 'Dec 27 – Jan 4' },
  { id: 'valentines', label: "Valentine's / Lover's Day", windowLabel: 'Feb 10 – Feb 16' },
  { id: 'easter', label: 'Easter & Spring', windowLabel: 'Easter Week' },
  { id: 'womens_day', label: "International Women's Day", windowLabel: 'Mar 7 – Mar 9' },
  { id: 'independence', label: 'Independence Day', windowLabel: 'Jul 1 – Jul 5' },
  { id: 'halloween', label: 'Halloween & Autumn', windowLabel: 'Oct 28 – Nov 1' },
  { id: 'thanksgiving', label: 'Thanksgiving', windowLabel: 'Late November' },
  { id: 'none', label: 'Standard (No Holiday Overlay)', windowLabel: 'Off' }
];

// Anonymous Gregorian Easter Sunday calculation (Computus)
export function getEasterSundayDate(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3=March, 4=April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

// 4th Thursday of November
export function getThanksgivingDate(year: number): Date {
  const nov1 = new Date(year, 10, 1);
  const dayOfWeek = nov1.getDay(); // 4 = Thursday
  const offsetToFirstThursday = (4 - dayOfWeek + 7) % 7;
  const firstThursday = 1 + offsetToFirstThursday;
  return new Date(year, 10, firstThursday + 21);
}

export function detectHolidayForDate(date: Date = new Date()): HolidayId {
  const month = date.getMonth() + 1; // 1..12
  const day = date.getDate();
  const year = date.getFullYear();
  const startOfDay = new Date(year, month - 1, day).getTime();
  const ONE_DAY = 24 * 60 * 60 * 1000;

  // Christmas season (Dec 18 – Dec 26)
  if (month === 12 && day >= 18 && day <= 26) return 'christmas';
  // New Year window (Dec 27 – Jan 4)
  if ((month === 12 && day >= 27) || (month === 1 && day <= 4)) return 'new_year';
  // Lover's Day / Valentine's Day (Feb 10 – Feb 16)
  if (month === 2 && day >= 10 && day <= 16) return 'valentines';
  // International Women's Day (Mar 7 – Mar 9)
  if (month === 3 && day >= 7 && day <= 9) return 'womens_day';
  // Easter window (Good Friday through Easter Tuesday, plus 3 days leading in)
  const easter = getEasterSundayDate(year);
  const diffEasterDays = Math.round((startOfDay - easter.getTime()) / ONE_DAY);
  if (diffEasterDays >= -4 && diffEasterDays <= 2) return 'easter';
  // Independence Day (Jul 1 – Jul 5)
  if (month === 7 && day >= 1 && day <= 5) return 'independence';
  // Halloween (Oct 28 – Nov 1)
  if ((month === 10 && day >= 28) || (month === 11 && day === 1)) return 'halloween';
  // Thanksgiving window (2 days before through 2 days after)
  const thanks = getThanksgivingDate(year);
  const diffThanksDays = Math.round((startOfDay - thanks.getTime()) / ONE_DAY);
  if (diffThanksDays >= -2 && diffThanksDays <= 2) return 'thanksgiving';

  return 'none';
}

export function resolveCelebrationHolidayId(
  mode: CelebrationMode | undefined | null,
  date: Date = new Date()
): HolidayId {
  if (!mode || mode === 'auto') {
    return detectHolidayForDate(date);
  }
  return mode in HOLIDAY_PRESETS || mode === 'none' ? mode : detectHolidayForDate(date);
}

export function getCelebrationPreset(holidayId: HolidayId | undefined | null): HolidayPreset | null {
  if (!holidayId || holidayId === 'none') return null;
  return HOLIDAY_PRESETS[holidayId] || null;
}

export function buildCuratedWish(
  holidayId: HolidayId,
  recipientFirstName?: string
): CelebrationWishContent | null {
  return buildDailyCuratedWish(holidayId, new Date(), recipientFirstName);
}

export function getCalendarDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getSeasonalEditionInfo(
  holidayId: HolidayId,
  date: Date = new Date()
): { dateKey: string; dayIndex: number; dayNumber: number; seasonLabel: string } {
  const dateKey = getCalendarDateKey(date);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const startOfDay = new Date(year, month - 1, day).getTime();
  const ONE_DAY = 24 * 60 * 60 * 1000;

  let startMs = startOfDay;
  if (holidayId === 'christmas') {
    startMs = new Date(year, 11, 18).getTime();
  } else if (holidayId === 'new_year') {
    startMs = month === 1 ? new Date(year - 1, 11, 27).getTime() : new Date(year, 11, 27).getTime();
  } else if (holidayId === 'valentines') {
    startMs = new Date(year, 1, 10).getTime();
  } else if (holidayId === 'womens_day') {
    startMs = new Date(year, 2, 7).getTime();
  } else if (holidayId === 'easter') {
    startMs = getEasterSundayDate(year).getTime() - 4 * ONE_DAY;
  } else if (holidayId === 'independence') {
    startMs = new Date(year, 6, 1).getTime();
  } else if (holidayId === 'halloween') {
    startMs = new Date(year, 9, 28).getTime();
  } else if (holidayId === 'thanksgiving') {
    startMs = getThanksgivingDate(year).getTime() - 2 * ONE_DAY;
  }

  const diffDays = Math.max(0, Math.round((startOfDay - startMs) / ONE_DAY));
  const preset = getCelebrationPreset(holidayId);
  return {
    dateKey,
    dayIndex: diffDays,
    dayNumber: diffDays + 1,
    seasonLabel: preset?.seasonWindowLabel || '',
  };
}

type WishEditionTemplate = Omit<CelebrationWishContent, 'holidayId' | 'holidayName' | 'generatedAt' | 'source' | 'generatedForDate' | 'editionDay'>;

const DAILY_WISH_EDITIONS: Partial<Record<Exclude<HolidayId, 'none'>, WishEditionTemplate[]>> = {
  christmas: [
    {
      emailSubject: 'Season’s Greetings from First Pacific Bank — A Warm Start to the Holidays',
      emailHeadline: 'Wishing You Peace, Warmth & Gratitude This Season',
      emailParagraphs: [
        'As festive lights brighten neighborhoods and homes, everyone at First Pacific Bank wishes you a serene and joyful holiday season.',
        'We are deeply grateful for the trust you place in us every day—whether managing family savings, cross-border transfers, or long-term goals.',
        'Our client relations and digital settlement desks remain quietly available 24/7 whenever you need assistance throughout the holidays.'
      ],
      smsMessage:
        'Warm holiday greetings from First Pacific Bank! May the festive season bring peace, joy, and bright moments to you and your loved ones.',
      noticeTitle: 'Warm Christmas Wishes from First Pacific',
      noticeMessage:
        'Wishing you peace and joy as the festive season begins. Digital banking and client support remain available 24/7.'
    },
    {
      emailSubject: 'Merry Christmas Season — Celebrating Your Year of Milestones',
      emailHeadline: 'Reflecting on Trust, Partnership & Brighter Horizons',
      emailParagraphs: [
        'Every year brings decisions that shape a family’s future, and we are honored to stand beside you for each milestone along the way.',
        'This December, may your calendar make room for laughter, meaningful reunions, and well-earned rest with the people closest to you.',
        'If you are planning year-end gifts or holiday transfers, remember that our instant internal rails and seasonal offers are ready in your portal.'
      ],
      smsMessage:
        'Thank you for a remarkable year with First Pacific Bank. Wishing you warmth, rest, and joyful celebrations this Christmas week.',
      noticeTitle: 'Celebrating Your 2026 Milestones',
      noticeMessage:
        'Thank you for partnering with First Pacific Bank this year. Enjoy a calm, joyful Christmas week with family and friends.'
    },
    {
      emailSubject: 'Festive Cheer from First Pacific Bank — Thoughtful Banking for the Holidays',
      emailHeadline: 'Smooth Holiday Transfers & Warm Seasonal Cheer',
      emailParagraphs: [
        'From sending gifts across borders to planning cozy family gatherings, the holidays are all about staying connected with the people who matter most.',
        'Our security teams monitor every account around the clock so you can travel, shop, and celebrate with complete peace of mind.',
        'Wishing you a radiant Christmas season filled with kindness, comfort, and renewed energy.'
      ],
      smsMessage:
        'Happy holidays from First Pacific Bank! Shop, travel, and send gifts confidently with 24/7 account protection watching over your funds.',
      noticeTitle: 'Peace of Mind All Holiday Long',
      noticeMessage:
        'Celebrate and travel with confidence—our security desk monitors your accounts 24/7 throughout the Christmas season.'
    },
    {
      emailSubject: 'Christmas Week Reflections — With Appreciation from First Pacific Bank',
      emailHeadline: 'Gratitude for the Trust You Place in Us',
      emailParagraphs: [
        'In a fast-moving world, enduring trust is the gift we value most. Serving your household and ambitions continues to inspire our entire team.',
        'As Christmas Day approaches, we hope your home fills with favorite traditions, warm meals, and quiet moments of joy.',
        'Thank you for making First Pacific Bank part of your financial journey.'
      ],
      smsMessage:
        'With sincere gratitude this Christmas week, First Pacific Bank wishes you cherished traditions, good health, and happiness at home.',
      noticeTitle: 'With Gratitude This Christmas Week',
      noticeMessage:
        'Your trust is the gift we value most. Wishing you cherished traditions and warm company this Christmas.'
    },
    {
      emailSubject: 'Kindness & Generosity — Making This Season Meaningful',
      emailHeadline: 'Celebrating the Spirit of Giving Across Communities',
      emailParagraphs: [
        'The days just before Christmas remind us how small gestures of generosity brighten entire communities and bring families closer.',
        'Whether supporting loved ones abroad or planning charitable year-end gifts, First Pacific Bank is proud to make every transfer smooth and dependable.',
        'May the days ahead be filled with warmth, laughter, and heartfelt connection.'
      ],
      smsMessage:
        'Wishing you warmth and generosity from First Pacific Bank as Christmas draws near. Our instant transfer rails are here whenever you need them.',
      noticeTitle: 'Celebrating the Spirit of Giving',
      noticeMessage:
        'Making year-end gifts or family transfers smooth and secure as Christmas draws near.'
    },
    {
      emailSubject: 'Home for the Holidays — Warm Wishes from First Pacific Bank',
      emailHeadline: 'Safe Travels & Unforgettable Moments Together',
      emailParagraphs: [
        'For many families, these final days before Christmas mean airports, road trips, and joyful reunions around familiar tables.',
        'Wherever the season carries you, your First Pacific cards, digital vaults, and fraud alerts travel seamlessly right beside you.',
        'Wishing you safe journeys and a truly memorable homecoming.'
      ],
      smsMessage:
        'Safe holiday travels from First Pacific Bank! Your cards and accounts remain protected 24/7 wherever the season takes you.',
      noticeTitle: 'Safe Travels This Holiday Week',
      noticeMessage:
        'Wishing you smooth journeys and joyful reunions—your cards and accounts remain protected 24/7.'
    },
    {
      emailSubject: 'Warmest Christmas Eve Wishes — First Pacific Bank',
      emailHeadline: 'May Tonight Bring Calm, Wonder & Joy',
      emailParagraphs: [
        'As Christmas Eve settles in, we send our warmest wishes to your family—near or far—for an evening of calm, warmth, and cherished memories.',
        'Whether you are wrapping last-minute surprises or simply unwinding by the glow of festive lights, we hope every moment feels special.',
        'We remain here around the clock behind the scenes while you focus entirely on celebrating.'
      ],
      smsMessage:
        'Warmest Christmas Eve wishes from First Pacific Bank! May tonight bring calm, wonder, and treasured moments with those you love.',
      noticeTitle: 'Warmest Christmas Eve Wishes',
      noticeMessage:
        'Wishing you a peaceful and memorable Christmas Eve surrounded by the people who matter most.'
    },
    {
      emailSubject: 'Merry Christmas from First Pacific Bank',
      emailHeadline: 'Joy, Peace & Enduring Prosperity This Christmas',
      emailParagraphs: [
        'Merry Christmas from all of us at First Pacific Bank! Today we celebrate generosity, love, and the shared spirit that brings communities together.',
        'May the blessings of the season brighten your home today and carry steady prosperity into the year ahead.',
        'Warmest wishes to you and every member of your family.'
      ],
      smsMessage:
        'Merry Christmas from First Pacific Bank! Wishing you and your family abundant joy, peace, and lasting prosperity today.',
      noticeTitle: 'Merry Christmas from First Pacific Bank',
      noticeMessage:
        'Wishing you and your loved ones a joyful, peaceful Merry Christmas and bright days ahead.'
    },
    {
      emailSubject: 'Warm Post-Holiday Wishes — Looking Toward a Bright New Year',
      emailHeadline: 'Carrying Christmas Warmth Into the Days Ahead',
      emailParagraphs: [
        'We hope your Christmas was filled with laughter, restful moments, and meaningful time with the people you cherish most.',
        'As the final days of the year arrive, our digital vault and savings tools are ready to help you close out 2026 smoothly and step confidently into 2027.',
        'Thank you once again for being a valued First Pacific Bank client.'
      ],
      smsMessage:
        'Hope your Christmas was wonderful! First Pacific Bank wishes you a restful close to the year and a bright start to the New Year ahead.',
      noticeTitle: 'Warm Wishes for the Days Ahead',
      noticeMessage:
        'We hope you enjoyed a joyful Christmas. Our portal is ready whenever you wish to wrap up your year-end plans.'
    }
  ],
  new_year: [
    {
      emailSubject: 'Welcome to a Fresh Chapter — First Pacific Bank New Year Wishes',
      emailHeadline: 'Stepping Into the New Year With Confidence & Clarity',
      emailParagraphs: [
        'As a brand-new year begins, everyone at First Pacific Bank thanks you sincerely for your continued partnership.',
        'May the coming months bring bold opportunities, resilient health, and rewarding milestones for you and your family.',
        'Our advisors and digital tools are here whenever you are ready to turn new plans into reality.'
      ],
      smsMessage:
        'Happy New Year from First Pacific Bank! Wishing you a radiant year of health, clarity, and extraordinary milestones.',
      noticeTitle: 'Happy New Year from First Pacific',
      noticeMessage:
        'Wishing you clarity, growth, and remarkable milestones throughout the year ahead.'
    },
    {
      emailSubject: 'New Year Momentum — Setting the Pace for Prosperity',
      emailHeadline: 'Turning Ambition Into Steady Progress',
      emailParagraphs: [
        'Early January offers a rare stillness to reflect on what matters most and align your savings and investments for the year ahead.',
        'First Pacific Bank is committed to transparent rates, swift transfers, and steadfast protection on every dollar you entrust to us.',
        'Here is to a focused, joyful, and prosperous year ahead.'
      ],
      smsMessage:
        'Here is to a strong start! First Pacific Bank wishes you steady progress, peace of mind, and lasting success all year long.',
      noticeTitle: 'A Strong Start to the New Year',
      noticeMessage:
        'Here is to steady progress and fresh opportunities as the new year gets underway.'
    }
  ]
};

export function buildDailyCuratedWish(
  holidayId: HolidayId,
  date: Date = new Date(),
  recipientFirstName?: string
): CelebrationWishContent | null {
  const preset = getCelebrationPreset(holidayId);
  if (!preset) return null;
  const info = getSeasonalEditionInfo(holidayId, date);
  const editions = DAILY_WISH_EDITIONS[preset.id];
  const selectedTemplate =
    editions && editions.length > 0
      ? editions[info.dayIndex % editions.length]
      : preset.defaultWish;

  const greetingName = recipientFirstName ? `${recipientFirstName}` : 'Valued Client';
  return {
    holidayId: preset.id,
    holidayName: preset.name,
    emailSubject: selectedTemplate.emailSubject,
    emailHeadline: selectedTemplate.emailHeadline,
    emailParagraphs: recipientFirstName
      ? [`Dear ${greetingName},`, ...selectedTemplate.emailParagraphs]
      : [...selectedTemplate.emailParagraphs],
    smsMessage: recipientFirstName
      ? `Dear ${greetingName}, ${selectedTemplate.smsMessage}`
      : selectedTemplate.smsMessage,
    noticeTitle: selectedTemplate.noticeTitle,
    noticeMessage: selectedTemplate.noticeMessage,
    source: 'curated',
    generatedAt: new Date().toISOString(),
    generatedForDate: info.dateKey,
    editionDay: info.dayNumber,
  };
}

// Lightweight global store so FirstPacificLogo renders the active celebration cap/gift everywhere
let globalLogoHolidayId: HolidayId = detectHolidayForDate(new Date());
const logoListeners = new Set<(id: HolidayId) => void>();

export function getGlobalCelebrationLogoHoliday(): HolidayId {
  return globalLogoHolidayId;
}

export function setGlobalCelebrationLogoHoliday(id: HolidayId): void {
  if (globalLogoHolidayId === id) return;
  globalLogoHolidayId = id;
  logoListeners.forEach((fn) => {
    try {
      fn(id);
    } catch {}
  });
}

export function subscribeGlobalCelebrationLogo(fn: (id: HolidayId) => void): () => void {
  logoListeners.add(fn);
  return () => {
    logoListeners.delete(fn);
  };
}

export const PROMO_CATEGORY_LABELS: Record<SeasonalPromoCategory, string> = {
  savings: 'Savings APY',
  checking: 'Checking Bonus',
  cd: 'Term CD Special',
  wire_fx: 'Wire & FX Waiver',
  cashback: 'Card Cashback',
  referral: 'Client Referral',
  credit: 'Credit Offer',
};

export function getPromoCategoryLabel(category: SeasonalPromoCategory): string {
  return PROMO_CATEGORY_LABELS[category] || 'Seasonal Offer';
}

export const DEFAULT_SEASONAL_PROMOS: SeasonalPromo[] = [
  // CHRISTMAS (Active Dec 18 – Dec 26, offers valid through Dec 31, 2026)
  {
    id: 'xmas_hys_2026',
    holidayId: 'christmas',
    category: 'savings',
    headlineValue: '4.85% APY',
    headlineLabel: 'High-Yield Savings',
    title: 'Holiday Premier Savings Boost',
    subtitle:
      'Earn a promotional variable APY on new eligible deposits held in a First Pacific Premier Savings account through Q1 2027.',
    promoCode: 'FPBHOLIDAY26',
    minimumDeposit: '$5,000 minimum',
    validThrough: '2026-12-31',
    eligibility: 'Personal & Private Banking clients',
    termsSummary:
      'Annual Percentage Yield (APY) is accurate as of Dec 19, 2026. Promotional rate applies for 120 days from enrollment on new money balances up to $250,000. Standard tiered APY applies thereafter. Variable rate subject to change without notice.',
    highlights: [
      'No monthly maintenance fee with qualifying balance',
      'FDIC insured up to $250,000 per depositor, per ownership category',
      'Instant penalty-free liquidity back to linked checking',
    ],
    ctaLabel: 'Enroll in Offer',
    isFeatured: true,
    active: true,
  },
  {
    id: 'xmas_chk_bonus_2026',
    holidayId: 'christmas',
    category: 'checking',
    headlineValue: '$500',
    headlineLabel: 'Relationship Bonus',
    title: 'Season of Giving Checking Bonus',
    subtitle:
      'Receive a $500 cash bonus when you set up qualifying direct deposits totaling $5,000 within 90 days of enrollment.',
    promoCode: 'GIVE500FPB',
    minimumDeposit: '$5,000 direct deposit',
    validThrough: '2026-12-31',
    eligibility: 'Active checking clients enrolling in direct deposit',
    termsSummary:
      'Bonus posts within 30 calendar days after qualifying direct deposits settle. Account must remain open and in good standing for 180 days. Bonus interest/cash may be reported on IRS Form 1099-INT.',
    highlights: [
      'One-time $500 credit directly to primary checking',
      'Includes unlimited domestic ACH & mobile check deposits',
      'Early paycheck access up to two days sooner',
    ],
    ctaLabel: 'Claim Bonus Offer',
    isFeatured: false,
    active: true,
  },
  {
    id: 'xmas_wire_waiver_2026',
    holidayId: 'christmas',
    category: 'wire_fx',
    headlineValue: '0% Fee',
    headlineLabel: 'Wire & FX Waiver',
    title: 'Holiday Global Wire Fee Waiver',
    subtitle:
      'Send up to three international or domestic outgoing wires with waived origination fees for year-end family gifts and settlements.',
    promoCode: 'NOWIRE2026',
    minimumDeposit: 'No minimum balance',
    validThrough: '2026-12-31',
    eligibility: 'Verified USD & multi-currency clients',
    termsSummary:
      'Covers up to three outgoing wire origination fees (up to $45 value each) initiated online by Dec 31, 2026. Intermediary or correspondent bank charges and standard FX market spreads may still apply.',
    highlights: [
      'Waives up to $135 in standard wire origination fees',
      'Applies to SWIFT international & Fedwire domestic transfers',
      'Real-time transfer tracking with encrypted receipt confirmation',
    ],
    ctaLabel: 'Activate Waiver',
    isFeatured: false,
    active: true,
  },

  // NEW YEAR (Dec 27 – Jan 4)
  {
    id: 'ny_cd_special_2027',
    holidayId: 'new_year',
    category: 'cd',
    headlineValue: '5.05% APY',
    headlineLabel: '9-Month CD Special',
    title: 'New Year Fixed-Rate Certificate',
    subtitle:
      'Lock in a guaranteed fixed yield for 9 months to anchor your 2027 cash reserves against rate shifts.',
    promoCode: 'NYCD505',
    minimumDeposit: '$2,500 minimum',
    validThrough: '2027-01-31',
    eligibility: 'All personal & business deposit holders',
    termsSummary:
      'Fixed APY assumes principal and interest remain on deposit until maturity. Penalty applies for early withdrawal. Automatically renews into a standard 9-month CD at maturity unless directed otherwise during the 10-day grace period.',
    highlights: [
      'Guaranteed fixed yield unaffected by market rate cuts',
      'Interest compounds daily and credits monthly',
      'Full principal FDIC insurance up to applicable limits',
    ],
    ctaLabel: 'Lock Rate',
    isFeatured: true,
    active: true,
  },
  {
    id: 'ny_savings_bonus_2027',
    holidayId: 'new_year',
    category: 'savings',
    headlineValue: '$350',
    headlineLabel: 'Goal Savings Bonus',
    title: 'Fresh Start Savings Milestone',
    subtitle:
      'Build $25,000 in new savings balances by March 31, 2027 and receive a $350 New Year milestone credit.',
    promoCode: 'START2027',
    minimumDeposit: '$25,000 new funds',
    validThrough: '2027-01-31',
    eligibility: 'Existing and new First Pacific Savings clients',
    termsSummary:
      'New funds must come from an external financial institution and remain deposited for 90 consecutive days after the funding window closes. Bonus reported as interest income on Form 1099-INT.',
    highlights: [
      'Automatic milestone tracking inside your dashboard',
      'Stacks with standard tiered savings interest',
      'Zero transfer fees on external ACH funding',
    ],
    ctaLabel: 'Enroll in Goal',
    isFeatured: false,
    active: true,
  },

  // VALENTINE'S DAY (Feb 10 – Feb 16)
  {
    id: 'val_dining_cashback_2027',
    holidayId: 'valentines',
    category: 'cashback',
    headlineValue: '4% Back',
    headlineLabel: 'Dining & Travel',
    title: "Valentine's Dining & Getaway Rewards",
    subtitle:
      'Earn 4% statement cashback on eligible restaurants, boutique hotels, and flights purchased on your First Pacific card.',
    promoCode: 'LOVE4BACK',
    minimumDeposit: 'Up to $1,500 spend',
    validThrough: '2027-02-28',
    eligibility: 'First Pacific Debit & Credit cardholders',
    termsSummary:
      'Promotional 4% cashback applies to up to $1,500 in combined eligible merchant category purchases between Feb 10 and Feb 28, 2027. Maximum promotional reward $60. Credits post within two billing cycles.',
    highlights: [
      'Covers fine dining, airlines, hotels, and rideshare',
      'No foreign transaction fees abroad',
      'Automatic statement credit—no points conversion required',
    ],
    ctaLabel: 'Activate Rewards',
    isFeatured: true,
    active: true,
  },
  {
    id: 'val_joint_bonus_2027',
    holidayId: 'valentines',
    category: 'referral',
    headlineValue: '$250',
    headlineLabel: 'Joint & Referral',
    title: 'Shared Horizon Referral Bonus',
    subtitle:
      'Invite a partner or family member to First Pacific Bank and each receive $125 after their first qualifying deposit.',
    promoCode: 'SHAREFPB27',
    minimumDeposit: '$1,000 opening deposit',
    validThrough: '2027-02-28',
    eligibility: 'Primary account holders in good standing',
    termsSummary:
      'Both accounts must remain open for 90 days. Referral bonus caps at $500 per calendar year per primary member. Standard tax reporting applies.',
    highlights: [
      '$125 for you and $125 for your invited client',
      'Instant private invite link after enrollment',
      'Zero maintenance fee on linked joint savings',
    ],
    ctaLabel: 'Enroll to Refer',
    isFeatured: false,
    active: true,
  },

  // EASTER & SPRING
  {
    id: 'easter_cd_spring_2027',
    holidayId: 'easter',
    category: 'cd',
    headlineValue: '4.90% APY',
    headlineLabel: '12-Month Spring CD',
    title: 'Spring Renewal Certificate Special',
    subtitle:
      'Lock in a dependable 12-month yield designed for home projects, tuition reserves, and seasonal cash planning.',
    promoCode: 'SPRING490',
    minimumDeposit: '$1,000 minimum',
    validThrough: '2027-04-30',
    eligibility: 'Personal & Trust deposit accounts',
    termsSummary:
      'APY accurate as of offer launch. Early withdrawal penalties equal 90 days of simple interest. Renews automatically unless adjusted during the maturity grace period.',
    highlights: [
      'Accessible $1,000 entry deposit requirement',
      'Guaranteed return over a full 12-month horizon',
      'FDIC insured protection for principal & accrued interest',
    ],
    ctaLabel: 'Lock Spring Rate',
    isFeatured: true,
    active: true,
  },
  {
    id: 'easter_hys_2027',
    holidayId: 'easter',
    category: 'savings',
    headlineValue: '4.65% APY',
    headlineLabel: 'Spring Savings',
    title: 'Tax-Refund Savings Accelerator',
    subtitle:
      'Direct-deposit your federal or state tax refund into savings and unlock a promotional variable APY boost for 90 days.',
    promoCode: 'REFUND465',
    minimumDeposit: '$1,500 refund deposit',
    validThrough: '2027-04-30',
    eligibility: 'U.S. individual savings clients',
    termsSummary:
      'Promotional APY applies to balances up to $100,000 for 90 days following qualifying IRS or state treasury ACH credit. Variable rate may change after promotional term.',
    highlights: [
      'Seamless direct deposit routing number setup',
      'No minimum monthly balance penalty',
      'Real-time push confirmation upon refund arrival',
    ],
    ctaLabel: 'Activate Boost',
    isFeatured: false,
    active: true,
  },

  // WOMEN'S DAY
  {
    id: 'womens_biz_2027',
    holidayId: 'womens_day',
    category: 'checking',
    headlineValue: '$400',
    headlineLabel: 'Business Checking',
    title: 'Founders & Leaders Checking Bonus',
    subtitle:
      'Supporting women-led enterprises and independent founders with a $400 bonus and 6 months of waived wire fees.',
    promoCode: 'LEADERS400',
    minimumDeposit: '$5,000 balance',
    validThrough: '2027-03-31',
    eligibility: 'Small business & sole proprietor accounts',
    termsSummary:
      'Maintain at least $5,000 in qualifying balances for 60 days and complete 5 outbound payments to earn the $400 credit. Valid for one bonus per business EIN.',
    highlights: [
      'Up to 2 free domestic wires monthly for 6 months',
      'Dedicated treasury relationship specialist',
      'Seamless QuickBooks & ACH payroll integrations',
    ],
    ctaLabel: 'Enroll Business',
    isFeatured: true,
    active: true,
  },
  {
    id: 'womens_savings_2027',
    holidayId: 'womens_day',
    category: 'savings',
    headlineValue: '4.75% APY',
    headlineLabel: 'Wealth Reserve',
    title: 'Independent Wealth Savings Rate',
    subtitle:
      'Grow emergency or investment reserves with an elevated variable APY and zero monthly account fees.',
    promoCode: 'IMPACT475',
    minimumDeposit: '$2,500 minimum',
    validThrough: '2027-03-31',
    eligibility: 'Personal & executive savings clients',
    termsSummary:
      'Promotional APY applies for 120 days on new qualifying balances up to $200,000. Rate is variable and subject to periodic adjustment.',
    highlights: [
      'Zero lock-up period or early withdrawal fees',
      'Automated recurring savings rules',
      'Member FDIC insured deposits',
    ],
    ctaLabel: 'Enroll in Offer',
    isFeatured: false,
    active: true,
  },

  // INDEPENDENCE DAY
  {
    id: 'indep_travel_2027',
    holidayId: 'independence',
    category: 'cashback',
    headlineValue: '3.5% Back',
    headlineLabel: 'Summer Travel',
    title: 'Heritage Summer Travel & Fuel Rewards',
    subtitle:
      'Earn 3.5% cashback on U.S. airlines, hotels, rail, and fuel purchases throughout July.',
    promoCode: 'LIBERTY35',
    minimumDeposit: 'Up to $2,000 spend',
    validThrough: '2027-07-31',
    eligibility: 'Active First Pacific cardholders',
    termsSummary:
      'Applies to eligible travel and fuel transactions settling between July 1 and July 31, 2027. Maximum promotional reward $70 credited directly to your statement.',
    highlights: [
      'Includes airfare, lodging, car rentals, and fuel',
      'Zero foreign transaction fees worldwide',
      'Built-in 24/7 travel fraud monitoring',
    ],
    ctaLabel: 'Activate Travel Offer',
    isFeatured: true,
    active: true,
  },
  {
    id: 'indep_cd_2027',
    holidayId: 'independence',
    category: 'cd',
    headlineValue: '4.95% APY',
    headlineLabel: '7-Month CD',
    title: 'Independence 7-Month Fixed CD',
    subtitle:
      'Capture a competitive mid-year fixed yield timed to mature ahead of early 2028 tax planning.',
    promoCode: 'JULYCD495',
    minimumDeposit: '$5,000 minimum',
    validThrough: '2027-07-31',
    eligibility: 'Personal & business accounts',
    termsSummary:
      'Fixed yield guaranteed through full 7-month term. Early withdrawal penalty equals 90 days of accrued interest.',
    highlights: [
      'Fixed rate protected for the full 7 months',
      'Daily compounding interest schedule',
      'FDIC insured up to $250,000 per depositor',
    ],
    ctaLabel: 'Lock Rate',
    isFeatured: false,
    active: true,
  },

  // HALLOWEEN / AUTUMN
  {
    id: 'hall_fraud_bonus_2027',
    holidayId: 'halloween',
    category: 'cashback',
    headlineValue: '3% Back',
    headlineLabel: 'Tap-to-Pay Rewards',
    title: 'Autumn Tap-to-Pay Contactless Offer',
    subtitle:
      'Earn 3% cashback on tokenized mobile wallet purchases (Apple Pay & Google Pay) with enhanced zero-liability security.',
    promoCode: 'AUTUMN3PAY',
    minimumDeposit: 'Up to $1,000 spend',
    validThrough: '2027-11-15',
    eligibility: 'Virtual & physical debit/credit cardholders',
    termsSummary:
      'Reward applies to contactless mobile wallet transactions only. Maximum $30 promotional credit per account. Standard zero-liability fraud protection included.',
    highlights: [
      'Encrypted single-use tokens protect your real card number',
      'Instant transaction alert notifications',
      'Automatic statement credit with no expiration',
    ],
    ctaLabel: 'Activate Offer',
    isFeatured: true,
    active: true,
  },
  {
    id: 'hall_savings_2027',
    holidayId: 'halloween',
    category: 'savings',
    headlineValue: '4.60% APY',
    headlineLabel: 'Autumn Savings',
    title: 'Year-End Reserve Savings Boost',
    subtitle:
      'Prepare early for year-end obligations and holiday travel with a promotional variable APY on savings.',
    promoCode: 'RESERVE460',
    minimumDeposit: '$3,000 minimum',
    validThrough: '2027-11-15',
    eligibility: 'Personal & Premier accounts',
    termsSummary:
      'Promotional APY applies for 90 days from enrollment on new funds up to $150,000. Rate is variable.',
    highlights: [
      'Penalty-free withdrawals whenever needed',
      'No monthly maintenance fees',
      'FDIC insured protection',
    ],
    ctaLabel: 'Enroll in Offer',
    isFeatured: false,
    active: true,
  },

  // THANKSGIVING / GRATITUDE
  {
    id: 'thanks_bonus_2027',
    holidayId: 'thanksgiving',
    category: 'checking',
    headlineValue: '$450',
    headlineLabel: 'Gratitude Bonus',
    title: 'Client Gratitude Relationship Bonus',
    subtitle:
      'In appreciation of your partnership, earn $450 when consolidating $15,000 in qualifying balances across checking and savings.',
    promoCode: 'THANKS450',
    minimumDeposit: '$15,000 new funds',
    validThrough: '2027-12-10',
    eligibility: 'Personal & Private Banking clients',
    termsSummary:
      'New funds must settle within 45 days and remain for 90 consecutive days. Bonus posts within 30 days after qualification and may be reported on IRS Form 1099-INT.',
    highlights: [
      'Combines checking, savings, and CD balances toward tier',
      'Unlocks fee-free domestic outgoing wires',
      'Priority access to private client concierge desk',
    ],
    ctaLabel: 'Claim Gratitude Bonus',
    isFeatured: true,
    active: true,
  },
  {
    id: 'thanks_wire_2027',
    holidayId: 'thanksgiving',
    category: 'wire_fx',
    headlineValue: '0% Fee',
    headlineLabel: 'Family Transfers',
    title: 'Gratitude International Wire Waiver',
    subtitle:
      'Enjoy two fee-waived cross-border wire transfers to support loved ones around the world during the holiday season.',
    promoCode: 'GIFTWIRE27',
    minimumDeposit: 'No minimum',
    validThrough: '2027-12-10',
    eligibility: 'Verified USD & multi-currency clients',
    termsSummary:
      'Waives origination fees on up to two qualifying international wires (up to $90 combined value). Third-party intermediary fees and standard FX spreads may apply.',
    highlights: [
      'Supports 30+ global currencies seamlessly',
      'Transparent upfront exchange rate preview',
      'Real-time SWIFT tracking in your ledger',
    ],
    ctaLabel: 'Activate Waiver',
    isFeatured: false,
    active: true,
  },
];

export function getDefaultPromosForHoliday(holidayId: HolidayId): SeasonalPromo[] {
  if (!holidayId || holidayId === 'none') return [];
  return DEFAULT_SEASONAL_PROMOS.filter((p) => p.holidayId === holidayId).map((p) => ({ ...p }));
}

export function getDefaultAllSeasonalPromos(): SeasonalPromo[] {
  return DEFAULT_SEASONAL_PROMOS.map((p) => ({ ...p }));
}

export function getFeaturedPromoForHoliday(
  promos: SeasonalPromo[],
  holidayId: HolidayId
): SeasonalPromo | null {
  if (!holidayId || holidayId === 'none') return null;
  const activeForHoliday = promos.filter((p) => p.holidayId === holidayId && p.active);
  if (activeForHoliday.length === 0) return null;
  return activeForHoliday.find((p) => p.isFeatured) || activeForHoliday[0];
}

export function formatPromoExpiry(dateStr?: string): string {
  if (!dateStr) return 'Limited time';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function getSeasonalBannerUrl(holidayId: HolidayId | undefined | null): string | null {
  if (!holidayId || holidayId === 'none') return null;
  return HOLIDAY_PRESETS[holidayId]?.bannerImageUrl || null;
}

export function normalizeOfferCode(raw?: string | null): string {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');
}

export function generateRealisticOfferCode(holidayId?: string, prefix = 'FPB'): string {
  const seasonMap: Record<string, string> = {
    christmas: 'HOL',
    new_year: 'NY',
    valentines: 'VAL',
    easter: 'SPR',
    womens_day: 'LDR',
    independence: 'JUL',
    halloween: 'AUT',
    thanksgiving: 'THX',
  };
  const mid = (holidayId && seasonMap[holidayId]) || 'PRM';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}-${mid}-${suffix}`;
}

export function inferPromoMetadata(promo: SeasonalPromo): Required<Pick<
  SeasonalPromo,
  | 'benefitType'
  | 'minAmountUsd'
  | 'bonusAmountUsd'
  | 'boostedApyPercent'
  | 'feeWaiverCount'
  | 'durationDays'
  | 'eligibleAccountTypes'
  | 'singleUsePerUser'
>> & { maxRedemptions: number; validFrom: string; eligibleCountries: string[] } {
  const text = `${promo.headlineValue} ${promo.minimumDeposit} ${promo.title} ${promo.termsSummary}`.toLowerCase();

  let benefitType: PromoBenefitType = promo.benefitType || 'cash_bonus';
  if (!promo.benefitType) {
    if (promo.category === 'savings') benefitType = 'apy_boost';
    else if (promo.category === 'cd') benefitType = 'fixed_cd';
    else if (promo.category === 'wire_fx') benefitType = 'fee_waiver';
    else if (promo.category === 'cashback') benefitType = 'cashback';
    else if (promo.category === 'referral') benefitType = 'referral';
    else benefitType = 'cash_bonus';
  }

  let minAmountUsd = typeof promo.minAmountUsd === 'number' && Number.isFinite(promo.minAmountUsd)
    ? promo.minAmountUsd
    : 0;
  if (minAmountUsd <= 0) {
    const minMatch = promo.minimumDeposit.match(/\$([\d,]+(?:\.\d{1,2})?)/);
    if (minMatch) {
      minAmountUsd = Number(minMatch[1].replace(/,/g, '')) || 0;
    }
  }

  let bonusAmountUsd = typeof promo.bonusAmountUsd === 'number' && Number.isFinite(promo.bonusAmountUsd)
    ? promo.bonusAmountUsd
    : 0;
  if (bonusAmountUsd <= 0 && (benefitType === 'cash_bonus' || benefitType === 'referral')) {
    const bonusMatch = promo.headlineValue.match(/\$([\d,]+(?:\.\d{1,2})?)/);
    if (bonusMatch) {
      bonusAmountUsd = Number(bonusMatch[1].replace(/,/g, '')) || 0;
    }
  }

  let boostedApyPercent = typeof promo.boostedApyPercent === 'number' && Number.isFinite(promo.boostedApyPercent)
    ? promo.boostedApyPercent
    : 0;
  if (boostedApyPercent <= 0 && (benefitType === 'apy_boost' || benefitType === 'fixed_cd')) {
    const apyMatch = promo.headlineValue.match(/([\d.]+)\s*%/);
    if (apyMatch) {
      boostedApyPercent = Number(apyMatch[1]) || 0;
    }
  }

  let feeWaiverCount = typeof promo.feeWaiverCount === 'number' && Number.isFinite(promo.feeWaiverCount)
    ? promo.feeWaiverCount
    : 0;
  if (feeWaiverCount <= 0 && benefitType === 'fee_waiver') {
    if (text.includes('three') || text.includes('3 ')) feeWaiverCount = 3;
    else if (text.includes('two') || text.includes('2 ')) feeWaiverCount = 2;
    else feeWaiverCount = 1;
  }

  let durationDays = typeof promo.durationDays === 'number' && Number.isFinite(promo.durationDays)
    ? promo.durationDays
    : 0;
  if (durationDays <= 0) {
    const daysMatch = text.match(/(\d+)\s*(?:calendar\s*)?days?/);
    const monthsMatch = text.match(/(\d+)\s*[- ]month/);
    if (daysMatch) durationDays = Math.min(730, Math.max(7, Number(daysMatch[1])));
    else if (monthsMatch) durationDays = Math.min(730, Math.max(30, Number(monthsMatch[1]) * 30));
    else durationDays = benefitType === 'fee_waiver' ? 60 : 90;
  }

  let eligibleAccountTypes = Array.isArray(promo.eligibleAccountTypes) && promo.eligibleAccountTypes.length > 0
    ? promo.eligibleAccountTypes.map((t) => String(t).toLowerCase())
    : [];
  if (eligibleAccountTypes.length === 0) {
    if (promo.category === 'savings') eligibleAccountTypes = ['savings', 'checking'];
    else if (promo.category === 'cd') eligibleAccountTypes = ['savings', 'cd', 'checking'];
    else if (promo.category === 'checking') eligibleAccountTypes = ['checking', 'business'];
    else if (promo.category === 'wire_fx') eligibleAccountTypes = ['checking', 'savings', 'business'];
    else if (promo.category === 'cashback' || promo.category === 'credit') eligibleAccountTypes = ['checking', 'credit', 'card'];
    else eligibleAccountTypes = ['checking', 'savings', 'business'];
  }

  return {
    benefitType,
    minAmountUsd,
    bonusAmountUsd,
    boostedApyPercent,
    feeWaiverCount,
    durationDays,
    eligibleAccountTypes,
    singleUsePerUser: promo.singleUsePerUser !== undefined ? Boolean(promo.singleUsePerUser) : true,
    maxRedemptions: typeof promo.maxRedemptions === 'number' && promo.maxRedemptions > 0 ? promo.maxRedemptions : 0,
    validFrom: promo.validFrom || '',
    eligibleCountries: Array.isArray(promo.eligibleCountries)
      ? promo.eligibleCountries.map((c) => c.trim().toUpperCase()).filter(Boolean)
      : [],
  };
}

export interface PromoEligibilityCheckItem {
  key: 'active' | 'window' | 'capacity' | 'country' | 'duplicate' | 'account';
  label: string;
  passed: boolean;
  detail: string;
}

export interface PromoEligibilityResult {
  eligible: boolean;
  reason?: string;
  checks: PromoEligibilityCheckItem[];
  spotsRemaining: number | null;
}

export function evaluatePromoEligibility(
  promo: SeasonalPromo,
  opts: {
    now?: Date;
    countryCode?: string;
    alreadyEnrolled?: boolean;
    accountType?: string;
    enrollmentCount?: number;
  } = {}
): PromoEligibilityResult {
  const now = opts.now || new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const meta = inferPromoMetadata(promo);
  const currentCount = typeof opts.enrollmentCount === 'number' ? opts.enrollmentCount : (promo.enrollmentCount || 0);
  const checks: PromoEligibilityCheckItem[] = [];

  const isActive = Boolean(promo.active);
  checks.push({
    key: 'active',
    label: 'Offer Status',
    passed: isActive,
    detail: isActive ? 'Active & accepting enrollments' : 'Paused or withdrawn by bank',
  });

  let windowPassed = true;
  let windowDetail = `Valid through ${formatPromoExpiry(promo.validThrough)}`;
  if (meta.validFrom && todayStr < meta.validFrom) {
    windowPassed = false;
    windowDetail = `Starts ${formatPromoExpiry(meta.validFrom)}`;
  } else if (promo.validThrough && todayStr > promo.validThrough) {
    windowPassed = false;
    windowDetail = `Expired ${formatPromoExpiry(promo.validThrough)}`;
  }
  checks.push({
    key: 'window',
    label: 'Offer Window',
    passed: windowPassed,
    detail: windowDetail,
  });

  const spotsRemaining = meta.maxRedemptions > 0 ? Math.max(0, meta.maxRedemptions - currentCount) : null;
  const capacityPassed = spotsRemaining === null || spotsRemaining > 0;
  checks.push({
    key: 'capacity',
    label: 'Availability',
    passed: capacityPassed,
    detail:
      spotsRemaining === null
        ? 'Open enrollment pool'
        : capacityPassed
        ? `${spotsRemaining} of ${meta.maxRedemptions} spots remaining`
        : 'Redemption limit reached',
  });

  const userCountry = (opts.countryCode || '').trim().toUpperCase();
  const countryPassed =
    meta.eligibleCountries.length === 0 ||
    !userCountry ||
    meta.eligibleCountries.includes(userCountry);
  checks.push({
    key: 'country',
    label: 'Region',
    passed: countryPassed,
    detail:
      meta.eligibleCountries.length === 0
        ? 'Available globally'
        : countryPassed
        ? `Eligible in ${userCountry}`
        : `Restricted to ${meta.eligibleCountries.join(', ')}`,
  });

  const duplicatePassed = !(meta.singleUsePerUser && opts.alreadyEnrolled);
  checks.push({
    key: 'duplicate',
    label: 'Account Limit',
    passed: duplicatePassed,
    detail: duplicatePassed ? 'Not yet redeemed on your profile' : 'Already redeemed on your profile',
  });

  if (opts.accountType) {
    const normType = opts.accountType.trim().toLowerCase();
    const accountPassed = meta.eligibleAccountTypes.some(
      (t) => normType.includes(t) || t.includes(normType)
    );
    checks.push({
      key: 'account',
      label: 'Account Match',
      passed: accountPassed,
      detail: accountPassed
        ? `Eligible for ${opts.accountType} account`
        : `Requires ${meta.eligibleAccountTypes.join(', ')} account`,
    });
  }

  const firstFail = checks.find((c) => !c.passed);
  return {
    eligible: !firstFail,
    reason: firstFail?.detail,
    checks,
    spotsRemaining,
  };
}

export function formatBenefitSummary(promo: SeasonalPromo): string {
  const meta = inferPromoMetadata(promo);
  if (meta.benefitType === 'fee_waiver' && meta.feeWaiverCount > 0) {
    return `${meta.feeWaiverCount} waived ${meta.feeWaiverCount === 1 ? 'wire fee' : 'wire fees'} (${meta.durationDays} days)`;
  }
  if ((meta.benefitType === 'apy_boost' || meta.benefitType === 'fixed_cd') && meta.boostedApyPercent > 0) {
    return `${meta.boostedApyPercent.toFixed(2)}% APY for ${meta.durationDays} days`;
  }
  if ((meta.benefitType === 'cash_bonus' || meta.benefitType === 'referral') && meta.bonusAmountUsd > 0) {
    return `$${meta.bonusAmountUsd.toLocaleString('en-US')} bonus credit`;
  }
  return promo.headlineValue;
}



