import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'crypto';
import {
  findFirestoreUserCandidates,
  formatSafeUserProfile,
  getClientIp,
  isBlockedOrUnrecognizedEmail,
  normalizeAuthIdentifier,
  parseJsonBody,
  setSessionCookie,
  signSessionToken,
  verifyFirebasePassword,
  verifyStoredDocCredentials,
  verifySupabasePassword,
} from '../../_lib/vercelAuth';
import { doc, getDoc } from 'firebase/firestore';
import { getServerFirestore } from '../../_lib/vercelAuth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');

  try {
    const body = parseJsonBody(req);
    const rawIdentifier =
      typeof body.identifier === 'string' && body.identifier.trim()
        ? body.identifier.trim()
        : typeof body.email === 'string'
        ? body.email.trim()
        : '';
    const originalIdentifier =
      typeof body.originalIdentifier === 'string' && body.originalIdentifier.trim()
        ? body.originalIdentifier.trim()
        : '';
    const password = body.password;
    const clientIp = getClientIp(req);

    if (!rawIdentifier || typeof password !== 'string' || !password) {
      return res.status(400).json({
        success: false,
        code: 'MISSING_CREDENTIALS',
        message: 'Identifier and password are required.',
      });
    }

    const normId = normalizeAuthIdentifier(rawIdentifier);
    if (normId.includes('@') && isBlockedOrUnrecognizedEmail(normId)) {
      return res.status(403).json({
        success: false,
        code: 'UNREGISTERED_OR_RESTRICTED_ACCOUNT',
        message:
          'Access restricted: Unrecognized, unregistered, or default system accounts are disabled. Please sign in with a registered account.',
      });
    }

    const lookupTarget =
      originalIdentifier && !originalIdentifier.includes('@') ? originalIdentifier : rawIdentifier;

    const candidates = await findFirestoreUserCandidates(lookupTarget);
    if (candidates.length === 0 && lookupTarget !== rawIdentifier) {
      candidates.push(...(await findFirestoreUserCandidates(rawIdentifier)));
    }

    let resolvedEmail = normId.includes('@') ? normId : '';
    let matchedDoc: { id: string; data: any } | null = null;
    let isValid = false;

    for (const cand of candidates) {
      const candEmail = normalizeAuthIdentifier(cand.data?.email || cand.data?.profile?.email || '');
      if (candEmail && !resolvedEmail) resolvedEmail = candEmail;
      if (await verifyStoredDocCredentials(password, cand.data)) {
        matchedDoc = cand;
        isValid = true;
        if (candEmail) resolvedEmail = candEmail;
        break;
      }
    }

    // Fallback: verify directly via Firebase Identity Toolkit REST API, then Supabase Auth REST API
    let externalUser: { uid: string; email: string; displayName?: string } | null = null;
    if (!isValid && resolvedEmail && resolvedEmail.includes('@') && !isBlockedOrUnrecognizedEmail(resolvedEmail)) {
      externalUser = await verifyFirebasePassword(resolvedEmail, password);
      if (!externalUser) {
        externalUser = await verifySupabasePassword(resolvedEmail, password);
      }
      if (externalUser) {
        isValid = true;
        resolvedEmail = externalUser.email;
        if (!matchedDoc) {
          if (candidates.length > 0) {
            matchedDoc = candidates[0];
          } else {
            try {
              const db = getServerFirestore();
              const snap = await getDoc(doc(db, 'users', externalUser.uid));
              if (snap.exists()) {
                matchedDoc = { id: snap.id, data: snap.data() };
              }
            } catch {}
          }
        }
      }
    }

    if (!isValid) {
      if (candidates.length === 0 && !externalUser) {
        return res.status(401).json({
          success: false,
          code: 'ACCOUNT_NOT_FOUND',
          message:
            'No registered First Pacific Bank account was found for that Email, Client ID, or Account Number. Please check your spelling or click "Open an Account" to register.',
        });
      }
      return res.status(401).json({
        success: false,
        code: 'INVALID_CREDENTIALS',
        message: 'Incorrect password. Please double-check your credentials and try again.',
      });
    }

    const userData = matchedDoc?.data || {};
    const finalEmail = normalizeAuthIdentifier(userData?.email || userData?.profile?.email || resolvedEmail);
    const finalId =
      matchedDoc?.id ||
      externalUser?.uid ||
      `usr_${crypto.randomBytes(6).toString('hex')}`;

    const safeProfile = formatSafeUserProfile(finalId, finalEmail, {
      ...userData,
      name: userData?.name || userData?.profile?.name || externalUser?.displayName,
    });

    if (safeProfile.isBanned) {
      return res.status(403).json({
        success: false,
        code: 'ACCOUNT_BANNED',
        reason: safeProfile.banReason || 'Account access has been permanently revoked by compliance.',
        message: safeProfile.banReason || 'Account access has been permanently revoked by compliance.',
      });
    }

    const { token, expiresAt } = signSessionToken({
      id: safeProfile.id,
      email: safeProfile.email,
      name: safeProfile.name,
      role: safeProfile.role,
    });

    setSessionCookie(res, req, token);

    return res.status(200).json({
      success: true,
      message: 'Authentication successful',
      token,
      tokenType: 'Bearer',
      expiresAt,
      user: safeProfile,
      profile: safeProfile,
      telemetry: {
        ip: clientIp,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (err: any) {
    console.error('[VERCEL_AUTH_LOGIN] Error:', err?.message || err);
    return res.status(500).json({
      success: false,
      code: 'AUTH_LOGIN_ERROR',
      message: 'Authentication service encountered a temporary error. Please retry in a moment.',
    });
  }
}
