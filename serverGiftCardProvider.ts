export interface GiftCardProviderConfigStatus {
  configured: boolean;
  provider: 'reloadly' | 'tango' | null;
  mode: 'live' | 'sandbox' | 'unconfigured';
  dailyLimitUsd: number;
}

export interface GiftCardCatalogSpec {
  cardId: string;
  brand: string;
  searchKeywords: string[];
  minAmount: number;
  maxAmount: number;
  countryCode: string;
  officialRedeemUrl: string;
}

export interface GiftCardFulfillmentRequest {
  orderId: string;
  idempotencyKey: string;
  cardId: string;
  brand: string;
  amount: number;
  currency: string;
  recipientEmail: string;
  senderName: string;
  countryCode?: string;
}

export interface GiftCardFulfillmentResult {
  success: boolean;
  provider: 'reloadly' | 'tango';
  mode: 'live' | 'sandbox';
  providerOrderId: string;
  code: string;
  pin?: string;
  serialNumber: string;
  claimUrl?: string;
  redemptionInstructions?: string;
  rawStatus?: string;
}

export const SERVER_GIFT_CARD_SPECS: Record<string, GiftCardCatalogSpec> = {
  steam: {
    cardId: 'steam',
    brand: 'Steam',
    searchKeywords: ['Steam'],
    minAmount: 10,
    maxAmount: 100,
    countryCode: 'US',
    officialRedeemUrl: 'https://store.steampowered.com/account/redeemwalletcode',
  },
  itunes: {
    cardId: 'itunes',
    brand: 'Apple',
    searchKeywords: ['Apple', 'iTunes'],
    minAmount: 15,
    maxAmount: 500,
    countryCode: 'US',
    officialRedeemUrl: 'https://apple.com/redeem',
  },
  'google-play': {
    cardId: 'google-play',
    brand: 'Google Play',
    searchKeywords: ['Google Play'],
    minAmount: 10,
    maxAmount: 200,
    countryCode: 'US',
    officialRedeemUrl: 'https://play.google.com/redeem',
  },
  'razer-gold': {
    cardId: 'razer-gold',
    brand: 'Razer Gold',
    searchKeywords: ['Razer Gold', 'Razer'],
    minAmount: 10,
    maxAmount: 100,
    countryCode: 'US',
    officialRedeemUrl: 'https://gold.razer.com/gold/reload',
  },
  ebay: {
    cardId: 'ebay',
    brand: 'eBay',
    searchKeywords: ['eBay'],
    minAmount: 10,
    maxAmount: 200,
    countryCode: 'US',
    officialRedeemUrl: 'https://www.ebay.com/giftcards',
  },
  amazon: {
    cardId: 'amazon',
    brand: 'Amazon',
    searchKeywords: ['Amazon'],
    minAmount: 10,
    maxAmount: 500,
    countryCode: 'US',
    officialRedeemUrl: 'https://www.amazon.com/gc/redeem',
  },
  'visa-gold': {
    cardId: 'visa-gold',
    brand: 'Visa',
    searchKeywords: ['Visa', 'Prepaid Visa'],
    minAmount: 25,
    maxAmount: 500,
    countryCode: 'US',
    officialRedeemUrl: 'https://www.vanillagift.com',
  },
  walmart: {
    cardId: 'walmart',
    brand: 'Walmart',
    searchKeywords: ['Walmart'],
    minAmount: 10,
    maxAmount: 500,
    countryCode: 'US',
    officialRedeemUrl: 'https://www.walmart.com/account/giftcards',
  },
  'visa-ribbon': {
    cardId: 'visa-ribbon',
    brand: 'Visa',
    searchKeywords: ['Visa', 'Prepaid Visa'],
    minAmount: 25,
    maxAmount: 500,
    countryCode: 'US',
    officialRedeemUrl: 'https://www.vanillagift.com',
  },
  xbox: {
    cardId: 'xbox',
    brand: 'Xbox',
    searchKeywords: ['Xbox'],
    minAmount: 15,
    maxAmount: 100,
    countryCode: 'US',
    officialRedeemUrl: 'https://microsoft.com/redeem',
  },
  playstation: {
    cardId: 'playstation',
    brand: 'PlayStation',
    searchKeywords: ['PlayStation', 'PSN'],
    minAmount: 10,
    maxAmount: 100,
    countryCode: 'US',
    officialRedeemUrl: 'https://www.playstation.com/acct/management',
  },
  roblox: {
    cardId: 'roblox',
    brand: 'Roblox',
    searchKeywords: ['Roblox'],
    minAmount: 10,
    maxAmount: 100,
    countryCode: 'US',
    officialRedeemUrl: 'https://www.roblox.com/redeem',
  },
  netflix: {
    cardId: 'netflix',
    brand: 'Netflix',
    searchKeywords: ['Netflix'],
    minAmount: 25,
    maxAmount: 100,
    countryCode: 'US',
    officialRedeemUrl: 'https://www.netflix.com/redeem',
  },
  spotify: {
    cardId: 'spotify',
    brand: 'Spotify',
    searchKeywords: ['Spotify'],
    minAmount: 10,
    maxAmount: 60,
    countryCode: 'US',
    officialRedeemUrl: 'https://www.spotify.com/redeem',
  },
};

