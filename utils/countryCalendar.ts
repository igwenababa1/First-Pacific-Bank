import type { HolidayId, CelebrationWishContent } from './celebrations';

export type Hemisphere = 'north' | 'south' | 'tropical';

export type CountryHolidayCategory = 'national' | 'cultural' | 'religious' | 'seasonal' | 'civic';

export interface CountryHolidaySpec {
  id: string;
  name: string;
  localName?: string;
  shortTitle: string;
  category: CountryHolidayCategory;
  /** Which core bank promo/logo preset this aligns with */
  mapsToHolidayId: Exclude<HolidayId, 'none'>;
  badgeText: string;
  tagline: string;
  windowBefore?: number;
  windowAfter?: number;
  /** Month (1-12) and day (1-31) for fixed holidays */
  month?: number;
  day?: number;
  /** Optional dynamic date resolver returning { month, day } for a given year */
  resolveDate?: (year: number) => { month: number; day: number } | null;
  /** Visual banner & editorial email palette */
  bannerImageUrl: string;
  bannerAlt: string;
  bannerCaption: string;
  emailKickerLabel: string;
  accentHex: string;
  goldHex?: string;
  emailCanvasBg: string;
  emailTintBg: string;
  emailTintBorder: string;
  emailAccentText: string;
  /** Copy */
  emailSubject: string;
  emailHeadline: string;
  emailParagraphs: string[];
  smsMessage: string;
  noticeTitle: string;
  noticeMessage: string;
}

export interface ResolvedCountryHoliday extends CountryHolidaySpec {
  countryCode: string;
  countryName: string;
  countryFlag: string;
  dateIso: string; // YYYY-MM-DD
  dateLabel: string; // e.g., "January 26, 2027"
  daysUntil: number; // 0 = today, negative = ongoing window started earlier
  isActiveToday: boolean;
  source: 'official-calendar' | 'nager-live';
}

export interface CountrySeasonInfo {
  seasonName: 'Winter' | 'Spring' | 'Summer' | 'Autumn' | 'Dry Season' | 'Wet Season';
  label: string;
  description: string;
  accentHex: string;
}

export interface CountryCalendarProfile {
  code: string;
  name: string;
  flag: string;
  hemisphere: Hemisphere;
  currency: string;
  locale: string;
  regionLabel: string;
  dialCodes: string[];
  timeZonePrefixes: string[];
  /** Custom holiday specs specific to this country */
  holidays: CountryHolidaySpec[];
  /** Optional flags controlling universal observances */
  observesChristmas?: boolean;
  observesBoxingDay?: boolean;
  observesEaster?: boolean;
  observesHalloween?: boolean;
  observesValentines?: boolean;
  observesWomensDay?: boolean;
  observesLunarNewYear?: boolean;
  observesMidAutumn?: boolean;
  observesEid?: boolean;
  observesDiwali?: boolean;
  observesHoli?: boolean;
  observesCarnival?: boolean;
}

export interface ExternalPublicHoliday {
  date: string; // YYYY-MM-DD
  localName: string;
  name: string;
  countryCode: string;
  global?: boolean;
  types?: string[];
}

export interface ResolvedCountryCalendar {
  country: {
    code: string;
    name: string;
    flag: string;
    hemisphere: Hemisphere;
    currency: string;
    locale: string;
    regionLabel: string;
  };
  season: CountrySeasonInfo;
  activeHoliday: ResolvedCountryHoliday | null;
  upcomingHolidays: ResolvedCountryHoliday[];
  allHolidaysForYear: ResolvedCountryHoliday[];
  source: 'official-calendar' | 'nager-live+official';
  detectionSource: string;
}

// ─── Movable Astronomical / Calendar Helpers (2025–2032) ──────────────────────

function getEasterDateObj(year: number): Date {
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
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function getNthWeekdayOfMonth(year: number, month1Based: number, weekday0Sun: number, n: number): { month: number; day: number } {
  const first = new Date(year, month1Based - 1, 1);
  const offset = (weekday0Sun - first.getDay() + 7) % 7;
  return { month: month1Based, day: 1 + offset + (n - 1) * 7 };
}

function getLastWeekdayOfMonth(year: number, month1Based: number, weekday0Sun: number): { month: number; day: number } {
  const last = new Date(year, month1Based, 0);
  const offset = (last.getDay() - weekday0Sun + 7) % 7;
  return { month: month1Based, day: last.getDate() - offset };
}

function addDaysToMonthDay(base: Date, deltaDays: number): { month: number; day: number } {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + deltaDays);
  return { month: d.getMonth() + 1, day: d.getDate() };
}

const LUNAR_NEW_YEAR_DATES: Record<number, { month: number; day: number }> = {
  2025: { month: 1, day: 29 },
  2026: { month: 2, day: 17 },
  2027: { month: 2, day: 6 },
  2028: { month: 1, day: 26 },
  2029: { month: 2, day: 13 },
  2030: { month: 2, day: 3 },
  2031: { month: 1, day: 23 },
};

const MID_AUTUMN_DATES: Record<number, { month: number; day: number }> = {
  2025: { month: 10, day: 6 },
  2026: { month: 9, day: 25 },
  2027: { month: 9, day: 15 },
  2028: { month: 10, day: 3 },
  2029: { month: 9, day: 22 },
  2030: { month: 9, day: 12 },
  2031: { month: 10, day: 1 },
};

const EID_AL_FITR_DATES: Record<number, { month: number; day: number }> = {
  2025: { month: 3, day: 31 },
  2026: { month: 3, day: 20 },
  2027: { month: 3, day: 10 },
  2028: { month: 2, day: 27 },
  2029: { month: 2, day: 14 },
  2030: { month: 2, day: 4 },
  2031: { month: 1, day: 24 },
};

const EID_AL_ADHA_DATES: Record<number, { month: number; day: number }> = {
  2025: { month: 6, day: 6 },
  2026: { month: 5, day: 27 },
  2027: { month: 5, day: 17 },
  2028: { month: 5, day: 5 },
  2029: { month: 4, day: 24 },
  2030: { month: 4, day: 13 },
  2031: { month: 4, day: 2 },
};

const DIWALI_DATES: Record<number, { month: number; day: number }> = {
  2025: { month: 10, day: 20 },
  2026: { month: 11, day: 8 },
  2027: { month: 10, day: 29 },
  2028: { month: 10, day: 17 },
  2029: { month: 11, day: 5 },
  2030: { month: 10, day: 26 },
  2031: { month: 11, day: 14 },
};

const HOLI_DATES: Record<number, { month: number; day: number }> = {
  2025: { month: 3, day: 14 },
  2026: { month: 3, day: 4 },
  2027: { month: 3, day: 22 },
  2028: { month: 3, day: 11 },
  2029: { month: 3, day: 1 },
  2030: { month: 3, day: 20 },
  2031: { month: 3, day: 9 },
};

const MATARIKI_DATES: Record<number, { month: number; day: number }> = {
  2025: { month: 6, day: 20 },
  2026: { month: 7, day: 10 },
  2027: { month: 6, day: 25 },
  2028: { month: 7, day: 14 },
  2029: { month: 7, day: 6 },
  2030: { month: 6, day: 21 },
};

// ─── Reusable Seasonal Themes & Universal Celebration Specs ──────────────────

const BANNER = {
  christmas: '/assets/seasonal/christmas.jpg',
  newYear: '/assets/seasonal/new_year.jpg',
  valentines: '/assets/seasonal/valentines.jpg',
  easter: '/assets/seasonal/easter.jpg',
  womensDay: '/assets/seasonal/womens_day.jpg',
  independence: '/assets/seasonal/independence.jpg',
  halloween: '/assets/seasonal/halloween.jpg',
  thanksgiving: '/assets/seasonal/thanksgiving.jpg',
  lunarNewYear: '/assets/seasonal/lunar_new_year.jpg',
  diwali: '/assets/seasonal/diwali.jpg',
  eid: '/assets/seasonal/eid.jpg',
  summerFestive: '/assets/seasonal/summer_festive.jpg',
} as const;

function makeNationalHoliday(opts: {
  id: string;
  name: string;
  localName?: string;
  shortTitle: string;
  countryName: string;
  month?: number;
  day?: number;
  resolveDate?: (year: number) => { month: number; day: number } | null;
  windowBefore?: number;
  windowAfter?: number;
  bannerImageUrl?: string;
  bannerCaption?: string;
  accentHex?: string;
  emailAccentText?: string;
  tagline?: string;
  marketNote?: string;
}): CountryHolidaySpec {
  const accent = opts.accentHex || '#1d4ed8';
  const accentText = opts.emailAccentText || '#1e3a8a';
  const marketNote =
    opts.marketNote ||
    `While local clearing banks in ${opts.countryName} observe the public holiday schedule, your First Pacific Bank digital vault and internal transfers remain available 24/7.`;
  return {
    id: opts.id,
    name: opts.name,
    localName: opts.localName,
    shortTitle: opts.shortTitle,
    category: 'national',
    mapsToHolidayId: 'independence',
    badgeText: `${opts.countryName} National Holiday`,
    tagline: opts.tagline || `Celebrating ${opts.countryName} — heritage, unity, and shared progress`,
    month: opts.month,
    day: opts.day,
    resolveDate: opts.resolveDate,
    windowBefore: opts.windowBefore ?? 2,
    windowAfter: opts.windowAfter ?? 1,
    bannerImageUrl: opts.bannerImageUrl || BANNER.independence,
    bannerAlt: `${opts.name} celebration overlooking a grand neoclassical harbor pavilion at twilight`,
    bannerCaption: opts.bannerCaption || `${opts.countryName} Official Calendar · ${opts.name}`,
    emailKickerLabel: `${opts.countryName} Holiday Edition · Private Client Letter`,
    accentHex: accent,
    goldHex: '#d4af37',
    emailCanvasBg: '#f3f5f8',
    emailTintBg: '#f4f7fc',
    emailTintBorder: '#d2dce9',
    emailAccentText: accentText,
    emailSubject: `${opts.shortTitle} from First Pacific Bank — ${opts.countryName} Holiday Notice`,
    emailHeadline: `Warm Wishes on ${opts.name}`,
    emailParagraphs: [
      `On behalf of everyone at First Pacific Bank, we extend our warmest wishes to you and your family as ${opts.countryName} celebrates ${opts.name}.`,
      `This meaningful occasion honors the resilience, culture, and shared achievements that shape your community — and we remain proud to support your ambitions across borders.`,
      marketNote,
    ],
    smsMessage: `${opts.shortTitle} from First Pacific Bank! Wishing you a joyful and proud celebration. Digital banking remains open 24/7.`,
    noticeTitle: opts.shortTitle,
    noticeMessage: `Celebrating ${opts.name} with our clients in ${opts.countryName}. Digital banking and instant transfers remain open 24/7.`,
  };
}

function makeBoxingDayHoliday(countryName: string, isSouthern: boolean, localName?: string): CountryHolidaySpec {
  const title = localName || 'Boxing Day';
  return {
    id: 'boxing_day',
    name: title,
    localName,
    shortTitle: `Happy ${title}`,
    category: 'civic',
    mapsToHolidayId: 'christmas',
    badgeText: `${countryName} Public Holiday`,
    tagline: isSouthern ? 'Relaxed summer gatherings & warm wishes' : 'Warm post-Christmas hospitality & rest',
    month: 12,
    day: 26,
    windowBefore: 0,
    windowAfter: 0,
    bannerImageUrl: isSouthern ? BANNER.summerFestive : BANNER.christmas,
    bannerAlt: isSouthern
      ? `Sunlit coastal harbor terrace during ${countryName} summer Boxing Day holiday`
      : `Festive marble atrium illuminated with warm holiday lights on ${title}`,
    bannerCaption: isSouthern ? `${countryName} Summer Holiday · ${title}` : `${countryName} Official Calendar · ${title}`,
    emailKickerLabel: `${countryName} Calendar · ${title}`,
    accentHex: isSouthern ? '#0e7490' : '#8f1d1d',
    goldHex: '#d4af37',
    emailCanvasBg: '#f5f4f1',
    emailTintBg: isSouthern ? '#f2f9fb' : '#fdf8f6',
    emailTintBorder: isSouthern ? '#cbe2e8' : '#e8d7d2',
    emailAccentText: isSouthern ? '#0c5f75' : '#8f1d1d',
    emailSubject: `Happy ${title} from First Pacific Bank`,
    emailHeadline: isSouthern ? `Enjoy a Bright Summer ${title}` : `Warm Wishes for a Restful ${title}`,
    emailParagraphs: [
      `We hope your festive season has been filled with warmth, laughter, and meaningful time with the people closest to you.`,
      `As ${countryName} observes ${title}, local bank clearing desks follow the public holiday schedule — while your cards, online portal, and 24/7 fraud protection remain active without interruption.`,
    ],
    smsMessage: `Happy ${title} from First Pacific Bank! Enjoy a relaxing holiday — your accounts and cards stay protected 24/7.`,
    noticeTitle: `Happy ${title}`,
    noticeMessage: `Observing ${title} in ${countryName}. Digital banking and card protections remain available 24/7.`,
  };
}

