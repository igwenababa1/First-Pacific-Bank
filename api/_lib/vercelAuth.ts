import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  limit,
  setDoc,
  Firestore,
} from 'firebase/firestore';

interface FirebaseAppletConfig {
  projectId?: string;
  appId?: string;
  apiKey?: string;
  authDomain?: string;
  databaseURL?: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  measurementId?: string;
}

function loadFirebaseAppletConfig(): FirebaseAppletConfig {
  const candidates: string[] = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
  ];
  try {
    const dir = path.dirname(fileURLToPath(import.meta.url));
    candidates.push(path.resolve(dir, '../../firebase-applet-config.json'));
    candidates.push(path.resolve(dir, '../firebase-applet-config.json'));
  } catch {}
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        if (parsed && typeof parsed === 'object') return parsed as FirebaseAppletConfig;
      }
    } catch {}
  }
  return {
    projectId: process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID,
    apiKey: process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY,
    authDomain: process.env.FIREBASE_AUTH_DOMAIN || process.env.VITE_FIREBASE_AUTH_DOMAIN,
    firestoreDatabaseId: process.env.FIREBASE_DATABASE_ID || process.env.VITE_FIREBASE_DATABASE_ID,
    appId: process.env.FIREBASE_APP_ID || process.env.VITE_FIREBASE_APP_ID,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || process.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  };
}

export const firebaseConfig: FirebaseAppletConfig = loadFirebaseAppletConfig();

export const JWT_ISSUER = 'apexbank-fpb-auth';
export const SESSION_COOKIE_NAME = 'fpb_session';
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

const BLOCKED_AI_DEFAULT_EMAILS = new Set<string>([
  'victoria.vanderbilt@sovereigncapital.com',
  'marcus.aurelius@apexwealth.io',
  'elena.rostova@genevavault.ch',
  'demo@example.com',
  'admin@example.com',
  'sarah.jenkins@lawrence.org',
  'alexander.wright@globaltax.org',
  'claire.dubois@vanguard.com',
  'carlos.mendoza@latamcap.com',
  'akira.tanaka@tokyoventures.jp',
  'john.doe@example.com',
  'admin@firstpaba.com',
  'satoshi@firstpaba.com',
  'super_admin@firstpaba.com',
]);

export function resolveSessionSecret(): string {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  return crypto
    .createHash('sha256')
    .update(
      `${firebaseConfig.projectId || 'fpb'}:${firebaseConfig.firestoreDatabaseId || 'default'}:${firebaseConfig.apiKey || 'apex-fpb-auth'}`
    )
    .digest('hex');
}

let cachedApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;

export function getServerFirestore(): Firestore {
  if (cachedDb) return cachedDb;
  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig as any);
  }
  const dbId = firebaseConfig.firestoreDatabaseId;
  try {
    cachedDb = dbId
      ? initializeFirestore(
          cachedApp,
          {
            localCache: memoryLocalCache(),
            ignoreUndefinedProperties: true,
          },
          dbId
        )
      : initializeFirestore(cachedApp, {
          localCache: memoryLocalCache(),
          ignoreUndefinedProperties: true,
        });
  } catch {
    cachedDb = dbId ? getFirestore(cachedApp, dbId) : getFirestore(cachedApp);
  }
  return cachedDb;
}

export function normalizeAuthIdentifier(raw: string): string {
  return String(raw || '').trim().toLowerCase();
}

function isSyntheticTestEmail(email: string): boolean {
  const norm = normalizeAuthIdentifier(email);
  if (!norm || !norm.includes('@')) return true;
  const [localPart = '', domainPart = ''] = norm.split('@');
  if (
    domainPart === 'example.com' ||
    domainPart === 'example.org' ||
    domainPart === 'example.net' ||
    domainPart === 'apexbank.test' ||
    domainPart.endsWith('.test') ||
    domainPart.endsWith('.example')
  ) {
    return true;
  }
  if (/^(smoke|baltest|apex_test|e2e[._-]|verify_17\d+|verify_probe_|test_user_)/i.test(localPart)) {
    return true;
  }
  return false;
}