export function getGiftCardDailyLimitUsd(): number {
  const raw = Number(process.env.GIFT_CARD_DAILY_LIMIT_USD);
  if (Number.isFinite(raw) && raw >= 10 && raw <= 50000) {
    return raw;
  }
  return 1000;
}

export function getGiftCardProviderStatus(): GiftCardProviderConfigStatus {
  const dailyLimitUsd = getGiftCardDailyLimitUsd();
  const reloadlyId = String(process.env.RELOADLY_CLIENT_ID || '').trim();
  const reloadlySecret = String(process.env.RELOADLY_CLIENT_SECRET || '').trim();
  if (reloadlyId && reloadlySecret) {
    const isSandbox = String(process.env.RELOADLY_SANDBOX || '').toLowerCase() === 'true';
    return {
      configured: true,
      provider: 'reloadly',
      mode: isSandbox ? 'sandbox' : 'live',
      dailyLimitUsd,
    };
  }

  const tangoName = String(process.env.TANGO_PLATFORM_NAME || '').trim();
  const tangoKey = String(process.env.TANGO_PLATFORM_KEY || '').trim();
  const tangoCustomer = String(process.env.TANGO_CUSTOMER_ID || '').trim();
  const tangoAccount = String(process.env.TANGO_ACCOUNT_ID || '').trim();
  if (tangoName && tangoKey && tangoCustomer && tangoAccount) {
    const isSandbox = String(process.env.TANGO_SANDBOX || '').toLowerCase() === 'true';
    return {
      configured: true,
      provider: 'tango',
      mode: isSandbox ? 'sandbox' : 'live',
      dailyLimitUsd,
    };
  }

  return {
    configured: false,
    provider: null,
    mode: 'unconfigured',
    dailyLimitUsd,
  };
}

function parseJsonEnvMap(raw?: string): Record<string, string | number> {
  if (!raw || !raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

// In-memory token & product cache for Reloadly
let reloadlyTokenCache: { token: string; audience: string; expiresAt: number } | null = null;
const reloadlyProductCache = new Map<string, { productId: number; fetchedAt: number }>();

async function fetchJsonWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 15000
): Promise<{ ok: boolean; status: number; data: any; text: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    const text = await res.text();
    let data: any = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = {};
    }
    return { ok: res.ok, status: res.status, data, text };
  } finally {
    clearTimeout(timer);
  }
}

async function getReloadlyAccessToken(baseUrl: string): Promise<string> {
  if (
    reloadlyTokenCache &&
    reloadlyTokenCache.audience === baseUrl &&
    reloadlyTokenCache.expiresAt > Date.now() + 5 * 60 * 1000
  ) {
    return reloadlyTokenCache.token;
  }

  const clientId = String(process.env.RELOADLY_CLIENT_ID || '').trim();
  const clientSecret = String(process.env.RELOADLY_CLIENT_SECRET || '').trim();
  const res = await fetchJsonWithTimeout('https://auth.reloadly.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'client_credentials',
      audience: baseUrl,
    }),
  });

  if (!res.ok || !res.data?.access_token) {
    throw new Error(
      res.data?.message || `Reloadly authentication failed (HTTP ${res.status}).`
    );
  }

  const expiresInSec = Number(res.data.expires_in) || 3600;
  reloadlyTokenCache = {
    token: String(res.data.access_token),
    audience: baseUrl,
    expiresAt: Date.now() + expiresInSec * 1000,
  };
  return reloadlyTokenCache.token;
}