function makeLunarNewYearSpec(countryName: string): CountryHolidaySpec {
  return {
    id: 'lunar_new_year',
    name: 'Lunar New Year',
    shortTitle: 'Happy Lunar New Year',
    category: 'cultural',
    mapsToHolidayId: 'new_year',
    badgeText: `${countryName} Cultural Calendar`,
    tagline: 'Prosperity, renewal & family reunion',
    resolveDate: (year) => LUNAR_NEW_YEAR_DATES[year] || null,
    windowBefore: 2,
    windowAfter: 4,
    bannerImageUrl: BANNER.lunarNewYear,
    bannerAlt: 'Modern marble and teak pavilion glowing with crimson silk Lunar New Year lanterns and plum blossoms',
    bannerCaption: `${countryName} Official Calendar · Lunar New Year`,
    emailKickerLabel: 'Lunar New Year Edition · Private Client Letter',
    accentHex: '#b91c1c',
    goldHex: '#d97706',
    emailCanvasBg: '#f7f3f0',
    emailTintBg: '#fdf6f3',
    emailTintBorder: '#e8d2cb',
    emailAccentText: '#991b1b',
    emailSubject: 'Happy Lunar New Year from First Pacific Bank — Wishes of Prosperity',
    emailHeadline: 'Welcoming the Lunar New Year With Health & Good Fortune',
    emailParagraphs: [
      `As glowing lanterns herald a fresh lunar cycle across ${countryName}, everyone at First Pacific Bank sends heartfelt wishes for a joyful and prosperous Lunar New Year.`,
      `May the year ahead bring harmony to your household, steady growth to your enterprises, and bright moments shared around the reunion table.`,
      `Our cross-border transfer rails and 24/7 client concierge desk remain open throughout the holiday period.`,
    ],
    smsMessage: 'Happy Lunar New Year from First Pacific Bank! Wishing you good health, harmony, and lasting prosperity in the year ahead.',
    noticeTitle: 'Happy Lunar New Year',
    noticeMessage: `Celebrating Lunar New Year in ${countryName} with wishes for abundance, health, and family joy.`,
  };
}

function makeMidAutumnSpec(countryName: string, localName = 'Mid-Autumn Festival'): CountryHolidaySpec {
  return {
    id: 'mid_autumn',
    name: localName,
    localName,
    shortTitle: `Happy ${localName}`,
    category: 'cultural',
    mapsToHolidayId: 'thanksgiving',
    badgeText: `${countryName} Harvest Festival`,
    tagline: 'Gratitude, reunion & golden autumn moonlight',
    resolveDate: (year) => MID_AUTUMN_DATES[year] || null,
    windowBefore: 2,
    windowAfter: 1,
    bannerImageUrl: BANNER.lunarNewYear,
    bannerAlt: 'Warm lanterns glowing over a serene courtyard pavilion celebrating the autumn harvest moon',
    bannerCaption: `${countryName} Official Calendar · ${localName}`,
    emailKickerLabel: `${localName} · Private Client Letter`,
    accentHex: '#b45309',
    goldHex: '#d97706',
    emailCanvasBg: '#f7f4ef',
    emailTintBg: '#fcf8f1',
    emailTintBorder: '#e6d8c0',
    emailAccentText: '#8c4308',
    emailSubject: `Happy ${localName} from First Pacific Bank`,
    emailHeadline: 'Wishing You Reunion & Harmony Under the Harvest Moon',
    emailParagraphs: [
      `As families across ${countryName} gather under the full autumn moon for ${localName}, we thank you warmly for your continued trust in First Pacific Bank.`,
      `May the season bring peace, gratitude, and bright prosperity to your home and loved ones.`,
    ],
    smsMessage: `Happy ${localName} from First Pacific Bank! Wishing you warm gatherings and prosperity this harvest season.`,
    noticeTitle: `Happy ${localName}`,
    noticeMessage: `Celebrating ${localName} in ${countryName} with wishes for reunion and lasting prosperity.`,
  };
}

function makeEidSpec(which: 'fitr' | 'adha', countryName: string): CountryHolidaySpec {
  const isFitr = which === 'fitr';
  const name = isFitr ? 'Eid al-Fitr' : 'Eid al-Adha';
  return {
    id: isFitr ? 'eid_al_fitr' : 'eid_al_adha',
    name,
    shortTitle: 'Eid Mubarak',
    category: 'religious',
    mapsToHolidayId: isFitr ? 'easter' : 'thanksgiving',
    badgeText: `${countryName} Official Holiday`,
    tagline: isFitr ? 'Peace, gratitude & joyful celebration' : 'Generosity, reflection & shared blessings',
    resolveDate: (year) => (isFitr ? EID_AL_FITR_DATES[year] : EID_AL_ADHA_DATES[year]) || null,
    windowBefore: 1,
    windowAfter: 2,
    bannerImageUrl: BANNER.eid,
    bannerAlt: 'Serene travertine limestone colonnade courtyard illuminated by warm brass lanterns beneath a twilight crescent moon',
    bannerCaption: `${countryName} Official Calendar · ${name}`,
    emailKickerLabel: `${name} Greetings · Private Client Letter`,
    accentHex: '#0f766e',
    goldHex: '#d4af37',
    emailCanvasBg: '#f3f5f7',
    emailTintBg: '#f2f8f7',
    emailTintBorder: '#cbe0dc',
    emailAccentText: '#0f5c56',
    emailSubject: `Eid Mubarak from First Pacific Bank — ${name} Greetings`,
    emailHeadline: isFitr ? 'Wishing You Peace, Joy & Blessings This Eid al-Fitr' : 'Warmest Wishes of Generosity & Peace This Eid al-Adha',
    emailParagraphs: [
      `Eid Mubarak from everyone at First Pacific Bank. As families and communities across ${countryName} gather to celebrate ${name}, we extend our sincere wishes for peace, health, and abundance.`,
      `Thank you for entrusting us with your financial journey. Our digital banking services and global transfer rails remain available 24/7 throughout the holiday period.`,
    ],
    smsMessage: `Eid Mubarak from First Pacific Bank! Wishing you and your loved ones peace, joy, and abundant blessings this ${name}.`,
    noticeTitle: `Eid Mubarak — ${name}`,
    noticeMessage: `Celebrating ${name} in ${countryName}. Wishing you peace, gratitude, and joyful gatherings with family.`,
  };
}

function makeDiwaliSpec(countryName: string): CountryHolidaySpec {
  return {
    id: 'diwali',
    name: 'Diwali — Festival of Lights',
    shortTitle: 'Happy Diwali',
    category: 'cultural',
    mapsToHolidayId: 'new_year',
    badgeText: `${countryName} Festival of Lights`,
    tagline: 'Light, prosperity & auspicious new beginnings',
    resolveDate: (year) => DIWALI_DATES[year] || null,
    windowBefore: 2,
    windowAfter: 2,
    bannerImageUrl: BANNER.diwali,
    bannerAlt: 'Carved sandstone courtyard glowing with rows of handcrafted brass and terracotta Diwali oil lamps reflected in water',
    bannerCaption: `${countryName} Official Calendar · Diwali Festival of Lights`,
    emailKickerLabel: 'Diwali Edition · Private Client Letter',
    accentHex: '#b45309',
    goldHex: '#f59e0b',
    emailCanvasBg: '#f6f3ee',
    emailTintBg: '#fdf8f0',
    emailTintBorder: '#e8d7b8',
    emailAccentText: '#92400e',
    emailSubject: 'Happy Diwali from First Pacific Bank — Wishing You Light & Prosperity',
    emailHeadline: 'May the Festival of Lights Brighten Every New Beginning',
    emailParagraphs: [
      `Shubh Deepavali from all of us at First Pacific Bank! As warm lamps illuminate homes across ${countryName}, we celebrate hope, renewal, and lasting prosperity with you.`,
      `May the coming year bring clarity to your ambitions, happiness to your family, and steady growth in all you undertake.`,
    ],
    smsMessage: 'Happy Diwali from First Pacific Bank! May the Festival of Lights bring peace, good health, and abundant prosperity to your home.',
    noticeTitle: 'Happy Diwali — Festival of Lights',
    noticeMessage: `Celebrating Diwali in ${countryName} with warmest wishes for light, joy, and prosperity.`,
  };
}

function makeHoliSpec(countryName: string): CountryHolidaySpec {
  return {
    id: 'holi',
    name: 'Holi — Festival of Colors',
    shortTitle: 'Happy Holi',
    category: 'cultural',
    mapsToHolidayId: 'easter',
    badgeText: `${countryName} Spring Festival`,
    tagline: 'Vibrant renewal, joy & community warmth',
    resolveDate: (year) => HOLI_DATES[year] || null,
    windowBefore: 1,
    windowAfter: 1,
    bannerImageUrl: BANNER.womensDay,
    bannerAlt: 'Sunlit architectural gallery filled with vibrant spring blossoms',
    bannerCaption: `${countryName} Official Calendar · Holi`,
    emailKickerLabel: 'Holi Greetings · Private Client Letter',
    accentHex: '#9333ea',
    goldHex: '#f59e0b',
    emailCanvasBg: '#f6f4f7',
    emailTintBg: '#f9f5fc',
    emailTintBorder: '#e2d4ed',
    emailAccentText: '#6b21a8',
    emailSubject: 'Happy Holi from First Pacific Bank — Wishing You Joy & Renewal',
    emailHeadline: 'Celebrating Spring, Color & Togetherness This Holi',
    emailParagraphs: [
      `Happy Holi from everyone at First Pacific Bank! As spring arrives across ${countryName}, we wish you a vibrant celebration filled with laughter, warmth, and cherished moments.`,
      `Digital banking and instant transfers remain open seamlessly while local branches observe the holiday.`,
    ],
    smsMessage: 'Happy Holi from First Pacific Bank! Wishing you a joyful, bright, and colorful celebration with family and friends.',
    noticeTitle: 'Happy Holi',
    noticeMessage: `Celebrating the Festival of Colors in ${countryName}. Wishing you warmth and joy this spring.`,
  };
}

// ─── Comprehensive Official Country Calendar Database (40+ Countries) ─────────

