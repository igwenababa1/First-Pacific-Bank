import {
  DEFAULT_GIFT_CARD_BANK_TAX_RATE,
  normalizeTaxRate,
} from './giftCardPricing';

export interface GiftCardProviderConfigStatus {
  configured: boolean;
  provider: 'reloadly' | 'tango' | null;
  mode: 'live' | 'sandbox' | 'unconfigured';
  dailyLimitUsd: number;
  bankTaxRate: number;
  bankTaxRatePct: number;
}

export interface GiftCardCatalogSpec {
  cardId: string;
  brand: string;
  searchKeywords: string[];
  minAmount: number;
  maxAmount: number;
  allowCustomAmount: boolean;
  denominations: number[];
  countryCode: string;
  officialRedeemUrl: string;
  officialTermsUrl: string;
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
    minAmount: 5,
    maxAmount: 100,
    allowCustomAmount: false,
    denominations: [5, 10, 20, 25, 50, 100],
    countryCode: 'US',
    officialRedeemUrl: 'https://store.steampowered.com/account/redeemwalletcode',
    officialTermsUrl: 'https://store.steampowered.com/subscriber_agreement/',
  },
  itunes: {
    cardId: 'itunes',
    brand: 'Apple',
    searchKeywords: ['Apple', 'iTunes'],
    minAmount: 10,
    maxAmount: 500,
    allowCustomAmount: true,
    denominations: [15, 25, 50, 100, 200],
    countryCode: 'US',
    officialRedeemUrl: 'https://apple.com/redeem',
    officialTermsUrl: 'https://www.apple.com/legal/giftcards/applestore/',
  },
  'google-play': {
    cardId: 'google-play',
    brand: 'Google Play',
    searchKeywords: ['Google Play'],
    minAmount: 10,
    maxAmount: 200,
    allowCustomAmount: true,
    denominations: [10, 15, 25, 50, 100],
    countryCode: 'US',
    officialRedeemUrl: 'https://play.google.com/redeem',
    officialTermsUrl: 'https://play.google.com/intl/en_us/about/card-terms/',
  },
  'razer-gold': {
    cardId: 'razer-gold',
    brand: 'Razer Gold',
    searchKeywords: ['Razer Gold', 'Razer'],
    minAmount: 10,
    maxAmount: 1000,
    allowCustomAmount: true,
    denominations: [10, 25, 50, 100],
    countryCode: 'US',
    officialRedeemUrl: 'https://gold.razer.com/gold/reload',
    officialTermsUrl: 'https://gold.razer.com/gold/terms',
  },
  ebay: {
    cardId: 'ebay',
    brand: 'eBay',
    searchKeywords: ['eBay'],
    minAmount: 10,
    maxAmount: 200,
    allowCustomAmount: true,
    denominations: [25, 50, 100, 200],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.ebay.com/giftcards',
    officialTermsUrl: 'https://www.ebay.com/help/policies/member-behaviour-policies/gift-cards-policy?id=4296',
  },
  amazon: {
    cardId: 'amazon',
    brand: 'Amazon',
    searchKeywords: ['Amazon'],
    minAmount: 1,
    maxAmount: 2000,
    allowCustomAmount: true,
    denominations: [25, 50, 100, 250, 500],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.amazon.com/gc/redeem',
    officialTermsUrl: 'https://www.amazon.com/gc-legal',
  },
  'visa-gold': {
    cardId: 'visa-gold',
    brand: 'Visa',
    searchKeywords: ['Visa', 'Prepaid Visa'],
    minAmount: 20,
    maxAmount: 500,
    allowCustomAmount: true,
    denominations: [25, 50, 100, 200, 500],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.vanillagift.com',
    officialTermsUrl: 'https://www.vanillagift.com',
  },
  walmart: {
    cardId: 'walmart',
    brand: 'Walmart',
    searchKeywords: ['Walmart'],
    minAmount: 5,
    maxAmount: 500,
    allowCustomAmount: true,
    denominations: [10, 25, 50, 100, 250],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.walmart.com/account/giftcards',
    officialTermsUrl: 'https://www.walmart.com/help/article/walmart-gift-card-terms-and-conditions/4a98a39a797c41cda6a3fa98e3b2e3ad',
  },
  'visa-ribbon': {
    cardId: 'visa-ribbon',
    brand: 'Visa',
    searchKeywords: ['Visa', 'Prepaid Visa'],
    minAmount: 20,
    maxAmount: 500,
    allowCustomAmount: true,
    denominations: [25, 50, 100, 200, 500],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.vanillagift.com',
    officialTermsUrl: 'https://www.vanillagift.com',
  },
  mastercard: {
    cardId: 'mastercard',
    brand: 'Mastercard',
    searchKeywords: ['Mastercard', 'Prepaid Mastercard'],
    minAmount: 20,
    maxAmount: 500,
    allowCustomAmount: true,
    denominations: [25, 50, 100, 200, 500],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.mastercard.us/en-us/consumers/find-a-card/gift-card.html',
    officialTermsUrl: 'https://www.mastercard.us/en-us/consumers/find-a-card/gift-card.html',
  },
  target: {
    cardId: 'target',
    brand: 'Target',
    searchKeywords: ['Target'],
    minAmount: 5,
    maxAmount: 500,
    allowCustomAmount: true,
    denominations: [10, 25, 50, 75, 100, 200, 500],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.target.com/c/gift-cards/-/N-5xsxu',
    officialTermsUrl: 'https://www.target.com/c/terms-conditions/-/N-4uztt',
  },
  'best-buy': {
    cardId: 'best-buy',
    brand: 'Best Buy',
    searchKeywords: ['Best Buy'],
    minAmount: 15,
    maxAmount: 500,
    allowCustomAmount: true,
    denominations: [15, 25, 50, 100, 250, 500],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.bestbuy.com/site/electronics/gift-cards/cat09000.c',
    officialTermsUrl: 'https://www.bestbuy.com/gcterms',
  },
  'home-depot': {
    cardId: 'home-depot',
    brand: 'The Home Depot',
    searchKeywords: ['Home Depot'],
    minAmount: 10,
    maxAmount: 500,
    allowCustomAmount: true,
    denominations: [25, 50, 100, 250, 500],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.homedepot.com/c/Gift_Cards',
    officialTermsUrl: 'https://homedepot.cashstar.com/about/terms/',
  },
  lowes: {
    cardId: 'lowes',
    brand: "Lowe's",
    searchKeywords: ["Lowe's", 'Lowes'],
    minAmount: 10,
    maxAmount: 500,
    allowCustomAmount: true,
    denominations: [25, 50, 100, 250, 500],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.lowes.com/l/gift-cards',
    officialTermsUrl: 'https://www.lowes.com/l/about/terms-and-conditions-of-use',
  },
  nike: {
    cardId: 'nike',
    brand: 'Nike',
    searchKeywords: ['Nike'],
    minAmount: 25,
    maxAmount: 500,
    allowCustomAmount: true,
    denominations: [25, 50, 100, 200, 500],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.nike.com/gift-cards',
    officialTermsUrl: 'https://www.nike.com/help/a/giftcard-terms',
  },
  sephora: {
    cardId: 'sephora',
    brand: 'Sephora',
    searchKeywords: ['Sephora'],
    minAmount: 10,
    maxAmount: 250,
    allowCustomAmount: true,
    denominations: [25, 50, 100, 150, 250],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.sephora.com/beauty/giftcards',
    officialTermsUrl: 'https://www.sephora.com/faqs/gift-card-terms-faqs',
  },
  macys: {
    cardId: 'macys',
    brand: "Macy's",
    searchKeywords: ["Macy's", 'Macys'],
    minAmount: 10,
    maxAmount: 1000,
    allowCustomAmount: true,
    denominations: [25, 50, 100, 250, 500],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.macys.com/ce/splash/gift-cards/index',
    officialTermsUrl: 'https://www.macys.com/ce/splash/gift-cards/index',
  },
  starbucks: {
    cardId: 'starbucks',
    brand: 'Starbucks',
    searchKeywords: ['Starbucks'],
    minAmount: 5,
    maxAmount: 100,
    allowCustomAmount: true,
    denominations: [10, 25, 50, 100],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.starbucks.com/gift',
    officialTermsUrl: 'https://www.starbucks.com/rewards/terms',
  },
  doordash: {
    cardId: 'doordash',
    brand: 'DoorDash',
    searchKeywords: ['DoorDash'],
    minAmount: 25,
    maxAmount: 200,
    allowCustomAmount: false,
    denominations: [25, 50, 75, 100, 200],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.doordash.com/gift-cards/',
    officialTermsUrl: 'https://help.doordash.com/consumers/s/article/DoorDash-Gift-Cards-Terms-and-Conditions',
  },
  chipotle: {
    cardId: 'chipotle',
    brand: 'Chipotle',
    searchKeywords: ['Chipotle'],
    minAmount: 5,
    maxAmount: 250,
    allowCustomAmount: true,
    denominations: [10, 25, 50, 100],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.chipotle.com/gift-cards',
    officialTermsUrl: 'https://www.chipotle.com',
  },
  uber: {
    cardId: 'uber',
    brand: 'Uber',
    searchKeywords: ['Uber', 'Uber Eats'],
    minAmount: 15,
    maxAmount: 500,
    allowCustomAmount: true,
    denominations: [15, 25, 50, 100, 200],
    countryCode: 'US',
    officialRedeemUrl: 'https://m.uber.com/looking',
    officialTermsUrl: 'https://www.uber.com/legal/gift-cards/en-us/',
  },
  airbnb: {
    cardId: 'airbnb',
    brand: 'Airbnb',
    searchKeywords: ['Airbnb'],
    minAmount: 25,
    maxAmount: 500,
    allowCustomAmount: true,
    denominations: [25, 50, 100, 200, 500],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.airbnb.com/giftcards',
    officialTermsUrl: 'https://www.airbnb.com/help/article/981',
  },
  delta: {
    cardId: 'delta',
    brand: 'Delta Air Lines',
    searchKeywords: ['Delta Air Lines', 'Delta'],
    minAmount: 50,
    maxAmount: 1000,
    allowCustomAmount: true,
    denominations: [50, 100, 250, 500, 1000],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.delta.com/us/en/gift-cards/overview',
    officialTermsUrl: 'https://www.delta.com/us/en/legal/gift-card-terms',
  },
  southwest: {
    cardId: 'southwest',
    brand: 'Southwest Airlines',
    searchKeywords: ['Southwest'],
    minAmount: 25,
    maxAmount: 1000,
    allowCustomAmount: true,
    denominations: [25, 50, 100, 250, 500],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.southwest.com/gift-card/',
    officialTermsUrl: 'https://www.southwest.com/html/content/help/gift-card-terms-and-conditions.html',
  },
  disney: {
    cardId: 'disney',
    brand: 'Disney',
    searchKeywords: ['Disney'],
    minAmount: 15,
    maxAmount: 1000,
    allowCustomAmount: true,
    denominations: [25, 50, 100, 250, 500],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.disneygiftcard.com/',
    officialTermsUrl: 'https://www.disneygiftcard.com/',
  },
  xbox: {
    cardId: 'xbox',
    brand: 'Xbox',
    searchKeywords: ['Xbox'],
    minAmount: 10,
    maxAmount: 100,
    allowCustomAmount: false,
    denominations: [10, 15, 25, 50, 100],
    countryCode: 'US',
    officialRedeemUrl: 'https://microsoft.com/redeem',
    officialTermsUrl: 'https://support.microsoft.com/help/10562',
  },
  playstation: {
    cardId: 'playstation',
    brand: 'PlayStation',
    searchKeywords: ['PlayStation', 'PSN'],
    minAmount: 10,
    maxAmount: 100,
    allowCustomAmount: false,
    denominations: [10, 25, 50, 75, 100],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.playstation.com/acct/management',
    officialTermsUrl: 'https://www.playstation.com/legal/PSNTerms/',
  },
  nintendo: {
    cardId: 'nintendo',
    brand: 'Nintendo eShop',
    searchKeywords: ['Nintendo', 'Nintendo eShop'],
    minAmount: 10,
    maxAmount: 50,
    allowCustomAmount: false,
    denominations: [10, 20, 35, 45, 50],
    countryCode: 'US',
    officialRedeemUrl: 'https://ec.nintendo.com/redeem',
    officialTermsUrl: 'https://en-americas-support.nintendo.com/',
  },
  roblox: {
    cardId: 'roblox',
    brand: 'Roblox',
    searchKeywords: ['Roblox'],
    minAmount: 10,
    maxAmount: 100,
    allowCustomAmount: false,
    denominations: [10, 25, 50, 100],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.roblox.com/redeem',
    officialTermsUrl: 'https://www.roblox.com/giftcardterms',
  },
  netflix: {
    cardId: 'netflix',
    brand: 'Netflix',
    searchKeywords: ['Netflix'],
    minAmount: 15,
    maxAmount: 100,
    allowCustomAmount: false,
    denominations: [15, 30, 60, 100],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.netflix.com/redeem',
    officialTermsUrl: 'https://help.netflix.com/legal/giftterms',
  },
  spotify: {
    cardId: 'spotify',
    brand: 'Spotify',
    searchKeywords: ['Spotify'],
    minAmount: 10,
    maxAmount: 60,
    allowCustomAmount: false,
    denominations: [10, 30, 60],
    countryCode: 'US',
    officialRedeemUrl: 'https://www.spotify.com/redeem',
    officialTermsUrl: 'https://www.spotify.com/legal/gift-card-terms/',
  },
};

