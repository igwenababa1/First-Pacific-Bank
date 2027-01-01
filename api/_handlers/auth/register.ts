import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'crypto';
import { collection, doc, getDocs, query, setDoc, where } from 'firebase/firestore';
import {
  formatSafeUserProfile,
  getServerFirestore,
  hashPassword,
  isBlockedOrUnrecognizedEmail,
  normalizeAuthIdentifier,
  parseJsonBody,
  setSessionCookie,
  signSessionToken,
} from '../../_lib/vercelAuth';

function buildOpeningAccounts(
  userId: string,
  rawAccountType: unknown,
  businessName: string
): any[] {
  const acctKey = String(rawAccountType || 'checking').trim().toLowerCase();
  const rawNum = Math.floor(10000000000 + Math.random() * 90000000000).toString();
  const nowIso = new Date().toISOString();

  const configMap: Record<string, { apiType: string; nickname: string; features: string[]; currency?: string }> = {
    checking: {
      apiType: 'Checking',
      nickname: 'Sovereign Checking',
      features: ['Real-time Instant Settlement', 'FDIC Insured', 'Instant Virtual Debit Card'],
    },
    standard: {
      apiType: 'Checking',
      nickname: 'Sovereign Checking',
      features: ['Real-time Instant Settlement', 'FDIC Insured', 'Instant Virtual Debit Card'],
    },
    savings: {
      apiType: 'Savings',
      nickname: 'Private Savings Ledger',
      features: ['High-Yield 4.85% APY', 'Auto-Sweep Vault', 'FDIC Insured'],
    },
    wealth: {
      apiType: 'Savings',
      nickname: 'Private Wealth Reserve',
      features: ['Dedicated Wealth Advisory', '5.25% APY Yield', 'Priority Concierge'],
    },
    business: {
      apiType: 'Business',
      nickname: `${businessName ? businessName.trim() : 'Enterprise'} Operating Ledger`,
      features: ['Business Treasury Enclave', 'Payroll Rail', 'Tax Reserve Vaults'],
    },
    joint: {
      apiType: 'Joint Account',
      nickname: 'Joint Humanitarian & Trust Ledger',
      features: ['Dual-Signatory Custody', 'Global Humanitarian Clearing', 'Real-time Consensus'],
    },
    joint_humanitarian: {
      apiType: 'Joint Account',
      nickname: 'Joint Humanitarian & Trust Ledger',
      features: ['Dual-Signatory Custody', 'Global Humanitarian Clearing', 'Real-time Consensus'],
    },
    global_multi_currency: {
      apiType: 'Global Multi-Currency',
      nickname: 'Global Multi-Currency Treasury',
      features: ['Multi-FX Liquidity', 'ISO-20022 Wires', 'Zero-Spread Interbank FX'],
    },
  };

  const cfg = configMap[acctKey] || configMap.checking;
  return [
    {
      id: `acct_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      userId,
      type: cfg.apiType,
      nickname: cfg.nickname,
      accountNumber: `****${rawNum.slice(-4)}`,
      fullAccountNumber: rawNum,
      routingNumber: '122000218',
      swiftBic: 'FPBUS33',
      currency: cfg.currency || 'USD',
      balance: 0,
      availableBalance: 0,
      status: 'Active',
      features: cfg.features,
      updatedAt: nowIso,
    },
  ];
}

function sanitizeAvatarUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(trimmed) && trimmed.length <= 450_000) {
    return trimmed;
  }
  if (trimmed.length > 2048) return undefined;
  if (trimmed.startsWith('/')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return undefined;
}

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
    let body: Record<string, any> = {};
    if (typeof req.body === 'string') {
      try {
        const parsed = JSON.parse(req.body);
        body = parsed && typeof parsed === 'object' ? parsed : {};
      } catch {
        return res.status(400).json({
          success: false,
          code: 'INVALID_JSON',
          message: 'Request body contains invalid JSON. Please refresh and try again.',
        });
      }
    } else {
      body = parseJsonBody(req);
    }
    const cleanName = typeof body.name === 'string' ? body.name.trim() : '';
    const normEmail = typeof body.email === 'string' ? normalizeAuthIdentifier(body.email) : '';
    const password = body.password;
    const cleanPin = typeof body.pin === 'string' ? body.pin.trim() : '';

    if (!cleanName || cleanName.length < 2 || cleanName.length > 120) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_NAME',
        message: 'Full legal name is required (2–120 characters).',
      });
    }

    if (!normEmail || normEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normEmail)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_EMAIL',
        message: 'A valid email address is required.',
      });
    }

    if (isBlockedOrUnrecognizedEmail(normEmail)) {
      return res.status(403).json({
        success: false,
        code: 'RESTRICTED_IDENTIFIER',
        message: 'Test, synthetic, or default system email domains cannot be used for registration.',
      });
    }

    if (
      typeof password !== 'string' ||
      password.length < 8 ||
      password.length > 128 ||
      !/[A-Za-z]/.test(password) ||
      !/[0-9!@#$%^&*(),.?":{}|<>]/.test(password)
    ) {
      return res.status(400).json({
        success: false,
        code: 'WEAK_PASSWORD',
        message: 'Password must be 8–128 characters and include letters plus a number or symbol.',
      });
    }

    if (cleanPin && !/^\d{4}$/.test(cleanPin)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_PIN',
        message: 'Security PIN must be exactly 4 digits.',
      });
    }

    const cleanZip = String(body.addressZip || '').trim().toUpperCase();
    if (!cleanZip || !/^[A-Z0-9\s-]{3,12}$/.test(cleanZip)) {
      return res.status(400).json({
        success: false,
        code: 'ZIP_REQUIRED',
        message: 'A real ZIP or postal code is required to locate your residential address.',
      });
    }
    const digitsOnlyZip = cleanZip.replace(/[^A-Z0-9]/g, '');
    if (/^0+$/.test(digitsOnlyZip) || digitsOnlyZip === '99999' || digitsOnlyZip === '00000') {
      return res.status(400).json({
        success: false,
        code: 'INVALID_ZIP_CODE',
        message: 'Please enter your real residential ZIP or postal code (placeholder codes are not accepted).',
      });
    }

    const db = getServerFirestore();
    const usersCol = collection(db, 'users');
    const [existingByEmail, existingByProfileEmail] = await Promise.race([
      Promise.all([
        getDocs(query(usersCol, where('email', '==', normEmail))).catch(() => null),
        getDocs(query(usersCol, where('profile.email', '==', normEmail))).catch(() => null),
      ]),
      new Promise<[null, null]>((resolve) => setTimeout(() => resolve([null, null]), 1500)),
    ]);

    if (
      (existingByEmail && !existingByEmail.empty) ||
      (existingByProfileEmail && !existingByProfileEmail.empty)
    ) {
      return res.status(409).json({
        success: false,
        code: 'EMAIL_EXISTS',
        message: 'An account with this email address already exists.',
      });
    }

    const [passwordHash, pinHash] = await Promise.all([
      hashPassword(password),
      cleanPin ? hashPassword(cleanPin) : Promise.resolve(undefined),
    ]);

    const newUserId = `usr_${crypto.randomBytes(6).toString('hex')}`;
    const nowIso = new Date().toISOString();
    const acctKey = String(body.accountType || 'checking').trim().toLowerCase();
    const tierLabels: Record<string, string> = {
      checking: 'Sovereign Checking',
      standard: 'Sovereign Checking',
      savings: 'High-Yield Savings',
      wealth: 'Private Wealth',
      business: 'Corporate Business',
      joint: 'Joint Humanitarian',
      joint_humanitarian: 'Joint Humanitarian',
      global_multi_currency: 'Global Multi-Currency',
    };

    const str = (v: unknown, max = 160) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
    const businessName = str(body.businessName, 120);
    const companyName = str(body.companyName, 120);
    const safeAvatar =
      sanitizeAvatarUrl(body.profilePictureUrl) ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(cleanName)}&background=0F172A&color=fff`;
    const bankIdNumber = `FPB-${Math.floor(10000000 + Math.random() * 90000000)}`;

    const userDocData = {
      id: newUserId,
      email: normEmail,
      name: cleanName,
      role: 'client',
      passwordHash,
      ...(pinHash ? { pinHash } : {}),
      createdAt: nowIso,
      updatedAt: nowIso,
      profile: {
        id: newUserId,
        name: cleanName,
        email: normEmail,
        role: 'client',
        tier: tierLabels[acctKey] || 'Sovereign Checking',
        accountType: acctKey,
        phone: str(body.phone, 40),
        workPhone: str(body.workPhone, 40),
        address: str(body.address, 260),
        addressStreet: str(body.addressStreet, 140),
        addressUnit: str(body.addressUnit, 60),
        addressCity: str(body.addressCity, 80),
        addressState: str(body.addressState, 60),
        addressZip: str(body.addressZip, 24),
        addressCountry: str(body.addressCountry, 80),
        officeAddress: str(body.officeAddress, 260),
        officeAddressStreet: str(body.officeAddressStreet, 140),
        officeAddressUnit: str(body.officeAddressUnit, 60),
        officeAddressCity: str(body.officeAddressCity, 80),
        officeAddressState: str(body.officeAddressState, 60),
        officeAddressZip: str(body.officeAddressZip, 24),
        officeAddressCountry: str(body.officeAddressCountry, 80),
        companyName,
        businessName,
        ein: str(body.ein, 40),
        position: str(body.position, 120) || 'Private Client',
        citizenship: str(body.citizenship, 80),
        dateOfBirth: str(body.dateOfBirth, 30),
        sex: str(body.sex, 30),
        kycStatus: 'verified',
        accountStatus: 'active',
        emailVerified: true,
        isRestricted: false,
        isSuspended: false,
        isFrozen: false,
        isBanned: false,
        restrictionReason: '',
        disabledFeatures: [],
        profilePictureUrl: safeAvatar,
        bankIdNumber,
        createdAt: nowIso,
      },
    };

    const openedAccounts = buildOpeningAccounts(newUserId, acctKey, businessName || companyName);

    const writeResult = await Promise.race([
      Promise.all([
        setDoc(doc(db, 'users', newUserId), userDocData, { merge: true }),
        setDoc(
          doc(db, 'accounts', newUserId),
          {
            userId: newUserId,
            email: normEmail,
            accounts: openedAccounts,
            totalBalance: 0,
            updatedAt: nowIso,
          },
          { merge: true }
        ),
        setDoc(
          doc(db, 'account_balances', newUserId),
          {
            userId: newUserId,
            email: normEmail,
            totalBalance: 0,
            availableBalance: 0,
            currency: 'USD',
            accountCount: openedAccounts.length,
            lastOperation: 'init_active',
            updatedAt: nowIso,
          },
          { merge: true }
        ),
      ]).then(() => 'ok' as const),
      new Promise<'timeout'>((resolve) => setTimeout(() => resolve('timeout'), 4500)),
    ]);

    if (writeResult === 'timeout') {
      return res.status(503).json({
        success: false,
        code: 'DATABASE_QUOTA_OR_TIMEOUT',
        message: 'Account storage is temporarily busy or has reached its daily quota limit. Please try again shortly.',
      });
    }

    const safeUser = formatSafeUserProfile(newUserId, normEmail, userDocData);
    const { token, expiresAt } = signSessionToken({
      id: safeUser.id,
      email: safeUser.email,
      name: safeUser.name,
      role: safeUser.role,
    });

    setSessionCookie(res, req, token);

    return res.status(201).json({
      success: true,
      message: 'Account registered and approved. Full banking access is now active.',
      requiresVerification: false,
      token,
      tokenType: 'Bearer',
      expiresAt,
      user: safeUser,
      profile: safeUser,
      accounts: openedAccounts,
    });
  } catch (err: any) {
    console.error('[VERCEL_AUTH_REGISTER] Error:', err?.message || err);
    return res.status(500).json({
      success: false,
      code: 'AUTH_REGISTER_ERROR',
      message: 'Registration failed due to a temporary server error. Please try again.',
    });
  }
}
