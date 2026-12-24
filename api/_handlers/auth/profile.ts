import type { VercelRequest, VercelResponse } from '@vercel/node';
import { doc, setDoc } from 'firebase/firestore';
import {
  extractAuthToken,
  findFirestoreUserCandidates,
  formatSafeUserProfile,
  getServerFirestore,
  parseJsonBody,
  verifySessionTokenAsync,
} from '../../_lib/vercelAuth';

const ALLOWED_PROFILE_FIELDS = new Set([
  'name',
  'phone',
  'workPhone',
  'address',
  'addressStreet',
  'addressUnit',
  'addressCity',
  'addressState',
  'addressZip',
  'addressCountry',
  'officeAddress',
  'companyName',
  'position',
  'citizenship',
  'dateOfBirth',
  'sex',
  'profilePictureUrl',
]);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  res.setHeader('Content-Type', 'application/json');

  const token = extractAuthToken(req);
  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }
  const check = await verifySessionTokenAsync(token);
  if (!check.valid || !check.payload) {
    return res.status(401).json({ success: false, message: check.error || 'Invalid session' });
  }

  const email = String(check.payload.email || '').toLowerCase();
  const candidates = await findFirestoreUserCandidates(email);
  const docId = candidates[0]?.id || check.payload.sub || email;
  const existingData = candidates[0]?.data || {};

  if (req.method === 'GET') {
    const profile = formatSafeUserProfile(docId, email, existingData);
    return res.status(200).json({ success: true, user: profile, profile });
  }

  if (req.method === 'PATCH') {
    const body = parseJsonBody(req);
    const patch: Record<string, any> = {};
    for (const [k, v] of Object.entries(body)) {
      if (ALLOWED_PROFILE_FIELDS.has(k) && v !== undefined) {
        patch[k] = typeof v === 'string' ? v.trim() : v;
      }
    }
    try {
      const db = getServerFirestore();
      await setDoc(
        doc(db, 'users', docId),
        {
          profile: {
            ...(existingData.profile || {}),
            ...patch,
          },
          ...(patch.name ? { name: patch.name } : {}),
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      const updated = formatSafeUserProfile(docId, email, {
        ...existingData,
        ...(patch.name ? { name: patch.name } : {}),
        profile: {
          ...(existingData.profile || {}),
          ...patch,
        },
      });
      return res.status(200).json({ success: true, user: updated, profile: updated });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err?.message || 'Failed to update profile.' });
    }
  }

  return res.status(405).json({ success: false, message: 'Method not allowed' });
}
