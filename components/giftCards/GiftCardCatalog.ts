export type GiftCardId =
  | 'steam'
  | 'itunes'
  | 'google-play'
  | 'razer-gold'
  | 'ebay'
  | 'amazon'
  | 'visa-gold'
  | 'walmart'
  | 'visa-ribbon'
  | 'xbox'
  | 'playstation'
  | 'roblox'
  | 'netflix'
  | 'spotify';

export type GiftCardCategory = 'all' | 'featured' | 'gaming' | 'retail' | 'prepaid' | 'entertainment';

export interface GiftCardDefinition {
  id: GiftCardId;
  brand: string;
  name: string;
  subtitle: string;
  category: Exclude<GiftCardCategory, 'all' | 'featured'>;
  featured: boolean;
  /** Default amount shown on card face in the catalog grid (mirrors retail cards) */
  displayDenomination: number;
  denominations: number[];
  allowCustomAmount: boolean;
  minAmount: number;
  maxAmount: number;
  officialSite: string;
  officialRedeemUrl: string;
  officialSiteLabel: string;
  redemptionSteps: string[];
  codePrefix: string;
  codeFormat: '4-4-4-4' | '5-5-5' | '4-4-4';
  regionNote: string;
  termsNote: string;
  supportsAppleVariants?: boolean;
}

export interface PurchasedGiftCard {
  id: string;
  cardId: GiftCardId;
  brand: string;
  cardName: string;
  amount: number;
  currency: string;
  code: string;
  serialNumber: string;
  purchasedAt: string;
  accountId: string;
  accountName: string;
  accountMask: string;
  recipientEmail?: string;
  recipientNote?: string;
  officialRedeemUrl: string;
  appleVariant?: 'itunes' | 'unified' | 'gold';
  scratched?: boolean;
  provider?: 'reloadly' | 'tango';
  mode?: 'live' | 'sandbox';
  providerOrderId?: string;
  pin?: string;
  claimUrl?: string;
  redemptionInstructions?: string;
  status?: 'fulfilled' | 'refunded';
  verifiedLive?: boolean;
}

export const GIFT_CARD_STORAGE_KEY = 'fpb_purchased_gift_cards_v1';

/**
 * Full catalog featuring all 10 retail cards from the user's catalog reference
 * plus popular gaming and entertainment options.
 */