export function isBlockedOrUnrecognizedEmail(email: string): boolean {
  const norm = normalizeAuthIdentifier(email);
  if (!norm || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(norm)) return true;
  if (norm === 'info@lawrenceconsultantsorg.org') return false;
  return BLOCKED_AI_DEFAULT_EMAILS.has(norm) || isSyntheticTestEmail(norm);
}

export function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (!storedHash || typeof storedHash !== 'string' || !password) return resolve(false);
    if (storedHash.startsWith('scrypt$')) {
      const parts = storedHash.split('$');
      if (parts.length !== 3) return resolve(false);
      const [, salt, keyHex] = parts;
      crypto.scrypt(password, salt, 64, (err, derivedKey) => {
        if (err) return resolve(false);
        try {
          const storedBuf = Buffer.from(keyHex, 'hex');
          if (storedBuf.length !== derivedKey.length) return resolve(false);
          resolve(crypto.timingSafeEqual(storedBuf, derivedKey));
        } catch {
          resolve(false);
        }
      });
      return;
    }
    if (storedHash.length === 64 && /^[a-f0-9]+$/i.test(storedHash)) {
      const shaDigest = crypto.createHash('sha256').update(password).digest('hex');
      try {
        const a = Buffer.from(shaDigest, 'utf8');
        const b = Buffer.from(storedHash.toLowerCase(), 'utf8');
        if (a.length === b.length && crypto.timingSafeEqual(a, b)) return resolve(true);
      } catch {}
    }
    resolve(false);
  });
}

export async function verifyStoredDocCredentials(password: string, docData: any): Promise<boolean> {
  if (!docData) return false;
  const candidates = [docData.passwordHash, docData.profile?.passwordHash, docData.password].filter(
    (v): v is string =>
      typeof v === 'string' &&
      v.length > 0 &&
      v !== 'managed_by_firebase' &&
      v !== 'managed_by_supabase' &&
      v !== 'managed_by_server' &&
      v !== 'managed_by_system'
  );
  for (const candidateHash of candidates) {
    if (candidateHash.startsWith('scrypt$') || (candidateHash.length === 64 && /^[a-f0-9]+$/i.test(candidateHash))) {
      if (await verifyPassword(password, candidateHash)) return true;
    } else {
      try {
        const a = Buffer.from(password, 'utf8');
        const b = Buffer.from(candidateHash, 'utf8');
        if (a.length === b.length && crypto.timingSafeEqual(a, b)) return true;
      } catch {}
    }
  }
  return false;
}