export const COUNTRY_CALENDARS: Record<string, CountryCalendarProfile> = {
  US: {
    code: 'US',
    name: 'United States',
    flag: '🇺🇸',
    hemisphere: 'north',
    currency: 'USD',
    locale: 'en-US',
    regionLabel: 'United States Federal Calendar',
    dialCodes: ['+1'],
    timeZonePrefixes: ['America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Phoenix', 'America/Anchorage', 'Pacific/Honolulu'],
    observesChristmas: true,
    observesEaster: true,
    observesHalloween: true,
    observesValentines: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'us_independence',
        name: 'Independence Day',
        shortTitle: 'Happy Fourth of July',
        countryName: 'the United States',
        month: 7,
        day: 4,
        windowBefore: 3,
        windowAfter: 1,
        bannerCaption: 'Harbor Pavilion · U.S. Independence Day Edition',
      }),
      {
        id: 'us_thanksgiving',
        name: 'Thanksgiving Day',
        shortTitle: 'Happy Thanksgiving',
        category: 'national',
        mapsToHolidayId: 'thanksgiving',
        badgeText: 'U.S. Federal Holiday',
        tagline: 'Gratitude for your trust & enduring partnership',
        resolveDate: (year) => getNthWeekdayOfMonth(year, 11, 4, 4),
        windowBefore: 2,
        windowAfter: 2,
        bannerImageUrl: BANNER.thanksgiving,
        bannerAlt: 'Golden-hour harvest centerpiece with wheat stalks, ivory roses, and glowing brass candles',
        bannerCaption: 'Harvest Table · U.S. Thanksgiving Edition',
        emailKickerLabel: 'With Gratitude · Thanksgiving Letter',
        accentHex: '#b45309',
        goldHex: '#d97706',
        emailCanvasBg: '#f7f4ef',
        emailTintBg: '#fcf8f1',
        emailTintBorder: '#e6d8c0',
        emailAccentText: '#8c4308',
        emailSubject: 'With Gratitude — Happy Thanksgiving from First Pacific Bank',
        emailHeadline: 'Thank You for Trusting Us With What Matters Most',
        emailParagraphs: [
          'Happy Thanksgiving from everyone at First Pacific Bank. This season of gratitude reminds us how fortunate we are to serve clients and families across the United States.',
          'May your table be full of warmth, laughter, and cherished memories. Please note Fedwire and ACH clearing follow the U.S. Federal Reserve holiday schedule, while instant internal transfers stay open 24/7.',
        ],
        smsMessage: 'Happy Thanksgiving from First Pacific Bank! We are grateful for your trust. Wishing you warmth and joyful gatherings.',
        noticeTitle: 'Happy Thanksgiving from First Pacific Bank',
        noticeMessage: 'With sincere gratitude for your partnership. Federal Reserve clearing follows holiday hours; digital banking remains open 24/7.',
      },
      makeNationalHoliday({
        id: 'us_juneteenth',
        name: 'Juneteenth National Independence Day',
        shortTitle: 'Observing Juneteenth',
        countryName: 'the United States',
        month: 6,
        day: 19,
        windowBefore: 1,
        windowAfter: 0,
        bannerImageUrl: BANNER.summerFestive,
        bannerCaption: 'U.S. Federal Calendar · Juneteenth',
        accentHex: '#1e3a8a',
      }),
      makeNationalHoliday({
        id: 'us_memorial_day',
        name: 'Memorial Day',
        shortTitle: 'Memorial Day',
        countryName: 'the United States',
        resolveDate: (year) => getLastWeekdayOfMonth(year, 5, 1),
        windowBefore: 2,
        windowAfter: 0,
        bannerCaption: 'U.S. Federal Calendar · Memorial Day',
      }),
      makeNationalHoliday({
        id: 'us_labor_day',
        name: 'Labor Day',
        shortTitle: 'Happy Labor Day',
        countryName: 'the United States',
        resolveDate: (year) => getNthWeekdayOfMonth(year, 9, 1, 1),
        windowBefore: 2,
        windowAfter: 0,
        bannerImageUrl: BANNER.summerFestive,
        bannerCaption: 'U.S. Federal Calendar · Labor Day',
        accentHex: '#0e7490',
        emailAccentText: '#0c5f75',
      }),
    ],
  },

  AU: {
    code: 'AU',
    name: 'Australia',
    flag: '🇦🇺',
    hemisphere: 'south',
    currency: 'AUD',
    locale: 'en-AU',
    regionLabel: 'Australia Official Calendar',
    dialCodes: ['+61'],
    timeZonePrefixes: ['Australia/'],
    observesChristmas: true,
    observesBoxingDay: true,
    observesEaster: true,
    observesValentines: true,
    observesWomensDay: true,
    observesHalloween: false,
    holidays: [
      makeNationalHoliday({
        id: 'au_australia_day',
        name: 'Australia Day',
        shortTitle: 'Happy Australia Day',
        countryName: 'Australia',
        month: 1,
        day: 26,
        windowBefore: 2,
        windowAfter: 1,
        bannerImageUrl: BANNER.summerFestive,
        bannerCaption: 'Sydney Harbour Summer · Australia Day Edition',
        accentHex: '#0284c7',
        emailAccentText: '#0369a1',
        marketNote: 'While Australian NPP/BECS clearing banks observe the national public holiday, your First Pacific Bank digital vault and international transfers remain available 24/7.',
      }),
      makeNationalHoliday({
        id: 'au_anzac_day',
        name: 'ANZAC Day',
        shortTitle: 'Lest We Forget — ANZAC Day',
        countryName: 'Australia',
        month: 4,
        day: 25,
        windowBefore: 1,
        windowAfter: 0,
        bannerImageUrl: BANNER.easter,
        bannerCaption: 'Australia Official Calendar · ANZAC Day',
        accentHex: '#1e3a8a',
        tagline: 'Remembering service, courage, and shared heritage',
      }),
      makeNationalHoliday({
        id: 'au_kings_birthday',
        name: "King's Birthday (Australia)",
        shortTitle: "King's Birthday Long Weekend",
        countryName: 'Australia',
        resolveDate: (year) => getNthWeekdayOfMonth(year, 6, 1, 2),
        windowBefore: 1,
        windowAfter: 0,
        bannerImageUrl: BANNER.independence,
        bannerCaption: 'Australia Official Calendar · Public Holiday',
      }),
      makeBoxingDayHoliday('Australia', true),
    ],
  },

  GB: {
    code: 'GB',
    name: 'United Kingdom',
    flag: '🇬🇧',
    hemisphere: 'north',
    currency: 'GBP',
    locale: 'en-GB',
    regionLabel: 'United Kingdom Bank Holiday Calendar',
    dialCodes: ['+44'],
    timeZonePrefixes: ['Europe/London', 'Europe/Belfast'],
    observesChristmas: true,
    observesBoxingDay: true,
    observesEaster: true,
    observesValentines: true,
    observesWomensDay: true,
    observesHalloween: true,
    holidays: [
      makeNationalHoliday({
        id: 'gb_early_may',
        name: 'Early May Bank Holiday',
        shortTitle: 'May Bank Holiday',
        countryName: 'the United Kingdom',
        resolveDate: (year) => getNthWeekdayOfMonth(year, 5, 1, 1),
        windowBefore: 2,
        windowAfter: 0,
        bannerImageUrl: BANNER.easter,
        bannerCaption: 'UK Official Calendar · Early May Bank Holiday',
        accentHex: '#047857',
        emailAccentText: '#065f46',
      }),
      makeNationalHoliday({
        id: 'gb_spring_bh',
        name: 'Spring Bank Holiday',
        shortTitle: 'Spring Bank Holiday',
        countryName: 'the United Kingdom',
        resolveDate: (year) => getLastWeekdayOfMonth(year, 5, 1),
        windowBefore: 2,
        windowAfter: 0,
        bannerImageUrl: BANNER.easter,
        bannerCaption: 'UK Official Calendar · Spring Bank Holiday',
      }),
      makeNationalHoliday({
        id: 'gb_summer_bh',
        name: 'Summer Bank Holiday',
        shortTitle: 'Summer Bank Holiday',
        countryName: 'the United Kingdom',
        resolveDate: (year) => getLastWeekdayOfMonth(year, 8, 1),
        windowBefore: 2,
        windowAfter: 0,
        bannerImageUrl: BANNER.summerFestive,
        bannerCaption: 'UK Official Calendar · Summer Bank Holiday',
        accentHex: '#0e7490',
        emailAccentText: '#0c5f75',
      }),
      makeBoxingDayHoliday('the United Kingdom', false),
    ],
  },

  CA: {
    code: 'CA',
    name: 'Canada',
    flag: '🇨🇦',
    hemisphere: 'north',
    currency: 'CAD',
    locale: 'en-CA',
    regionLabel: 'Canada Statutory Holiday Calendar',
    dialCodes: ['+1'],
    timeZonePrefixes: ['America/Toronto', 'America/Vancouver', 'America/Edmonton', 'America/Winnipeg', 'America/Halifax', 'America/St_Johns'],
    observesChristmas: true,
    observesBoxingDay: true,
    observesEaster: true,
    observesValentines: true,
    observesWomensDay: true,
    observesHalloween: true,
    holidays: [
      makeNationalHoliday({
        id: 'ca_canada_day',
        name: 'Canada Day',
        shortTitle: 'Happy Canada Day',
        countryName: 'Canada',
        month: 7,
        day: 1,
        windowBefore: 2,
        windowAfter: 1,
        bannerCaption: 'Canada Official Calendar · Canada Day',
        accentHex: '#b91c1c',
        emailAccentText: '#991b1b',
      }),
      {
        id: 'ca_thanksgiving',
        name: 'Thanksgiving (Canada)',
        shortTitle: 'Happy Thanksgiving',
        category: 'national',
        mapsToHolidayId: 'thanksgiving',
        badgeText: 'Canada Statutory Holiday',
        tagline: 'Warm autumn gratitude for our Canadian clients',
        resolveDate: (year) => getNthWeekdayOfMonth(year, 10, 1, 2),
        windowBefore: 2,
        windowAfter: 1,
        bannerImageUrl: BANNER.thanksgiving,
        bannerAlt: 'Warm autumn harvest centerpiece celebrating Canadian Thanksgiving',
        bannerCaption: 'Canada Official Calendar · Autumn Thanksgiving',
        emailKickerLabel: 'With Gratitude · Canadian Thanksgiving',
        accentHex: '#b45309',
        goldHex: '#d97706',
        emailCanvasBg: '#f7f4ef',
        emailTintBg: '#fcf8f1',
        emailTintBorder: '#e6d8c0',
        emailAccentText: '#8c4308',
        emailSubject: 'Happy Thanksgiving from First Pacific Bank — Canada Edition',
        emailHeadline: 'Warmest Autumn Wishes This Canadian Thanksgiving',
        emailParagraphs: [
          'Happy Thanksgiving to you and your loved ones across Canada! We are deeply thankful for the trust you place in First Pacific Bank every season.',
          'Please note Canadian EFT clearing pauses for the statutory holiday while your digital vault and global transfers remain available 24/7.',
        ],
        smsMessage: 'Happy Thanksgiving from First Pacific Bank! Wishing you a warm autumn weekend across Canada.',
        noticeTitle: 'Happy Canadian Thanksgiving',
        noticeMessage: 'Warm wishes for a restful Thanksgiving weekend. Digital banking remains open 24/7.',
      },
      makeBoxingDayHoliday('Canada', false),
    ],
  },

  NG: {
    code: 'NG',
    name: 'Nigeria',
    flag: '🇳🇬',
    hemisphere: 'tropical',
    currency: 'NGN',
    locale: 'en-NG',
    regionLabel: 'Nigeria Official Public Calendar',
    dialCodes: ['+234'],
    timeZonePrefixes: ['Africa/Lagos'],
    observesChristmas: true,
    observesBoxingDay: true,
    observesEaster: true,
    observesEid: true,
    observesValentines: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'ng_independence',
        name: 'Independence Day',
        shortTitle: 'Happy Nigeria Independence Day',
        countryName: 'Nigeria',
        month: 10,
        day: 1,
        windowBefore: 2,
        windowAfter: 1,
        accentHex: '#047857',
        emailAccentText: '#065f46',
        bannerCaption: 'Nigeria Official Calendar · Independence Day',
      }),
      makeNationalHoliday({
        id: 'ng_democracy_day',
        name: 'Democracy Day',
        shortTitle: 'Happy Democracy Day',
        countryName: 'Nigeria',
        month: 6,
        day: 12,
        windowBefore: 1,
        windowAfter: 0,
        accentHex: '#047857',
        emailAccentText: '#065f46',
        bannerCaption: 'Nigeria Official Calendar · Democracy Day',
      }),
      makeBoxingDayHoliday('Nigeria', false),
    ],
  },

  GH: {
    code: 'GH',
    name: 'Ghana',
    flag: '🇬🇭',
    hemisphere: 'tropical',
    currency: 'GHS',
    locale: 'en-GH',
    regionLabel: 'Ghana Official Public Calendar',
    dialCodes: ['+233'],
    timeZonePrefixes: ['Africa/Accra'],
    observesChristmas: true,
    observesBoxingDay: true,
    observesEaster: true,
    observesEid: true,
    observesValentines: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'gh_independence',
        name: 'Independence Day',
        shortTitle: 'Happy Ghana Independence Day',
        countryName: 'Ghana',
        month: 3,
        day: 6,
        windowBefore: 2,
        windowAfter: 1,
        accentHex: '#b45309',
        emailAccentText: '#92400e',
        bannerCaption: 'Ghana Official Calendar · Independence Day',
      }),
      makeBoxingDayHoliday('Ghana', false),
    ],
  },

  KE: {
    code: 'KE',
    name: 'Kenya',
    flag: '🇰🇪',
    hemisphere: 'tropical',
    currency: 'KES',
    locale: 'en-KE',
    regionLabel: 'Kenya Official Public Calendar',
    dialCodes: ['+254'],
    timeZonePrefixes: ['Africa/Nairobi'],
    observesChristmas: true,
    observesBoxingDay: true,
    observesEaster: true,
    observesEid: true,
    observesValentines: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'ke_jamhuri_day',
        name: 'Jamhuri Day',
        shortTitle: 'Happy Jamhuri Day',
        countryName: 'Kenya',
        month: 12,
        day: 12,
        windowBefore: 1,
        windowAfter: 0,
        accentHex: '#047857',
        emailAccentText: '#065f46',
        bannerCaption: 'Kenya Official Calendar · Jamhuri Day',
      }),
      makeNationalHoliday({
        id: 'ke_mashujaa_day',
        name: 'Mashujaa Day',
        shortTitle: 'Happy Mashujaa Day',
        countryName: 'Kenya',
        month: 10,
        day: 20,
        windowBefore: 1,
        windowAfter: 0,
        bannerCaption: 'Kenya Official Calendar · Mashujaa Day',
      }),
      makeBoxingDayHoliday('Kenya', false),
    ],
  },

  ZA: {
    code: 'ZA',
    name: 'South Africa',
    flag: '🇿🇦',
    hemisphere: 'south',
    currency: 'ZAR',
    locale: 'en-ZA',
    regionLabel: 'South Africa Public Holiday Calendar',
    dialCodes: ['+27'],
    timeZonePrefixes: ['Africa/Johannesburg'],
    observesChristmas: true,
    observesBoxingDay: true,
    observesEaster: true,
    observesValentines: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'za_freedom_day',
        name: 'Freedom Day',
        shortTitle: 'Happy Freedom Day',
        countryName: 'South Africa',
        month: 4,
        day: 27,
        windowBefore: 1,
        windowAfter: 0,
        accentHex: '#047857',
        emailAccentText: '#065f46',
        bannerCaption: 'South Africa Official Calendar · Freedom Day',
      }),
      makeNationalHoliday({
        id: 'za_heritage_day',
        name: 'Heritage Day',
        shortTitle: 'Happy Heritage Day',
        countryName: 'South Africa',
        month: 9,
        day: 24,
        windowBefore: 1,
        windowAfter: 0,
        bannerImageUrl: BANNER.summerFestive,
        bannerCaption: 'South Africa Official Calendar · Heritage Day',
        accentHex: '#b45309',
        emailAccentText: '#92400e',
      }),
      makeBoxingDayHoliday('South Africa', true, 'Day of Goodwill'),
    ],
  },

  IN: {
    code: 'IN',
    name: 'India',
    flag: '🇮🇳',
    hemisphere: 'north',
    currency: 'INR',
    locale: 'en-IN',
    regionLabel: 'India Official Festival & National Calendar',
    dialCodes: ['+91'],
    timeZonePrefixes: ['Asia/Kolkata', 'Asia/Calcutta'],
    observesChristmas: true,
    observesDiwali: true,
    observesHoli: true,
    observesEid: true,
    observesValentines: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'in_republic_day',
        name: 'Republic Day',
        shortTitle: 'Happy Republic Day',
        countryName: 'India',
        month: 1,
        day: 26,
        windowBefore: 2,
        windowAfter: 0,
        accentHex: '#c2410c',
        emailAccentText: '#9a3412',
        bannerCaption: 'India Official Calendar · Republic Day',
      }),
      makeNationalHoliday({
        id: 'in_independence_day',
        name: 'Independence Day',
        shortTitle: 'Happy Independence Day',
        countryName: 'India',
        month: 8,
        day: 15,
        windowBefore: 2,
        windowAfter: 0,
        accentHex: '#047857',
        emailAccentText: '#065f46',
        bannerCaption: 'India Official Calendar · Independence Day',
      }),
    ],
  },

  CN: {
    code: 'CN',
    name: 'China',
    flag: '🇨🇳',
    hemisphere: 'north',
    currency: 'CNY',
    locale: 'zh-CN',
    regionLabel: 'China Official Public Calendar',
    dialCodes: ['+86'],
    timeZonePrefixes: ['Asia/Shanghai', 'Asia/Beijing', 'Asia/Chongqing'],
    observesLunarNewYear: true,
    observesMidAutumn: true,
    observesWomensDay: true,
    observesValentines: true,
    holidays: [
      makeNationalHoliday({
        id: 'cn_national_day',
        name: 'National Day (Golden Week)',
        localName: '国庆节',
        shortTitle: 'Happy National Day',
        countryName: 'China',
        month: 10,
        day: 1,
        windowBefore: 1,
        windowAfter: 6,
        bannerImageUrl: BANNER.lunarNewYear,
        accentHex: '#b91c1c',
        emailAccentText: '#991b1b',
        bannerCaption: 'China Official Calendar · Golden Week',
      }),
    ],
  },

  SG: {
    code: 'SG',
    name: 'Singapore',
    flag: '🇸🇬',
    hemisphere: 'tropical',
    currency: 'SGD',
    locale: 'en-SG',
    regionLabel: 'Singapore Official Public Calendar',
    dialCodes: ['+65'],
    timeZonePrefixes: ['Asia/Singapore'],
    observesChristmas: true,
    observesLunarNewYear: true,
    observesDiwali: true,
    observesEid: true,
    observesMidAutumn: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'sg_national_day',
        name: 'National Day',
        shortTitle: 'Happy National Day',
        countryName: 'Singapore',
        month: 8,
        day: 9,
        windowBefore: 2,
        windowAfter: 0,
        accentHex: '#b91c1c',
        emailAccentText: '#991b1b',
        bannerCaption: 'Singapore Official Calendar · National Day',
      }),
    ],
  },

  MY: {
    code: 'MY',
    name: 'Malaysia',
    flag: '🇲🇾',
    hemisphere: 'tropical',
    currency: 'MYR',
    locale: 'en-MY',
    regionLabel: 'Malaysia Official Public Calendar',
    dialCodes: ['+60'],
    timeZonePrefixes: ['Asia/Kuala_Lumpur'],
    observesChristmas: true,
    observesLunarNewYear: true,
    observesDiwali: true,
    observesEid: true,
    holidays: [
      makeNationalHoliday({
        id: 'my_merdeka',
        name: 'Hari Merdeka (Independence Day)',
        localName: 'Hari Kebangsaan',
        shortTitle: 'Selamat Hari Merdeka',
        countryName: 'Malaysia',
        month: 8,
        day: 31,
        windowBefore: 1,
        windowAfter: 0,
        bannerCaption: 'Malaysia Official Calendar · Hari Merdeka',
      }),
    ],
  },

  ID: {
    code: 'ID',
    name: 'Indonesia',
    flag: '🇮🇩',
    hemisphere: 'tropical',
    currency: 'IDR',
    locale: 'id-ID',
    regionLabel: 'Indonesia Official Public Calendar',
    dialCodes: ['+62'],
    timeZonePrefixes: ['Asia/Jakarta', 'Asia/Makassar'],
    observesChristmas: true,
    observesLunarNewYear: true,
    observesEid: true,
    holidays: [
      makeNationalHoliday({
        id: 'id_independence',
        name: 'Independence Day',
        localName: 'Hari Kemerdekaan',
        shortTitle: 'Dirgahayu Indonesia',
        countryName: 'Indonesia',
        month: 8,
        day: 17,
        windowBefore: 1,
        windowAfter: 0,
        accentHex: '#b91c1c',
        emailAccentText: '#991b1b',
        bannerCaption: 'Indonesia Official Calendar · Hari Kemerdekaan',
      }),
    ],
  },

  PH: {
    code: 'PH',
    name: 'Philippines',
    flag: '🇵🇭',
    hemisphere: 'tropical',
    currency: 'PHP',
    locale: 'en-PH',
    regionLabel: 'Philippines Official Public Calendar',
    dialCodes: ['+63'],
    timeZonePrefixes: ['Asia/Manila'],
    observesChristmas: true,
    observesEaster: true,
    observesValentines: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'ph_independence',
        name: 'Independence Day',
        localName: 'Araw ng Kalayaan',
        shortTitle: 'Happy Independence Day',
        countryName: 'the Philippines',
        month: 6,
        day: 12,
        windowBefore: 1,
        windowAfter: 0,
        bannerCaption: 'Philippines Official Calendar · Araw ng Kalayaan',
      }),
      makeNationalHoliday({
        id: 'ph_rizal_day',
        name: 'Rizal Day',
        shortTitle: 'Observing Rizal Day',
        countryName: 'the Philippines',
        month: 12,
        day: 30,
        windowBefore: 0,
        windowAfter: 0,
        bannerImageUrl: BANNER.newYear,
        bannerCaption: 'Philippines Official Calendar · Rizal Day',
      }),
    ],
  },

  JP: {
    code: 'JP',
    name: 'Japan',
    flag: '🇯🇵',
    hemisphere: 'north',
    currency: 'JPY',
    locale: 'ja-JP',
    regionLabel: 'Japan National Holiday Calendar',
    dialCodes: ['+81'],
    timeZonePrefixes: ['Asia/Tokyo'],
    observesValentines: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'jp_golden_week',
        name: 'Golden Week',
        localName: 'ゴールデンウィーク',
        shortTitle: 'Happy Golden Week',
        countryName: 'Japan',
        month: 5,
        day: 3,
        windowBefore: 4,
        windowAfter: 2,
        bannerImageUrl: BANNER.easter,
        accentHex: '#b91c1c',
        emailAccentText: '#991b1b',
        bannerCaption: 'Japan Official Calendar · Golden Week',
      }),
      makeNationalHoliday({
        id: 'jp_culture_day',
        name: 'Culture Day',
        localName: '文化の日',
        shortTitle: 'Happy Culture Day',
        countryName: 'Japan',
        month: 11,
        day: 3,
        windowBefore: 1,
        windowAfter: 0,
        bannerImageUrl: BANNER.halloween,
        accentHex: '#9a3412',
        emailAccentText: '#9a3412',
        bannerCaption: 'Japan Official Calendar · Bunka no Hi',
      }),
    ],
  },

  KR: {
    code: 'KR',
    name: 'South Korea',
    flag: '🇰🇷',
    hemisphere: 'north',
    currency: 'KRW',
    locale: 'ko-KR',
    regionLabel: 'South Korea Official Public Calendar',
    dialCodes: ['+82'],
    timeZonePrefixes: ['Asia/Seoul'],
    observesChristmas: true,
    observesLunarNewYear: true,
    observesMidAutumn: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'kr_liberation_day',
        name: 'Liberation Day',
        localName: '광복절',
        shortTitle: 'Happy Liberation Day',
        countryName: 'South Korea',
        month: 8,
        day: 15,
        windowBefore: 1,
        windowAfter: 0,
        bannerCaption: 'South Korea Official Calendar · Gwangbokjeol',
      }),
    ],
  },

  VN: {
    code: 'VN',
    name: 'Vietnam',
    flag: '🇻🇳',
    hemisphere: 'tropical',
    currency: 'VND',
    locale: 'vi-VN',
    regionLabel: 'Vietnam Official Public Calendar',
    dialCodes: ['+84'],
    timeZonePrefixes: ['Asia/Ho_Chi_Minh', 'Asia/Saigon'],
    observesLunarNewYear: true,
    observesMidAutumn: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'vn_national_day',
        name: 'National Day',
        localName: 'Quốc khánh',
        shortTitle: 'Happy National Day',
        countryName: 'Vietnam',
        month: 9,
        day: 2,
        windowBefore: 1,
        windowAfter: 0,
        accentHex: '#b91c1c',
        emailAccentText: '#991b1b',
        bannerCaption: 'Vietnam Official Calendar · Quốc khánh',
      }),
    ],
  },

  AE: {
    code: 'AE',
    name: 'United Arab Emirates',
    flag: '🇦🇪',
    hemisphere: 'north',
    currency: 'AED',
    locale: 'en-AE',
    regionLabel: 'UAE Official Public Calendar',
    dialCodes: ['+971'],
    timeZonePrefixes: ['Asia/Dubai'],
    observesEid: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'ae_national_day',
        name: 'Eid Al Etihad (UAE National Day)',
        localName: 'عيد الاتحاد',
        shortTitle: 'Happy UAE National Day',
        countryName: 'the United Arab Emirates',
        month: 12,
        day: 2,
        windowBefore: 2,
        windowAfter: 1,
        bannerImageUrl: BANNER.eid,
        accentHex: '#0f766e',
        emailAccentText: '#0f5c56',
        bannerCaption: 'UAE Official Calendar · Eid Al Etihad',
      }),
    ],
  },

  SA: {
    code: 'SA',
    name: 'Saudi Arabia',
    flag: '🇸🇦',
    hemisphere: 'north',
    currency: 'SAR',
    locale: 'ar-SA',
    regionLabel: 'Saudi Arabia Official Public Calendar',
    dialCodes: ['+966'],
    timeZonePrefixes: ['Asia/Riyadh'],
    observesEid: true,
    holidays: [
      makeNationalHoliday({
        id: 'sa_founding_day',
        name: 'Saudi Founding Day',
        shortTitle: 'Happy Founding Day',
        countryName: 'Saudi Arabia',
        month: 2,
        day: 22,
        windowBefore: 1,
        windowAfter: 0,
        bannerImageUrl: BANNER.eid,
        accentHex: '#047857',
        emailAccentText: '#065f46',
        bannerCaption: 'Saudi Arabia Official Calendar · Founding Day',
      }),
      makeNationalHoliday({
        id: 'sa_national_day',
        name: 'Saudi National Day',
        shortTitle: 'Happy Saudi National Day',
        countryName: 'Saudi Arabia',
        month: 9,
        day: 23,
        windowBefore: 1,
        windowAfter: 0,
        bannerImageUrl: BANNER.eid,
        accentHex: '#047857',
        emailAccentText: '#065f46',
        bannerCaption: 'Saudi Arabia Official Calendar · National Day',
      }),
    ],
  },

  EG: {
    code: 'EG',
    name: 'Egypt',
    flag: '🇪🇬',
    hemisphere: 'north',
    currency: 'EGP',
    locale: 'en-EG',
    regionLabel: 'Egypt Official Public Calendar',
    dialCodes: ['+20'],
    timeZonePrefixes: ['Africa/Cairo'],
    observesEid: true,
    holidays: [
      makeNationalHoliday({
        id: 'eg_revolution_day',
        name: 'Revolution Day',
        shortTitle: 'Happy Revolution Day',
        countryName: 'Egypt',
        month: 7,
        day: 23,
        windowBefore: 1,
        windowAfter: 0,
        bannerImageUrl: BANNER.eid,
        bannerCaption: 'Egypt Official Calendar · Revolution Day',
      }),
    ],
  },

  PK: {
    code: 'PK',
    name: 'Pakistan',
    flag: '🇵🇰',
    hemisphere: 'north',
    currency: 'PKR',
    locale: 'en-PK',
    regionLabel: 'Pakistan Official Public Calendar',
    dialCodes: ['+92'],
    timeZonePrefixes: ['Asia/Karachi'],
    observesEid: true,
    holidays: [
      makeNationalHoliday({
        id: 'pk_independence',
        name: 'Independence Day',
        shortTitle: 'Happy Independence Day',
        countryName: 'Pakistan',
        month: 8,
        day: 14,
        windowBefore: 1,
        windowAfter: 0,
        accentHex: '#047857',
        emailAccentText: '#065f46',
        bannerCaption: 'Pakistan Official Calendar · Independence Day',
      }),
    ],
  },

  DE: {
    code: 'DE',
    name: 'Germany',
    flag: '🇩🇪',
    hemisphere: 'north',
    currency: 'EUR',
    locale: 'de-DE',
    regionLabel: 'Germany Official Public Calendar',
    dialCodes: ['+49'],
    timeZonePrefixes: ['Europe/Berlin'],
    observesChristmas: true,
    observesBoxingDay: true,
    observesEaster: true,
    observesValentines: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'de_unity_day',
        name: 'Day of German Unity',
        localName: 'Tag der Deutschen Einheit',
        shortTitle: 'German Unity Day',
        countryName: 'Germany',
        month: 10,
        day: 3,
        windowBefore: 1,
        windowAfter: 0,
        bannerCaption: 'Germany Official Calendar · Tag der Deutschen Einheit',
      }),
      makeBoxingDayHoliday('Germany', false, 'Zweiter Weihnachtstag'),
    ],
  },

  FR: {
    code: 'FR',
    name: 'France',
    flag: '🇫🇷',
    hemisphere: 'north',
    currency: 'EUR',
    locale: 'fr-FR',
    regionLabel: 'France Official Public Calendar',
    dialCodes: ['+33'],
    timeZonePrefixes: ['Europe/Paris'],
    observesChristmas: true,
    observesEaster: true,
    observesValentines: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'fr_bastille_day',
        name: 'Bastille Day',
        localName: 'Fête Nationale',
        shortTitle: 'Joyeux 14 Juillet',
        countryName: 'France',
        month: 7,
        day: 14,
        windowBefore: 2,
        windowAfter: 0,
        bannerCaption: 'France Official Calendar · Fête Nationale',
      }),
    ],
  },

  IT: {
    code: 'IT',
    name: 'Italy',
    flag: '🇮🇹',
    hemisphere: 'north',
    currency: 'EUR',
    locale: 'it-IT',
    regionLabel: 'Italy Official Public Calendar',
    dialCodes: ['+39'],
    timeZonePrefixes: ['Europe/Rome'],
    observesChristmas: true,
    observesBoxingDay: true,
    observesEaster: true,
    observesValentines: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'it_republic_day',
        name: 'Republic Day',
        localName: 'Festa della Repubblica',
        shortTitle: 'Buona Festa della Repubblica',
        countryName: 'Italy',
        month: 6,
        day: 2,
        windowBefore: 1,
        windowAfter: 0,
        accentHex: '#047857',
        emailAccentText: '#065f46',
        bannerCaption: 'Italy Official Calendar · Festa della Repubblica',
      }),
      makeBoxingDayHoliday('Italy', false, 'Santo Stefano'),
    ],
  },

  ES: {
    code: 'ES',
    name: 'Spain',
    flag: '🇪🇸',
    hemisphere: 'north',
    currency: 'EUR',
    locale: 'es-ES',
    regionLabel: 'Spain Official Public Calendar',
    dialCodes: ['+34'],
    timeZonePrefixes: ['Europe/Madrid'],
    observesChristmas: true,
    observesEaster: true,
    observesValentines: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'es_national_day',
        name: 'National Day of Spain',
        localName: 'Fiesta Nacional de España',
        shortTitle: 'Feliz Día de la Hispanidad',
        countryName: 'Spain',
        month: 10,
        day: 12,
        windowBefore: 1,
        windowAfter: 0,
        accentHex: '#b91c1c',
        emailAccentText: '#991b1b',
        bannerCaption: 'Spain Official Calendar · Fiesta Nacional',
      }),
    ],
  },

  CH: {
    code: 'CH',
    name: 'Switzerland',
    flag: '🇨🇭',
    hemisphere: 'north',
    currency: 'CHF',
    locale: 'en-CH',
    regionLabel: 'Switzerland Federal Calendar',
    dialCodes: ['+41'],
    timeZonePrefixes: ['Europe/Zurich'],
    observesChristmas: true,
    observesBoxingDay: true,
    observesEaster: true,
    observesValentines: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'ch_national_day',
        name: 'Swiss National Day',
        localName: 'Bundesfeiertag',
        shortTitle: 'Happy Swiss National Day',
        countryName: 'Switzerland',
        month: 8,
        day: 1,
        windowBefore: 2,
        windowAfter: 0,
        accentHex: '#b91c1c',
        emailAccentText: '#991b1b',
        bannerCaption: 'Switzerland Official Calendar · August 1',
      }),
      makeBoxingDayHoliday('Switzerland', false, "St. Stephen's Day"),
    ],
  },

  IE: {
    code: 'IE',
    name: 'Ireland',
    flag: '🇮🇪',
    hemisphere: 'north',
    currency: 'EUR',
    locale: 'en-IE',
    regionLabel: 'Ireland Official Public Calendar',
    dialCodes: ['+353'],
    timeZonePrefixes: ['Europe/Dublin'],
    observesChristmas: true,
    observesBoxingDay: true,
    observesEaster: true,
    observesHalloween: true,
    observesValentines: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'ie_st_patricks',
        name: "St. Patrick's Day",
        localName: 'Lá Fhéile Pádraig',
        shortTitle: "Happy St. Patrick's Day",
        countryName: 'Ireland',
        month: 3,
        day: 17,
        windowBefore: 2,
        windowAfter: 0,
        bannerImageUrl: BANNER.easter,
        accentHex: '#047857',
        emailAccentText: '#065f46',
        bannerCaption: "Ireland Official Calendar · St. Patrick's Day",
      }),
      makeBoxingDayHoliday('Ireland', false, "St. Stephen's Day"),
    ],
  },

  NL: {
    code: 'NL',
    name: 'Netherlands',
    flag: '🇳🇱',
    hemisphere: 'north',
    currency: 'EUR',
    locale: 'nl-NL',
    regionLabel: 'Netherlands Official Public Calendar',
    dialCodes: ['+31'],
    timeZonePrefixes: ['Europe/Amsterdam'],
    observesChristmas: true,
    observesBoxingDay: true,
    observesEaster: true,
    observesValentines: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'nl_kings_day',
        name: "King's Day",
        localName: 'Koningsdag',
        shortTitle: "Happy King's Day",
        countryName: 'the Netherlands',
        month: 4,
        day: 27,
        windowBefore: 1,
        windowAfter: 0,
        accentHex: '#c2410c',
        emailAccentText: '#9a3412',
        bannerCaption: 'Netherlands Official Calendar · Koningsdag',
      }),
      makeBoxingDayHoliday('the Netherlands', false, 'Tweede Kerstdag'),
    ],
  },

  BR: {
    code: 'BR',
    name: 'Brazil',
    flag: '🇧🇷',
    hemisphere: 'south',
    currency: 'BRL',
    locale: 'pt-BR',
    regionLabel: 'Brazil Official National Calendar',
    dialCodes: ['+55'],
    timeZonePrefixes: ['America/Sao_Paulo', 'America/Rio_Branco', 'America/Fortaleza'],
    observesChristmas: true,
    observesEaster: true,
    observesValentines: true,
    observesWomensDay: true,
    holidays: [
      {
        id: 'br_carnival',
        name: 'Carnival',
        localName: 'Carnaval',
        shortTitle: 'Happy Carnival',
        category: 'cultural',
        mapsToHolidayId: 'new_year',
        badgeText: 'Brazil Cultural Holiday',
        tagline: 'Celebrating joy, rhythm, and vibrant culture',
        resolveDate: (year) => addDaysToMonthDay(getEasterDateObj(year), -47),
        windowBefore: 2,
        windowAfter: 1,
        bannerImageUrl: BANNER.summerFestive,
        bannerAlt: 'Sunlit coastal terrace celebrating vibrant summer Carnival season in Brazil',
        bannerCaption: 'Brazil Official Calendar · Carnaval',
        emailKickerLabel: 'Brazil Carnival Edition · Private Client Letter',
        accentHex: '#047857',
        goldHex: '#eab308',
        emailCanvasBg: '#f3f6f4',
        emailTintBg: '#f2f9f5',
        emailTintBorder: '#cbe0d4',
        emailAccentText: '#065f46',
        emailSubject: 'Happy Carnival from First Pacific Bank — Brazil Holiday Notice',
        emailHeadline: 'Wishing You a Vibrant & Joyful Carnival',
        emailParagraphs: [
          'Happy Carnival to our clients across Brazil! Wishing you a radiant celebration filled with music, warmth, and cherished time with family and friends.',
          'Please note local banking rails observe Carnival holiday hours while your First Pacific Bank account stays open 24/7.',
        ],
        smsMessage: 'Happy Carnival from First Pacific Bank! Enjoy a vibrant, joyful celebration across Brazil.',
        noticeTitle: 'Happy Carnival',
        noticeMessage: 'Celebrating Carnival in Brazil. Digital banking remains open 24/7 during holiday hours.',
      },
      makeNationalHoliday({
        id: 'br_independence',
        name: 'Independence Day',
        localName: 'Sete de Setembro',
        shortTitle: 'Happy Independence Day',
        countryName: 'Brazil',
        month: 9,
        day: 7,
        windowBefore: 1,
        windowAfter: 0,
        accentHex: '#047857',
        emailAccentText: '#065f46',
        bannerCaption: 'Brazil Official Calendar · Sete de Setembro',
      }),
    ],
  },

  MX: {
    code: 'MX',
    name: 'Mexico',
    flag: '🇲🇽',
    hemisphere: 'north',
    currency: 'MXN',
    locale: 'es-MX',
    regionLabel: 'Mexico Official Public Calendar',
    dialCodes: ['+52'],
    timeZonePrefixes: ['America/Mexico_City', 'America/Cancun', 'America/Tijuana'],
    observesChristmas: true,
    observesEaster: true,
    observesValentines: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'mx_independence',
        name: 'Independence Day',
        localName: 'Día de la Independencia',
        shortTitle: '¡Viva México!',
        countryName: 'Mexico',
        month: 9,
        day: 16,
        windowBefore: 2,
        windowAfter: 0,
        accentHex: '#047857',
        emailAccentText: '#065f46',
        bannerCaption: 'Mexico Official Calendar · Día de la Independencia',
      }),
      {
        id: 'mx_dia_de_los_muertos',
        name: 'Día de los Muertos',
        localName: 'Día de los Muertos',
        shortTitle: 'Día de los Muertos',
        category: 'cultural',
        mapsToHolidayId: 'halloween',
        badgeText: 'Mexico Cultural Heritage',
        tagline: 'Honoring family, memory & cherished traditions',
        month: 11,
        day: 2,
        windowBefore: 2,
        windowAfter: 0,
        bannerImageUrl: BANNER.diwali,
        bannerAlt: 'Warm glowing candlelight and marigold petals celebrating Día de los Muertos',
        bannerCaption: 'Mexico Official Calendar · Día de los Muertos',
        emailKickerLabel: 'Cultural Heritage · Día de los Muertos',
        accentHex: '#c2410c',
        goldHex: '#f59e0b',
        emailCanvasBg: '#f6f3ef',
        emailTintBg: '#fdf7f0',
        emailTintBorder: '#e8d5be',
        emailAccentText: '#9a3412',
        emailSubject: 'Honoring Día de los Muertos — First Pacific Bank',
        emailHeadline: 'Remembering Loved Ones With Warmth & Reverence',
        emailParagraphs: [
          'As marigold petals and warm candles illuminate homes across Mexico for Día de los Muertos, First Pacific Bank joins you in honoring cherished memories and enduring family heritage.',
          'Our digital portal remains available around the clock during local holiday schedules.',
        ],
        smsMessage: 'Warm wishes from First Pacific Bank as Mexico honors Día de los Muertos with remembrance and love.',
        noticeTitle: 'Día de los Muertos',
        noticeMessage: 'Honoring family heritage and remembrance across Mexico today.',
      },
    ],
  },

  NZ: {
    code: 'NZ',
    name: 'New Zealand',
    flag: '🇳🇿',
    hemisphere: 'south',
    currency: 'NZD',
    locale: 'en-NZ',
    regionLabel: 'New Zealand Official Public Calendar',
    dialCodes: ['+64'],
    timeZonePrefixes: ['Pacific/Auckland', 'Pacific/Chatham'],
    observesChristmas: true,
    observesBoxingDay: true,
    observesEaster: true,
    observesValentines: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'nz_waitangi',
        name: 'Waitangi Day',
        shortTitle: 'Happy Waitangi Day',
        countryName: 'New Zealand',
        month: 2,
        day: 6,
        windowBefore: 1,
        windowAfter: 0,
        bannerImageUrl: BANNER.summerFestive,
        bannerCaption: 'New Zealand Official Calendar · Waitangi Day',
      }),
      makeNationalHoliday({
        id: 'nz_matariki',
        name: 'Matariki (Māori New Year)',
        shortTitle: 'Mānawatia a Matariki',
        countryName: 'New Zealand',
        resolveDate: (year) => MATARIKI_DATES[year] || null,
        windowBefore: 1,
        windowAfter: 0,
        bannerImageUrl: BANNER.newYear,
        bannerCaption: 'New Zealand Official Calendar · Matariki',
      }),
      makeBoxingDayHoliday('New Zealand', true),
    ],
  },

  TR: {
    code: 'TR',
    name: 'Turkey',
    flag: '🇹🇷',
    hemisphere: 'north',
    currency: 'TRY',
    locale: 'tr-TR',
    regionLabel: 'Türkiye Official Public Calendar',
    dialCodes: ['+90'],
    timeZonePrefixes: ['Europe/Istanbul'],
    observesEid: true,
    observesWomensDay: true,
    holidays: [
      makeNationalHoliday({
        id: 'tr_republic_day',
        name: 'Republic Day',
        localName: 'Cumhuriyet Bayramı',
        shortTitle: 'Happy Republic Day',
        countryName: 'Türkiye',
        month: 10,
        day: 29,
        windowBefore: 1,
        windowAfter: 0,
        accentHex: '#b91c1c',
        emailAccentText: '#991b1b',
        bannerCaption: 'Türkiye Official Calendar · Cumhuriyet Bayramı',
      }),
    ],
  },

  HK: {
    code: 'HK',
    name: 'Hong Kong',
    flag: '🇭🇰',
    hemisphere: 'north',
    currency: 'HKD',
    locale: 'en-HK',
    regionLabel: 'Hong Kong SAR Public Calendar',
    dialCodes: ['+852'],
    timeZonePrefixes: ['Asia/Hong_Kong'],
    observesChristmas: true,
    observesBoxingDay: true,
    observesEaster: true,
    observesLunarNewYear: true,
    observesMidAutumn: true,
    holidays: [makeBoxingDayHoliday('Hong Kong', false)],
  },
};