async function resolveReloadlyProductId(
  baseUrl: string,
  token: string,
  spec: GiftCardCatalogSpec
): Promise<number> {
  const overrideMap = parseJsonEnvMap(process.env.RELOADLY_PRODUCT_MAP);
  const override = overrideMap[spec.cardId];
  if (override !== undefined && Number.isFinite(Number(override)) && Number(override) > 0) {
    return Number(override);
  }

  const cacheKey = `${baseUrl}:${spec.cardId}:${spec.countryCode}`;
  const cached = reloadlyProductCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < 6 * 60 * 60 * 1000) {
    return cached.productId;
  }

  for (const keyword of spec.searchKeywords) {
    const url = `${baseUrl}/products?countryCode=${encodeURIComponent(spec.countryCode)}&productName=${encodeURIComponent(keyword)}&size=15`;
    const res = await fetchJsonWithTimeout(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/com.reloadly.giftcards-v1+json',
      },
    });
    if (!res.ok) continue;
    const list: any[] = Array.isArray(res.data?.content)
      ? res.data.content
      : Array.isArray(res.data)
        ? res.data
        : [];
    const match = list.find((p) => {
      const pName = String(p?.productName || '').toLowerCase();
      return pName.includes(keyword.toLowerCase()) && Number(p?.productId) > 0;
    });
    if (match) {
      const productId = Number(match.productId);
      reloadlyProductCache.set(cacheKey, { productId, fetchedAt: Date.now() });
      return productId;
    }
  }

  throw new Error(
    `No matching ${spec.brand} (${spec.countryCode}) SKU found in your Reloadly catalog. Set RELOADLY_PRODUCT_MAP for "${spec.cardId}".`
  );
}