export async function verifyFirebasePassword(
  email: string,
  password: string
): Promise<{ uid: string; email: string; displayName?: string } | null> {
  if (!email || !email.includes('@') || !password || !firebaseConfig?.apiKey) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
        signal: controller.signal,
      }
    );
    clearTimeout(timer);
    if (!resp.ok) return null;
    const data: any = await resp.json();
    if (data?.localId) {
      return {
        uid: String(data.localId),
        email: normalizeAuthIdentifier(data.email || email),
        displayName: typeof data.displayName === 'string' ? data.displayName : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function verifySupabasePassword(
  email: string,
  password: string
): Promise<{ uid: string; email: string; displayName?: string } | null> {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey || !email || !email.includes('@') || !password) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const resp = await fetch(`${supabaseUrl.replace(/\/$/, '')}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseKey,
      },
      body: JSON.stringify({ email, password }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!resp.ok) return null;
    const data: any = await resp.json();
    if (data?.user?.id) {
      return {
        uid: String(data.user.id),
        email: normalizeAuthIdentifier(data.user.email || email),
        displayName:
          typeof data.user.user_metadata?.full_name === 'string'
            ? data.user.user_metadata.full_name
            : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) return reject(err);
      resolve(`scrypt$${salt}$${derivedKey.toString('hex')}`);
    });
  });
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}

export function signSessionToken(user: {
  id: string;
  email: string;
  name: string;
  role: string;
}): { token: string; expiresAt: string; jti: string } {
  const now = Date.now();
  const exp = now + SESSION_TTL_MS;
  const jti = crypto.randomUUID();
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: JWT_ISSUER,
      sub: user.id,
      email: normalizeAuthIdentifier(user.email),
      name: user.name,
      role: user.role,
      jti,
      iat: Math.floor(now / 1000),
      exp: Math.floor(exp / 1000),
    })
  );
  const sig = crypto
    .createHmac('sha256', resolveSessionSecret())
    .update(`${header}.${payload}`)
    .digest('base64url');

  // Best-effort session audit record in Firestore
  try {
    const db = getServerFirestore();
    void setDoc(doc(db, 'auth_sessions', jti), {
      jti,
      sub: user.id,
      email: normalizeAuthIdentifier(user.email),
      name: user.name,
      role: user.role,
      exp: Math.floor(exp / 1000),
      sigPrefix: sig.slice(0, 24),
      revoked: false,
      createdAt: new Date(now).toISOString(),
    }).catch(() => {});
  } catch {}

  return {
    token: `${header}.${payload}.${sig}`,
    expiresAt: new Date(exp).toISOString(),
    jti,
  };
}

export function verifySessionToken(token: string): { valid: boolean; payload?: any; error?: string } {
  if (!token || typeof token !== 'string') return { valid: false, error: 'Missing token' };
  const parts = token.split('.');
  if (parts.length !== 3) return { valid: false, error: 'Malformed token' };
  const [header, payload, signature] = parts;
  try {
    const decodedHeader = JSON.parse(Buffer.from(header, 'base64url').toString('utf8'));
    if (decodedHeader?.alg !== 'HS256' || decodedHeader?.typ !== 'JWT') {
      return { valid: false, error: 'Unsupported token header' };
    }
    const expectedSig = crypto
      .createHmac('sha256', resolveSessionSecret())
      .update(`${header}.${payload}`)
      .digest('base64url');
    const sigBuf = Buffer.from(signature, 'utf8');
    const expBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return { valid: false, error: 'Invalid signature' };
    }
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded.exp || decoded.exp * 1000 <= Date.now()) {
      return { valid: false, error: 'Session expired' };
    }
    return { valid: true, payload: decoded };
  } catch {
    return { valid: false, error: 'Token decode error' };
  }
}

export async function verifySessionTokenAsync(token: string): Promise<{ valid: boolean; payload?: any; error?: string }> {
  const syncRes = verifySessionToken(token);
  if (!syncRes.valid || !syncRes.payload?.jti) return syncRes;
  try {
    const db = getServerFirestore();
    const snap = await getDoc(doc(db, 'auth_sessions', syncRes.payload.jti));
    if (snap.exists() && snap.data()?.revoked === true) {
      return { valid: false, error: 'Session revoked' };
    }
  } catch {
    // Allow valid HMAC token if Firestore revocation lookup is transiently unreachable
  }
  return syncRes;
}

export function parseCookies(cookieHeader?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  cookieHeader.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx > 0) {
      const k = pair.slice(0, idx).trim();
      const v = pair.slice(idx + 1).trim();
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  });
  return out;
}

export function extractAuthToken(req: VercelRequest): string | null {
  const authHeader = String(req.headers.authorization || '');
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer && bearer !== 'httpOnly-cookie-active') {
      return bearer;
    }
  }
  const cookies = parseCookies(typeof req.headers.cookie === 'string' ? req.headers.cookie : undefined);
  return cookies[SESSION_COOKIE_NAME] || null;
}

export function setSessionCookie(res: VercelResponse, req: VercelRequest, token: string): void {
  const proto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  const isHttps = proto.includes('https') || Boolean((req.socket as any)?.encrypted) || process.env.VERCEL === '1';
  const sameSite = isHttps ? 'SameSite=None; Secure; Partitioned' : 'SameSite=Lax';
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; Max-Age=${maxAgeSec}; ${sameSite}`
  );
}

export function clearSessionCookie(res: VercelResponse, req: VercelRequest): void {
  const proto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  const isHttps = proto.includes('https') || Boolean((req.socket as any)?.encrypted) || process.env.VERCEL === '1';
  const sameSite = isHttps ? 'SameSite=None; Secure; Partitioned' : 'SameSite=Lax';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; HttpOnly; Path=/; Max-Age=0; ${sameSite}`
  );
}

export function formatSafeUserProfile(id: string, email: string, data: any): Record<string, any> {
  const profile = data?.profile || {};
  const roleRaw = String(profile.role || data?.role || 'client');
  const role = roleRaw === 'user' ? 'client' : roleRaw;
  const safeName = profile.name || data?.name || email.split('@')[0] || 'Client';
  return {
    id,
    name: safeName,
    email: normalizeAuthIdentifier(data?.email || profile.email || email),
    role,
    tier: profile.tier || data?.tier || 'Premier Standard',
    phone: profile.phone || data?.phone || '',
    workPhone: profile.workPhone || data?.workPhone || '',
    address: profile.address || data?.address || '',
    addressStreet: profile.addressStreet || '',
    addressUnit: profile.addressUnit || '',
    addressCity: profile.addressCity || '',
    addressState: profile.addressState || '',
    addressZip: profile.addressZip || '',
    addressCountry: profile.addressCountry || '',
    officeAddress: profile.officeAddress || data?.officeAddress || '',
    companyName: profile.companyName || '',
    position: profile.position || data?.position || 'Private Client',
    citizenship: profile.citizenship || '',
    dateOfBirth: profile.dateOfBirth || '',
    sex: profile.sex || '',
    kycStatus: profile.kycStatus || data?.kycStatus || 'verified',
    accountStatus: profile.accountStatus || data?.accountStatus || 'active',
    profilePictureUrl: profile.profilePictureUrl || data?.profilePictureUrl,
    bankIdNumber:
      profile.bankIdNumber ||
      `FPB-${String(id).replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase()}`,
    isBanned: Boolean(profile.isBanned ?? data?.isBanned),
    banReason: profile.banReason || data?.banReason || '',
    isSuspended: Boolean(profile.isSuspended ?? data?.isSuspended),
    isRestricted: Boolean(profile.isRestricted ?? data?.isRestricted),
    restrictionReason: profile.restrictionReason || data?.restrictionReason || '',
    isFrozen: Boolean(profile.isFrozen ?? data?.isFrozen),
    requireAdminApprovalForPayments: Boolean(
      profile.requireAdminApprovalForPayments ?? data?.requireAdminApprovalForPayments
    ),
    mfaEnabled: Boolean(data?.mfaEnabled ?? profile.mfaEnabled),
  };
}

export function scoreFirestoreUserDoc(entry: { id: string; data: any }): number {
  const d = entry.data || {};
  let score = 0;
  const hash = String(d.passwordHash || d.profile?.passwordHash || '');
  if (hash.startsWith('scrypt$')) score += 500;
  else if (hash.length === 64) score += 200;
  if (d.profile && typeof d.profile === 'object') score += 50;
  if (d.profile?.kycStatus === 'verified') score += 25;
  if (d.profile?.role === 'super_admin' || d.profile?.role === 'admin') score += 100;
  if (d.updatedAt) score += 10;
  return score;
}

export function scoreAccountDoc(docId: string, accountsArr: any[], preferredUserId?: string, updatedAt?: unknown): number {
  if (!Array.isArray(accountsArr) || accountsArr.length === 0) return -1;
  let score = 0;
  if (preferredUserId && docId === preferredUserId) score += 1000;
  if (!docId.startsWith('acc_doc_')) score += 200;
  const totalBal = accountsArr.reduce((sum, a) => sum + Math.abs(Number(a?.balance || 0)), 0);
  if (totalBal > 0) score += 500;
  score += accountsArr.length * 10;
  if (updatedAt) {
    const ts = typeof updatedAt === 'object' && updatedAt !== null && typeof (updatedAt as any).toDate === 'function'
      ? (updatedAt as any).toDate().getTime()
      : new Date(String(updatedAt)).getTime();
    if (Number.isFinite(ts) && ts > 0) {
      score += Math.min(250, Math.floor(ts / 10_000_000_000));
    }
  }
  return score;
}

export async function findFirestoreUserCandidates(
  rawIdentifier: string
): Promise<Array<{ id: string; data: any }>> {
  const db = getServerFirestore();
  const trimmed = String(rawIdentifier || '').trim();
  const norm = normalizeAuthIdentifier(trimmed);
  if (!norm) return [];

  const results = new Map<string, { id: string; data: any }>();
  const addDoc = (id: string, data: any) => {
    if (!id || !data || typeof data !== 'object') return;
    if (!results.has(id)) {
      results.set(id, { id, data });
    }
  };

  const usersCol = collection(db, 'users');
  const tasks: Promise<void>[] = [
    getDoc(doc(db, 'users', norm))
      .then((snap) => {
        if (snap.exists()) addDoc(snap.id, snap.data());
      })
      .catch(() => {}),
    getDoc(doc(db, 'users', trimmed))
      .then((snap) => {
        if (snap.exists()) addDoc(snap.id, snap.data());
      })
      .catch(() => {}),
  ];

  if (norm.includes('@')) {
    tasks.push(
      getDocs(query(usersCol, where('email', '==', norm)))
        .then((snap) => snap.docs.forEach((d) => addDoc(d.id, d.data())))
        .catch(() => {}),
      getDocs(query(usersCol, where('profile.email', '==', norm)))
        .then((snap) => snap.docs.forEach((d) => addDoc(d.id, d.data())))
        .catch(() => {})
    );
  } else {
    const upper = trimmed.toUpperCase();
    const digits = trimmed.replace(/\D/g, '');
    tasks.push(
      getDocs(query(usersCol, where('profile.bankIdNumber', '==', upper)))
        .then((snap) => snap.docs.forEach((d) => addDoc(d.id, d.data())))
        .catch(() => {}),
      getDocs(query(usersCol, where('bankIdNumber', '==', upper)))
        .then((snap) => snap.docs.forEach((d) => addDoc(d.id, d.data())))
        .catch(() => {}),
      getDocs(query(usersCol, where('profile.userId', '==', trimmed)))
        .then((snap) => snap.docs.forEach((d) => addDoc(d.id, d.data())))
        .catch(() => {}),
      getDocs(query(usersCol, where('id', '==', trimmed)))
        .then((snap) => snap.docs.forEach((d) => addDoc(d.id, d.data())))
        .catch(() => {}),
      getDocs(query(usersCol, where('profile.phone', '==', trimmed)))
        .then((snap) => snap.docs.forEach((d) => addDoc(d.id, d.data())))
        .catch(() => {})
    );
    if (digits.length >= 6) {
      tasks.push(
        getDocs(query(usersCol, where('accountNumber', '==', digits)))
          .then((snap) => snap.docs.forEach((d) => addDoc(d.id, d.data())))
          .catch(() => {})
      );
    }
  }

  await Promise.all(tasks);

  // Bounded fallback scan when targeted queries returned no match (handles mixed-case emails, formatted phones, dash-stripped Bank IDs, and account numbers in `accounts` collection)
  if (results.size === 0) {
    const cleanKey = trimmed.replace(/[\s-]/g, '').toLowerCase();
    const digits = trimmed.replace(/\D/g, '');
    const last10 = digits.length >= 10 ? digits.slice(-10) : '';

    const usersScan = await getDocs(query(usersCol, limit(500))).catch(() => null);
    if (usersScan && !usersScan.empty) {
      for (const d of usersScan.docs) {
        const data = d.data() || {};
        const prof = data.profile || {};
        const docEmail = normalizeAuthIdentifier(data.email || prof.email || '');
        if (norm.includes('@')) {
          if (docEmail === norm) addDoc(d.id, data);
          continue;
        }
        const bankIdClean = String(prof.bankIdNumber || data.bankIdNumber || '').replace(/[\s-]/g, '').toLowerCase();
        const userIdClean = String(prof.userId || data.userId || data.id || d.id).replace(/[\s-]/g, '').toLowerCase();
        const phoneDigits = String(prof.phone || data.phone || '').replace(/\D/g, '');
        const workPhoneDigits = String(prof.workPhone || data.workPhone || '').replace(/\D/g, '');

        const matchesId = (cleanKey && (bankIdClean === cleanKey || userIdClean === cleanKey));
        const matchesPhone =
          digits.length >= 7 &&
          (phoneDigits === digits ||
            workPhoneDigits === digits ||
            (last10 && (phoneDigits.endsWith(last10) || workPhoneDigits.endsWith(last10))));

        if (matchesId || matchesPhone) {
          addDoc(d.id, data);
        }
      }
    }

    // Account number lookup inside the `accounts` collection
    if (results.size === 0 && !norm.includes('@') && digits.length >= 6) {
      const matchedOwnerEmails = new Set<string>();
      const matchedOwnerIds = new Set<string>();
      const accScan = await getDocs(query(collection(db, 'accounts'), limit(500))).catch(() => null);
      if (accScan && !accScan.empty) {
        for (const d of accScan.docs) {
          const data = d.data() || {};
          const accs = Array.isArray(data.accounts) ? data.accounts : [];
          for (const acc of accs) {
            const accDigits = String(acc?.fullAccountNumber || '').replace(/\D/g, '');
            const shortDigits = String(acc?.accountNumber || '').replace(/\D/g, '');
            if (
              (accDigits && (accDigits === digits || accDigits.endsWith(digits))) ||
              (shortDigits && shortDigits.length >= 6 && shortDigits === digits)
            ) {
              const ownerEmail = normalizeAuthIdentifier(data.email || '');
              if (ownerEmail) matchedOwnerEmails.add(ownerEmail);
              matchedOwnerIds.add(d.id);
              break;
            }
          }
        }
      }
      if (matchedOwnerEmails.size > 0 || matchedOwnerIds.size > 0) {
        const ownerTasks: Promise<void>[] = [];
        for (const ownerEmail of matchedOwnerEmails) {
          ownerTasks.push(
            getDocs(query(usersCol, where('email', '==', ownerEmail)))
              .then((snap) => snap.docs.forEach((d) => addDoc(d.id, d.data())))
              .catch(() => {}),
            getDocs(query(usersCol, where('profile.email', '==', ownerEmail)))
              .then((snap) => snap.docs.forEach((d) => addDoc(d.id, d.data())))
              .catch(() => {})
          );
        }
        for (const ownerId of matchedOwnerIds) {
          ownerTasks.push(
            getDoc(doc(db, 'users', ownerId))
              .then((snap) => {
                if (snap.exists()) addDoc(snap.id, snap.data());
              })
              .catch(() => {})
          );
        }
        await Promise.all(ownerTasks);
      }
    }
  }

  return Array.from(results.values()).sort((a, b) => scoreFirestoreUserDoc(b) - scoreFirestoreUserDoc(a));
}

export function getClientIp(req: VercelRequest): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

export function parseJsonBody(req: VercelRequest): Record<string, any> {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  if (typeof req.body === 'object') return req.body as Record<string, any>;
  return {};
}