// ─── Country Name / Alias Lookup ──────────────────────────────────────────────

const COUNTRY_NAME_ALIASES: Record<string, string> = {
  'us': 'US', 'usa': 'US', 'united states': 'US', 'united states of america': 'US', 'america': 'US',
  'au': 'AU', 'aus': 'AU', 'australia': 'AU', 'nsw': 'AU', 'new south wales': 'AU', 'sydney': 'AU', 'melbourne': 'AU', 'brisbane': 'AU', 'perth': 'AU',
  'gb': 'GB', 'uk': 'GB', 'united kingdom': 'GB', 'great britain': 'GB', 'england': 'GB', 'scotland': 'GB', 'wales': 'GB', 'london': 'GB',
  'ca': 'CA', 'can': 'CA', 'canada': 'CA', 'toronto': 'CA', 'vancouver': 'CA', 'montreal': 'CA',
  'ng': 'NG', 'nga': 'NG', 'nigeria': 'NG', 'lagos': 'NG', 'abuja': 'NG',
  'gh': 'GH', 'gha': 'GH', 'ghana': 'GH', 'accra': 'GH',
  'ke': 'KE', 'ken': 'KE', 'kenya': 'KE', 'nairobi': 'KE',
  'za': 'ZA', 'zaf': 'ZA', 'south africa': 'ZA', 'johannesburg': 'ZA', 'cape town': 'ZA',
  'in': 'IN', 'ind': 'IN', 'india': 'IN', 'mumbai': 'IN', 'delhi': 'IN', 'bengaluru': 'IN', 'bangalore': 'IN',
  'cn': 'CN', 'chn': 'CN', 'china': 'CN', 'beijing': 'CN', 'shanghai': 'CN',
  'sg': 'SG', 'sgp': 'SG', 'singapore': 'SG',
  'my': 'MY', 'mys': 'MY', 'malaysia': 'MY', 'kuala lumpur': 'MY',
  'id': 'ID', 'idn': 'ID', 'indonesia': 'ID', 'jakarta': 'ID',
  'ph': 'PH', 'phl': 'PH', 'philippines': 'PH', 'manila': 'PH',
  'jp': 'JP', 'jpn': 'JP', 'japan': 'JP', 'tokyo': 'JP',
  'kr': 'KR', 'kor': 'KR', 'south korea': 'KR', 'korea': 'KR', 'seoul': 'KR',
  'vn': 'VN', 'vnm': 'VN', 'vietnam': 'VN',
  'ae': 'AE', 'uae': 'AE', 'united arab emirates': 'AE', 'dubai': 'AE', 'abu dhabi': 'AE',
  'sa': 'SA', 'sau': 'SA', 'saudi arabia': 'SA', 'riyadh': 'SA',
  'eg': 'EG', 'egy': 'EG', 'egypt': 'EG', 'cairo': 'EG',
  'pk': 'PK', 'pak': 'PK', 'pakistan': 'PK', 'karachi': 'PK', 'lahore': 'PK',
  'de': 'DE', 'deu': 'DE', 'germany': 'DE', 'deutschland': 'DE', 'berlin': 'DE',
  'fr': 'FR', 'fra': 'FR', 'france': 'FR', 'paris': 'FR',
  'it': 'IT', 'ita': 'IT', 'italy': 'IT', 'italia': 'IT', 'rome': 'IT',
  'es': 'ES', 'esp': 'ES', 'spain': 'ES', 'españa': 'ES', 'madrid': 'ES',
  'ch': 'CH', 'che': 'CH', 'switzerland': 'CH', 'zurich': 'CH', 'geneva': 'CH',
  'ie': 'IE', 'irl': 'IE', 'ireland': 'IE', 'dublin': 'IE',
  'nl': 'NL', 'nld': 'NL', 'netherlands': 'NL', 'holland': 'NL', 'amsterdam': 'NL',
  'br': 'BR', 'bra': 'BR', 'brazil': 'BR', 'brasil': 'BR',
  'mx': 'MX', 'mex': 'MX', 'mexico': 'MX', 'méxico': 'MX',
  'nz': 'NZ', 'nzl': 'NZ', 'new zealand': 'NZ', 'auckland': 'NZ',
  'tr': 'TR', 'tur': 'TR', 'turkey': 'TR', 'türkiye': 'TR', 'istanbul': 'TR',
  'hk': 'HK', 'hkg': 'HK', 'hong kong': 'HK',
};