export function getGiftCardDailyLimitUsd(): number {
  const raw = Number(process.env.GIFT_CARD_DAILY_LIMIT_USD);
  if (Number.isFinite(raw) && raw >= 10 && raw <= 50000) {
    return raw;
  }
  return 2000;
}

export function getGiftCardBankTaxRate(overrideRatePct?: unknown): number {
  if (overrideRatePct !== undefined && overrideRatePct !== null && String(overrideRatePct).trim() !== '') {
    return normalizeTaxRate(overrideRatePct);
  }
  const envRaw = process.env.GIFT_CARD_BANK_TAX_RATE;
  if (envRaw !== undefined && envRaw.trim() !== '') {
    return normalizeTaxRate(envRaw);
  }
  return DEFAULT_GIFT_CARD_BANK_TAX_RATE;
}

export function getGiftCardProviderStatus(overrideTaxRatePct?: unknown): GiftCardProviderConfigStatus {
  const dailyLimitUsd = getGiftCardDailyLimitUsd();
  const bankTaxRate = getGiftCardBankTaxRate(overrideTaxRatePct);
  const bankTaxRatePct = Math.round(bankTaxRate * 10000) / 100;
  const reloadlyId = String(process.env.RELOADLY_CLIENT_ID || '').trim();
  const reloadlySecret = String(process.env.RELOADLY_CLIENT_SECRET || '').trim();
  if (reloadlyId && reloadlySecret) {
    const isSandbox = String(process.env.RELOADLY_SANDBOX || '').toLowerCase() === 'true';
    return {
      configured: true,
      provider: 'reloadly',
      mode: isSandbox ? 'sandbox' : 'live',
      dailyLimitUsd,
      bankTaxRate,
      bankTaxRatePct,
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
      bankTaxRate,
      bankTaxRatePct,
    };
  }

  return {
    configured: false,
    provider: null,
    mode: 'unconfigured',
    dailyLimitUsd,
    bankTaxRate,
    bankTaxRatePct,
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