export const GIFT_CARD_CATALOG: GiftCardDefinition[] = [
  {
    id: 'steam',
    brand: 'Steam',
    name: 'Steam Wallet Card',
    subtitle: 'PC games, DLC, software & hardware',
    category: 'gaming',
    featured: true,
    displayDenomination: 20,
    denominations: [10, 20, 25, 50, 100],
    allowCustomAmount: false,
    minAmount: 10,
    maxAmount: 100,
    officialSite: 'https://store.steampowered.com',
    officialRedeemUrl: 'https://store.steampowered.com/account/redeemwalletcode',
    officialSiteLabel: 'store.steampowered.com',
    redemptionSteps: [
      'Sign in to your Steam account at store.steampowered.com.',
      'Open Account Details and select Redeem a Steam Wallet Code.',
      'Enter the 15-character code from the back of this card and confirm.',
    ],
    codePrefix: 'STM',
    codeFormat: '5-5-5',
    regionNote: 'USD · US Store',
    termsNote: 'No expiration. Non-refundable once redeemed.',
  },
  {
    id: 'itunes',
    brand: 'Apple',
    name: 'iTunes & Apple Gift Card',
    subtitle: 'Apps, games, music, movies & iCloud+',
    category: 'entertainment',
    featured: true,
    displayDenomination: 15,
    denominations: [15, 25, 50, 100, 200],
    allowCustomAmount: true,
    minAmount: 15,
    maxAmount: 500,
    officialSite: 'https://www.apple.com/shop/gift-cards',
    officialRedeemUrl: 'https://apple.com/redeem',
    officialSiteLabel: 'apple.com/redeem',
    redemptionSteps: [
      'Open the App Store or visit apple.com/redeem on any device.',
      'Sign in with your Apple Account.',
      'Enter the 16-character redemption code to add balance immediately.',
    ],
    codePrefix: 'XAP',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · US Store',
    termsNote: 'No fees. Valid for Apple apps, media, and subscriptions.',
    supportsAppleVariants: true,
  },
  {
    id: 'google-play',
    brand: 'Google Play',
    name: 'Google Play Gift Card',
    subtitle: 'Apps, games, movies, books & subscriptions',
    category: 'entertainment',
    featured: true,
    displayDenomination: 25,
    denominations: [15, 25, 50, 100],
    allowCustomAmount: true,
    minAmount: 10,
    maxAmount: 200,
    officialSite: 'https://play.google.com/about/giftcards/',
    officialRedeemUrl: 'https://play.google.com/redeem',
    officialSiteLabel: 'play.google.com/redeem',
    redemptionSteps: [
      'Open the Google Play app or go to play.google.com/redeem.',
      'Select your profile icon, then Payments & subscriptions.',
      'Choose Redeem code and enter your digital code.',
    ],
    codePrefix: 'GPL',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · US Store',
    termsNote: 'No expiration or service fees. US Google Play accounts only.',
  },
  {
    id: 'razer-gold',
    brand: 'Razer Gold',
    name: 'Razer Gold PIN',
    subtitle: 'Play games and shop online worldwide',
    category: 'gaming',
    featured: true,
    displayDenomination: 25,
    denominations: [10, 25, 50, 100],
    allowCustomAmount: false,
    minAmount: 10,
    maxAmount: 100,
    officialSite: 'https://gold.razer.com',
    officialRedeemUrl: 'https://gold.razer.com/gold/reload',
    officialSiteLabel: 'gold.razer.com',
    redemptionSteps: [
      'Sign in at gold.razer.com and select Reload.',
      'Choose Razer Gold PIN as your reload method.',
      'Enter the serial code provided on your digital receipt.',
    ],
    codePrefix: 'RZR',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · Global / US',
    termsNote: 'Accepted across 42,000+ games and digital entertainment titles.',
  },
  {
    id: 'ebay',
    brand: 'eBay',
    name: 'eBay Gift Card',
    subtitle: 'Electronics, collectibles, fashion & home',
    category: 'retail',
    featured: true,
    displayDenomination: 25,
    denominations: [25, 50, 100, 200],
    allowCustomAmount: true,
    minAmount: 10,
    maxAmount: 200,
    officialSite: 'https://www.ebay.com/giftcards',
    officialRedeemUrl: 'https://www.ebay.com/giftcards',
    officialSiteLabel: 'ebay.com/giftcards',
    redemptionSteps: [
      'Add eligible items to your cart on ebay.com.',
      'At checkout, select Gift cards, coupons, eBay Bucks.',
      'Enter your redemption code and click Apply.',
    ],
    codePrefix: 'EBY',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · US Marketplace',
    termsNote: 'No expiration date. Redeemable only on ebay.com US.',
  },
  {
    id: 'amazon',
    brand: 'Amazon',
    name: 'Amazon.com Gift Card',
    subtitle: 'Millions of items, Prime & digital content',
    category: 'retail',
    featured: true,
    displayDenomination: 25,
    denominations: [25, 50, 100, 250],
    allowCustomAmount: true,
    minAmount: 10,
    maxAmount: 500,
    officialSite: 'https://www.amazon.com/gift-cards',
    officialRedeemUrl: 'https://www.amazon.com/gc/redeem',
    officialSiteLabel: 'amazon.com/gc/redeem',
    redemptionSteps: [
      'Visit amazon.com/gc/redeem or open the Amazon app.',
      'Sign in to your Amazon account.',
      'Enter your claim code and select Apply to your balance.',
    ],
    codePrefix: 'AMZ',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · US Store',
    termsNote: 'Funds never expire. No purchase or activation fees.',
  },
  {
    id: 'visa-gold',
    brand: 'Visa',
    name: 'Visa Gift Card — Gold',
    subtitle: 'Accepted everywhere Visa debit is taken',
    category: 'prepaid',
    featured: true,
    displayDenomination: 100,
    denominations: [25, 50, 100, 200, 500],
    allowCustomAmount: true,
    minAmount: 25,
    maxAmount: 500,
    officialSite: 'https://usa.visa.com/pay-with-visa/cards/prepaid-cards.html',
    officialRedeemUrl: 'https://www.vanillagift.com',
    officialSiteLabel: 'usa.visa.com',
    redemptionSteps: [
      'Activate or register your prepaid virtual card details.',
      'Enter the 16-digit card number, expiry, and CVV at checkout.',
      'Accepted online anywhere Visa debit cards are accepted.',
    ],
    codePrefix: '4532',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · Worldwide Online',
    termsNote: 'Single-load prepaid balance. Funds do not expire.',
  },
  {
    id: 'walmart',
    brand: 'Walmart',
    name: 'Walmart Gift Card',
    subtitle: 'Groceries, essentials, electronics & pickup',
    category: 'retail',
    featured: true,
    displayDenomination: 100,
    denominations: [25, 50, 100, 250],
    allowCustomAmount: true,
    minAmount: 10,
    maxAmount: 500,
    officialSite: 'https://www.walmart.com/cp/gift-cards/1094765',
    officialRedeemUrl: 'https://www.walmart.com/account/giftcards',
    officialSiteLabel: 'walmart.com/giftcards',
    redemptionSteps: [
      'Sign in at walmart.com/account/giftcards.',
      'Choose Add a gift card and enter the card number & PIN.',
      'Spend online or scan barcode in Walmart stores.',
    ],
    codePrefix: 'WMT',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · In-Store & Online',
    termsNote: 'No fees, no expiration. Valid at Walmart & Sam’s Club.',
  },
  {
    id: 'visa-ribbon',
    brand: 'Visa',
    name: 'Visa Gift Card — Classic Gift',
    subtitle: 'Flexible everyday gifting for any occasion',
    category: 'prepaid',
    featured: true,
    displayDenomination: 100,
    denominations: [25, 50, 100, 200, 500],
    allowCustomAmount: true,
    minAmount: 25,
    maxAmount: 500,
    officialSite: 'https://usa.visa.com/pay-with-visa/cards/prepaid-cards.html',
    officialRedeemUrl: 'https://www.vanillagift.com',
    officialSiteLabel: 'usa.visa.com',
    redemptionSteps: [
      'Reveal your digital card credentials on the reverse side.',
      'Add to your checkout wallet or pay directly online.',
      'Check remaining balance anytime via the cardholder portal.',
    ],
    codePrefix: '4716',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · Worldwide Online',
    termsNote: 'Ideal for personal or corporate gifting. Non-reloadable.',
  },
  {
    id: 'xbox',
    brand: 'Xbox',
    name: 'Xbox Gift Card',
    subtitle: 'Games, Game Pass, add-ons & Microsoft Store',
    category: 'gaming',
    featured: true,
    displayDenomination: 50,
    denominations: [15, 25, 50, 100],
    allowCustomAmount: false,
    minAmount: 15,
    maxAmount: 100,
    officialSite: 'https://www.xbox.com/gift-cards',
    officialRedeemUrl: 'https://microsoft.com/redeem',
    officialSiteLabel: 'microsoft.com/redeem',
    redemptionSteps: [
      'Go to microsoft.com/redeem or open the Microsoft Store.',
      'Sign in with your Microsoft account.',
      'Enter the digital code and select Next to credit your wallet.',
    ],
    codePrefix: 'XBX',
    codeFormat: '5-5-5',
    regionNote: 'USD · US Store',
    termsNote: 'Works on Xbox Series X|S, Xbox One, Windows & web store.',
  },
  {
    id: 'playstation',
    brand: 'PlayStation',
    name: 'PlayStation Store Card',
    subtitle: 'PS5/PS4 games, PS Plus & add-ons',
    category: 'gaming',
    featured: false,
    displayDenomination: 50,
    denominations: [10, 25, 50, 100],
    allowCustomAmount: false,
    minAmount: 10,
    maxAmount: 100,
    officialSite: 'https://www.playstation.com/en-us/playstation-gift-cards/',
    officialRedeemUrl: 'https://www.playstation.com/acct/management',
    officialSiteLabel: 'playstation.com',
    redemptionSteps: [
      'Sign in on PlayStation Store or console.',
      'Open Redeem Codes from the account menu.',
      'Enter the 12-character code and apply funds.',
    ],
    codePrefix: 'PSN',
    codeFormat: '4-4-4',
    regionNote: 'USD · US Account',
    termsNote: 'Redeemable on PS5, PS4, and PlayStation Store web.',
  },
  {
    id: 'roblox',
    brand: 'Roblox',
    name: 'Roblox Digital Card',
    subtitle: 'Robux & Premium membership credits',
    category: 'gaming',
    featured: false,
    displayDenomination: 25,
    denominations: [10, 25, 50, 100],
    allowCustomAmount: false,
    minAmount: 10,
    maxAmount: 100,
    officialSite: 'https://www.roblox.com/giftcards',
    officialRedeemUrl: 'https://www.roblox.com/redeem',
    officialSiteLabel: 'roblox.com/redeem',
    redemptionSteps: [
      'Visit roblox.com/redeem in a web browser.',
      'Log into the account receiving the credit.',
      'Enter the code and click Redeem.',
    ],
    codePrefix: 'RBX',
    codeFormat: '4-4-4',
    regionNote: 'USD · Global',
    termsNote: 'Convert credit to Robux or Roblox Premium.',
  },
  {
    id: 'netflix',
    brand: 'Netflix',
    name: 'Netflix Gift Card',
    subtitle: 'Monthly streaming plans & upgrades',
    category: 'entertainment',
    featured: false,
    displayDenomination: 50,
    denominations: [25, 50, 100],
    allowCustomAmount: false,
    minAmount: 25,
    maxAmount: 100,
    officialSite: 'https://www.netflix.com/gift-cards',
    officialRedeemUrl: 'https://www.netflix.com/redeem',
    officialSiteLabel: 'netflix.com/redeem',
    redemptionSteps: [
      'Go to netflix.com/redeem.',
      'Enter the PIN printed on the digital card.',
      'Funds automatically cover upcoming billing cycles.',
    ],
    codePrefix: 'NFX',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · US Accounts',
    termsNote: 'No expiration. Compatible with new and existing plans.',
  },
  {
    id: 'spotify',
    brand: 'Spotify',
    name: 'Spotify Premium Card',
    subtitle: 'Ad-free music, podcasts & audiobooks',
    category: 'entertainment',
    featured: false,
    displayDenomination: 30,
    denominations: [10, 30, 60],
    allowCustomAmount: false,
    minAmount: 10,
    maxAmount: 60,
    officialSite: 'https://www.spotify.com/us/gift-card/',
    officialRedeemUrl: 'https://www.spotify.com/redeem',
    officialSiteLabel: 'spotify.com/redeem',
    redemptionSteps: [
      'Visit spotify.com/redeem and log in.',
      'Enter the digital PIN and click Continue.',
      'Your Individual Premium subscription extends automatically.',
    ],
    codePrefix: 'SPF',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · US Accounts',
    termsNote: 'Applies to Individual Premium plans.',
  },
];

