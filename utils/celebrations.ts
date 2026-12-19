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
  const preset = getCelebrationPreset(holidayId);
  if (!preset) return null;
  const greetingName = recipientFirstName ? `${recipientFirstName}` : 'Valued Client';
  return {
    holidayId: preset.id,
    holidayName: preset.name,
    emailSubject: preset.defaultWish.emailSubject,
    emailHeadline: preset.defaultWish.emailHeadline,
    emailParagraphs: [
      `Dear ${greetingName},`,
      ...preset.defaultWish.emailParagraphs
    ],
    smsMessage: recipientFirstName
      ? `Dear ${greetingName}, ${preset.defaultWish.smsMessage}`
      : preset.defaultWish.smsMessage,
    noticeTitle: preset.defaultWish.noticeTitle,
    noticeMessage: preset.defaultWish.noticeMessage,
    source: 'curated',
    generatedAt: new Date().toISOString()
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
