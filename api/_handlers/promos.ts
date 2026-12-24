import type { VercelRequest, VercelResponse } from '@vercel/node';
import { collection, getDocs, query, where } from 'firebase/firestore';
import {
  extractAuthToken,
  getServerFirestore,
  normalizeAuthIdentifier,
  verifySessionTokenAsync,
} from '../_lib/vercelAuth';
import {
  getDefaultAllSeasonalPromos,
  getFeaturedPromoForHoliday,
  HolidayId,
  PromoEnrollmentRecord,
  resolveCelebrationHolidayId,
  SeasonalPromo,
} from '../../utils/celebrations';
import { doc, getDoc } from 'firebase/firestore';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');

  try {
    const db = getServerFirestore();
    let mode = 'auto';
    const cfgSnap = await getDoc(doc(db, 'config', 'celebration_settings')).catch(() => null);
    if (cfgSnap?.exists()) {
      mode = String((cfgSnap.data() as any)?.mode || 'auto');
    }

    const reqHoliday = typeof req.query.holidayId === 'string' ? req.query.holidayId.trim() : '';
    const activeHoliday = resolveCelebrationHolidayId(mode as any, new Date());
    const targetHoliday: HolidayId =
      reqHoliday && reqHoliday !== 'auto' ? (reqHoliday as HolidayId) : activeHoliday;

    let promos: SeasonalPromo[] = [];
    if (targetHoliday !== 'none') {
      const map: Record<string, SeasonalPromo> = {};
      for (const p of getDefaultAllSeasonalPromos()) {
        map[p.id] = p;
      }
      const promosSnap = await getDocs(collection(db, 'seasonal_promos')).catch(() => null);
      if (promosSnap) {
        promosSnap.forEach((d) => {
          const data = d.data() as SeasonalPromo;
          if (data && data.title && data.holidayId) {
            map[d.id] = { ...map[d.id], ...data, id: d.id };
          }
        });
      }
      promos = Object.values(map)
        .filter((p) => p.holidayId === targetHoliday && p.active)
        .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
    }

    const enrollments: PromoEnrollmentRecord[] = [];
    const token = extractAuthToken(req);
    if (token) {
      const verified = await verifySessionTokenAsync(token);
      if (verified.valid && verified.payload?.email) {
        const userEmail = normalizeAuthIdentifier(String(verified.payload.email));
        const enrSnap = await getDocs(
          query(collection(db, 'promo_enrollments'), where('userEmail', '==', userEmail))
        ).catch(() => null);
        if (enrSnap) {
          enrSnap.forEach((d) => {
            enrollments.push({ id: d.id, ...(d.data() as any) } as PromoEnrollmentRecord);
          });
        }
      }
    }

    return res.status(200).json({
      success: true,
      holidayId: targetHoliday,
      promos,
      featuredPromo: getFeaturedPromoForHoliday(promos, targetHoliday),
      enrollments,
      enrolledPromoIds: enrollments.map((e) => e.promoId),
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Unable to fetch promotions' });
  }
}