async function fulfillViaReloadly(
  req: GiftCardFulfillmentRequest,
  spec: GiftCardCatalogSpec,
  isSandbox: boolean
): Promise<GiftCardFulfillmentResult> {
  const baseUrl = isSandbox
    ? 'https://giftcards-sandbox.reloadly.com'
    : 'https://giftcards.reloadly.com';
  const token = await getReloadlyAccessToken(baseUrl);
  const productId = await resolveReloadlyProductId(baseUrl, token, spec);

  const orderRes = await fetchJsonWithTimeout(`${baseUrl}/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/com.reloadly.giftcards-v1+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      productId,
      countryCode: req.countryCode || spec.countryCode,
      quantity: 1,
      unitPrice: Number(req.amount.toFixed(2)),
      customIdentifier: req.idempotencyKey,
      senderName: req.senderName.slice(0, 60) || 'First Pacific Bank',
      recipientEmail: req.recipientEmail,
    }),
  });

  if (!orderRes.ok || !orderRes.data?.transactionId) {
    throw new Error(
      orderRes.data?.message ||
        `Reloadly order rejected (HTTP ${orderRes.status}).`
    );
  }

  const transactionId = String(orderRes.data.transactionId);

  // Fetch redeemable card code/PIN (retry briefly if provider is finalizing)
  let cardNumber = '';
  let pinCode = '';
  let instructions = '';
  for (let attempt = 0; attempt < 3; attempt++) {
    const cardsRes = await fetchJsonWithTimeout(
      `${baseUrl}/orders/transactions/${encodeURIComponent(transactionId)}/cards`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/com.reloadly.giftcards-v1+json',
        },
      }
    );
    const cards: any[] = Array.isArray(cardsRes.data)
      ? cardsRes.data
      : Array.isArray(cardsRes.data?.cards)
        ? cardsRes.data.cards
        : [];
    if (cards.length > 0) {
      const first = cards[0];
      cardNumber = String(first?.cardNumber || first?.redemptionCode || '').trim();
      pinCode = String(first?.pinCode || first?.pin || '').trim();
      instructions = String(
        first?.redemptionInstructions?.verbose ||
          first?.redemptionInstructions?.concise ||
          ''
      ).trim();
      if (cardNumber || pinCode) break;
    }
    if (attempt < 2) {
      await new Promise((r) => setTimeout(r, 900 * (attempt + 1)));
    }
  }

  if (!cardNumber && !pinCode) {
    throw new Error(
      `Reloadly accepted order ${transactionId}, but did not return a redeemable card code yet.`
    );
  }

  return {
    success: true,
    provider: 'reloadly',
    mode: isSandbox ? 'sandbox' : 'live',
    providerOrderId: transactionId,
    code: cardNumber || pinCode,
    pin: cardNumber && pinCode ? pinCode : undefined,
    serialNumber: `RLD-${transactionId}`,
    claimUrl: spec.officialRedeemUrl,
    redemptionInstructions: instructions || undefined,
    rawStatus: String(orderRes.data.status || 'SUCCESSFUL'),
  };
}

async function fulfillViaTango(
  req: GiftCardFulfillmentRequest,
  spec: GiftCardCatalogSpec,
  isSandbox: boolean
): Promise<GiftCardFulfillmentResult> {
  const baseUrl = isSandbox
    ? 'https://integration-api.tangocard.com/raas/v2'
    : 'https://api.tangocard.com/raas/v2';
  const platformName = String(process.env.TANGO_PLATFORM_NAME || '').trim();
  const platformKey = String(process.env.TANGO_PLATFORM_KEY || '').trim();
  const customerId = String(process.env.TANGO_CUSTOMER_ID || '').trim();
  const accountId = String(process.env.TANGO_ACCOUNT_ID || '').trim();
  const utidMap = parseJsonEnvMap(process.env.TANGO_UTID_MAP);
  const utid = String(utidMap[spec.cardId] || '').trim();

  if (!utid) {
    throw new Error(
      `No Tango Card UTID mapped for "${spec.cardId}". Add it to TANGO_UTID_MAP in your server environment.`
    );
  }

  const authHeader = `Basic ${Buffer.from(`${platformName}:${platformKey}`).toString('base64')}`;
  const orderRes = await fetchJsonWithTimeout(`${baseUrl}/orders`, {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      accountIdentifier: accountId,
      customerIdentifier: customerId,
      amount: Number(req.amount.toFixed(2)),
      utid,
      sendEmail: Boolean(req.recipientEmail),
      externalRefID: req.idempotencyKey,
      recipient: {
        email: req.recipientEmail,
        firstName: req.senderName.split(' ')[0] || 'Client',
        lastName: req.senderName.split(' ').slice(1).join(' ') || 'Member',
      },
      sender: {
        firstName: 'First Pacific',
        lastName: 'Bank',
      },
    }),
  });

  if (!orderRes.ok || !orderRes.data?.referenceOrderID) {
    throw new Error(
      orderRes.data?.message ||
        orderRes.data?.errors?.[0]?.message ||
        `Tango Card order rejected (HTTP ${orderRes.status}).`
    );
  }

  const reward = orderRes.data.reward || {};
  const creds = reward.credentials || {};
  const claimUrl = String(
    creds['Redemption Link'] || creds['Claim URL'] || reward.redemptionUrl || ''
  ).trim();
  const code = String(
    creds['Claim Code'] ||
      creds['Security Code'] ||
      creds['Card Number'] ||
      creds['PIN'] ||
      claimUrl ||
      ''
  ).trim();
  const pin = String(creds['PIN'] || '').trim();
  const serial = String(
    creds['Serial Number'] || orderRes.data.referenceOrderID
  ).trim();

  if (!code) {
    throw new Error(
      `Tango Card order ${orderRes.data.referenceOrderID} succeeded without returning credentials.`
    );
  }

  return {
    success: true,
    provider: 'tango',
    mode: isSandbox ? 'sandbox' : 'live',
    providerOrderId: String(orderRes.data.referenceOrderID),
    code,
    pin: pin && pin !== code ? pin : undefined,
    serialNumber: serial,
    claimUrl: claimUrl || spec.officialRedeemUrl,
    redemptionInstructions: String(reward.redemptionInstructions || '').trim() || undefined,
    rawStatus: String(orderRes.data.status || 'COMPLETE'),
  };
}

export async function fulfillRealGiftCardOrder(
  req: GiftCardFulfillmentRequest
): Promise<GiftCardFulfillmentResult> {
  const status = getGiftCardProviderStatus();
  if (!status.configured || !status.provider) {
    const err: any = new Error(
      'Live gift card distributor is not configured on the server yet. Your account was not charged.'
    );
    err.code = 'PROVIDER_NOT_CONFIGURED';
    throw err;
  }

  const spec = SERVER_GIFT_CARD_SPECS[req.cardId];
  if (!spec) {
    const err: any = new Error(`Unsupported gift card brand "${req.cardId}".`);
    err.code = 'UNSUPPORTED_CARD';
    throw err;
  }

  if (status.provider === 'reloadly') {
    return fulfillViaReloadly(req, spec, status.mode === 'sandbox');
  }
  return fulfillViaTango(req, spec, status.mode === 'sandbox');
}