export function getGiftCardById(id: GiftCardId | string): GiftCardDefinition | undefined {
  return GIFT_CARD_CATALOG.find((card) => card.id === id);
}

export function generateGiftCardCode(card: GiftCardDefinition): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const digits = '0123456789';
  const isVisa = card.id === 'visa-gold' || card.id === 'visa-ribbon';
  const pick = (pool: string, len: number) =>
    Array.from({ length: len }, () => pool[Math.floor(Math.random() * pool.length)]).join('');

  if (isVisa) {
    return `${card.codePrefix} ${pick(digits, 4)} ${pick(digits, 4)} ${pick(digits, 4)}`;
  }
  if (card.codeFormat === '5-5-5') {
    return `${pick(chars, 5)}-${pick(chars, 5)}-${pick(chars, 5)}`;
  }
  if (card.codeFormat === '4-4-4') {
    return `${pick(chars, 4)}-${pick(chars, 4)}-${pick(chars, 4)}`;
  }
  return `${card.codePrefix}-${pick(chars, 4)}-${pick(chars, 4)}-${pick(chars, 4)}`;
}

export function loadPurchasedGiftCards(): PurchasedGiftCard[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(GIFT_CARD_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePurchasedGiftCards(cards: PurchasedGiftCard[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(GIFT_CARD_STORAGE_KEY, JSON.stringify(cards.slice(0, 100)));
  } catch {
    // ignore storage quota errors
  }
}

export function appendPurchasedGiftCard(card: PurchasedGiftCard): PurchasedGiftCard[] {
  const existing = loadPurchasedGiftCards();
  const next = [card, ...existing.filter((item) => item.id !== card.id)];
  savePurchasedGiftCards(next);
  return next;
}
