import type { VercelRequest, VercelResponse } from '@vercel/node';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import {
  extractAuthToken,
  getServerFirestore,
  normalizeAuthIdentifier,
  parseJsonBody,
  verifySessionTokenAsync,
} from '../../_lib/vercelAuth';
import {
  getDefaultAllSeasonalPromos,
  PromoEnrollmentRecord,
  SeasonalPromo,
} from '../../../utils/celebrations';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');

  try {
    const token = extractAuthToken(req);
    if (!token) {
      return res.status(401).json({ success: false, error: 'Authentication required to enroll in seasonal offers.' });
    }

    const verified = await verifySessionTokenAsync(token);
    if (!verified.valid || !verified.payload?.email) {
      return res.status(401).json({ success: false, error: 'Session expired. Please sign in again to enroll.' });
    }

    const userEmail = normalizeAuthIdentifier(String(verified.payload.email));
    const userName = String(verified.payload.name || userEmail.split('@')[0] || 'Valued Client').trim();
    const body = parseJsonBody(req);
    const promoId = String(body.promoId || '').trim();

    if (!promoId) {
      return res.status(400).json({ success: false, error: 'Promo identifier is required.' });
    }

    const db = getServerFirestore();
    let promo: SeasonalPromo | undefined = getDefaultAllSeasonalPromos().find((p) => p.id === promoId);
    const promoSnap = await getDoc(doc(db, 'seasonal_promos', promoId)).catch(() => null);
    if (promoSnap?.exists()) {
      promo = { ...(promo || ({} as SeasonalPromo)), ...(promoSnap.data() as SeasonalPromo), id: promoId };
    }

    if (!promo || !promo.active) {
      return res.status(404).json({ success: false, error: 'This seasonal promotion is no longer active.' });
    }

    const safeUserKey = userEmail.replace(/[^a-z0-9]/g, '_');
    const enrollmentId = `enr_${safeUserKey}_${promoId}`;
    const existingSnap = await getDoc(doc(db, 'promo_enrollments', enrollmentId)).catch(() => null);
    if (existingSnap?.exists()) {
      return res.status(200).json({
        success: true,
        alreadyEnrolled: true,
        enrollment: existingSnap.data() as PromoEnrollmentRecord,
        promo,
      });
    }

    const referenceId = `FPB-PRM-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const nowIso = new Date().toISOString();
    const record: PromoEnrollmentRecord = {
      id: enrollmentId,
      promoId: promo.id,
      holidayId: promo.holidayId,
      promoTitle: promo.title,
      promoCode: promo.promoCode,
      headlineValue: promo.headlineValue,
      userEmail,
      userName,
      referenceId,
      enrolledAt: nowIso,
      status: 'enrolled',
    };

    await setDoc(doc(db, 'promo_enrollments', enrollmentId), record, { merge: true });

    const nextCount = Number(promo.enrollmentCount || 0) + 1;
    await setDoc(
      doc(db, 'seasonal_promos', promo.id),
      { ...promo, enrollmentCount: nextCount, updatedAt: nowIso },
      { merge: true }
    ).catch(() => {});

    const notifId = `notif_prm_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    await setDoc(doc(db, 'notifications', notifId), {
      id: notifId,
      userEmail,
      title: `Enrolled: ${promo.title}`,
      message: `You are enrolled in ${promo.headlineValue} ${promo.headlineLabel} (Code: ${promo.promoCode}). Reference: ${referenceId}. Valid through ${promo.validThrough}.`,
      type: 'GENERAL',
      read: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      alreadyEnrolled: false,
      enrollment: record,
      promo: { ...promo, enrollmentCount: nextCount },
    });
  } catch (err: any) {
    console.error('[VERCEL_PROMO_ENROLL] Error:', err?.message || err);
    return res.status(500).json({ success: false, error: err?.message || 'Unable to complete offer enrollment.' });
  }
}