export function normalizeCountryCode(raw: unknown): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase().replace(/[.,]/g, '');
  if (!cleaned) return null;
  if (COUNTRY_NAME_ALIASES[cleaned]) return COUNTRY_NAME_ALIASES[cleaned];
  const upper = cleaned.toUpperCase();
  if (upper.length === 2 && /^[A-Z]{2}$/.test(upper)) {
    return upper === 'UK' ? 'GB' : upper;
  }
  // Check if any known country name appears as a word in the string
  for (const [alias, code] of Object.entries(COUNTRY_NAME_ALIASES)) {
    if (alias.length >= 4 && new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(cleaned)) {
      return code;
    }
  }
  return null;
}

export function detectCountryFromPhone(phone: unknown): string | null {
  if (!phone || typeof phone !== 'string') return null;
  const normalized = phone.trim().replace(/[\s\-()]/g, '');
  if (!normalized.startsWith('+')) return null;

  // Match longest international dialing prefix first
  const candidates: Array<{ prefix: string; code: string }> = [];
  for (const profile of Object.values(COUNTRY_CALENDARS)) {
    for (const dial of profile.dialCodes) {
      candidates.push({ prefix: dial, code: profile.code });
    }
  }
  candidates.sort((a, b) => b.prefix.length - a.prefix.length);

  for (const c of candidates) {
    if (normalized.startsWith(c.prefix)) {
      // Disambiguate +1 only after explicit country/address checks
      return c.code;
    }
  }
  return null;
}

