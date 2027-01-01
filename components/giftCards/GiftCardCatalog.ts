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
  | 'mastercard'
  | 'target'
  | 'best-buy'
  | 'home-depot'
  | 'lowes'
  | 'nike'
  | 'sephora'
  | 'macys'
  | 'starbucks'
  | 'doordash'
  | 'chipotle'
  | 'uber'
  | 'airbnb'
  | 'delta'
  | 'southwest'
  | 'disney'
  | 'xbox'
  | 'playstation'
  | 'nintendo'
  | 'roblox'
  | 'netflix'
  | 'spotify';

export type GiftCardCategory =
  | 'all'
  | 'featured'
  | 'gaming'
  | 'retail'
  | 'prepaid'
  | 'dining'
  | 'travel'
  | 'entertainment';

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
  officialTermsUrl: string;
  officialSiteLabel: string;
  redemptionSteps: string[];
  termsSummary: string[];
  codePrefix: string;
  codeFormat: '4-4-4-4' | '5-5-5' | '4-4-4';
  regionNote: string;
  termsNote: string;
  supportsAppleVariants?: boolean;
  hasPrepaidActivationFee?: boolean;
}

export interface PurchasedGiftCard {
  id: string;
  cardId: GiftCardId;
  brand: string;
  cardName: string;
  amount: number;
  cardAmount?: number;
  activationFee?: number;
  bankTaxRatePct?: number;
  bankTaxAmount?: number;
  totalCharge?: number;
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
  officialTermsUrl?: string;
  termsVersion?: string;
  termsAcceptedAt?: string;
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
 * 31 official US gift card brands synchronized 1:1 with SERVER_GIFT_CARD_SPECS
 * using official US retail denominations, purchase ranges, redeem portals,
 * and brand Terms & Conditions links.
 */
export const GIFT_CARD_CATALOG: GiftCardDefinition[] = [
  {
    id: 'steam',
    brand: 'Steam',
    name: 'Steam Wallet Card',
    subtitle: 'PC games, DLC, software & Steam Deck',
    category: 'gaming',
    featured: true,
    displayDenomination: 20,
    denominations: [5, 10, 20, 25, 50, 100],
    allowCustomAmount: false,
    minAmount: 5,
    maxAmount: 100,
    officialSite: 'https://store.steampowered.com',
    officialRedeemUrl: 'https://store.steampowered.com/account/redeemwalletcode',
    officialTermsUrl: 'https://store.steampowered.com/subscriber_agreement/',
    officialSiteLabel: 'store.steampowered.com',
    redemptionSteps: [
      'Sign in to your Steam account at store.steampowered.com.',
      'Open Account Details and select Redeem a Steam Wallet Code.',
      'Enter the 15-character code from your receipt and confirm.',
    ],
    termsSummary: [
      'Fixed official US denominations: $5, $10, $20, $25, $50, and $100.',
      'Wallet funds are non-transferable and redeemable only for USD Steam accounts.',
      'Steam Wallet balances never expire and cannot be redeemed for cash except where required by law.',
    ],
    codePrefix: 'STM',
    codeFormat: '5-5-5',
    regionNote: 'USD · US Store',
    termsNote: 'No expiration. Non-refundable once redeemed.',
  },
  {
    id: 'itunes',
    brand: 'Apple',
    name: 'Apple & iTunes Gift Card',
    subtitle: 'Apps, games, music, movies, iCloud+ & Apple Store',
    category: 'entertainment',
    featured: true,
    displayDenomination: 25,
    denominations: [15, 25, 50, 100, 200],
    allowCustomAmount: true,
    minAmount: 10,
    maxAmount: 500,
    officialSite: 'https://www.apple.com/shop/gift-cards',
    officialRedeemUrl: 'https://apple.com/redeem',
    officialTermsUrl: 'https://www.apple.com/legal/giftcards/applestore/',
    officialSiteLabel: 'apple.com/redeem',
    redemptionSteps: [
      'Open the App Store or visit apple.com/redeem on any device.',
      'Sign in with your Apple Account.',
      'Enter the 16-character redemption code to add balance immediately.',
    ],
    termsSummary: [
      'Valid for US purchases of Apple goods, services, apps, media, and iCloud+.',
      'Cannot be used to purchase other gift cards or redeemed for cash except where required by law.',
      'Apple is not responsible for lost, stolen, or unauthorized card use after delivery.',
    ],
    codePrefix: 'XAP',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · US Store',
    termsNote: 'No brand fees. Valid across Apple Store, apps, and subscriptions.',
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
    denominations: [10, 15, 25, 50, 100],
    allowCustomAmount: true,
    minAmount: 10,
    maxAmount: 200,
    officialSite: 'https://play.google.com/about/giftcards/',
    officialRedeemUrl: 'https://play.google.com/redeem',
    officialTermsUrl: 'https://play.google.com/intl/en_us/about/card-terms/',
    officialSiteLabel: 'play.google.com/redeem',
    redemptionSteps: [
      'Open the Google Play app or go to play.google.com/redeem.',
      'Select your profile icon, then Payments & subscriptions.',
      'Choose Redeem code and enter your digital code.',
    ],
    termsSummary: [
      'Redeemable only for eligible US Google Play content by users aged 13+.',
      'No expiration dates and no Google service or dormancy fees.',
      'Non-reloadable and non-refundable except where required by law.',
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
    subtitle: 'Play games and buy digital credits worldwide',
    category: 'gaming',
    featured: true,
    displayDenomination: 25,
    denominations: [10, 25, 50, 100],
    allowCustomAmount: true,
    minAmount: 10,
    maxAmount: 1000,
    officialSite: 'https://gold.razer.com',
    officialRedeemUrl: 'https://gold.razer.com/gold/reload',
    officialTermsUrl: 'https://gold.razer.com/gold/terms',
    officialSiteLabel: 'gold.razer.com',
    redemptionSteps: [
      'Sign in at gold.razer.com and select Reload.',
      'Choose Razer Gold PIN as your reload method.',
      'Enter the serial code provided on your digital receipt.',
    ],
    termsSummary: [
      'Usable only on Razer Gold participating games and digital stores in the issued region.',
      'All Razer Gold PIN transactions are final and non-refundable after issuance.',
      'Subject to Razer Gold account security checks and regional wallet limits.',
    ],
    codePrefix: 'RZR',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · US Region',
    termsNote: 'Accepted across participating games and digital entertainment titles.',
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
    officialTermsUrl: 'https://www.ebay.com/help/policies/member-behaviour-policies/gift-cards-policy?id=4296',
    officialSiteLabel: 'ebay.com/giftcards',
    redemptionSteps: [
      'Add eligible items to your cart on ebay.com.',
      'At checkout, select Gift cards, coupons, eBay Bucks.',
      'Enter your redemption code and click Apply.',
    ],
    termsSummary: [
      'Redeemable solely on ebay.com for eligible purchases using a US eBay account.',
      'Cannot be used to purchase other gift cards, bullion, coins, or real estate.',
      'eBay Gift Cards never expire and carry no issuer dormancy fees.',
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
    displayDenomination: 50,
    denominations: [25, 50, 100, 250, 500],
    allowCustomAmount: true,
    minAmount: 1,
    maxAmount: 2000,
    officialSite: 'https://www.amazon.com/gift-cards',
    officialRedeemUrl: 'https://www.amazon.com/gc/redeem',
    officialTermsUrl: 'https://www.amazon.com/gc-legal',
    officialSiteLabel: 'amazon.com/gc/redeem',
    redemptionSteps: [
      'Visit amazon.com/gc/redeem or open the Amazon app.',
      'Sign in to your Amazon account.',
      'Enter your claim code and select Apply to your balance.',
    ],
    termsSummary: [
      'Redeemable exclusively toward eligible goods and services on Amazon.com (US).',
      'Balance never expires and has no Amazon purchase or maintenance fees.',
      'Cannot be resold, transferred for value, or used to buy other gift cards.',
    ],
    codePrefix: 'AMZ',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · US Store',
    termsNote: 'Funds never expire. No brand purchase or activation fees.',
  },
  {
    id: 'visa-gold',
    brand: 'Visa',
    name: 'Visa Gift Card — Gold',
    subtitle: 'Accepted anywhere Visa debit is taken',
    category: 'prepaid',
    featured: true,
    displayDenomination: 100,
    denominations: [25, 50, 100, 200, 500],
    allowCustomAmount: true,
    minAmount: 20,
    maxAmount: 500,
    officialSite: 'https://usa.visa.com/pay-with-visa/cards/prepaid-cards.html',
    officialRedeemUrl: 'https://www.vanillagift.com',
    officialTermsUrl: 'https://www.vanillagift.com',
    officialSiteLabel: 'vanillagift.com',
    redemptionSteps: [
      'Activate or register your prepaid virtual card details.',
      'Enter the 16-digit card number, expiry, and CVV at checkout.',
      'Accepted online anywhere Visa debit cards are accepted.',
    ],
    termsSummary: [
      'Official US open-loop prepaid card activation fee applies: $3.95 (<$50), $4.95 ($50–$99.99), $5.95 ($100–$249.99), $6.95 ($250–$500).',
      'Single-load prepaid debit card; non-reloadable and not redeemable for cash or ATM use.',
      'Funds do not expire; check issuer cardholder agreement for full terms.',
    ],
    codePrefix: '4532',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · US Online & Retail',
    termsNote: 'Open-loop prepaid card. Activation fee applies by tier.',
    hasPrepaidActivationFee: true,
  },
  {
    id: 'walmart',
    brand: 'Walmart',
    name: 'Walmart Gift Card',
    subtitle: 'Groceries, essentials, electronics & pickup',
    category: 'retail',
    featured: true,
    displayDenomination: 100,
    denominations: [10, 25, 50, 100, 250],
    allowCustomAmount: true,
    minAmount: 5,
    maxAmount: 500,
    officialSite: 'https://www.walmart.com/cp/gift-cards/1094765',
    officialRedeemUrl: 'https://www.walmart.com/account/giftcards',
    officialTermsUrl: 'https://www.walmart.com/help/article/walmart-gift-card-terms-and-conditions/4a98a39a797c41cda6a3fa98e3b2e3ad',
    officialSiteLabel: 'walmart.com/giftcards',
    redemptionSteps: [
      'Sign in at walmart.com/account/giftcards.',
      'Choose Add a gift card and enter the card number & PIN.',
      'Spend online or scan barcode in Walmart & Sam’s Club stores.',
    ],
    termsSummary: [
      'Valid at US Walmart stores, Walmart.com, and Sam’s Club locations.',
      'No expiration dates, no brand service fees, and no dormancy charges.',
      'Not redeemable for cash except where required by state law.',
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
    minAmount: 20,
    maxAmount: 500,
    officialSite: 'https://usa.visa.com/pay-with-visa/cards/prepaid-cards.html',
    officialRedeemUrl: 'https://www.vanillagift.com',
    officialTermsUrl: 'https://www.vanillagift.com',
    officialSiteLabel: 'vanillagift.com',
    redemptionSteps: [
      'Reveal your digital card credentials on the reverse side.',
      'Add to your checkout wallet or pay directly online.',
      'Check remaining balance anytime via the cardholder portal.',
    ],
    termsSummary: [
      'Official US open-loop prepaid card activation fee applies: $3.95 (<$50), $4.95 ($50–$99.99), $5.95 ($100–$249.99), $6.95 ($250–$500).',
      'Non-reloadable single-load prepaid balance. No ATM or cash-back access.',
      'Subject to issuing bank Cardholder Agreement and US territorial limits.',
    ],
    codePrefix: '4716',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · US Online & Retail',
    termsNote: 'Open-loop prepaid card. Activation fee applies by tier.',
    hasPrepaidActivationFee: true,
  },
  {
    id: 'mastercard',
    brand: 'Mastercard',
    name: 'Mastercard Prepaid Gift Card',
    subtitle: 'Shop online anywhere Debit Mastercard is accepted',
    category: 'prepaid',
    featured: false,
    displayDenomination: 100,
    denominations: [25, 50, 100, 200, 500],
    allowCustomAmount: true,
    minAmount: 20,
    maxAmount: 500,
    officialSite: 'https://www.mastercard.us/en-us/consumers/find-a-card/gift-card.html',
    officialRedeemUrl: 'https://www.mastercard.us/en-us/consumers/find-a-card/gift-card.html',
    officialTermsUrl: 'https://www.mastercard.us/en-us/consumers/find-a-card/gift-card.html',
    officialSiteLabel: 'mastercard.us',
    redemptionSteps: [
      'Open your issued prepaid card credentials and review the billing ZIP.',
      'Select Credit/Debit at online checkout and enter the 16-digit card.',
      'Track balance and transactions via the issuer portal.',
    ],
    termsSummary: [
      'Official US open-loop prepaid card activation fee applies: $3.95 (<$50), $4.95 ($50–$99.99), $5.95 ($100–$249.99), $6.95 ($250–$500).',
      'Non-reloadable card usable where Debit Mastercard is accepted in the US.',
      'Funds do not expire; card cannot be used for recurring cash advances or ATMs.',
    ],
    codePrefix: '5424',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · US Online & Retail',
    termsNote: 'Open-loop prepaid card. Activation fee applies by tier.',
    hasPrepaidActivationFee: true,
  },
  {
    id: 'target',
    brand: 'Target',
    name: 'Target GiftCard',
    subtitle: 'Home, apparel, electronics, beauty & groceries',
    category: 'retail',
    featured: false,
    displayDenomination: 50,
    denominations: [10, 25, 50, 75, 100, 200, 500],
    allowCustomAmount: true,
    minAmount: 5,
    maxAmount: 500,
    officialSite: 'https://www.target.com/c/gift-cards/-/N-5xsxu',
    officialRedeemUrl: 'https://www.target.com/c/gift-cards/-/N-5xsxu',
    officialTermsUrl: 'https://www.target.com/c/terms-conditions/-/N-4uztt',
    officialSiteLabel: 'target.com/giftcards',
    redemptionSteps: [
      'Sign in at Target.com or open the Target app wallet.',
      'Select Add GiftCard and enter the card number & access code.',
      'Redeem online or scan barcode in any US Target store.',
    ],
    termsSummary: [
      'Redeemable at US Target stores and Target.com only.',
      'Target GiftCards never expire and incur no brand service fees.',
      'Cannot be used to buy other gift cards or redeemed for cash except as required by law.',
    ],
    codePrefix: 'TGT',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · In-Store & Online',
    termsNote: 'No expiration or brand fees. Valid in US Target & Target.com.',
  },
  {
    id: 'best-buy',
    brand: 'Best Buy',
    name: 'Best Buy Gift Card',
    subtitle: 'Laptops, TVs, phones, appliances & gaming gear',
    category: 'retail',
    featured: false,
    displayDenomination: 50,
    denominations: [15, 25, 50, 100, 250, 500],
    allowCustomAmount: true,
    minAmount: 15,
    maxAmount: 500,
    officialSite: 'https://www.bestbuy.com/site/electronics/gift-cards/cat09000.c',
    officialRedeemUrl: 'https://www.bestbuy.com/site/electronics/gift-cards/cat09000.c',
    officialTermsUrl: 'https://www.bestbuy.com/gcterms',
    officialSiteLabel: 'bestbuy.com/gcterms',
    redemptionSteps: [
      'Shop at BestBuy.com or any US Best Buy store.',
      'Select Use a Best Buy Gift Card at checkout.',
      'Enter the card number and 4-digit PIN to apply credit.',
    ],
    termsSummary: [
      'Valid for merchandise and services in US Best Buy stores and BestBuy.com.',
      'No expiration dates and no brand maintenance fees.',
      'Cannot be redeemed for cash except where required by law; treat like cash.',
    ],
    codePrefix: 'BBY',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · In-Store & Online',
    termsNote: 'No expiration or brand fees. US Best Buy stores & online.',
  },
  {
    id: 'home-depot',
    brand: 'The Home Depot',
    name: 'The Home Depot Gift Card',
    subtitle: 'Tools, appliances, lumber & home improvement',
    category: 'retail',
    featured: false,
    displayDenomination: 100,
    denominations: [25, 50, 100, 250, 500],
    allowCustomAmount: true,
    minAmount: 10,
    maxAmount: 500,
    officialSite: 'https://www.homedepot.com/c/Gift_Cards',
    officialRedeemUrl: 'https://www.homedepot.com/c/Gift_Cards',
    officialTermsUrl: 'https://homedepot.cashstar.com/about/terms/',
    officialSiteLabel: 'homedepot.com',
    redemptionSteps: [
      'Present your digital card number and PIN at any US Home Depot checkout.',
      'Or enter the code under Payment Methods on homedepot.com.',
      'Remaining balance carries forward to future purchases.',
    ],
    termsSummary: [
      'Redeemable in US & Canada Home Depot stores and homedepot.com (issued in USD).',
      'No expiration date and no issuer fees or value depreciation.',
      'Not valid for credit card account payments or third-party gift card purchases.',
    ],
    codePrefix: 'THD',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · In-Store & Online',
    termsNote: 'No expiration. Valid on homedepot.com and US stores.',
  },
  {
    id: 'lowes',
    brand: "Lowe's",
    name: "Lowe's Gift Card",
    subtitle: 'Appliances, paint, patio, tools & hardware',
    category: 'retail',
    featured: false,
    displayDenomination: 100,
    denominations: [25, 50, 100, 250, 500],
    allowCustomAmount: true,
    minAmount: 10,
    maxAmount: 500,
    officialSite: 'https://www.lowes.com/l/gift-cards',
    officialRedeemUrl: 'https://www.lowes.com/l/gift-cards',
    officialTermsUrl: 'https://www.lowes.com/l/about/terms-and-conditions-of-use',
    officialSiteLabel: 'lowes.com',
    redemptionSteps: [
      'Shop at lowes.com or any US Lowe’s home improvement store.',
      'Enter the 19-digit card number and 4-digit PIN at checkout.',
      'Your unused balance stays on the card with no expiry.',
    ],
    termsSummary: [
      'Redeemable only at US Lowe’s retail stores and Lowes.com.',
      'No expiration date and no dormancy or brand service fees.',
      'Cannot be used toward Lowe’s credit accounts or redeemed for cash except where required by law.',
    ],
    codePrefix: 'LOW',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · In-Store & Online',
    termsNote: 'No expiration or service fees. US Lowe’s stores & online.',
  },
  {
    id: 'nike',
    brand: 'Nike',
    name: 'Nike Gift Card',
    subtitle: 'Sneakers, athletic apparel & training gear',
    category: 'retail',
    featured: false,
    displayDenomination: 100,
    denominations: [25, 50, 100, 200, 500],
    allowCustomAmount: true,
    minAmount: 25,
    maxAmount: 500,
    officialSite: 'https://www.nike.com/gift-cards',
    officialRedeemUrl: 'https://www.nike.com/gift-cards',
    officialTermsUrl: 'https://www.nike.com/help/a/giftcard-terms',
    officialSiteLabel: 'nike.com/gift-cards',
    redemptionSteps: [
      'Add items to your bag on Nike.com, the Nike App, or SNKRS.',
      'Check "Have a Gift Card?" on the payment step.',
      'Enter the card number and PIN to deduct from your order total.',
    ],
    termsSummary: [
      'Valid at Nike.com, Nike App, SNKRS, and US Nike/Converse retail stores.',
      'Gift cards do not expire and carry no brand service fees.',
      'Maximum redemption limit per online order applies per Nike terms.',
    ],
    codePrefix: 'NKE',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · US Stores & Apps',
    termsNote: 'No expiration. Valid at Nike, SNKRS & US retail stores.',
  },
  {
    id: 'sephora',
    brand: 'Sephora',
    name: 'Sephora Gift Card',
    subtitle: 'Skincare, makeup, fragrance & beauty',
    category: 'retail',
    featured: false,
    displayDenomination: 50,
    denominations: [25, 50, 100, 150, 250],
    allowCustomAmount: true,
    minAmount: 10,
    maxAmount: 250,
    officialSite: 'https://www.sephora.com/beauty/giftcards',
    officialRedeemUrl: 'https://www.sephora.com/beauty/giftcards',
    officialTermsUrl: 'https://www.sephora.com/faqs/gift-card-terms-faqs',
    officialSiteLabel: 'sephora.com',
    redemptionSteps: [
      'Shop at Sephora.com, the Sephora app, or US Sephora stores.',
      'Select Gift Card under Payment Method during checkout.',
      'Enter your 16-digit card number and 8-digit PIN.',
    ],
    termsSummary: [
      'Redeemable at US Sephora stores, Sephora.com, and Sephora at Kohl’s.',
      'No expiration dates or inactivity fees charged by Sephora.',
      'Non-returnable and cannot be exchanged for cash except as required by law.',
    ],
    codePrefix: 'SPH',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · In-Store & Online',
    termsNote: 'No expiration. Valid online and at US Sephora locations.',
  },
  {
    id: 'macys',
    brand: "Macy's",
    name: "Macy's Gift Card",
    subtitle: 'Fashion, accessories, home goods & beauty',
    category: 'retail',
    featured: false,
    displayDenomination: 100,
    denominations: [25, 50, 100, 250, 500],
    allowCustomAmount: true,
    minAmount: 10,
    maxAmount: 1000,
    officialSite: 'https://www.macys.com/ce/splash/gift-cards/index',
    officialRedeemUrl: 'https://www.macys.com/ce/splash/gift-cards/index',
    officialTermsUrl: 'https://www.macys.com/ce/splash/gift-cards/index',
    officialSiteLabel: 'macys.com',
    redemptionSteps: [
      'Sign in at macys.com or visit any US Macy’s store.',
      'Choose Gift Card as your payment method at checkout.',
      'Enter the card number and CID code to apply your credit.',
    ],
    termsSummary: [
      'Redeemable for merchandise at US Macy’s stores and macys.com.',
      'Never expires and carries no maintenance or dormancy fees.',
      'Cannot be applied toward Macy’s credit card balances or prior purchases.',
    ],
    codePrefix: 'MCY',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · In-Store & Online',
    termsNote: 'No expiration or brand fees. Valid at Macy’s US.',
  },
  {
    id: 'starbucks',
    brand: 'Starbucks',
    name: 'Starbucks eGift Card',
    subtitle: 'Coffee, handcrafted drinks, food & Rewards',
    category: 'dining',
    featured: false,
    displayDenomination: 25,
    denominations: [10, 25, 50, 100],
    allowCustomAmount: true,
    minAmount: 5,
    maxAmount: 100,
    officialSite: 'https://www.starbucks.com/gift',
    officialRedeemUrl: 'https://www.starbucks.com/gift',
    officialTermsUrl: 'https://www.starbucks.com/rewards/terms',
    officialSiteLabel: 'starbucks.com/gift',
    redemptionSteps: [
      'Open the Starbucks app or sign in at starbucks.com.',
      'Add the 16-digit card number and 8-digit security code.',
      'Earn Stars and pay in participating US Starbucks stores.',
    ],
    termsSummary: [
      'Valid at participating Starbucks stores across the US, Canada, and most locations worldwide.',
      'No expiration dates, no fees, and reloadable inside the Starbucks app.',
      'Registering the card in Starbucks Rewards enables balance protection.',
    ],
    codePrefix: 'SBU',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · US Cafes & App',
    termsNote: 'No expiration or fees. Reloadable inside Starbucks app.',
  },
  {
    id: 'doordash',
    brand: 'DoorDash',
    name: 'DoorDash Gift Card',
    subtitle: 'Restaurant delivery, groceries & convenience',
    category: 'dining',
    featured: false,
    displayDenomination: 50,
    denominations: [25, 50, 75, 100, 200],
    allowCustomAmount: false,
    minAmount: 25,
    maxAmount: 200,
    officialSite: 'https://www.doordash.com/gift-cards/',
    officialRedeemUrl: 'https://www.doordash.com/gift-cards/',
    officialTermsUrl: 'https://help.doordash.com/consumers/s/article/DoorDash-Gift-Cards-Terms-and-Conditions',
    officialSiteLabel: 'doordash.com',
    redemptionSteps: [
      'Open the DoorDash app and navigate to Account → Gift Card.',
      'Enter the digital redemption PIN and tap Redeem.',
      'Credit applies automatically to eligible food and grocery orders.',
    ],
    termsSummary: [
      'Fixed official US denominations: $25, $50, $75, $100, and $200.',
      'Redeemable only for US DoorDash and Caviar orders; funds do not expire.',
      'Not redeemable for cash except where required by applicable law.',
    ],
    codePrefix: 'DDH',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · US Delivery App',
    termsNote: 'Fixed US tiers. Funds never expire on US DoorDash accounts.',
  },
  {
    id: 'chipotle',
    brand: 'Chipotle',
    name: 'Chipotle Gift Card',
    subtitle: 'Burritos, bowls, tacos & catering online',
    category: 'dining',
    featured: false,
    displayDenomination: 25,
    denominations: [10, 25, 50, 100],
    allowCustomAmount: true,
    minAmount: 5,
    maxAmount: 250,
    officialSite: 'https://www.chipotle.com/gift-cards',
    officialRedeemUrl: 'https://www.chipotle.com/gift-cards',
    officialTermsUrl: 'https://www.chipotle.com',
    officialSiteLabel: 'chipotle.com',
    redemptionSteps: [
      'Order in the Chipotle app, on chipotle.com, or in-restaurant.',
      'Select Pay with Gift Card and enter your card number and PIN.',
      'Unused balance remains stored on the card.',
    ],
    termsSummary: [
      'Redeemable for food and drinks at participating US Chipotle restaurants and online.',
      'No expiration date and no dormancy or brand service fees.',
      'Not valid for purchasing additional gift cards or cash refunds except where required by law.',
    ],
    codePrefix: 'CHP',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · US Restaurants',
    termsNote: 'No expiration. Valid in-restaurant, app, and online.',
  },
  {
    id: 'uber',
    brand: 'Uber',
    name: 'Uber & Uber Eats Gift Card',
    subtitle: 'Rides, Uber Eats delivery & local pickup',
    category: 'travel',
    featured: false,
    displayDenomination: 50,
    denominations: [15, 25, 50, 100, 200],
    allowCustomAmount: true,
    minAmount: 15,
    maxAmount: 500,
    officialSite: 'https://www.uber.com/gift-cards/',
    officialRedeemUrl: 'https://m.uber.com/looking',
    officialTermsUrl: 'https://www.uber.com/legal/gift-cards/en-us/',
    officialSiteLabel: 'uber.com/gift-cards',
    redemptionSteps: [
      'Open the Uber or Uber Eats app and go to Wallet.',
      'Select Add Funds → Gift Card.',
      'Enter the 16-character gift code to load Uber Cash.',
    ],
    termsSummary: [
      'Converted to Uber Cash for eligible US rides and Uber Eats orders.',
      'No expiration date and no Uber redemption or maintenance fees.',
      'Requires a valid secondary payment method for certain rides or orders.',
    ],
    codePrefix: 'UBR',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · US Rides & Eats',
    termsNote: 'No expiration. Works on both Uber rides and Uber Eats.',
  },
  {
    id: 'airbnb',
    brand: 'Airbnb',
    name: 'Airbnb Gift Card',
    subtitle: 'Stays, homes, cabins & Experiences worldwide',
    category: 'travel',
    featured: false,
    displayDenomination: 100,
    denominations: [25, 50, 100, 200, 500],
    allowCustomAmount: true,
    minAmount: 25,
    maxAmount: 500,
    officialSite: 'https://www.airbnb.com/giftcards',
    officialRedeemUrl: 'https://www.airbnb.com/giftcards',
    officialTermsUrl: 'https://www.airbnb.com/help/article/981',
    officialSiteLabel: 'airbnb.com/giftcards',
    redemptionSteps: [
      'Visit airbnb.com/giftcards and select Redeem a gift card.',
      'Log in to your US Airbnb account.',
      'Enter the 19-digit card number and PIN to credit your balance.',
    ],
    termsSummary: [
      'Redeemable toward eligible stays and Experiences booked through a US Airbnb account.',
      'Funds never expire once redeemed into your Airbnb account balance.',
      'Non-refundable and cannot be transferred to another Airbnb user after redemption.',
    ],
    codePrefix: 'ABB',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · US Accounts',
    termsNote: 'Funds never expire. Valid for stays and Experiences.',
  },
  {
    id: 'delta',
    brand: 'Delta Air Lines',
    name: 'Delta Gift Card',
    subtitle: 'Domestic & international Delta flights',
    category: 'travel',
    featured: false,
    displayDenomination: 250,
    denominations: [50, 100, 250, 500, 1000],
    allowCustomAmount: true,
    minAmount: 50,
    maxAmount: 1000,
    officialSite: 'https://www.delta.com/us/en/gift-cards/overview',
    officialRedeemUrl: 'https://www.delta.com/us/en/gift-cards/overview',
    officialTermsUrl: 'https://www.delta.com/us/en/legal/gift-card-terms',
    officialSiteLabel: 'delta.com',
    redemptionSteps: [
      'Book your flight at delta.com or in the Fly Delta app.',
      'Under Payment, choose Use eCredits or Gift Cards.',
      'Enter your 13-digit certificate number and redemption code.',
    ],
    termsSummary: [
      'Redeemable toward eligible Delta Air Lines flights; up to 5 cards per booking.',
      'No expiration date and no Delta administrative or dormancy fees.',
      'Not valid for baggage fees, seat upgrades after booking, or Delta Sky Club dues.',
    ],
    codePrefix: 'DLT',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · delta.com',
    termsNote: 'No expiration. Apply toward Delta airfare bookings.',
  },
  {
    id: 'southwest',
    brand: 'Southwest Airlines',
    name: 'Southwest Gift Card',
    subtitle: 'Flights with Rapid Rewards earning',
    category: 'travel',
    featured: false,
    displayDenomination: 100,
    denominations: [25, 50, 100, 250, 500],
    allowCustomAmount: true,
    minAmount: 25,
    maxAmount: 1000,
    officialSite: 'https://www.southwest.com/gift-card/',
    officialRedeemUrl: 'https://www.southwest.com/gift-card/',
    officialTermsUrl: 'https://www.southwest.com/html/content/help/gift-card-terms-and-conditions.html',
    officialSiteLabel: 'southwest.com',
    redemptionSteps: [
      'Choose your flight on southwest.com or the Southwest app.',
      'Select Apply Southwest LUV Voucher / Gift Card at payment.',
      'Enter the 16-digit card number and 4-digit security code.',
    ],
    termsSummary: [
      'Redeemable for passenger air travel on Southwest Airlines (up to 3 cards per transaction).',
      'No expiration date and no brand service or maintenance fees.',
      'Cannot be used for Southwest Vacations packages, inflight purchases, or EarlyBird Check-In.',
    ],
    codePrefix: 'SWA',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · southwest.com',
    termsNote: 'No expiration. Valid for Southwest airfare.',
  },
  {
    id: 'disney',
    brand: 'Disney',
    name: 'Disney Gift Card',
    subtitle: 'Disney Parks, Resorts, shopDisney & Disney Cruise',
    category: 'travel',
    featured: false,
    displayDenomination: 100,
    denominations: [25, 50, 100, 250, 500],
    allowCustomAmount: true,
    minAmount: 15,
    maxAmount: 1000,
    officialSite: 'https://www.disneygiftcard.com/',
    officialRedeemUrl: 'https://www.disneygiftcard.com/',
    officialTermsUrl: 'https://www.disneygiftcard.com/',
    officialSiteLabel: 'disneygiftcard.com',
    redemptionSteps: [
      'Manage or combine balances at disneygiftcard.com.',
      'Redeem at Walt Disney World, Disneyland, Disney Cruise Line, or DisneyStore.com.',
      'Present your barcode or enter the card number & EAN at checkout.',
    ],
    termsSummary: [
      'Valid for goods and services across participating US Disney destinations and DisneyStore.com.',
      'No expiration dates, no fees, and balances can be consolidated online.',
      'Not refundable or redeemable for cash except where required by law.',
    ],
    codePrefix: 'DSN',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · Parks & Online',
    termsNote: 'No expiration. Valid at US Disney Parks & DisneyStore.com.',
  },
  {
    id: 'xbox',
    brand: 'Xbox',
    name: 'Xbox Gift Card',
    subtitle: 'Games, Game Pass, add-ons & Microsoft Store',
    category: 'gaming',
    featured: true,
    displayDenomination: 50,
    denominations: [10, 15, 25, 50, 100],
    allowCustomAmount: false,
    minAmount: 10,
    maxAmount: 100,
    officialSite: 'https://www.xbox.com/gift-cards',
    officialRedeemUrl: 'https://microsoft.com/redeem',
    officialTermsUrl: 'https://support.microsoft.com/help/10562',
    officialSiteLabel: 'microsoft.com/redeem',
    redemptionSteps: [
      'Go to microsoft.com/redeem or open the Microsoft Store.',
      'Sign in with your Microsoft account.',
      'Enter the digital code and select Next to credit your wallet.',
    ],
    termsSummary: [
      'Fixed official US denominations: $10, $15, $25, $50, and $100.',
      'Works across Xbox Series X|S, Xbox One, Windows Microsoft Store, and web.',
      'No expiration date and no Microsoft fees after redemption.',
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
    denominations: [10, 25, 50, 75, 100],
    allowCustomAmount: false,
    minAmount: 10,
    maxAmount: 100,
    officialSite: 'https://www.playstation.com/en-us/playstation-gift-cards/',
    officialRedeemUrl: 'https://www.playstation.com/acct/management',
    officialSiteLabel: 'playstation.com',
    officialTermsUrl: 'https://www.playstation.com/legal/PSNTerms/',
    redemptionSteps: [
      'Sign in on PlayStation Store or console.',
      'Open Redeem Codes from the account menu.',
      'Enter the 12-character code and apply funds.',
    ],
    termsSummary: [
      'Fixed official US denominations: $10, $25, $50, $75, and $100.',
      'Redeemable only with a US PlayStation Network account.',
      'Subject to PSN Terms of Service; wallet funds are non-transferable.',
    ],
    codePrefix: 'PSN',
    codeFormat: '4-4-4',
    regionNote: 'USD · US Account',
    termsNote: 'Redeemable on PS5, PS4, and PlayStation Store web.',
  },
  {
    id: 'nintendo',
    brand: 'Nintendo eShop',
    name: 'Nintendo eShop Card',
    subtitle: 'Switch games, DLC & Nintendo Switch Online',
    category: 'gaming',
    featured: false,
    displayDenomination: 35,
    denominations: [10, 20, 35, 45, 50],
    allowCustomAmount: false,
    minAmount: 10,
    maxAmount: 50,
    officialSite: 'https://www.nintendo.com/us/giftcards/',
    officialRedeemUrl: 'https://ec.nintendo.com/redeem',
    officialTermsUrl: 'https://en-americas-support.nintendo.com/',
    officialSiteLabel: 'ec.nintendo.com',
    redemptionSteps: [
      'Open Nintendo eShop on your console or visit ec.nintendo.com/redeem.',
      'Select Enter Code in the left menu.',
      'Type the 16-character download code to add funds.',
    ],
    termsSummary: [
      'Fixed official US denominations: $10, $20, $35, $45, and $50.',
      'Valid only with US Nintendo Accounts; balances never expire.',
      'Not refundable or exchangeable for cash except where required by law.',
    ],
    codePrefix: 'NTD',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · US eShop',
    termsNote: 'Fixed US tiers. Valid on Nintendo Switch & web eShop.',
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
    officialTermsUrl: 'https://www.roblox.com/giftcardterms',
    officialSiteLabel: 'roblox.com/redeem',
    redemptionSteps: [
      'Visit roblox.com/redeem in a web browser.',
      'Log into the account receiving the credit.',
      'Enter the code and click Redeem.',
    ],
    termsSummary: [
      'Fixed official US denominations: $10, $25, $50, and $100.',
      'Redeemable at roblox.com/redeem (not inside the mobile app checkout).',
      'Subject to Roblox Gift Card Terms; no expiration date.',
    ],
    codePrefix: 'RBX',
    codeFormat: '4-4-4',
    regionNote: 'USD · Global / US',
    termsNote: 'Convert credit to Robux or Roblox Premium.',
  },
  {
    id: 'netflix',
    brand: 'Netflix',
    name: 'Netflix Gift Card',
    subtitle: 'Monthly streaming plans & upgrades',
    category: 'entertainment',
    featured: false,
    displayDenomination: 30,
    denominations: [15, 30, 60, 100],
    allowCustomAmount: false,
    minAmount: 15,
    maxAmount: 100,
    officialSite: 'https://www.netflix.com/gift-cards',
    officialRedeemUrl: 'https://www.netflix.com/redeem',
    officialTermsUrl: 'https://help.netflix.com/legal/giftterms',
    officialSiteLabel: 'netflix.com/redeem',
    redemptionSteps: [
      'Go to netflix.com/redeem.',
      'Enter the PIN printed on the digital card.',
      'Funds automatically cover upcoming billing cycles.',
    ],
    termsSummary: [
      'Fixed official US denominations: $15, $30, $60, and $100.',
      'Usable on new or existing US Netflix streaming accounts.',
      'Funds never expire and are non-refundable once applied to an account.',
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
    officialTermsUrl: 'https://www.spotify.com/legal/gift-card-terms/',
    officialSiteLabel: 'spotify.com/redeem',
    redemptionSteps: [
      'Visit spotify.com/redeem and log in.',
      'Enter the digital PIN and click Continue.',
      'Your full-price Individual Premium subscription extends automatically.',
    ],
    termsSummary: [
      'Fixed official US denominations: $10, $30, and $60.',
      'Redeemable only for standalone full-price Individual Premium plans (not Duo, Family, or Student).',
      'Subject to Spotify Gift Card Terms and US account eligibility.',
    ],
    codePrefix: 'SPF',
    codeFormat: '4-4-4-4',
    regionNote: 'USD · US Accounts',
    termsNote: 'Applies to full-price Individual Premium plans.',
  },
];

export function getGiftCardById(id: GiftCardId | string): GiftCardDefinition | undefined {
  return GIFT_CARD_CATALOG.find((card) => card.id === id);
}

export function generateGiftCardCode(card: GiftCardDefinition): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const digits = '0123456789';
  const isOpenLoop =
    card.id === 'visa-gold' || card.id === 'visa-ribbon' || card.id === 'mastercard';
  const pick = (pool: string, len: number) =>
    Array.from({ length: len }, () => pool[Math.floor(Math.random() * pool.length)]).join('');

  if (isOpenLoop) {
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
