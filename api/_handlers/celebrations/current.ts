import type { VercelRequest, VercelResponse } from '@vercel/node';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { getServerFirestore } from '../../_lib/vercelAuth';
import {
  buildDailyCuratedWish,
  getCalendarDateKey,
  getCelebrationPreset,
  resolveCelebrationHolidayId,
  getDefaultAllSeasonalPromos,
  getFeaturedPromoForHoliday,
  CelebrationConfig,
  SeasonalPromo,
} from '../../../utils/celebrations';

const DEFAULT_CONFIG: CelebrationConfig = {
  mode: 'auto',
  autoSendEmail: true,
  autoSendSms: true,
  autoCreateNotice: true,
  showAmbientEffects: true,
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');

  let config: CelebrationConfig = { ...DEFAULT_CONFIG };
  try {
    const db = getServerFirestore();
    const cfgSnap = await getDoc(doc(db, 'config', 'celebration_settings')).catch(() => null);
    if (cfgSnap?.exists()) {
      config = { ...DEFAULT_CONFIG, ...(cfgSnap.data() as Partial<CelebrationConfig>) };
    }
  } catch {}

  const now = new Date();
  const todayKey = getCalendarDateKey(now);
  const holidayId = resolveCelebrationHolidayId(config.mode || 'auto', now);
  const preset = getCelebrationPreset(holidayId);

  let wish = holidayId !== 'none' ? buildDailyCuratedWish(holidayId, now) : null;
  if (holidayId !== 'none') {
    try {
      const db = getServerFirestore();
      const dailySnap = await getDoc(doc(db, 'celebration_wishes', `${holidayId}_${todayKey}`)).catch(() => null);
      if (dailySnap?.exists()) {
        wish = dailySnap.data() as any;
      } else {
        const wishSnap = await getDoc(doc(db, 'celebration_wishes', holidayId)).catch(() => null);
        if (wishSnap?.exists() && (wishSnap.data() as any)?.generatedForDate === todayKey) {
          wish = wishSnap.data() as any;
        }
      }
    } catch {}
  }

  let promos: SeasonalPromo[] = [];
  if (holidayId !== 'none') {
    const map: Record<string, SeasonalPromo> = {};
    for (const p of getDefaultAllSeasonalPromos()) {
      map[p.id] = p;
    }
    try {
      const db = getServerFirestore();
      const promosSnap = await getDocs(collection(db, 'seasonal_promos')).catch(() => null);
      if (promosSnap) {
        promosSnap.forEach((d) => {
          const data = d.data() as SeasonalPromo;
          if (data && data.title && data.holidayId) {
            map[d.id] = { ...map[d.id], ...data, id: d.id };
          }
        });
      }
    } catch {}
    promos = Object.values(map)
      .filter((p) => p.holidayId === holidayId && p.active)
      .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
  }

  const featuredPromo = getFeaturedPromoForHoliday(promos, holidayId);

  return res.status(200).json({
    success: true,
    holidayId,
    preset,
    config,
    wish,
    promos,
    featuredPromo,
    serverDate: now.toISOString(),
  });
}