export function detectCountryFromBrowser(): string | null {
  if (typeof Intl === 'undefined') return null;
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz) {
      for (const profile of Object.values(COUNTRY_CALENDARS)) {
        if (profile.timeZonePrefixes.some((p) => tz.startsWith(p))) {
          return profile.code;
        }
      }
    }
  } catch {}
  try {
    if (typeof navigator !== 'undefined' && navigator.language) {
      const parts = navigator.language.split('-');
      if (parts.length >= 2) {
        const region = parts[1].toUpperCase();
        if (region.length === 2 && /^[A-Z]{2}$/.test(region)) return region === 'UK' ? 'GB' : region;
      }
    }
  } catch {}
  return null;
}

export interface UserCountryDetectionResult {
  code: string;
  source: 'addressCountry' | 'country' | 'address' | 'phone' | 'browser' | 'default';
}

export function detectUserCountry(userLike?: any, options?: { allowBrowserFallback?: boolean }): UserCountryDetectionResult {
  if (userLike && typeof userLike === 'object') {
    const p = userLike.profile || {};
    // 1. Explicit country field
    const explicitFields = [
      userLike.addressCountry,
      p.addressCountry,
      userLike.countryCode,
      p.countryCode,
      typeof userLike.country === 'string' ? userLike.country : userLike.country?.code || userLike.country?.name,
      typeof p.country === 'string' ? p.country : p.country?.code || p.country?.name,
      userLike.citizenship,
      p.citizenship,
      userLike.nationality,
      p.nationality,
    ];
    for (const f of explicitFields) {
      const code = normalizeCountryCode(f);
      if (code) return { code, source: 'addressCountry' };
    }

    // 2. Full street/city/country address string
    const addressStrings = [userLike.address, p.address, userLike.homeAddress, p.homeAddress];
    for (const addr of addressStrings) {
      const code = normalizeCountryCode(addr);
      if (code) return { code, source: 'address' };
    }

    // 3. International phone dialing prefix
    const phoneStrings = [userLike.phone, p.phone, userLike.workPhone, p.workPhone];
    for (const ph of phoneStrings) {
      const code = detectCountryFromPhone(ph);
      if (code) return { code, source: 'phone' };
    }
  }

  // 4. Optional browser timezone/locale fallback (client-side only)
  if (options?.allowBrowserFallback) {
    const browserCode = detectCountryFromBrowser();
    if (browserCode) return { code: browserCode, source: 'browser' };
  }

  return { code: 'US', source: 'default' };
}

export function getCountryCalendarProfile(countryCode?: string | null): CountryCalendarProfile {
  const normalized = normalizeCountryCode(countryCode) || 'US';
  if (COUNTRY_CALENDARS[normalized]) return COUNTRY_CALENDARS[normalized];

  // Clean universal fallback profile for countries outside our 33 built-ins (still pairs with live Nager.Date public holidays!)
  let displayName = normalized;
  try {
    if (typeof Intl !== 'undefined' && (Intl as any).DisplayNames) {
      const dn = new (Intl as any).DisplayNames(['en'], { type: 'region' });
      displayName = dn.of(normalized) || normalized;
    }
  } catch {}

  const flag =
    normalized.length === 2 && /^[A-Z]{2}$/.test(normalized)
      ? String.fromCodePoint(...[...normalized].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))
      : '🌐';

  return {
    code: normalized,
    name: displayName,
    flag,
    hemisphere: 'north',
    currency: 'USD',
    locale: 'en-US',
    regionLabel: `${displayName} Official Holiday Calendar`,
    dialCodes: [],
    timeZonePrefixes: [],
    observesChristmas: true,
    observesEaster: true,
    observesValentines: true,
    observesWomensDay: true,
    holidays: [],
  };
}

export function getAllSupportedCountries(): Array<{ code: string; name: string; flag: string; hemisphere: Hemisphere; regionLabel: string }> {
  return Object.values(COUNTRY_CALENDARS)
    .map((c) => ({
      code: c.code,
      name: c.name,
      flag: c.flag,
      hemisphere: c.hemisphere,
      regionLabel: c.regionLabel,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// ─── Season Calculation (Hemisphere-Aware!) ───────────────────────────────────

export function getCountrySeasonInfo(country: CountryCalendarProfile, date: Date = new Date()): CountrySeasonInfo {
  const m = date.getMonth() + 1;
  if (country.hemisphere === 'tropical') {
    const isDry = m === 11 || m === 12 || m <= 3;
    return {
      seasonName: isDry ? 'Dry Season' : 'Wet Season',
      label: isDry ? `${country.name} Dry & Festive Season` : `${country.name} Green Season`,
      description: isDry
        ? `Bright dry-season days and festive gatherings across ${country.name}.`
        : `Refreshing tropical rains and vibrant community season across ${country.name}.`,
      accentHex: isDry ? '#b45309' : '#0f766e',
    };
  }

  const isSouth = country.hemisphere === 'south';
  if (m === 12 || m === 1 || m === 2) {
    return isSouth
      ? {
          seasonName: 'Summer',
          label: `${country.name} Summer Season`,
          description: `Sunlit summer holidays and coastal gatherings across ${country.name}.`,
          accentHex: '#0284c7',
        }
      : {
          seasonName: 'Winter',
          label: `${country.name} Winter Season`,
          description: `Warm festive cheer and winter traditions across ${country.name}.`,
          accentHex: '#1e3a8a',
        };
  }
  if (m >= 3 && m <= 5) {
    return isSouth
      ? {
          seasonName: 'Autumn',
          label: `${country.name} Autumn Season`,
          description: `Crisp autumn harvests and calm reflection across ${country.name}.`,
          accentHex: '#b45309',
        }
      : {
          seasonName: 'Spring',
          label: `${country.name} Spring Season`,
          description: `Renewal, blossoms, and brighter days across ${country.name}.`,
          accentHex: '#047857',
        };
  }
  if (m >= 6 && m <= 8) {
    return isSouth
      ? {
          seasonName: 'Winter',
          label: `${country.name} Winter Season`,
          description: `Mid-year winter gatherings and quiet warmth across ${country.name}.`,
          accentHex: '#1e3a8a',
        }
      : {
          seasonName: 'Summer',
          label: `${country.name} Summer Season`,
          description: `Bright summer travel, heritage, and long sunlit evenings across ${country.name}.`,
          accentHex: '#0284c7',
        };
  }
  return isSouth
    ? {
        seasonName: 'Spring',
        label: `${country.name} Spring Season`,
        description: `Fresh spring renewal and outdoor celebrations across ${country.name}.`,
        accentHex: '#047857',
      }
    : {
        seasonName: 'Autumn',
        label: `${country.name} Autumn Season`,
        description: `Golden autumn harvests and gratitude across ${country.name}.`,
        accentHex: '#b45309',
      };
}

// ─── Build Universal Specs Localized to Country & Hemisphere ──────────────────

function buildUniversalCountryHolidays(country: CountryCalendarProfile, year: number): CountryHolidaySpec[] {
  const isSouth = country.hemisphere === 'south';
  const specs: CountryHolidaySpec[] = [];

  // New Year's Day (always observed globally, localized for hemisphere!)
  specs.push({
    id: 'new_year',
    name: "New Year's Day",
    shortTitle: 'Happy New Year',
    category: 'civic',
    mapsToHolidayId: 'new_year',
    badgeText: `${country.name} · New Year`,
    tagline: isSouth ? `Sunlit summer horizons for ${country.name}` : `New horizons & continued success in ${country.name}`,
    month: 1,
    day: 1,
    windowBefore: 5, // Dec 27 – Jan 4
    windowAfter: 3,
    bannerImageUrl: isSouth ? BANNER.summerFestive : BANNER.newYear,
    bannerAlt: isSouth
      ? `Sunlit summer harbor terrace celebrating the New Year in ${country.name}`
      : 'Golden New Year fireworks illuminating a metropolitan financial skyline over calm harbor water',
    bannerCaption: isSouth ? `${country.name} Summer Edition · Happy New Year` : `${country.name} Official Calendar · New Year Edition`,
    emailKickerLabel: `${country.name} New Year Letter · Private Client Relations`,
    accentHex: isSouth ? '#0284c7' : '#b45309',
    goldHex: '#d4af37',
    emailCanvasBg: isSouth ? '#f2f6f9' : '#f5f4f0',
    emailTintBg: isSouth ? '#f2f8fc' : '#fcfaf2',
    emailTintBorder: isSouth ? '#cfe0ec' : '#e6dcc0',
    emailAccentText: isSouth ? '#0369a1' : '#8a4c09',
    emailSubject: `Happy New Year from First Pacific Bank — ${country.name} Edition`,
    emailHeadline: isSouth
      ? `Welcoming a Bright Summer New Year in ${country.name}`
      : 'Stepping Into the New Year With Confidence & Clarity',
    emailParagraphs: [
      `Happy New Year from all of us at First Pacific Bank! As a fresh chapter begins across ${country.name}, we thank you sincerely for your partnership and trust.`,
      isSouth
        ? `Whether you are unwinding along the coast this summer or planning bold 2027 goals, our global treasury and digital banking teams are right beside you 24/7.`
        : `May the new year unlock bold opportunities, steady growth, and moments of celebration for you, your family, and your enterprise.`,
    ],
    smsMessage: `Happy New Year from First Pacific Bank! Wishing our clients in ${country.name} a radiant year ahead.`,
    noticeTitle: 'Happy New Year from First Pacific Bank',
    noticeMessage: `Celebrating the New Year across ${country.name} with wishes for clarity, health, and prosperity.`,
  });

  if (country.observesChristmas !== false) {
    specs.push({
      id: 'christmas',
      name: isSouth ? 'Summer Christmas & Festive Season' : 'Christmas & Festive Season',
      shortTitle: 'Merry Christmas',
      category: 'religious',
      mapsToHolidayId: 'christmas',
      badgeText: isSouth ? `${country.name} Summer Festive` : `${country.name} Festive Season`,
      tagline: isSouth ? 'Warm summer Christmas wishes from First Pacific Bank' : 'Warmest holiday wishes from First Pacific Bank',
      month: 12,
      day: 25,
      windowBefore: 7, // Dec 18 – Dec 25 (Dec 26 handled by Boxing Day in Commonwealth/EU countries!)
      windowAfter: country.observesBoxingDay ? 0 : 1,
      bannerImageUrl: isSouth ? BANNER.summerFestive : BANNER.christmas,
      bannerAlt: isSouth
        ? `Bright sunlit harbor terrace celebrating summer Christmas in ${country.name}`
        : 'First Pacific Bank grand marble atrium illuminated with a Christmas evergreen tree and warm gold lights',
      bannerCaption: isSouth ? `${country.name} Summer Atrium · Festive Season Edition` : `${country.name} Winter Atrium · Festive Season Edition`,
      emailKickerLabel: isSouth ? `${country.name} Summer Greetings · Private Client Letter` : `${country.name} Season’s Greetings · Private Client Letter`,
      accentHex: isSouth ? '#0e7490' : '#b91c1c',
      goldHex: '#d4af37',
      emailCanvasBg: isSouth ? '#f3f7f8' : '#f6f4f1',
      emailTintBg: isSouth ? '#f1f8fa' : '#fdf8f6',
      emailTintBorder: isSouth ? '#cbe0e6' : '#e8d7d2',
      emailAccentText: isSouth ? '#0c5f75' : '#8f1d1d',
      emailSubject: isSouth
        ? `Merry Christmas from First Pacific Bank — ${country.name} Summer Edition`
        : `Merry Christmas from First Pacific Bank — Warmest Season’s Greetings`,
      emailHeadline: isSouth
        ? `Warm Summer Christmas Wishes Across ${country.name}`
        : 'Wishing You Joy, Peace & Enduring Prosperity This Christmas',
      emailParagraphs: [
        isSouth
          ? `As bright summer days and festive gatherings fill ${country.name}, everyone at First Pacific Bank wishes you a joyful Merry Christmas surrounded by the people who matter most.`
          : `As festive lights brighten the season across ${country.name}, everyone at First Pacific Bank extends our heartfelt wishes for a joyful Merry Christmas surrounded by the people who matter most.`,
        'Thank you for entrusting us with your financial milestones throughout the year. May the holidays bring warmth to your home, clarity to your ambitions, and abundant good fortune into the coming year.',
        `Local banking desks in ${country.name} follow official holiday hours, while your First Pacific Bank cards, vault, and global transfer rails remain open 24/7.`,
      ],
      smsMessage: isSouth
        ? `Merry Christmas from First Pacific Bank! Enjoy warm summer celebrations and lasting joy across ${country.name}.`
        : `Merry Christmas from First Pacific Bank! May your home be filled with warmth, joy, and lasting prosperity this festive season.`,
      noticeTitle: isSouth ? 'Merry Summer Christmas' : 'Merry Christmas from First Pacific Bank',
      noticeMessage: isSouth
        ? `Warm summer festive wishes across ${country.name}. Digital banking remains open 24/7.`
        : `Wishing you warmth, joy, and enduring prosperity this Christmas in ${country.name}.`,
    });
  }

  if (country.observesValentines) {
    specs.push({
      id: 'valentines',
      name: "Valentine's & Lover's Day",
      shortTitle: "Happy Valentine's Day",
      category: 'cultural',
      mapsToHolidayId: 'valentines',
      badgeText: `${country.name} · Lover's Day`,
      tagline: 'Celebrating devotion, warmth & shared futures',
      month: 2,
      day: 14,
      windowBefore: 4,
      windowAfter: 2,
      bannerImageUrl: BANNER.valentines,
      bannerAlt: 'Deep crimson and blush garden roses with warm brass candlelight on marble table',
      bannerCaption: `${country.name} · Valentine’s Edition`,
      emailKickerLabel: 'Seasonal Note · Valentine’s & Lover’s Day',
      accentHex: '#be123c',
      goldHex: '#f43f5e',
      emailCanvasBg: '#f7f4f5',
      emailTintBg: '#fdf6f7',
      emailTintBorder: '#ebd6db',
      emailAccentText: '#961333',
      emailSubject: "Happy Valentine's Day from First Pacific Bank",
      emailHeadline: 'Celebrating Love, Partnership & Treasured Moments',
      emailParagraphs: [
        `Happy Valentine's Day from First Pacific Bank! Today across ${country.name} we celebrate connection, generosity, and the futures built with those we cherish.`,
        'Whether planning a getaway or supporting shared goals, we are honored to serve you every step of the way.',
      ],
      smsMessage: "Happy Valentine's Day from First Pacific Bank! Wishing warmth and cherished moments to you and yours.",
      noticeTitle: "Happy Valentine's Day",
      noticeMessage: `Celebrating connection and shared futures with our clients in ${country.name}.`,
    });
  }

  if (country.observesWomensDay) {
    specs.push({
      id: 'womens_day',
      name: "International Women's Day",
      shortTitle: "Happy Women's Day",
      category: 'civic',
      mapsToHolidayId: 'womens_day',
      badgeText: 'Global Observance',
      tagline: 'Honoring leadership, vision & achievement',
      month: 3,
      day: 8,
      windowBefore: 1,
      windowAfter: 1,
      bannerImageUrl: BANNER.womensDay,
      bannerAlt: 'Golden mimosa blossoms and royal violet irises in sunlit architectural gallery',
      bannerCaption: `${country.name} · International Women’s Day`,
      emailKickerLabel: 'Honoring Excellence · Women’s Day Edition',
      accentHex: '#6d28d9',
      goldHex: '#f59e0b',
      emailCanvasBg: '#f5f4f7',
      emailTintBg: '#f8f5fc',
      emailTintBorder: '#ddd3ec',
      emailAccentText: '#5521b5',
      emailSubject: "Celebrating International Women's Day — First Pacific Bank",
      emailHeadline: 'Honoring Vision, Leadership & Extraordinary Impact',
      emailParagraphs: [
        `Happy International Women's Day from First Pacific Bank! Today we celebrate the founders, leaders, caregivers, and innovators driving communities forward across ${country.name} and worldwide.`,
        'Thank you for being a valued part of the First Pacific Bank family.',
      ],
      smsMessage: "Happy International Women's Day from First Pacific Bank! Celebrating vision, strength, and leadership today.",
      noticeTitle: "International Women's Day",
      noticeMessage: `Honoring leadership and achievement across ${country.name} today.`,
    });
  }

  if (country.observesEaster) {
    const easter = getEasterDateObj(year);
    specs.push({
      id: 'easter',
      name: isSouth ? 'Easter Autumn Break' : 'Easter & Spring Renewal',
      shortTitle: 'Happy Easter',
      category: 'religious',
      mapsToHolidayId: 'easter',
      badgeText: `${country.name} Public Holiday`,
      tagline: isSouth ? 'Peace, renewal & a restful autumn break' : 'Renewal, hope & brighter spring horizons',
      month: easter.getMonth() + 1,
      day: easter.getDate(),
      windowBefore: 4,
      windowAfter: 2,
      bannerImageUrl: BANNER.easter,
      bannerAlt: 'Sunlit marble courtyard adorned with white spring lilies and delicate blossoms',
      bannerCaption: isSouth ? `${country.name} Official Calendar · Easter Weekend` : `${country.name} Official Calendar · Easter Renewal`,
      emailKickerLabel: `${country.name} Holiday Letter · Easter Greetings`,
      accentHex: '#047857',
      goldHex: '#eab308',
      emailCanvasBg: '#f4f6f4',
      emailTintBg: '#f4faf7',
      emailTintBorder: '#cfe2d9',
      emailAccentText: '#065f46',
      emailSubject: 'Happy Easter from First Pacific Bank — Wishes of Peace & Renewal',
      emailHeadline: 'Warm Wishes for a Joyful & Restful Easter',
      emailParagraphs: [
        `Warmest Easter greetings from First Pacific Bank to you and your loved ones in ${country.name}.`,
        'While local clearing rails follow the Good Friday and Easter Monday holiday schedule, our digital banking services and cards remain active 24/7.',
      ],
      smsMessage: `Happy Easter from First Pacific Bank! Wishing you peace and joyful time with loved ones in ${country.name}.`,
      noticeTitle: 'Happy Easter from First Pacific Bank',
      noticeMessage: `Wishing you peace and a restful Easter break across ${country.name}.`,
    });
  }

  if (country.observesHalloween) {
    specs.push({
      id: 'halloween',
      name: 'Autumn & Halloween Night',
      shortTitle: 'Happy Halloween',
      category: 'cultural',
      mapsToHolidayId: 'halloween',
      badgeText: 'Autumn Edition',
      tagline: 'Crisp autumn nights & timeless hospitality',
      month: 10,
      day: 31,
      windowBefore: 3,
      windowAfter: 1,
      bannerImageUrl: BANNER.halloween,
      bannerAlt: 'Warm brass carriage lanterns illuminating stone steps with autumn leaves and heirloom pumpkins',
      bannerCaption: `${country.name} · October Autumn Edition`,
      emailKickerLabel: 'Autumn Dispatch · Seasonal Security & Greetings',
      accentHex: '#c2410c',
      goldHex: '#f97316',
      emailCanvasBg: '#f5f3f1',
      emailTintBg: '#fdf7f2',
      emailTintBorder: '#e8d7c8',
      emailAccentText: '#9a3412',
      emailSubject: 'Festive Autumn & Halloween Greetings — First Pacific Bank',
      emailHeadline: 'Wishing You a Spirited & Safe Halloween Evening',
      emailParagraphs: [
        `Happy Halloween from First Pacific Bank! Enjoy the crisp autumn festivities across ${country.name} while our real-time fraud protection quietly monitors your accounts 24/7.`,
      ],
      smsMessage: 'Happy Halloween from First Pacific Bank! Wishing you a fun, safe evening — protected 24/7.',
      noticeTitle: 'Happy Halloween',
      noticeMessage: 'Enjoy a safe autumn celebration — your accounts remain protected 24/7.',
    });
  }

  if (country.observesLunarNewYear) specs.push(makeLunarNewYearSpec(country.name));
  if (country.observesMidAutumn) specs.push(makeMidAutumnSpec(country.name, country.code === 'KR' ? 'Chuseok' : 'Mid-Autumn Festival'));
  if (country.observesEid) {
    specs.push(makeEidSpec('fitr', country.name));
    specs.push(makeEidSpec('adha', country.name));
  }
  if (country.observesDiwali) specs.push(makeDiwaliSpec(country.name));
  if (country.observesHoli) specs.push(makeHoliSpec(country.name));

  return specs;
}

// ─── External Live Public Holiday Converter (date.nager.at) ───────────────────

export function convertExternalHolidaysToSpecs(
  country: CountryCalendarProfile,
  externalList: ExternalPublicHoliday[],
  existingSpecs: CountryHolidaySpec[]
): CountryHolidaySpec[] {
  if (!Array.isArray(externalList) || externalList.length === 0) return [];
  const existingKeys = new Set<string>();
  for (const s of existingSpecs) {
    if (s.month && s.day) existingKeys.add(`${s.month}-${s.day}`);
    existingKeys.add(s.name.toLowerCase());
  }

  const out: CountryHolidaySpec[] = [];
  for (const ext of externalList) {
    if (!ext?.date || !ext?.name) continue;
    if (ext.global === false) continue; // Only official nationwide holidays
    const match = ext.date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) continue;
    const month = Number(match[2]);
    const day = Number(match[3]);
    const key = `${month}-${day}`;
    const lowerName = ext.name.toLowerCase();
    if (existingKeys.has(key) || existingKeys.has(lowerName)) continue;

    // Skip generic duplicates of built-ins
    if (/new year|christmas|st\.? stephen|good friday|easter sunday|easter monday|boxing day/i.test(lowerName)) continue;

    const isSummer = (country.hemisphere === 'south' && (month === 12 || month <= 2)) || (country.hemisphere === 'north' && month >= 6 && month <= 8);
    const isSpring = (country.hemisphere === 'south' && month >= 9 && month <= 11) || (country.hemisphere === 'north' && month >= 3 && month <= 5);
    const isAutumn = (country.hemisphere === 'south' && month >= 3 && month <= 5) || (country.hemisphere === 'north' && month >= 9 && month <= 11);

    const bannerUrl = /independence|national|republic|liberation|unity|constitution|foundation|day of/i.test(lowerName)
      ? BANNER.independence
      : isSummer
      ? BANNER.summerFestive
      : isSpring
      ? BANNER.easter
      : isAutumn
      ? BANNER.thanksgiving
      : BANNER.newYear;

    const displayName = ext.localName && ext.localName !== ext.name ? `${ext.name} (${ext.localName})` : ext.name;
    out.push({
      id: `nager_${country.code.toLowerCase()}_${ext.date}`,
      name: displayName,
      localName: ext.localName,
      shortTitle: ext.name,
      category: 'national',
      mapsToHolidayId: 'independence',
      badgeText: `${country.name} Official Holiday`,
      tagline: `Observing ${ext.name} across ${country.name}`,
      month,
      day,
      windowBefore: 1,
      windowAfter: 0,
      bannerImageUrl: bannerUrl,
      bannerAlt: `${country.name} official public holiday — ${ext.name}`,
      bannerCaption: `${country.name} Official Calendar · ${ext.name}`,
      emailKickerLabel: `${country.name} Public Holiday · Client Notice`,
      accentHex: '#1e3a8a',
      goldHex: '#d4af37',
      emailCanvasBg: '#f3f5f8',
      emailTintBg: '#f4f7fc',
      emailTintBorder: '#d2dce9',
      emailAccentText: '#1e3a8a',
      emailSubject: `${ext.name} — ${country.name} Holiday Notice from First Pacific Bank`,
      emailHeadline: `Warm Wishes on ${ext.name}`,
      emailParagraphs: [
        `First Pacific Bank joins our clients across ${country.name} in observing ${displayName}.`,
        `Local banking clearing systems in ${country.name} follow the official public holiday schedule. Your First Pacific Bank online portal, cards, and instant internal transfers remain available 24/7.`,
      ],
      smsMessage: `Warm wishes from First Pacific Bank as ${country.name} observes ${ext.name}. Digital banking remains open 24/7.`,
      noticeTitle: ext.name,
      noticeMessage: `Official ${country.name} holiday observed today. Digital banking remains open 24/7.`,
    });
    existingKeys.add(key);
  }
  return out;
}

// ─── Main Resolver Function ───────────────────────────────────────────────────

export function resolveCountrySeasonalCalendar(
  userOrCountryCode?: any,
  date: Date = new Date(),
  options?: {
    allowBrowserFallback?: boolean;
    externalHolidays?: ExternalPublicHoliday[];
  }
): ResolvedCountryCalendar {
  const detection =
    typeof userOrCountryCode === 'string'
      ? { code: normalizeCountryCode(userOrCountryCode) || 'US', source: 'addressCountry' as const }
      : detectUserCountry(userOrCountryCode, { allowBrowserFallback: options?.allowBrowserFallback });

  const profile = getCountryCalendarProfile(detection.code);
  const season = getCountrySeasonInfo(profile, date);
  const year = date.getFullYear();
  const ONE_DAY = 24 * 60 * 60 * 1000;
  const startOfTodayMs = new Date(year, date.getMonth(), date.getDate()).getTime();

  const mergedSpecs: CountryHolidaySpec[] = [
    ...profile.holidays,
    ...buildUniversalCountryHolidays(profile, year),
  ];

  // Append any live external official holidays not already covered
  const hasExternal = Array.isArray(options?.externalHolidays) && options!.externalHolidays!.length > 0;
  const nagerSpecs = hasExternal ? convertExternalHolidaysToSpecs(profile, options!.externalHolidays!, mergedSpecs) : [];
  const allSpecsWithSource: Array<{ spec: CountryHolidaySpec; source: 'official-calendar' | 'nager-live' }> = [
    ...mergedSpecs.map((spec) => ({ spec, source: 'official-calendar' as const })),
    ...nagerSpecs.map((spec) => ({ spec, source: 'nager-live' as const })),
  ];

  const resolvedList: ResolvedCountryHoliday[] = [];
  let activeHoliday: ResolvedCountryHoliday | null = null;
  let bestActivePriority = -1;

  for (const item of allSpecsWithSource) {
    const spec = item.spec;
    const resolveForYear = (yr: number): { month: number; day: number } | null => {
      if (spec.resolveDate) return spec.resolveDate(yr);
      if (spec.month && spec.day) return { month: spec.month, day: spec.day };
      return null;
    };

    // Check current year, and also handle New Year's wrap (Dec 27–31 matching Jan 1 of next year)
    const candidateYears = spec.id === 'new_year' && date.getMonth() === 11 ? [year + 1] : [year];
    for (const yr of candidateYears) {
      const md = resolveForYear(yr);
      if (!md) continue;
      const targetMs = new Date(yr, md.month - 1, md.day).getTime();
      let daysUntil = Math.round((targetMs - startOfTodayMs) / ONE_DAY);
      const before = spec.windowBefore ?? 2;
      const after = spec.windowAfter ?? 1;
      const isActiveToday = daysUntil <= before && daysUntil >= -after;

      // For upcoming list, if already passed this year, compute next year's occurrence
      let displayYear = yr;
      let displayMd = md;
      let displayDaysUntil = daysUntil;
      if (daysUntil < -after) {
        const nextMd = resolveForYear(yr + 1);
        if (nextMd) {
          displayYear = yr + 1;
          displayMd = nextMd;
          displayDaysUntil = Math.round((new Date(yr + 1, nextMd.month - 1, nextMd.day).getTime() - startOfTodayMs) / ONE_DAY);
        }
      }

      const dateIso = `${displayYear}-${String(displayMd.month).padStart(2, '0')}-${String(displayMd.day).padStart(2, '0')}`;
      const dateLabel = new Date(displayYear, displayMd.month - 1, displayMd.day).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });

      const resolved: ResolvedCountryHoliday = {
        ...spec,
        countryCode: profile.code,
        countryName: profile.name,
        countryFlag: profile.flag,
        dateIso,
        dateLabel,
        daysUntil: isActiveToday ? daysUntil : displayDaysUntil,
        isActiveToday,
        source: item.source,
      };
      resolvedList.push(resolved);

      if (isActiveToday) {
        // Priority: exact day match > national/cultural specific > boxing_day over christmas on Dec 26 > closest day
        const priority =
          (daysUntil === 0 ? 100 : 50 - Math.abs(daysUntil)) +
          (spec.id === 'boxing_day' ? 20 : 0) +
          (item.source === 'official-calendar' ? 10 : 0);
        if (priority > bestActivePriority) {
          bestActivePriority = priority;
          activeHoliday = resolved;
        }
      }
    }
  }

  // Sort upcoming cleanly by closest daysUntil >= 0
  const upcomingHolidays = [...resolvedList]
    .sort((a, b) => {
      if (a.isActiveToday && !b.isActiveToday) return -1;
      if (!a.isActiveToday && b.isActiveToday) return 1;
      return Math.max(0, a.daysUntil) - Math.max(0, b.daysUntil);
    })
    .filter((item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx);

  return {
    country: {
      code: profile.code,
      name: profile.name,
      flag: profile.flag,
      hemisphere: profile.hemisphere,
      currency: profile.currency,
      locale: profile.locale,
      regionLabel: profile.regionLabel,
    },
    season,
    activeHoliday,
    upcomingHolidays: upcomingHolidays.slice(0, 8),
    allHolidaysForYear: upcomingHolidays,
    source: hasExternal ? 'nager-live+official' : 'official-calendar',
    detectionSource: detection.source,
  };
}

/**
 * Converts a resolved country holiday event into a CelebrationWishContent object
 * compatible with all existing email, SMS, and dashboard notice pipelines.
 */
export function buildWishFromCountryHoliday(
  holiday: ResolvedCountryHoliday,
  recipientFirstName?: string
): CelebrationWishContent {
  const firstName = recipientFirstName?.trim();
  return {
    holidayId: holiday.mapsToHolidayId,
    holidayName: `${holiday.name} · ${holiday.countryName}`,
    emailSubject: holiday.emailSubject,
    emailHeadline: holiday.emailHeadline,
    emailParagraphs: firstName
      ? [`Dear ${firstName},`, ...holiday.emailParagraphs]
      : [...holiday.emailParagraphs],
    smsMessage: firstName ? `Dear ${firstName}, ${holiday.smsMessage}` : holiday.smsMessage,
    noticeTitle: holiday.noticeTitle,
    noticeMessage: holiday.noticeMessage,
    source: 'curated',
    generatedAt: new Date().toISOString(),
    generatedForDate: holiday.dateIso,
    editionDay: 1,
  };
}
