
import { Country, Recipient, Transaction, TransactionStatus, Card, CardTransaction, AdvancedTransferLimits, Account, AccountType, CryptoAsset, CryptoHolding, SubscriptionService, SubscriptionServiceType, AppleCardDetails, AppleCardTransaction, SpendingCategory, TravelPlan, TravelPlanStatus, SecuritySettings, TrustedDevice, UserProfile, PlatformSettings, PlatformTheme, Task, TaskCategory, Airport, FlightBooking, UtilityBiller, UtilityBill, UtilityType, AtmLocation, AirtimeProvider, AirtimePurchase, PushNotificationSettings, VirtualCard, FaqItem, LeadershipProfile, View, WalletDetails, WalletTransaction, CustomerReview, StaffProfile, Cause, LoanApplication, LoanProduct, LoanApplicationStatus, Shipment, ShipmentStatus, ATMCardShipment, Trade, Currency, PrivacySettings, SavedTransferTemplate } from '../types';
import * as Icons from './Icons';

export const ALL_COUNTRIES: Country[] = [
    { code: 'US', name: 'United States', currency: 'USD', symbol: '$' },
    { code: 'GB', name: 'United Kingdom', currency: 'GBP', symbol: '£' },
    { code: 'DE', name: 'Germany', currency: 'EUR', symbol: '€' },
    { code: 'CA', name: 'Canada', currency: 'CAD', symbol: '$' },
    { code: 'AU', name: 'Australia', currency: 'AUD', symbol: '$' },
    { code: 'JP', name: 'Japan', currency: 'JPY', symbol: '¥' },
    { code: 'FR', name: 'France', currency: 'EUR', symbol: '€' },
    { code: 'CN', name: 'China', currency: 'CNY', symbol: '¥' },
    { code: 'IN', name: 'India', currency: 'INR', symbol: '₹' },
    { code: 'BR', name: 'Brazil', currency: 'BRL', symbol: 'R$' },
    { code: 'RU', name: 'Russia', currency: 'RUB', symbol: '₽' },
    { code: 'IT', name: 'Italy', currency: 'EUR', symbol: '€' },
    { code: 'ES', name: 'Spain', currency: 'EUR', symbol: '€' },
    { code: 'MX', name: 'Mexico', currency: 'MXN', symbol: '$' },
    { code: 'KR', name: 'South Korea', currency: 'KRW', symbol: '₩' },
    { code: 'ID', name: 'Indonesia', currency: 'IDR', symbol: 'Rp' },
    { code: 'NL', name: 'Netherlands', currency: 'EUR', symbol: '€' },
    { code: 'CH', name: 'Switzerland', currency: 'CHF', symbol: 'CHF' },
    { code: 'TR', name: 'Turkey', currency: 'TRY', symbol: '₺' },
    { code: 'SE', name: 'Sweden', currency: 'SEK', symbol: 'kr' },
    { code: 'PL', name: 'Poland', currency: 'PLN', symbol: 'zł' },
    { code: 'BE', name: 'Belgium', currency: 'EUR', symbol: '€' },
    { code: 'AR', name: 'Argentina', currency: 'ARS', symbol: '$' },
    { code: 'AT', name: 'Austria', currency: 'EUR', symbol: '€' },
    { code: 'NO', name: 'Norway', currency: 'NOK', symbol: 'kr' },
    { code: 'AE', name: 'United Arab Emirates', currency: 'AED', symbol: 'د.إ' },
    { code: 'ZA', name: 'South Africa', currency: 'ZAR', symbol: 'R' },
    { code: 'DK', name: 'Denmark', currency: 'DKK', symbol: 'kr' },
    { code: 'SG', name: 'Singapore', currency: 'SGD', symbol: '$' },
    { code: 'MY', name: 'Malaysia', currency: 'MYR', symbol: 'RM' },
    { code: 'HK', name: 'Hong Kong', currency: 'HKD', symbol: '$' },
    { code: 'NZ', name: 'New Zealand', currency: 'NZD', symbol: '$' },
    { code: 'CL', name: 'Chile', currency: 'CLP', symbol: '$' },
    { code: 'PH', name: 'Philippines', currency: 'PHP', symbol: '₱' },
    { code: 'IE', name: 'Ireland', currency: 'EUR', symbol: '€' },
    { code: 'PT', name: 'Portugal', currency: 'EUR', symbol: '€' },
    { code: 'GR', name: 'Greece', currency: 'EUR', symbol: '€' },
    { code: 'CZ', name: 'Czech Republic', currency: 'CZK', symbol: 'Kč' },
    { code: 'HU', name: 'Hungary', currency: 'HUF', symbol: 'Ft' },
    { code: 'RO', name: 'Romania', currency: 'RON', symbol: 'lei' },
    { code: 'IL', name: 'Israel', currency: 'ILS', symbol: '₪' },
    { code: 'SA', name: 'Saudi Arabia', currency: 'SAR', symbol: 'ر.س' },
    { code: 'QA', name: 'Qatar', currency: 'QAR', symbol: 'ر.ق' },
    { code: 'EG', name: 'Egypt', currency: 'EGP', symbol: '£' },
    { code: 'TH', name: 'Thailand', currency: 'THB', symbol: '฿' },
    { code: 'VN', name: 'Vietnam', currency: 'VND', symbol: '₫' },
    { code: 'PK', name: 'Pakistan', currency: 'PKR', symbol: '₨' },
    { code: 'BD', name: 'Bangladesh', currency: 'BDT', symbol: '৳' },
    { code: 'NG', name: 'Nigeria', currency: 'NGN', symbol: '₦' },
    { code: 'CO', name: 'Colombia', currency: 'COP', symbol: '$' },
    { code: 'PE', name: 'Peru', currency: 'PEN', symbol: 'S/.' },
    { code: 'VE', name: 'Venezuela', currency: 'VES', symbol: 'Bs.' },
    { code: 'UA', name: 'Ukraine', currency: 'UAH', symbol: '₴' },
    { code: 'FI', name: 'Finland', currency: 'EUR', symbol: '€' },
    { code: 'BG', name: 'Bulgaria', currency: 'BGN', symbol: 'лв' },
    { code: 'HR', name: 'Croatia', currency: 'EUR', symbol: '€' },
    { code: 'LT', name: 'Lithuania', currency: 'EUR', symbol: '€' },
    { code: 'LV', name: 'Latvia', currency: 'EUR', symbol: '€' },
    { code: 'EE', name: 'Estonia', currency: 'EUR', symbol: '€' },
    { code: 'SK', name: 'Slovakia', currency: 'EUR', symbol: '€' },
    { code: 'SI', name: 'Slovenia', currency: 'EUR', symbol: '€' },
    { code: 'LU', name: 'Luxembourg', currency: 'EUR', symbol: '€' },
    { code: 'CY', name: 'Cyprus', currency: 'EUR', symbol: '€' },
    { code: 'MT', name: 'Malta', currency: 'EUR', symbol: '€' },
    { code: 'IS', name: 'Iceland', currency: 'ISK', symbol: 'kr' },
    { code: 'EC', name: 'Ecuador', currency: 'USD', symbol: '$' },
    { code: 'GT', name: 'Guatemala', currency: 'GTQ', symbol: 'Q' },
    { code: 'CR', name: 'Costa Rica', currency: 'CRC', symbol: '₡' },
    { code: 'PA', name: 'Panama', currency: 'PAB', symbol: 'B/.' },
    { code: 'UY', name: 'Uruguay', currency: 'UYU', symbol: '$U' },
    { code: 'PY', name: 'Paraguay', currency: 'PYG', symbol: '₲' },
    { code: 'BO', name: 'Bolivia', currency: 'BOB', symbol: 'Bs.' },
    { code: 'SV', name: 'El Salvador', currency: 'USD', symbol: '$' },
    { code: 'HN', name: 'Honduras', currency: 'LNL', symbol: 'L' },
    { code: 'NI', name: 'Nicaragua', currency: 'NIO', symbol: 'C$' },
    { code: 'DO', name: 'Dominican Republic', currency: 'DOP', symbol: 'RD$' },
    { code: 'JM', name: 'Jamaica', currency: 'JMD', symbol: 'J$' },
    { code: 'TT', name: 'Trinidad and Tobago', currency: 'TTD', symbol: 'TT$' },
    { code: 'KE', name: 'Kenya', currency: 'KES', symbol: 'KSh' },
    { code: 'GH', name: 'Ghana', currency: 'GHS', symbol: 'GH₵' },
    { code: 'TZ', name: 'Tanzania', currency: 'TZS', symbol: 'TSh' },
    { code: 'UG', name: 'Uganda', currency: 'UGX', symbol: 'USh' },
    { code: 'MA', name: 'Morocco', currency: 'MAD', symbol: 'د.m.' },
    { code: 'DZ', name: 'Algeria', currency: 'DZD', symbol: 'د.ج' },
    { code: 'TN', name: 'Tunisia', currency: 'TND', symbol: 'د.ت' },
    { code: 'JO', name: 'Jordan', currency: 'JOD', symbol: 'JD' },
    { code: 'LB', name: 'Lebanon', currency: 'LBP', symbol: '£' },
    { code: 'OM', name: 'Oman', currency: 'OMR', symbol: 'ر.ع.' },
    { code: 'KW', name: 'Kuwait', currency: 'KWD', symbol: 'د.ك' },
    { code: 'BH', name: 'Bahrain', currency: 'BHD', symbol: '.د.ب' },
    { code: 'LK', name: 'Sri Lanka', currency: 'LKR', symbol: '₨' },
    { code: 'NP', name: 'Nepal', currency: 'NPR', symbol: '₨' },
    { code: 'GE', name: 'Georgia', currency: 'GEL', symbol: '₾' },
    { code: 'AM', name: 'Armenia', currency: 'AMD', symbol: '֏' },
    { code: 'AZ', name: 'Azerbaijan', currency: 'AZN', symbol: '₼' },
    { code: 'KZ', name: 'Kazakhstan', currency: 'KZT', symbol: '₸' },
    { code: 'UZ', name: 'Uzbekistan', currency: 'UZS', symbol: 'лв' },
    { code: 'MN', name: 'Mongolia', currency: 'MNT', symbol: '₮' },
    { code: 'KH', name: 'Cambodia', currency: 'KHR', symbol: '៛' },
    { code: 'LA', name: 'Laos', currency: 'LAK', symbol: '₭' },
    { code: 'MM', name: 'Myanmar', currency: 'MMK', symbol: 'K' },
];

export const COUNTRY_CALLING_CODES: Record<string, string> = {
  US: '1', GB: '44', DE: '49', CA: '1', AU: '61', JP: '81', FR: '33', CN: '86', IN: '91', BR: '55',
  RU: '7', IT: '39', ES: '34', MX: '52', KR: '82', ID: '62', NL: '31', CH: '41', TR: '90', SE: '46',
  PL: '48', BE: '32', AR: '54', AT: '43', NO: '47', AE: '971', ZA: '27', DK: '45', SG: '65', MY: '60',
  HK: '852', NZ: '64', CL: '56', PH: '63', IE: '353', PT: '351', GR: '30', CZ: '420', HU: '36', RO: '40',
  IL: '972', SA: '966', QA: '974', EG: '20', TH: '66', VN: '84', PK: '92', BD: '880', NG: '234', CO: '57',
  PE: '51', VE: '58', UA: '380', FI: '358', BG: '359', HR: '385', LT: '370', LV: '371', EE: '372', SK: '421',
  SI: '386', LU: '352', CY: '357', MT: '356', IS: '354', EC: '593', GT: '502', CR: '506', PA: '507', UY: '598',
  PY: '595', BO: '591', SV: '503', HN: '504', NI: '505', DO: '1809', JM: '1876', TT: '1868', KE: '254', GH: '233',
  TZ: '255', UG: '256', MA: '212', DZ: '213', TN: '216', JO: '962', LB: '961', OM: '968', KW: '965', BH: '973',
  LK: '94', NP: '977', GE: '995', AM: '374', AZ: '994', KZ: '7', UZ: '998', MN: '976', KH: '855', LA: '856', MM: '95'
};

export const BANKS_BY_COUNTRY: Record<string, { name: string; domain: string; features?: string[] }[]> = {
    US: [
        { name: 'Ally Bank', domain: 'ally.com', features: ['High-Yield Savings', 'No Overdraft Fees', 'Buckets & Boosters'] },
        { name: 'American Express National Bank', domain: 'americanexpress.com', features: ['Membership Rewards', 'High-Yield Savings', 'Commercial Treasury'] },
        { name: 'Bank of America', domain: 'bankofamerica.com', features: ['Global Treasury', 'Zelle Instant', 'SWIFT gpi'] },
        { name: 'Brex Treasury', domain: 'brex.com', features: ['Corporate Cards', 'Automated Sweep', 'Instant Wire'] },
        { name: 'Capital One', domain: 'capitalone.com', features: ['360 Performance', 'Zero Foreign Fees', 'Virtual Cards'] },
        { name: 'Charles Schwab Bank', domain: 'schwab.com', features: ['Global ATM Rebates', 'Brokerage Sweep', 'Pledged Asset Line'] },
        { name: 'Chime', domain: 'chime.com', features: ['SpotMe Overdraft', 'Early Direct Deposit', 'Credit Builder'] },
        { name: 'Citibank', domain: 'citi.com', features: ['Citigold Private Client', 'Global Currency Account', 'FedNow'] },
        { name: 'Discover Bank', domain: 'discover.com', features: ['Cashback Debit', 'Online Savings', 'Zero Monthly Fees'] },
        { name: 'E*TRADE Private Bank', domain: 'etrade.com', features: ['Max-Rate Checking', 'Morgan Stanley Clearing', 'Margin Liquidity'] },
        { name: 'Fidelity Cash Management', domain: 'fidelity.com', features: ['FDIC Multi-Bank Sweep', 'Free Global Wires', 'Portfolio Sync'] },
        { name: 'Fifth Third Bank', domain: '53.com', features: ['Momentum Banking', 'Commercial Treasury', 'Real-Time Payments'] },
        { name: 'First Citizens Bank', domain: 'firstcitizens.com', features: ['SVB Commercial Division', 'Private Wealth', 'Venture Debt'] },
        { name: 'Goldman Sachs Marcus', domain: 'goldmansachs.com', features: ['High-Yield CD', 'Private Wealth', 'Same-Day Transfer'] },
        { name: 'Huntington National Bank', domain: 'huntington.com', features: ['24-Hour Grace', 'Standby Cash', 'Middle Market Treasury'] },
        { name: 'Interactive Brokers Cash', domain: 'interactivebrokers.com', features: ['27-Currency Settlement', 'Benchmark Interest', 'Direct FX'] },
        { name: 'JPMorgan Chase', domain: 'chase.com', features: ['Fedwire & RTP', 'J.P. Morgan Private Client', 'ACH Same-Day'] },
        { name: 'KeyBank', domain: 'key.com', features: ['KeyNavigator Treasury', 'Laurel Road Digital', 'Embedded Banking'] },
        { name: 'LendingClub Bank', domain: 'lendingclub.com', features: ['LevelUp Savings', 'Tailored Checking', 'API Settlement'] },
        { name: 'M&T Bank', domain: 'mtb.com', features: ['Wilmington Trust', 'Commercial Cash Management', 'Real-Time FX'] },
        { name: 'Mercury', domain: 'mercury.com', features: ['5.28% Treasury Vault', '$5M FDIC Sweep', 'Programmable API Wires'] },
        { name: 'Morgan Stanley Private Bank', domain: 'morganstanley.com', features: ['Reserved Living & Giving', 'Liquidity Access Line', 'Global Advisory'] },
        { name: 'Northern Trust', domain: 'northerntrust.com', features: ['Sovereign Asset Servicing', 'Family Office Custody', 'CLS FX'] },
        { name: 'OneUnited Bank', domain: 'oneunited.com', features: ['WiseOne Early Pay', 'Digital Checking', 'Automated Savings'] },
        { name: 'PNC Bank', domain: 'pnc.com', features: ['Virtual Wallet', 'PINACLE Corporate', 'RTP Clearing'] },
        { name: 'Quontic Bank', domain: 'quontic.com', features: ['Adaptive Digital Bank', 'High-Interest Checking', 'Wearable Pay'] },
        { name: 'Ramp Treasury', domain: 'ramp.com', features: ['Automated AP/AR', 'Multi-Currency Wire', 'ERP Ledger Sync'] },
        { name: 'Regions Bank', domain: 'regions.com', features: ['iTreasury Management', 'LifeGreen Checking', 'Commercial Credit'] },
        { name: 'Silicon Valley Bank (SVB)', domain: 'svb.com', features: ['Founder Liquidity', 'Venture Treasury', 'Global FX Hedging'] },
        { name: 'SoFi Bank', domain: 'sofi.com', features: ['4.60% APY Vaults', '2-Day Early Paycheck', 'Automated Investing'] },
        { name: 'State Street', domain: 'statestreet.com', features: ['Alpha Institutional Custody', 'GlobalLink FX', 'ETF Servicing'] },
        { name: 'Stripe Treasury', domain: 'stripe.com', features: ['Embedded Banking Rails', 'Instant Payouts', 'Programmable ACH'] },
        { name: 'TD Bank', domain: 'td.com', features: ['Cross-Border US/CA', 'Instant Issue Cards', 'Commercial FX'] },
        { name: 'Texas Capital Bank', domain: 'texascapitalbank.com', features: ['Initio Digital Platform', 'Private Wealth', 'Escrow & Treasury'] },
        { name: 'Truist', domain: 'truist.com', features: ['One Checking', 'Integrated Treasury', 'Dynamic Liquidity'] },
        { name: 'U.S. Bank', domain: 'usbank.com', features: ['SinglePoint Treasury', 'Smartly Checking', 'Elavon Merchant Rails'] },
        { name: 'Upgrade Money', domain: 'upgrade.com', features: ['Rewards Checking Plus', 'Flex Pay Lines', 'High-Yield Savings'] },
        { name: 'Vanguard Cash Plus', domain: 'vanguard.com', features: ['4.70% APY Bank Sweep', 'Money Market Integration', 'Zero Advisory Fee'] },
        { name: 'Varo Bank', domain: 'varomoney.com', features: ['5.00% APY Savings', 'Varo Believe Credit', 'Zelle Built-In'] },
        { name: 'Wealthfront Cash', domain: 'wealthfront.com', features: ['5.00% APY Cash Account', 'Automated Tax-Loss Harvesting', 'Same-Day Wire'] },
        { name: 'Wells Fargo', domain: 'wellsfargo.com', features: ['Vantage Commercial', 'Premier Wealth', 'Global Wire Network'] },
        { name: 'Western Alliance Bank', domain: 'westernalliancebank.com', features: ['Innovation Banking', 'Settlement Services', 'Corporate Trust'] },
        { name: 'Zions Bank', domain: 'zionsbank.com', features: ['Treasury Internet Banking', 'Private Client', 'Commercial FX'] }
    ],
    GB: [
        { name: 'Airwallex UK', domain: 'airwallex.com', features: ['Multi-Currency IBAN', 'Interbank FX Rates', 'Global Expense Cards'] },
        { name: 'Barclays', domain: 'barclays.co.uk', features: ['Barclays Avantage', 'Investment Banking', 'Faster Payments'] },
        { name: 'Coutts & Co', domain: 'coutts.com', features: ['Private Banking Since 1692', 'Coutts Silk Card', 'Lombard Lending'] },
        { name: 'HSBC', domain: 'hsbc.co.uk', features: ['Global Money Account', 'HSBC Jade & Premier', 'SWIFT gpi'] },
        { name: 'Lloyds Bank', domain: 'lloydsbank.com', features: ['Club Lloyds', 'Commercial Arena', 'CHAPS & Faster Payments'] },
        { name: 'Monzo', domain: 'monzo.com', features: ['Salary Sorter', 'Instant Savings Pots', 'Split the Bill'] },
        { name: 'NatWest', domain: 'natwest.com', features: ['Bankline Corporate', 'Premier Black', 'Open Banking API'] },
        { name: 'Nationwide', domain: 'nationwide.co.uk', features: ['FlexPlus Packaged', 'Fairer Share', 'Mortgage Reserve'] },
        { name: 'OakNorth Bank', domain: 'oaknorth.co.uk', features: ['Entrepreneur Growth Debt', 'High-Yield Vaults', 'Bespoke Credit'] },
        { name: 'RBS', domain: 'rbs.co.uk', features: ['Royal Bank Premier', 'Scottish Note Issue', 'Private Wealth'] },
        { name: 'Revolut', domain: 'revolut.com', features: ['Revolut Ultra Metal', '36+ Currencies Spot FX', 'Instant SEPA & Crypto'] },
        { name: 'Santander UK', domain: 'santander.co.uk', features: ['Santander Edge', 'Corporate Trade Portal', 'PagoFX'] },
        { name: 'Standard Chartered', domain: 'sc.com', features: ['Priority Private', 'ASEAN-UK Trade Corridor', 'Straight2Bank'] },
        { name: 'Starling Bank', domain: 'starlingbank.com', features: ['Saving Spaces', 'Zero Fee Euro Account', 'Engine Banking SaaS'] },
        { name: 'Wise', domain: 'wise.com', features: ['Mid-Market Exchange Rate', '40+ Currency Account', 'Instant Cross-Border'] },
        { name: 'Xapo Private Bank', domain: 'xapobank.com', features: ['USD & Bitcoin Private Bank', 'Faster Payments & SEPA', '4.1% USD Yield'] },
        { name: 'Yorkshire Building Society', domain: 'ybs.co.uk', features: ['Mutual Savings', 'Offset Mortgages', 'Fixed Rate Bonds'] },
        { name: 'Zopa Bank', domain: 'zopa.com', features: ['Smart Saver Pots', '7-Day Boosted Notice', 'FSCS Protected'] }
    ],
    DE: [
        { name: 'Commerzbank', domain: 'commerzbank.de', features: ['Mittelstand Corporate', 'FX Live Trader', 'SEPA Instant'] },
        { name: 'Deutsche Bank', domain: 'db.com', features: ['Autobahn Institutional', 'Private Wealth', 'Global Hausbank'] },
        { name: 'DZ Bank', domain: 'dzbank.com', features: ['Cooperative Central Bank', 'Capital Markets', 'VR Payment'] },
        { name: 'HypoVereinsbank', domain: 'hypovereinsbank.de', features: ['UniCredit UCFin', 'Valovis Private', 'Trade Finance'] },
        { name: 'KfW', domain: 'kfw.de', features: ['Sovereign AAA Funding', 'Green Bonds', 'Export & Project Finance'] },
        { name: 'Landesbank Baden-Württemberg', domain: 'lbbw.de', features: ['Corporate Schuldschein', 'Asset Management', 'SEPA Clearing'] },
        { name: 'N26', domain: 'n26.com', features: ['N26 Metal', 'Instant Shared Spaces', '4.0% Instant Savings'] }
    ],
    CH: [
        { name: 'Credit Suisse', domain: 'credit-suisse.com', features: ['UBS Combined Investment', 'Swiss Lombard', 'Private Mandate'] },
        { name: 'Julius Baer', domain: 'juliusbaer.com', features: ['Pure Private Wealth', 'Digital Asset Custody', 'Open Product Architecture'] },
        { name: 'Lombard Odier', domain: 'lombardodier.com', features: ['G2 Core Banking Platform', 'Bespoke Family Office', 'Sustainable Alpha'] },
        { name: 'Pictet Group', domain: 'pictet.com', features: ['Multi-Asset Custody', 'Alternative Investments', 'Geneva Private Desk'] },
        { name: 'Raiffeisen Switzerland', domain: 'raiffeisen.ch', features: ['Swiss Retail Network', 'SME Financing', 'TWINT Instant'] },
        { name: 'UBS', domain: 'ubs.com', features: ['Global Family Office', 'UBS Key4 Digital', 'Allocated Gold Vaults'] },
        { name: 'Vontobel', domain: 'vontobel.com', features: ['Volt Digital Investing', 'Structured Products', 'Private Wealth'] },
        { name: 'Yuh Digital Banking', domain: 'yuh.com', features: ['Swiss Multi-Currency', 'Fractional Equities', 'Swissquote Backed'] },
        { name: 'Zurich Cantonal Bank', domain: 'zkb.ch', features: ['AAA State Guarantee', 'Swisscanto Funds', 'SIC Instant Clearing'] }
    ],
    FR: [
        { name: 'BNP Paribas', domain: 'mabanque.bnpparibas', features: ['Centric Corporate Treasury', 'Private Banking', 'SEPA Instant'] },
        { name: 'Crédit Agricole', domain: 'credit-agricole.fr', features: ['CACEIS Custody', 'Indosuez Wealth', 'LCL Digital'] },
        { name: 'Groupe BPCE', domain: 'bpce.fr', features: ['Natixis CIB', 'Banque Populaire', 'Instant SEPA'] },
        { name: 'Qonto', domain: 'qonto.com', features: ['SME & Freelance Finance', 'Instant Virtual IBANs', 'Automated Bookkeeping'] },
        { name: 'Société Générale', domain: 'societegenerale.fr', features: ['SG Markets', 'BoursoBank Digital', 'Global Transaction Banking'] }
    ],
    CA: [
        { name: 'BMO', domain: 'bmo.com', features: ['Online Banking for Business', 'North American Corridor', 'Interac e-Transfer'] },
        { name: 'CIBC', domain: 'cibc.com', features: ['CIBC Smart Account', 'Global Money Transfer', 'Wood Gundy Wealth'] },
        { name: 'RBC Royal Bank', domain: 'rbc.com', features: ['RBC Express Treasury', 'Dominion Securities', 'Cross-Border US Link'] },
        { name: 'Scotiabank', domain: 'scotiabank.com', features: ['ScotiaConnect', 'Pacific Alliance Network', 'Scene+ Rewards'] },
        { name: 'TD Canada Trust', domain: 'td.com', features: ['TD Direct Investing', 'WebBusiness Banking', 'Global Transfer'] }
    ],
    JP: [
        { name: 'Japan Post Bank', domain: 'jp-bank.japanpost.jp', features: ['Yucho Direct', 'Nationwide ATM Grid', 'JGB Custody'] },
        { name: 'Mitsubishi UFJ', domain: 'mufg.jp', features: ['COMSUITE Treasury', 'Progmat Digital Coin', 'Global JPY Clearing'] },
        { name: 'Mizuho Bank', domain: 'mizuhobank.co.jp', features: ['Mizuho Global e-Banking', 'J-Coin Pay', 'Syndicated Finance'] },
        { name: 'Sumitomo Mitsui', domain: 'smbc.co.jp', features: ['Olive Flexible Pay', 'SMBC Trust Prestia', 'Global Trade Finance'] }
    ],
    CN: [
        { name: 'Agricultural Bank of China', domain: 'abchina.com', features: ['CIPS Cross-Border RMB', 'Corporate e-Banking', 'Green Finance'] },
        { name: 'Bank of China', domain: 'boc.cn', features: ['Global RMB Clearing', 'BOCNET Treasury', 'Multi-Currency Trade'] },
        { name: 'China Construction Bank', domain: 'ccb.com', features: ['Dragon Wealth', 'Infrastructure Custody', 'e-CNY Digital Wallet'] },
        { name: 'ICBC', domain: 'icbc.com.cn', features: ['ICBC e-Link Global', 'World Largest Asset Base', '24/7 FX Clearing'] }
    ],
    AU: [
        { name: 'ANZ', domain: 'anz.com.au', features: ['ANZ Transactive Global', 'ANZ Plus Digital', 'New Payments Platform (NPP)'] },
        { name: 'Commonwealth Bank', domain: 'commbank.com.au', features: ['CommBiz Institutional', 'PayID Instant', 'NetBank Wealth'] },
        { name: 'Macquarie Bank', domain: 'macquarie.com', features: ['Macquarie Wrap', 'High-Yield Transaction', 'Commodities & Global Markets'] },
        { name: 'NAB', domain: 'nab.com.au', features: ['NAB Connect', 'JBWere Private Wealth', 'ubank Digital'] },
        { name: 'Westpac', domain: 'westpac.com.au', features: ['Corporate Online', 'BT Panorama Wealth', 'Osko Fast Payments'] }
    ],
    SG: [
        { name: 'DBS Bank', domain: 'dbs.com.sg', features: ['DBS IDEAL Corporate', 'DBS Treasures Private', 'PayNow & Multi-Currency'] },
        { name: 'OCBC Bank', domain: 'ocbc.com', features: ['OCBC Velocity', 'Bank of Singapore Private', '360 Digital Account'] },
        { name: 'UOB', domain: 'uob.com.sg', features: ['UOB Infinity', 'TMRW Digital Bank', 'ASEAN Cross-Border FDI'] }
    ],
    AE: [
        { name: 'Emirates NBD', domain: 'emiratesnbd.com', features: ['Digital Banking', 'Priority Banking'] },
        { name: 'First Abu Dhabi Bank', domain: 'bankfab.com', features: ['Largest UAE Bank', 'Global Network'] },
        { name: 'Abu Dhabi Commercial Bank', domain: 'adcb.com', features: ['Retail Excellence', 'Corporate'] }
    ],
    HK: [
        { name: 'HSBC HK', domain: 'hsbc.com.hk', features: ['Note-issuing Bank', 'Global Network'] },
        { name: 'Standard Chartered HK', domain: 'sc.com/hk', features: ['Priority Banking', 'Wealth'] },
        { name: 'Bank of China HK', domain: 'bochk.com', features: ['RMB Clearing', 'Local Presence'] }
    ],
    IN: [
        { name: 'State Bank of India', domain: 'sbi.co.in', features: ['Largest Public Bank', 'Rural Network'] },
        { name: 'HDFC Bank', domain: 'hdfcbank.com', features: ['Private Banking', 'Digital Services'] },
        { name: 'ICICI Bank', domain: 'icicibank.com', features: ['Corporate Banking', 'Wealth Management'] }
    ],
    BR: [
        { name: 'Banco do Brasil', domain: 'bb.com.br', features: ['Government Owned', 'Agribusiness', 'PIX Instant'] },
        { name: 'Bradesco', domain: 'bradesco.com.br', features: ['Prime Wealth', 'Corporate Treasury', 'Insurance'] },
        { name: 'Itaú Unibanco', domain: 'itau.com.br', features: ['Itaú Personnalité', 'Private Bank', 'Asset Management'] },
        { name: 'Nubank', domain: 'nubank.com.br', features: ['Ultravioleta Metal', 'Caixinhas Yield', 'Instant PIX'] }
    ],
    ZA: [
        { name: 'Absa Group', domain: 'absa.africa', features: ['Retail Banking', 'Corporate'] },
        { name: 'FirstRand', domain: 'firstrand.co.za', features: ['FNB', 'Investment Banking'] },
        { name: 'Standard Bank', domain: 'standardbank.co.za', features: ['African Footprint', 'Corporate'] }
    ],
    IT: [
        { name: 'Banco BPM', domain: 'bancobpm.it', features: ['Retail', 'SME'] },
        { name: 'Intesa Sanpaolo', domain: 'intesasanpaolo.com', features: ['Fideuram Private', 'Wealth Management', 'Isybank Digital'] },
        { name: 'UniCredit', domain: 'unicreditgroup.eu', features: ['Pan-European CIB', 'UCFin Treasury', 'SEPA Instant'] }
    ],
    ES: [
        { name: 'BBVA', domain: 'bbva.com', features: ['BBVA Pivot Treasury', 'Digital Transformation', 'Open Banking'] },
        { name: 'CaixaBank', domain: 'caixabank.com', features: ['Imagin Digital', 'Private Wealth', 'Insurance'] },
        { name: 'Santander', domain: 'santander.com', features: ['Santander Private Banking', 'Global Corporate', 'One Trade'] }
    ],
    NL: [
        { name: 'ABN AMRO', domain: 'abnamro.com', features: ['MeesPierson Private', 'Sustainable Finance', 'SEPA Instant'] },
        { name: 'Bunq', domain: 'bunq.com', features: ['Easy Bank Pro XL', 'Multi-IBAN Sub-Accounts', 'Instant Interest'] },
        { name: 'ING', domain: 'ing.com', features: ['Wholesale Banking', 'InsideBusiness Portal', 'Instant Clearing'] },
        { name: 'Rabobank', domain: 'rabobank.com', features: ['Rabo SmartPay', 'Global Food & Agri', 'Cooperative AAA'] },
        { name: 'Triodos Bank', domain: 'triodos.com', features: ['Ethical & Sustainable', 'Impact Investing', 'Green Bonds'] }
    ],
    BE: [
        { name: 'KBC Bank', domain: 'kbc.com', features: ['KBC Mobile AI', 'Bolero Investing', 'Corporate Treasury'] }
    ],
    QA: [
        { name: 'Qatar National Bank (QNB)', domain: 'qnb.com', features: ['QNB First Private', 'MEA Clearing Hub', 'Global Trade'] }
    ],
    MX: [
        { name: 'BBVA Mexico', domain: 'bbva.mx', features: ['Market Leader', 'App'] },
        { name: 'Banorte', domain: 'banorte.com', features: ['Strong Local', 'Government'] },
        { name: 'Citibanamex', domain: 'banamex.com', features: ['Citi Network', 'History'] }
    ],
    TR: [
        { name: 'Ziraat Bankası', domain: 'ziraatbank.com.tr', features: ['Agriculture', 'Public'] },
        { name: 'Isbank', domain: 'isbank.com.tr', features: ['Private', 'Innovation'] },
        { name: 'Garanti BBVA', domain: 'garantibbva.com.tr', features: ['Technology', 'Retail'] }
    ],
    SE: [
        { name: 'SEB', domain: 'seb.se', features: ['Corporate', 'Innovation'] },
        { name: 'Swedbank', domain: 'swedbank.com', features: ['Retail', 'Baltics'] },
        { name: 'Handelsbanken', domain: 'handelsbanken.se', features: ['Decentralized', 'Service'] }
    ],
    NO: [
        { name: 'DNB', domain: 'dnb.no', features: ['Energy', 'Shipping'] }
    ],
    DK: [
        { name: 'Danske Bank', domain: 'danskebank.com', features: ['Nordic', 'Business'] }
    ],
    FI: [
        { name: 'Nordea', domain: 'nordea.com', features: ['Pan-Nordic', 'Digital'] }
    ],
    CZ: [
        { name: 'Česká spořitelna', domain: 'csas.cz', features: ['Largest Bank', 'George Digital'] },
        { name: 'Komerční banka', domain: 'kb.cz', features: ['Société Générale', 'Corporate'] },
        { name: 'ČSOB', domain: 'csob.cz', features: ['KBC Group', 'Insurance'] },
        { name: 'Moneta Money Bank', domain: 'moneta.cz', features: ['Digital', 'Retail'] },
        { name: 'Raiffeisenbank CZ', domain: 'rb.cz', features: ['Premium', 'SME'] }
    ],
    AT: [
        { name: 'Erste Group', domain: 'erstegroup.com', features: ['Retail', 'CEE Region'] },
        { name: 'Raiffeisen Bank International', domain: 'rbinternational.com', features: ['Cooperative', 'CEE'] },
        { name: 'BAWAG Group', domain: 'bawaggroup.com', features: ['Retail', 'SME'] },
        { name: 'UniCredit Bank Austria', domain: 'bankaustria.at', features: ['Pan-European', 'Corporate'] }
    ],
    PL: [
        { name: 'PKO Bank Polski', domain: 'pkobp.pl', features: ['Market Leader', 'Mobile'] },
        { name: 'Bank Pekao', domain: 'pekao.com.pl', features: ['Corporate', 'Investment'] }
    ],
    KR: [
        { name: 'KB Kookmin Bank', domain: 'kbstar.com', features: ['Retail', 'Mobile'] },
        { name: 'Shinhan Bank', domain: 'shinhan.com', features: ['Global', 'Digital'] },
        { name: 'Hana Bank', domain: 'kebhana.com', features: ['Forex', 'Wealth'] }
    ],
    ID: [
        { name: 'Bank Mandiri', domain: 'bankmandiri.co.id', features: ['Corporate', 'Trade'] },
        { name: 'Bank Central Asia (BCA)', domain: 'bca.co.id', features: ['Transaction Banking', 'Digital'] },
        { name: 'Bank Rakyat Indonesia (BRI)', domain: 'bri.co.id', features: ['Microfinance', 'SME'] }
    ],
    MY: [
        { name: 'Maybank', domain: 'maybank.com', features: ['ASEAN Leader', 'Islamic Banking'] },
        { name: 'CIMB', domain: 'cimb.com', features: ['Investment', 'Consumer'] },
        { name: 'Public Bank', domain: 'pbebank.com', features: ['Prudent', 'Retail'] }
    ],
    TH: [
        { name: 'Bangkok Bank', domain: 'bangkokbank.com', features: ['Corporate', 'Regional'] },
        { name: 'SCB', domain: 'scb.co.th', features: ['Digital', 'Wealth'] },
        { name: 'Kasikornbank', domain: 'kasikornbank.com', features: ['SME', 'Mobile'] }
    ],
    VN: [
        { name: 'Vietcombank', domain: 'vietcombank.com.vn', features: ['Trade', 'Forex'] },
        { name: 'BIDV', domain: 'bidv.com.vn', features: ['Development', 'Retail'] },
        { name: 'VietinBank', domain: 'vietinbank.vn', features: ['Corporate', 'Industrial'] }
    ],
    PH: [
        { name: 'BDO Unibank', domain: 'bdo.com.ph', features: ['Largest Network', 'Remittance'] },
        { name: 'BPI', domain: 'bpi.com.ph', features: ['Innovation', 'Corporate'] },
        { name: 'Metrobank', domain: 'metrobank.com.ph', features: ['Commercial', 'Trust'] }
    ],
    SA: [
        { name: 'Al Rajhi Bank', domain: 'alrajhibank.com.sa', features: ['Islamic Banking', 'Retail'] },
        { name: 'Saudi National Bank (SNB)', domain: 'alahli.com', features: ['National Champion', 'Corporate'] },
        { name: 'Riyad Bank', domain: 'riyadbank.com', features: ['Energy', 'Project Finance'] }
    ],
    EG: [
        { name: 'National Bank of Egypt', domain: 'nbe.com.eg', features: ['Public', 'Largest'] },
        { name: 'CIB Egypt', domain: 'cibeg.com', features: ['Private', 'Digital'] }
    ],
    NG: [
        { name: 'Access Bank', domain: 'accessbankplc.com', features: ['Pan-African', 'Retail'] },
        { name: 'Zenith Bank', domain: 'zenithbank.com', features: ['Corporate', 'Trade'] },
        { name: 'UBA', domain: 'ubagroup.com', features: ['Global', 'Digital'] }
    ],
    KE: [
        { name: 'KCB Group', domain: 'kcbgroup.com', features: ['Regional', 'Mobile'] },
        { name: 'Equity Bank', domain: 'equitygroupholdings.com', features: ['Inclusive', 'Agency Banking'] }
    ]
};

export const SERVICES_CONFIG: Record<string, { domain: string }> = {
    'PayPal': { domain: 'paypal.com' },
    'CashApp': { domain: 'cash.app' },
    'Venmo': { domain: 'venmo.com' },
    'Wise': { domain: 'wise.com' },
    'Western Union': { domain: 'westernunion.com' },
    'MoneyGram': { domain: 'moneygram.com' },
    'Zelle': { domain: 'zellepay.com' },
    'Payoneer': { domain: 'payoneer.com' },
    'Skrill': { domain: 'skrill.com' },
    'Revolut': { domain: 'revolut.com' },
    'Chime': { domain: 'chime.com' }
};

export const UTILITY_BILLERS: UtilityBiller[] = [
    { id: 'util_1', name: 'Con Edison', type: 'Electricity' as any, domain: 'coned.com', accountNumber: '****1234' },
    { id: 'util_2', name: 'Verizon Fios', type: 'Internet' as any, domain: 'verizon.com', accountNumber: '****5678' },
    { id: 'util_3', name: 'National Grid', type: 'Gas' as any, domain: 'nationalgridus.com', accountNumber: '****9012' },
    { id: 'util_4', name: 'AT&T', type: 'Internet' as any, domain: 'att.com', accountNumber: '****3456' },
    { id: 'util_5', name: 'American Water', type: 'Water' as any, domain: 'amwater.com', accountNumber: '****7890' },
    { id: 'util_6', name: 'PG&E', type: 'Electricity' as any, domain: 'pge.com', accountNumber: '****2345' },
    { id: 'util_7', name: 'T-Mobile', type: 'Internet' as any, domain: 't-mobile.com', accountNumber: '****6789' },
    { id: 'util_8', name: 'Comcast Xfinity', type: 'Internet' as any, domain: 'xfinity.com', accountNumber: '****0123' },
];

export const AIRTIME_PROVIDERS: AirtimeProvider[] = [
    { id: 'at_1', name: 'Verizon', domain: 'verizon.com' },
    { id: 'at_2', name: 'AT&T', domain: 'att.com' },
    { id: 'at_3', name: 'T-Mobile', domain: 't-mobile.com' },
    { id: 'at_4', name: 'Sprint', domain: 'sprint.com' },
    { id: 'at_5', name: 'Vodafone', domain: 'vodafone.com' },
    { id: 'at_6', name: 'Orange', domain: 'orange.com' },
    { id: 'at_7', name: 'MTN', domain: 'mtn.com' },
    { id: 'at_8', name: 'Airtel', domain: 'airtel.com' },
];

export const BANK_ACCOUNT_CONFIG = {
    routingLength: 9,
    swiftLengthMin: 8,
    swiftLengthMax: 11
};

export const EXCHANGE_RATES: Record<string, number> = {
    USD: 1,
    EUR: 0.92,
    GBP: 0.79,
    CAD: 1.36,
    AUD: 1.52,
    JPY: 151.40,
    CNY: 7.23,
    INR: 83.45,
    CHF: 0.90,
    SGD: 1.35,
    BTC: 0.000015, 
    ETH: 0.00029,
};

export const STANDARD_FEE = 0.00;
export const EXPRESS_FEE = 15.00;
export const DOMESTIC_WIRE_FEE = 0.00;
export const INTERNATIONAL_WIRE_FEE = 0.00;
export const CRYPTO_TRADE_FEE_PERCENT = 0.000;

export const USER_PIN = '8829';
export const USER_PASSWORD = 'Igwe122@'; 
export const NETWORK_AUTH_CODE = 'FPB-SEC-8829';
export const CLEARANCE_CODE = 'IMF-GB-892';

export const BRANDING_CONFIG = {
    bankName: 'First Pacific Bank, N.A.',
    shortName: 'FIRST PACIFIC',
    tagline: 'Private Wealth & Institutional Banking',
    networkTitle: 'International Priority Ledger Network',
    logoUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23D4AF37'%3E%3Cpath fill-rule='evenodd' d='M11.584 2.755a.75.75 0 0 1 .832 0l7.5 5A.75.75 0 0 1 19.5 9H4.5a.75.75 0 0 1-.416-1.245l7.5-5ZM19.25 10H4.75a.75.75 0 0 0 0 1.5h14.5a.75.75 0 0 0 0-1.5ZM18.25 13H5.75a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h12.5a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1ZM19.25 19H4.75a.75.75 0 0 0 0 1.5h14.5a.75.75 0 0 0 0-1.5Z' clip-rule='evenodd'/%3E%3C/svg%3E",
    address: '45 Rockefeller Plaza, New York, NY 10111',
    phone: '+1 (800) LAWRENCE',
    email: 'privatewealth@firstpaba.com',
    supportUrl: 'https://firstpaba.com/support',
    unsubscribeUrl: 'https://firstpaba.com/unsubscribe',
    complianceDisclosure: 'First Pacific Bank, N.A. is a National Banking Association registered under the Office of the Comptroller of the Currency (OCC). Corporate Headquarters: 45 Rockefeller Plaza, New York, NY 10111. Member FDIC. Private Wealth services are restricted to qualified High-Net-Worth individuals.',
};

export const USER_PROFILE: UserProfile = { 
    name: 'Lachy McLean', 
    email: 'info@lawrenceconsultantsorg.org', 
    phone: '+61488836731', 
    address: 'Randwick, Sydney, New South Wales, Australia',
    position: 'Footballer',
    sex: 'Male',
    profilePictureUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=800&auto=format&fit=crop', 
    role: 'super_admin',
    lastLogin: { date: new Date(), from: 'Randwick, Sydney' } 
};

export const INITIAL_ACCOUNTS: Account[] = [
    { id: 'acc_checking_1', type: AccountType.CHECKING, nickname: 'Private Wealth Checking', accountNumber: '8829 3844 9102', fullAccountNumber: '882938449102', routingNumber: '021000021', swiftBic: 'FPBUS33', iban: 'US89FPBU021000021882938449102', balance: 0.00, features: ['Global ATM Rebates', 'Priority Support'], status: 'Active' },
    { id: 'acc_savings_1', type: AccountType.SAVINGS, nickname: 'High-Yield Reserves', accountNumber: '3321 0098 5543', fullAccountNumber: '332100985543', routingNumber: '021000021', swiftBic: 'FPBUS33', iban: 'US89FPBU021000021332100985543', balance: 0.00, features: ['4.25% APY', 'Auto-Save'], status: 'Active' },
    { id: 'acc_business_1', type: AccountType.BUSINESS, nickname: 'Venture Capital Holdings', accountNumber: '9988 7766 5544', fullAccountNumber: '998877665544', routingNumber: '021000021', swiftBic: 'FPBUS33', iban: 'US89FPBU021000021998877665544', balance: 0.00, features: ['Multi-User Access', 'Payroll'], status: 'Active' },
    { id: 'acc_joint_1', type: AccountType.JOINT, nickname: 'Joint Capital Reserve', accountNumber: '4492 8821 7712', fullAccountNumber: '449288217712', routingNumber: '021000021', swiftBic: 'FPBUS33', iban: 'US89FPBU021000021449288217712', balance: 0.00, features: ['Sarah Marshall (Partner)', 'Consensus Ledger Enabled'], status: 'Active' },
    { id: 'acc_joint_2', type: AccountType.JOINT, nickname: 'Joint Living Expenses', accountNumber: '2281 9924 8831', fullAccountNumber: '228199248831', routingNumber: '021000021', swiftBic: 'FPBUS33', iban: 'US89FPBU021000021228199248831', balance: 0.00, features: ['Automated Sweep', 'Dual Authorization'], status: 'Active' },
    { id: 'acc_sub_1', type: AccountType.SAVINGS, parentId: 'acc_checking_1', nickname: 'Offshore Wealth Subaccount', accountNumber: '8829 3844 9102-S1', fullAccountNumber: '882938449102S1', routingNumber: '021000021', swiftBic: 'FPBUS33', iban: 'US89FPBU021000021882938449102S1', balance: 0.00, features: ['Tax Shelter Exempt', 'Parent Swapping'], status: 'Active' },
    { id: 'acc_sub_2', type: AccountType.CHECKING, parentId: 'acc_checking_1', nickname: 'Global Travel Subaccount', accountNumber: '8829 3844 9102-S2', fullAccountNumber: '882938449102S2', routingNumber: '021000021', swiftBic: 'FPBUS33', iban: 'US89FPBU021000021882938449102S2', balance: 0.00, features: ['Zero Forex Fees', 'Direct Allocation'], status: 'Active' },
];

export const SELF_RECIPIENT: Recipient = { 
    id: 'self_0', 
    fullName: USER_PROFILE.name, 
    phone: USER_PROFILE.phone, 
    bankName: 'First Pacific Bank', 
    accountNumber: '**** **** **** 9102', 
    country: ALL_COUNTRIES.find(c => c.code === 'US')!, 
    streetAddress: '202 Spindle Top Dr', 
    city: 'Guntersville', 
    stateProvince: 'AL', 
    postalCode: '35976', 
    deliveryOptions: { bankDeposit: true, cardDeposit: true, cashPickup: false }, 
    realDetails: { accountNumber: '882938449102', swiftBic: 'FPBUS33' }, 
    recipientType: 'bank' 
};

export const INITIAL_RECIPIENTS: Recipient[] = [
    { id: 'rec_1', fullName: 'Jane Doe', nickname: 'Design Contractor', phone: '+1-212-555-0187', bankName: 'Chase Bank', accountNumber: '**** **** **** 1234', country: ALL_COUNTRIES.find(c => c.code === 'US')!, streetAddress: '123 Main St', city: 'New York', stateProvince: 'NY', postalCode: '10001', deliveryOptions: { bankDeposit: true, cardDeposit: true, cashPickup: true }, realDetails: { accountNumber: '987654321', swiftBic: 'CHASUS33' }, recipientType: 'bank', trustScore: 92, lastPaymentDate: new Date('2024-04-15'), verificationStatus: 'verified' },
    { id: 'rec_2', fullName: 'Carlos Ruiz', nickname: 'Madrid Office', phone: '+34-612-345-678', bankName: 'Santander', accountNumber: '**** **** **** 5678', country: ALL_COUNTRIES.find(c => c.code === 'ES')!, streetAddress: 'Calle Gran Vía 22', city: 'Madrid', postalCode: '28013', deliveryOptions: { bankDeposit: true, cardDeposit: false, cashPickup: true }, realDetails: { accountNumber: 'ES910049182938', swiftBic: 'BSCHESMM' }, recipientType: 'bank', trustScore: 88, lastPaymentDate: new Date('2024-03-22'), verificationStatus: 'verified' },
    { id: 'rec_3', fullName: 'Sarah Smith', nickname: 'London Supplier', phone: '+44-7700-900077', bankName: 'Barclays', accountNumber: '**** **** **** 9012', country: ALL_COUNTRIES.find(c => c.code === 'GB')!, streetAddress: '45 Oxford St', city: 'London', postalCode: 'W1D 2DZ', deliveryOptions: { bankDeposit: true, cardDeposit: true, cashPickup: false }, realDetails: { accountNumber: '20459182', swiftBic: 'BARCGB22' }, recipientType: 'bank', trustScore: 95, lastPaymentDate: new Date('2024-05-01'), verificationStatus: 'verified' },
    { id: 'rec_4', fullName: 'Netflix', nickname: 'Streaming', bankName: 'Silicon Valley Bank', accountNumber: '**** **** **** 3322', country: ALL_COUNTRIES.find(c => c.code === 'US')!, realDetails: { accountNumber: '88299281', swiftBic: 'SVBUS33' }, recipientType: 'service', serviceName: 'Netflix', paymentMethod: 'BANK', trustScore: 99, verificationStatus: 'verified' },
    { id: 'rec_5', fullName: 'Liam Chen', nickname: 'Consultant', bankName: 'DBS Bank', accountNumber: '**** 8821', country: ALL_COUNTRIES.find(c => c.code === 'SG')!, realDetails: { accountNumber: '120-4-023912', swiftBic: 'DBSSGSG' }, recipientType: 'bank', trustScore: 85, verificationStatus: 'verified' }
];

export const INITIAL_SAVED_TEMPLATES: SavedTransferTemplate[] = [
    {
        id: 'tmpl_1',
        name: 'Executive Office Lease (Highland Tower)',
        recipientName: 'Highland Property Holdings LLC',
        bankName: 'JPMorgan Chase & Co',
        accountNumber: '9876543210',
        routingNumber: '021000021',
        swiftBic: 'CHASUS33',
        amount: 4850.00,
        currency: 'USD',
        fromAccountId: 'acc_checking_1',
        category: 'Housing & Rent',
        transferRail: 'ach',
        memo: 'Monthly Penthouse Lease Suite 4200',
        transferPurpose: 'Rental / Commercial Lease Payment',
        isFavorite: true,
        colorTag: 'emerald',
        createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        lastUsedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        usageCount: 14,
    },
    {
        id: 'tmpl_2',
        name: 'Lead Developer Retainer (Jane Doe)',
        recipientName: 'Jane Doe',
        recipientId: 'rec_1',
        bankName: 'Chase Bank',
        accountNumber: '987654321',
        routingNumber: '021000021',
        swiftBic: 'CHASUS33',
        amount: 3200.00,
        currency: 'USD',
        fromAccountId: 'acc_checking_1',
        category: 'Payroll & Salary',
        transferRail: 'rtp',
        memo: 'Bi-weekly Principal Engineering Consulting',
        transferPurpose: 'Contractor Consulting Services',
        isFavorite: true,
        colorTag: 'sky',
        createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        lastUsedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        usageCount: 22,
    },
    {
        id: 'tmpl_3',
        name: 'London Cloud Infrastructure (Sarah Smith)',
        recipientName: 'Sarah Smith',
        recipientId: 'rec_3',
        bankName: 'Barclays Bank UK',
        accountNumber: '20459182',
        swiftBic: 'BARCGB22',
        iban: 'GB29BARC20459182345678',
        amount: 2150.00,
        currency: 'GBP',
        fromAccountId: 'acc_savings_1',
        category: 'Vendors & Business',
        transferRail: 'wire',
        memo: 'Dedicated Cloud Server Cluster Hosting',
        transferPurpose: 'Information Technology Services',
        isFavorite: false,
        colorTag: 'indigo',
        createdAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
        lastUsedAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
        usageCount: 9,
    },
    {
        id: 'tmpl_4',
        name: 'Madrid Regional Office Operations',
        recipientName: 'Carlos Ruiz',
        recipientId: 'rec_2',
        bankName: 'Banco Santander',
        accountNumber: 'ES910049182938',
        swiftBic: 'BSCHESMM',
        iban: 'ES91004918293847291039',
        amount: 5000.00,
        currency: 'EUR',
        fromAccountId: 'acc_checking_1',
        category: 'Vendors & Business',
        transferRail: 'swift',
        memo: 'EU Expansion Field Office Logistics & Ops',
        transferPurpose: 'Inter-company Operational Funding',
        isFavorite: false,
        colorTag: 'amber',
        createdAt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
        lastUsedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
        usageCount: 6,
    },
    {
        id: 'tmpl_5',
        name: 'Family Support Wire (Geneva)',
        recipientName: 'Geneva Trust Advisory Ltd',
        bankName: 'Credit Suisse / UBS',
        accountNumber: 'CH9300762011623852957',
        swiftBic: 'CRESCHZZ80A',
        iban: 'CH9300762011623852957',
        amount: 1500.00,
        currency: 'CHF',
        fromAccountId: 'acc_savings_1',
        category: 'Family & Friends',
        transferRail: 'wire',
        memo: 'Living Expenses & Monthly Family Stipend',
        transferPurpose: 'Family Support / Living Expense',
        isFavorite: true,
        colorTag: 'purple',
        createdAt: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
        lastUsedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
        usageCount: 18,
    }
];

export const INITIAL_TRANSACTIONS: Transaction[] = [];

export const INITIAL_CARDS: Card[] = [
    {
        id: 'card_platinum_wave',
        lastFour: '8829',
        cardholderName: USER_PROFILE.name || 'PABLO A. BETANCOURT PADILLA',
        expiryDate: '12/28',
        fullNumber: '4000 1234 5678 8829',
        cvc: '381',
        network: 'Visa',
        cardType: 'CREDIT',
        linkedAccountId: 'acc_checking_1',
        balance: 14500.00,
        design: 'jpmorgan-reserve',
        bankName: 'J.P. MORGAN',
        material: 'brushed-palladium',
        chipColor: 'silver',
        tierBadge: 'VISA INFINITE',
        creditDetails: {
            creditLimit: 75000,
            currentBalance: 3420.50,
            statementBalance: 2150.00,
            minimumPayment: 150.00,
            paymentDueDate: new Date(Date.now() + 14 * 86400000),
            apr: 14.24
        },
        controls: {
            isFrozen: false,
            onlinePurchases: true,
            internationalTransactions: true,
            transactionLimits: { daily: 25000, perTransaction: 15000 },
            blockedCategories: []
        }
    },
    {
        id: 'card_commercial_obsidian',
        lastFour: '9571',
        cardholderName: USER_PROFILE.name || 'PABLO A. BETANCOURT PADILLA',
        expiryDate: '06/29',
        fullNumber: '5412 8821 9912 9571',
        cvc: '642',
        network: 'Mastercard',
        cardType: 'DEBIT',
        linkedAccountId: 'acc_checking_1',
        balance: 48920.00,
        design: 'barclays-obsidian',
        bankName: 'BARCLAYS',
        material: 'matte-carbon',
        chipColor: 'matte-black',
        tierBadge: 'WORLD ELITE DEBIT',
        controls: {
            isFrozen: false,
            onlinePurchases: true,
            internationalTransactions: true,
            transactionLimits: { daily: 50000, perTransaction: 25000 },
            blockedCategories: []
        }
    },
    {
        id: 'card_vertica_titanium',
        lastFour: '1020',
        cardholderName: USER_PROFILE.name || 'PABLO A. BETANCOURT PADILLA',
        expiryDate: '09/28',
        fullNumber: '4111 5520 9010 1020',
        cvc: '918',
        network: 'Visa',
        cardType: 'CREDIT',
        linkedAccountId: 'acc_checking_1',
        balance: 125000.00,
        design: 'amex-centurion',
        bankName: 'AMERICAN EXPRESS',
        material: 'titanium-tungsten',
        chipColor: 'matte-black',
        tierBadge: 'CENTURION',
        creditDetails: {
            creditLimit: 150000,
            currentBalance: 12450.00,
            statementBalance: 8200.00,
            minimumPayment: 500.00,
            paymentDueDate: new Date(Date.now() + 18 * 86400000),
            apr: 11.99
        },
        controls: {
            isFrozen: false,
            onlinePurchases: true,
            internationalTransactions: true,
            transactionLimits: { daily: 100000, perTransaction: 50000 },
            blockedCategories: []
        }
    },
    {
        id: 'card_minimalist_debit',
        lastFour: '2456',
        cardholderName: USER_PROFILE.name || 'PABLO A. BETANCOURT PADILLA',
        expiryDate: '04/27',
        fullNumber: '5200 6610 8820 2456',
        cvc: '114',
        network: 'Mastercard',
        cardType: 'DEBIT',
        linkedAccountId: 'acc_checking_1',
        balance: 28400.00,
        design: 'chase-sapphire',
        bankName: 'CHASE',
        material: 'sapphire-navy',
        chipColor: 'gold',
        tierBadge: 'VISA INFINITE',
        controls: {
            isFrozen: false,
            onlinePurchases: true,
            internationalTransactions: true,
            transactionLimits: { daily: 15000, perTransaction: 7500 },
            blockedCategories: []
        }
    },
    {
        id: 'card_neo_pastel',
        lastFour: '7890',
        cardholderName: USER_PROFILE.name || 'PABLO A. BETANCOURT PADILLA',
        expiryDate: '12/28',
        fullNumber: '4000 2345 6000 7890',
        cvc: '123',
        network: 'Mastercard',
        cardType: 'DEBIT',
        linkedAccountId: 'acc_checking_1',
        balance: 65200.00,
        design: 'emerald-sovereign',
        bankName: 'FIRST PACIFIC',
        material: 'frosted-emerald',
        chipColor: 'gold',
        tierBadge: 'COMMERCIAL SIGNATURE',
        controls: {
            isFrozen: false,
            onlinePurchases: true,
            internationalTransactions: true,
            transactionLimits: { daily: 30000, perTransaction: 15000 },
            blockedCategories: []
        }
    },
    {
        id: 'card_cashbuilder_arc',
        lastFour: '4246',
        cardholderName: USER_PROFILE.name || 'PABLO A. BETANCOURT PADILLA',
        expiryDate: '01/29',
        fullNumber: '4920 3381 0021 4246',
        cvc: '882',
        network: 'Visa',
        cardType: 'CREDIT',
        linkedAccountId: 'acc_checking_1',
        balance: 18900.00,
        design: 'citi-prestige',
        bankName: 'CITI',
        material: 'citi-sonic',
        chipColor: 'gold',
        tierBadge: 'WORLD ELITE',
        rewards: {
            cashBackBalance: 85.57,
            earnRates: [
                { category: 'All', rate: 2.5, unit: '%' }
            ]
        },
        controls: {
            isFrozen: false,
            onlinePurchases: true,
            internationalTransactions: true,
            transactionLimits: { daily: 25000, perTransaction: 10000 },
            blockedCategories: []
        }
    },
    {
        id: 'card_satoshi_100btc',
        lastFour: '8777',
        cardholderName: 'SATOSHI NAKAMOTO / FPB COLD VAULT',
        expiryDate: '01/30',
        fullNumber: '4000 1001 0101 8777',
        cvc: '777',
        network: 'Visa',
        cardType: 'CREDIT',
        linkedAccountId: 'acc_checking_1',
        balance: 9240000.00,
        design: 'goldman-private',
        bankName: 'GOLDMAN SACHS',
        material: '24k-gold-mirror',
        chipColor: 'gold',
        tierBadge: 'PRIVATE WEALTH',
        controls: {
            isFrozen: false,
            onlinePurchases: true,
            internationalTransactions: true,
            transactionLimits: { daily: 500000, perTransaction: 250000 },
            blockedCategories: []
        }
    },
    {
        id: 'card_btc_champagne_gold',
        lastFour: 'PM7Y',
        cardholderName: USER_PROFILE.name || 'PABLO A. BETANCOURT PADILLA',
        expiryDate: '12/32',
        fullNumber: '1479 Qwe6 L6cc CkeD F8mr',
        cvc: '999',
        network: 'Mastercard',
        cardType: 'DEBIT',
        linkedAccountId: 'acc_checking_1',
        balance: 4500000.00,
        design: 'goldman-private',
        bankName: 'GOLDMAN SACHS',
        material: '24k-gold-mirror',
        chipColor: 'gold',
        tierBadge: 'PRIVATE WEALTH',
        controls: {
            isFrozen: false,
            onlinePurchases: true,
            internationalTransactions: true,
            transactionLimits: { daily: 1000000, perTransaction: 500000 },
            blockedCategories: []
        }
    }
];

export const INITIAL_VIRTUAL_CARDS: VirtualCard[] = [];

export const INITIAL_ADVANCED_TRANSFER_LIMITS: AdvancedTransferLimits = {
  p2p: { perTransaction: 500, daily: 1000, monthly: 5000 },
  ach: { daily: 10000, monthly: 50000 },
  wire: { daily: 50000, monthly: 250000 },
  internal: { daily: 100000, monthly: 1000000 }
};

export const INITIAL_SECURITY_SETTINGS: SecuritySettings = {
    mfa: { enabled: true, method: 'sms' },
    biometricsEnabled: true,
    transactionMonitoringEnabled: true,
    darkWebMonitoringEnabled: false,
    voiceAuth: {
        enabled: true,
        sensitivity: 'balanced',
        sensitivityValue: 75,
        requireBetween10kAnd50k: true,
        ambientNoiseSuppression: true,
        voiceCalibrationScore: 92,
        lastCalibratedAt: new Date().toISOString(),
        enforceAllHighValueTransfers: true
    },
    forceLockEnabled: false,
    forceLockTimeout: 30000,
    travelModeEnabled: false,
    registeredHomeRegion: 'Guntersville, AL (North America)',
    geofenceAlertsEnabled: true,
    geofenceSensitivityKm: 100,
    currentDetectedRegion: 'Guntersville, AL (North America)',
    lastLocationCheckTimestamp: new Date().toISOString()
};

export const INITIAL_TRUSTED_DEVICES: TrustedDevice[] = [
    { id: 'dev_1', deviceType: 'mobile', browser: 'iPhone 15 Pro', location: 'Guntersville, AL', lastLogin: new Date(), isCurrent: true }
];

export const INITIAL_PLATFORM_SETTINGS: PlatformSettings = {
    hapticsEnabled: true,
    theme: 'blue',
    themeMode: 'dark',
    privacyMode: false,
    hftMode: false,
    displayDensity: 'standard',
    categoryAverageAlertEnabled: true
};

export const INITIAL_PUSH_SETTINGS: PushNotificationSettings = {
    transactions: true,
    security: true,
    promotions: false,
    alertOnAmountEnabled: true,
    alertAmountThreshold: 1000,
    alertOnFlaggedEnabled: true,
    alertOnComplianceFeeEnabled: true,
    complianceFeeThresholdPercentage: 15,
    alertOnCategoryAverageExceededEnabled: true
};

export const INITIAL_TASKS: Task[] = [
    { id: 't1', text: 'Complete identity verification', completed: false, dueDate: new Date(Date.now() + 86400000 * 7), category: TaskCategory.Personal, priority: 'High' },
    { id: 't2', text: 'Fund your account', completed: false, category: TaskCategory.Financial, priority: 'High' }
];

export const INITIAL_FLIGHT_BOOKINGS: FlightBooking[] = [];

export const INITIAL_UTILITY_BILLS: UtilityBill[] = [];

export const INITIAL_AIRTIME_PURCHASES: AirtimePurchase[] = [];

export const getInitialCryptoAssets = (Icons: any): CryptoAsset[] => [
    { id: 'btc', name: 'Bitcoin', symbol: 'BTC', price: 64230.50, change24h: 2.4, marketCap: 1200000000000, priceHistory: [60000, 61000, 62000, 61500, 63000, 64230], icon: Icons.BtcIcon },
    { id: 'eth', name: 'Ethereum', symbol: 'ETH', price: 3450.25, change24h: -1.2, marketCap: 400000000000, priceHistory: [3500, 3550, 3480, 3400, 3420, 3450], icon: Icons.EthIcon },
    { id: 'sol', name: 'Solana', symbol: 'SOL', price: 145.80, change24h: 5.6, marketCap: 65000000000, priceHistory: [130, 135, 140, 138, 142, 145], icon: Icons.SolIcon },
    { id: 'bnb', name: 'BNB', symbol: 'BNB', price: 585.40, change24h: 1.8, marketCap: 87000000000, priceHistory: [570, 574, 580, 578, 582, 585], icon: Icons.BnbIcon },
    { id: 'xrp', name: 'XRP', symbol: 'XRP', price: 0.58, change24h: 3.2, marketCap: 32000000000, priceHistory: [0.55, 0.56, 0.56, 0.57, 0.57, 0.58], icon: Icons.XrpIcon },
    { id: 'ada', name: 'Cardano', symbol: 'ADA', price: 0.45, change24h: 0.5, marketCap: 16000000000, priceHistory: [0.42, 0.43, 0.44, 0.44, 0.45, 0.45], icon: Icons.AdaIcon },
    { id: 'avax', name: 'Avalanche', symbol: 'AVAX', price: 28.50, change24h: 4.1, marketCap: 11000000000, priceHistory: [26, 27, 27.5, 27, 28, 28.5], icon: Icons.AvaxIcon },
    { id: 'dot', name: 'Polkadot', symbol: 'DOT', price: 7.20, change24h: -0.8, marketCap: 10000000000, priceHistory: [7.5, 7.4, 7.3, 7.2, 7.1, 7.2], icon: Icons.DotIcon },
    { id: 'link', name: 'Chainlink', symbol: 'LINK', price: 14.80, change24h: 2.1, marketCap: 9000000000, priceHistory: [14.1, 14.3, 14.2, 14.5, 14.6, 14.8], icon: Icons.LinkCryptoIcon },
    { id: 'trx', name: 'TRON', symbol: 'TRX', price: 0.16, change24h: 0.9, marketCap: 14000000000, priceHistory: [0.155, 0.157, 0.158, 0.159, 0.16, 0.16], icon: Icons.TrxIcon },
    { id: 'doge', name: 'Dogecoin', symbol: 'DOGE', price: 0.14, change24h: 6.2, marketCap: 20000000000, priceHistory: [0.125, 0.13, 0.132, 0.135, 0.138, 0.14], icon: Icons.DogeIcon },
    { id: 'usdt', name: 'Tether USD', symbol: 'USDT', price: 1.00, change24h: 0.01, marketCap: 115000000000, priceHistory: [1.00, 1.00, 1.00, 1.00, 1.00, 1.00], icon: Icons.UsdtIcon },
    { id: 'usdc', name: 'USD Coin', symbol: 'USDC', price: 1.00, change24h: 0.0, marketCap: 34000000000, priceHistory: [1.00, 1.00, 1.00, 1.00, 1.00, 1.00], icon: Icons.UsdcIcon },
];

export const INITIAL_CRYPTO_HOLDINGS: CryptoHolding[] = [
    { assetId: 'btc', amount: 0.45, avgBuyPrice: 62000.00, stakedAmount: 0.15, stakingApr: 3.5, walletAddress: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq', walletType: 'generated' },
    { assetId: 'eth', amount: 4.8, avgBuyPrice: 3200.00, stakedAmount: 1.5, stakingApr: 5.2, walletAddress: '0x71C8360f38bB26C88a1FE4B5eD2040D9e924A22F', walletType: 'generated' },
    { assetId: 'sol', amount: 42.0, avgBuyPrice: 135.00, stakedAmount: 12.0, stakingApr: 7.8, walletAddress: 'DYw8jCTfwHNRJhhmFcbXvVDTqWMEVFBX6ZKUmG5CNSKK', walletType: 'generated' },
    { assetId: 'bnb', amount: 6.5, avgBuyPrice: 560.00, stakedAmount: 2.0, stakingApr: 4.6, walletAddress: 'bnb1grpf0955h0ykzq3ar5nmum7y6gdfl6lxfn46h2', walletType: 'generated' },
    { assetId: 'avax', amount: 35.0, avgBuyPrice: 25.50, stakedAmount: 15.0, stakingApr: 8.4, walletAddress: '0x32Be343B94f860124dC4fEe278FDCBD38C102D88', walletType: 'generated' },
    { assetId: 'link', amount: 80.0, avgBuyPrice: 13.20, stakedAmount: 40.0, stakingApr: 6.1, walletAddress: '0x1F9840a85d5aF5bf1D1762F925BDADdC4201F984', walletType: 'generated' },
    { assetId: 'dot', amount: 120.0, avgBuyPrice: 6.80, stakedAmount: 50.0, stakingApr: 11.2, walletAddress: '15oF4uVJwmo4TdGW7VfQxNLavjCXviqxT9S1MgbjMNHr6Sp5', walletType: 'generated' },
    { assetId: 'usdc', amount: 5400.0, avgBuyPrice: 1.00, stakedAmount: 3000.0, stakingApr: 8.5, walletAddress: '0x71C8360f38bB26C88a1FE4B5eD2040D9e924A22F', walletType: 'generated' },
];

export const INITIAL_LOAN_APPLICATIONS: LoanApplication[] = [];

export const INITIAL_SUBSCRIPTIONS: SubscriptionService[] = [
    {
        id: 'sub_netflix',
        provider: 'Netflix',
        plan: 'Premium Ultra HD 4K (4 Screens)',
        amount: 22.99,
        dueDate: new Date(Date.now() + 86400000 * 5),
        type: SubscriptionServiceType.TV,
        isPaid: false,
        domain: 'netflix.com'
    },
    {
        id: 'sub_spotify',
        provider: 'Spotify',
        plan: 'Family Premium HiFi Lossless',
        amount: 16.99,
        dueDate: new Date(Date.now() + 86400000 * 12),
        type: SubscriptionServiceType.TV,
        isPaid: true,
        domain: 'spotify.com'
    },
    {
        id: 'sub_starlink',
        provider: 'Starlink',
        plan: 'Priority High-Speed Satellite Web 220Mbps',
        amount: 120.00,
        dueDate: new Date(Date.now() + 86400000 * 3),
        type: SubscriptionServiceType.SATELLITE,
        isPaid: false,
        domain: 'starlink.com'
    },
    {
        id: 'sub_apple',
        provider: 'Apple One',
        plan: 'Premier (iCloud+ 2TB, TV+, Music, Arcade)',
        amount: 37.95,
        dueDate: new Date(Date.now() + 86400000 * 18),
        type: SubscriptionServiceType.INTERNET,
        isPaid: true,
        domain: 'apple.com'
    },
    {
        id: 'sub_amazon',
        provider: 'Amazon Prime',
        plan: 'Annual Executive Member & Video',
        amount: 14.99,
        dueDate: new Date(Date.now() + 86400000 * 8),
        type: SubscriptionServiceType.TV,
        isPaid: false,
        domain: 'amazon.com'
    },
    {
        id: 'sub_bloomberg',
        provider: 'Bloomberg Terminal',
        plan: 'Professional Market Intelligence Feed',
        amount: 199.00,
        dueDate: new Date(Date.now() + 86400000 * 22),
        type: SubscriptionServiceType.INTERNET,
        isPaid: false,
        domain: 'bloomberg.com'
    },
    {
        id: 'sub_disney',
        provider: 'Disney+',
        plan: 'Premium Bundle (Disney+, Hulu, ESPN+)',
        amount: 24.99,
        dueDate: new Date(Date.now() + 86400000 * 15),
        type: SubscriptionServiceType.TV,
        isPaid: true,
        domain: 'disneyplus.com'
    }
];

export const INITIAL_APPLE_CARD_DETAILS: AppleCardDetails = {
    lastFour: '8829',
    balance: 0.00,
    creditLimit: 25000,
    availableCredit: 25000,
    spendingLimits: [
        { category: 'Food & Drink', limit: 500 },
        { category: 'Entertainment', limit: 200 }
    ]
};

export const INITIAL_APPLE_CARD_TRANSACTIONS: AppleCardTransaction[] = [];

export const SPENDING_CATEGORIES: SpendingCategory[] = [
    'Electronics', 'Transport', 'Food & Drink', 'Groceries', 'Shopping', 'Entertainment', 'Travel', 'Other'
];

export const INITIAL_WALLET_DETAILS: WalletDetails = {
    balance: 0.00,
    currency: 'USD',
    cardLastFour: '8829'
};

export const INITIAL_WALLET_TRANSACTIONS: WalletTransaction[] = [];

export const INITIAL_CARD_TRANSACTIONS: CardTransaction[] = [];

export const LEADERSHIP_TEAM: LeadershipProfile[] = [
    { name: "Jonathan Sterling", title: "Chief Executive Officer", imageUrl: "https://images.unsplash.com/photo-1560250097-0b93528c311a?q=80&w=1000&auto=format&fit=crop", bio: "Former Goldman Sachs Partner with 25+ years in global finance." },
    { name: "Elena Rossi", title: "Head of Private Wealth", imageUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=1000&auto=format&fit=crop", bio: "Expert in cross-border wealth structuring and sovereign trusts." },
    { name: "Marcus Thorne", title: "Chief Technology Officer", imageUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=1000&auto=format&fit=crop", bio: "Pioneered blockchain settlement layers for Tier-1 banks." },
    { name: "Sarah Jenkins", title: "Head of Concierge", imageUrl: "https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=1000&auto=format&fit=crop", bio: "Delivering bespoke lifestyle management for ultra-high-net-worth clients." }
];

export const CUSTOMER_REVIEWS: CustomerReview[] = [
    { id: 'rev1', author: "James L.", location: "London, UK", rating: 5, comment: "The speed of international wires is unmatched. Truly a borderless experience.", date: new Date('2024-04-10') },
    { id: 'rev2', author: "Maria G.", location: "Madrid, ES", rating: 5, comment: "Exceptional concierge service. They handled my entire relocation finance.", date: new Date('2024-03-22') },
    { id: 'rev3', author: "Chen W.", location: "Singapore", rating: 4, comment: "Secure, private, and efficient. The crypto integration is seamless.", date: new Date('2024-05-05') }
];

export const TOP_RATED_STAFF: StaffProfile[] = [
    { id: 'st1', name: "David Kim", title: "Senior Wealth Advisor", imageUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=1000&auto=format&fit=crop", bio: "Specializes in APAC market growth strategies.", rating: 4.9 },
    { id: 'st2', name: "Emily Chen", title: "Concierge Specialist", imageUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=1000&auto=format&fit=crop", bio: "Expert in luxury travel and logistics.", rating: 5.0 },
    { id: 'st3', name: "Michael Ross", title: "Loan Officer", imageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=1000&auto=format&fit=crop", bio: "Dedicated to complex lending structures.", rating: 4.8 }
];

export const INITIAL_CAUSES: Cause[] = [
    { id: 'c1', title: 'Global Education Fund', shortDescription: 'Building schools in underserved regions.', imageUrl: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?q=80&w=1000&auto=format&fit=crop', details: { description: 'Providing quality education to children worldwide.', impacts: ['Built 50 schools', 'Educated 10,000 children'] } },
    { id: 'c2', title: 'Clean Water Initiative', shortDescription: 'Sustainable water solutions for communities.', imageUrl: 'https://images.unsplash.com/photo-1538300342682-cf57afb97285?q=80&w=1000&auto=format&fit=crop', details: { description: 'Ensuring access to clean and safe drinking water.', impacts: ['Installed 200 wells', 'Served 50,000 people'] } },
    { id: 'c3', title: 'Reforestation Project', shortDescription: 'Planting trees to combat climate change.', imageUrl: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?q=80&w=1000&auto=format&fit=crop', details: { description: 'Restoring forests and biodiversity.', impacts: ['Planted 1 million trees', 'Restored 500 acres'] } }
];

export const INITIAL_SHIPMENT: Shipment = {
    trackingId: 'TRK-8821-9923',
    currentStatus: ShipmentStatus.IN_TRANSIT,
    statusHealth: 'on-time',
    serviceType: 'Secure Armored Transport',
    weight: '12.5 kg',
    estimatedTime: '14:30',
    estimatedDate: 'Oct 24, 2024',
    deliveryWindow: '13:00 - 16:00',
    dimensions: '40x30x20 cm',
    signatureRequired: true,
    insuranceValue: '$250,000.00',
    sealNumber: 'SL-99281-X',
    events: [
        { status: 'Departed Hub', location: 'Zurich Secure Facility', timestamp: 'Oct 23, 09:15', type: 'warehouse' },
        { status: 'Customs Clearance', location: 'JFK Intl Airport', timestamp: 'Oct 23, 18:45', type: 'flight' },
        { status: 'In Transit', location: 'New York Metro Area', timestamp: 'Oct 24, 08:30', type: 'truck' }
    ],
    recipient: 'Jonathan Sterling',
    recipientPhoto: USER_PROFILE.profilePictureUrl,
    recipientAddress: { street: '123 Finance St', city: 'New York, NY', zip: '10001' },
    deliveryInstructions: 'Direct hand-off to principal only. Biometric ID required upon receipt.',
    handlingProtocols: ['Temperature Controlled', 'GPS Monitored', 'Armed Escort'],
    certifiedBy: 'Global Logistics Authority',
    blockchainHash: '0x8f2a...991c'
};

export const INITIAL_ATM_CARD_SHIPMENTS: ATMCardShipment[] = [
    {
        id: 'atm_ship_1',
        cardId: 'card_1',
        cardNickname: 'Obsidian Black Titanium ATM Card',
        cardType: 'Visa Infinite',
        cardLast4: '8829',
        cardColor: 'obsidian',
        cardholderName: USER_PROFILE.name,
        trackingNumber: 'TRK-ATM-8829-US',
        carrier: 'FedEx Priority Secure Armor',
        carrierTrackingUrl: 'https://fedex.com/tracking?id=TRK-ATM-8829-US',
        currentStage: 'in_transit',
        statusHealth: 'on-time',
        estimatedDeliveryDate: 'Today',
        estimatedDeliveryTime: '14:30 EST',
        originFacility: 'Zurich High-Security Vault Fabrication Hub, Switzerland',
        destinationAddress: {
            recipientName: USER_PROFILE.name,
            street: '123 Finance St, Penthouse Suite 42',
            city: 'New York',
            state: 'NY',
            zip: '10001',
            country: 'United States'
        },
        securitySealNumber: 'SEAL-OB-9921-X',
        signatureRequired: true,
        cardActivated: false,
        events: [
            {
                id: 'evt_1',
                stage: 'processing',
                title: 'Laser Milling & EMV Cryptographic Key Injection',
                description: 'Grade 5 aerospace titanium substrate milled, laser-etched with signature crest, and encoded with biometric EMV chip.',
                location: 'Zurich Vault Fabrication Facility',
                timestamp: 'Oct 23, 04:15 AM',
                type: 'embossing',
                isCompleted: true
            },
            {
                id: 'evt_2',
                stage: 'shipped',
                title: 'Secured Courier Custody Transfer',
                description: 'Placed inside tamper-evident cryptographic Faraday box. Handed off to Diplomatic Secure Logistics flight crew.',
                location: 'Zurich Airport (ZRH) Armored Node',
                timestamp: 'Oct 23, 11:30 AM',
                type: 'flight',
                isCompleted: true
            },
            {
                id: 'evt_3',
                stage: 'in_transit',
                title: 'In Transit — Armored Rail / JFK Air Ingress',
                description: 'Customs clearance processed. Air freight landing confirmed. Inbound to New York Metro distribution vault.',
                location: 'JFK Intl Airport High-Security Freight Terminal',
                timestamp: 'Today, 08:45 AM',
                type: 'truck',
                isCompleted: true,
                isCurrent: true
            },
            {
                id: 'evt_4',
                stage: 'out_for_delivery',
                title: 'Out for Priority Armored Delivery',
                description: 'Dispatched with authorized courier and biometric signature scanner.',
                location: 'Manhattan Financial District Hub',
                timestamp: 'Pending Final Courier Scan',
                type: 'courier',
                isCompleted: false
            },
            {
                id: 'evt_5',
                stage: 'delivered',
                title: 'Delivery Verification & Instant Activation',
                description: 'Package delivered to recipient. Instant PIN setup and contactless NFC activation unlocked.',
                location: '123 Finance St, New York, NY',
                timestamp: 'Estimated 14:30 EST',
                type: 'delivered',
                isCompleted: false
            }
        ],
        telemetry: {
            speedMph: 48,
            tempC: 21.4,
            gpsCoordinates: '40.7128° N, 74.0060° W',
            tamperDetected: false,
            transitMethod: 'Armored Vault Transport Vehicle #408'
        },
        courierName: 'Marcus Vance (ID: SEC-881)',
        courierPhone: '+1 (800) 555-0199',
        specialInstructions: 'Direct hand-off to principal only. Biometric authorization required upon physical handover.'
    },
    {
        id: 'atm_ship_2',
        cardId: 'card_gold_1',
        cardNickname: '24K Sovereign Pure Gold Debit Card',
        cardType: 'Mastercard World Elite',
        cardLast4: '4011',
        cardColor: 'gold',
        cardholderName: USER_PROFILE.name,
        trackingNumber: 'TRK-ATM-4011-CH',
        carrier: 'Brink’s Sovereign Global Air Express',
        carrierTrackingUrl: 'https://brinks.com/track/TRK-ATM-4011-CH',
        currentStage: 'shipped',
        statusHealth: 'early',
        estimatedDeliveryDate: 'Tomorrow',
        estimatedDeliveryTime: '11:00 EST',
        originFacility: 'Geneva Bullion & Precious Metals Mint, Switzerland',
        destinationAddress: {
            recipientName: USER_PROFILE.name,
            street: '123 Finance St, Penthouse Suite 42',
            city: 'New York',
            state: 'NY',
            zip: '10001',
            country: 'United States'
        },
        securitySealNumber: 'SEAL-GLD-8840-A',
        signatureRequired: true,
        cardActivated: false,
        events: [
            {
                id: 'evt_2_1',
                stage: 'processing',
                title: '24-Karat Gold Inscription & Diamond Dust Edge',
                description: 'Precious metal core inspected, minted with sovereign emblem, and high-frequency antenna calibrated.',
                location: 'Geneva Precious Mint Workshop',
                timestamp: 'Oct 23, 09:20 AM',
                type: 'embossing',
                isCompleted: true
            },
            {
                id: 'evt_2_2',
                stage: 'shipped',
                title: 'Sealed & Dispatched on Flight LX-16',
                description: 'Transferred into dual-key secure custody container. Air dispatch manifest verified.',
                location: 'Geneva Airport (GVA) Diplomatic Cargo',
                timestamp: 'Today, 06:10 AM',
                type: 'flight',
                isCompleted: true,
                isCurrent: true
            },
            {
                id: 'evt_2_3',
                stage: 'in_transit',
                title: 'Transatlantic Flight Routing',
                description: 'Air cargo in flight across North Atlantic route with live satellite telemetry ping.',
                location: 'Airspace Flight Corridor A-44',
                timestamp: 'Estimated 18:00 EST',
                type: 'flight',
                isCompleted: false
            },
            {
                id: 'evt_2_4',
                stage: 'out_for_delivery',
                title: 'Dedicated Armored Escort Dispatch',
                description: 'Courier dispatch to residential address with private lockbox handover.',
                location: 'Regional Hub Manhattan',
                timestamp: 'Estimated Tomorrow 09:30 EST',
                type: 'courier',
                isCompleted: false
            },
            {
                id: 'evt_2_5',
                stage: 'delivered',
                title: 'Client Reception Confirmed',
                description: 'Delivered and ready for contactless usage & global ATM cash withdrawal.',
                location: '123 Finance St, New York, NY',
                timestamp: 'Estimated Tomorrow 11:00 EST',
                type: 'delivered',
                isCompleted: false
            }
        ],
        telemetry: {
            speedMph: 560,
            tempC: 19.8,
            gpsCoordinates: '48.8566° N, 2.3522° E',
            tamperDetected: false,
            transitMethod: 'Boeing 777-300ER Diplomatic Cargo Flight LX-16'
        },
        courierName: 'Sovereign Brink’s Escort Team Alpha',
        courierPhone: '+1 (800) 555-0812',
        specialInstructions: 'Secure armored box with dual signature verification.'
    },
    {
        id: 'atm_ship_3',
        cardId: 'card_plat_1',
        cardNickname: 'Apex Platinum World Elite ATM Card',
        cardType: 'Sovereign Metal',
        cardLast4: '9942',
        cardColor: 'platinum',
        cardholderName: USER_PROFILE.name,
        trackingNumber: 'TRK-ATM-9942-UK',
        carrier: 'DHL Express Diplomatic Vault',
        currentStage: 'processing',
        statusHealth: 'on-time',
        estimatedDeliveryDate: 'In 3 Days',
        estimatedDeliveryTime: '16:00 EST',
        originFacility: 'London High-Precision Security Works, United Kingdom',
        destinationAddress: {
            recipientName: USER_PROFILE.name,
            street: '123 Finance St, Penthouse Suite 42',
            city: 'New York',
            state: 'NY',
            zip: '10001',
            country: 'United States'
        },
        securitySealNumber: 'SEAL-PLT-3391-B',
        signatureRequired: true,
        cardActivated: false,
        events: [
            {
                id: 'evt_3_1',
                stage: 'processing',
                title: 'Precision Micro-Etching & Cryptographic Setup',
                description: 'High-density platinum alloy being etched with customer credentials and NFC payment loop.',
                location: 'London High-Precision Security Works',
                timestamp: 'Today, 07:30 AM',
                type: 'embossing',
                isCompleted: true,
                isCurrent: true
            },
            {
                id: 'evt_3_2',
                stage: 'shipped',
                title: 'Courier Booking & Air Manifest Preparation',
                description: 'Export customs documentation and armored courier dispatch ticket registered.',
                location: 'London Heathrow Logistics Gateway',
                timestamp: 'Scheduled Today 17:00 GMT',
                type: 'warehouse',
                isCompleted: false
            },
            {
                id: 'evt_3_3',
                stage: 'in_transit',
                title: 'International Air Transit',
                description: 'Direct courier flight to destination continent with security escort.',
                location: 'London (LHR) to New York (JFK)',
                timestamp: 'Scheduled Tomorrow',
                type: 'flight',
                isCompleted: false
            },
            {
                id: 'evt_3_4',
                stage: 'out_for_delivery',
                title: 'Priority Courier Route',
                description: 'Dispatched for local hand-off.',
                location: 'Local Destination Depot',
                timestamp: 'Scheduled In 2 Days',
                type: 'courier',
                isCompleted: false
            },
            {
                id: 'evt_3_5',
                stage: 'delivered',
                title: 'Handover & Instant Activation',
                description: 'Physical card handover and immediate mobile wallet synchronization.',
                location: '123 Finance St, New York, NY',
                timestamp: 'Scheduled In 3 Days',
                type: 'delivered',
                isCompleted: false
            }
        ],
        telemetry: {
            speedMph: 0,
            tempC: 22.0,
            gpsCoordinates: '51.5074° N, 0.1278° W',
            tamperDetected: false,
            transitMethod: 'Cleanroom Production Bay 3'
        },
        courierName: 'DHL Diplomatic Courier Unit',
        courierPhone: '+44 20 7946 0991',
        specialInstructions: 'Tamper-evident seal verification code required.'
    },
    {
        id: 'atm_ship_4',
        cardId: 'card_emerald_1',
        cardNickname: 'Emerald Private Client ATM Debit Card',
        cardType: 'UnionPay Diamond',
        cardLast4: '1205',
        cardColor: 'emerald',
        cardholderName: USER_PROFILE.name,
        trackingNumber: 'TRK-ATM-1205-SG',
        carrier: 'Singapore Post Diplomatic Air Priority',
        currentStage: 'delivered',
        statusHealth: 'on-time',
        estimatedDeliveryDate: 'Yesterday',
        estimatedDeliveryTime: 'Delivered at 16:15 EST',
        originFacility: 'Singapore Marina Bay Financial Hub, Singapore',
        destinationAddress: {
            recipientName: USER_PROFILE.name,
            street: '123 Finance St, Penthouse Suite 42',
            city: 'New York',
            state: 'NY',
            zip: '10001',
            country: 'United States'
        },
        securitySealNumber: 'SEAL-EMD-7721-C',
        signatureRequired: true,
        cardActivated: true,
        events: [
            {
                id: 'evt_4_1',
                stage: 'processing',
                title: 'Embossing & Diamond Ceramic Finishing',
                description: 'Finished with emerald-tinted ceramic composite and dual-currency chip.',
                location: 'Singapore Secure Hub',
                timestamp: 'Oct 20, 08:00 AM',
                type: 'embossing',
                isCompleted: true
            },
            {
                id: 'evt_4_2',
                stage: 'shipped',
                title: 'Singapore Changi Diplomatic Escort',
                description: 'Loaded onto Singapore Airlines direct flight to New York.',
                location: 'Changi Airport (SIN)',
                timestamp: 'Oct 21, 14:00 SGT',
                type: 'flight',
                isCompleted: true
            },
            {
                id: 'evt_4_3',
                stage: 'in_transit',
                title: 'In Transit — New York Customs Cleared',
                description: 'Security inspection passed with zero exceptions.',
                location: 'New York JFK Hub',
                timestamp: 'Oct 22, 09:30 EST',
                type: 'truck',
                isCompleted: true
            },
            {
                id: 'evt_4_4',
                stage: 'out_for_delivery',
                title: 'Courier Out for Delivery',
                description: 'Courier reached target address.',
                location: 'New York, NY',
                timestamp: 'Oct 23, 14:00 EST',
                type: 'courier',
                isCompleted: true
            },
            {
                id: 'evt_4_5',
                stage: 'delivered',
                title: 'Secure Handover & Verified Delivery',
                description: 'Biometric signature authenticated. Card successfully activated by cardholder.',
                location: '123 Finance St, New York, NY',
                timestamp: 'Oct 23, 16:15 EST',
                type: 'delivered',
                isCompleted: true,
                isCurrent: true
            }
        ],
        telemetry: {
            speedMph: 0,
            tempC: 21.0,
            gpsCoordinates: '40.7128° N, 74.0060° W',
            tamperDetected: false,
            transitMethod: 'Completed & Secured in Estate Safe'
        },
        courierName: 'Arthur Pendelton',
        courierPhone: '+1 (800) 555-0144',
        specialInstructions: 'Delivered to verified cardholder.'
    }
];

export const TRANSFER_PURPOSES = [
  'Family Support',
  'Property Purchase',
  'Investment',
  'Gift',
  'Bill Payment',
  'Education',
  'Travel Expenses',
  'Charity',
  'Business Services',
  'Other'
];

export const TASK_CATEGORIES: TaskCategory[] = [TaskCategory.Financial, TaskCategory.Personal, TaskCategory.Work, TaskCategory.Other];

export const CRYPTO_CURRENCIES: Currency[] = [
    { code: 'BTC', name: 'Bitcoin', symbol: '₿', countryCode: 'BTC' },
    { code: 'ETH', name: 'Ethereum', symbol: 'Ξ', countryCode: 'ETH' },
    { code: 'SOL', name: 'Solana', symbol: '◎', countryCode: 'SOL' },
    { code: 'ADA', name: 'Cardano', symbol: '₳', countryCode: 'ADA' },
    { code: 'DOT', name: 'Polkadot', symbol: '●', countryCode: 'DOT' },
    { code: 'USDC', name: 'USD Coin', symbol: '$', countryCode: 'USDC' },
    { code: 'USDT', name: 'Tether', symbol: '₮', countryCode: 'USDT' },
];

// Cache-busted currency list export
export const CURRENCIES_LIST: Currency[] = Array.from(new Map([
    ...ALL_COUNTRIES.map(c => ({
        code: c.currency,
        name: c.name, 
        symbol: c.symbol,
        countryCode: c.code
    })),
    ...CRYPTO_CURRENCIES
].map(c => [c.code, c] as [string, Currency])).values());

export const EXTENDED_LANGUAGES = [
    { code: 'en', name: 'English', nativeName: 'English', countryCode: 'US' },
    { code: 'es', name: 'Spanish', nativeName: 'Español', countryCode: 'ES' },
    { code: 'fr', name: 'French', nativeName: 'Français', countryCode: 'FR' },
    { code: 'de', name: 'German', nativeName: 'Deutsch', countryCode: 'DE' },
    { code: 'it', name: 'Italian', nativeName: 'Italiano', countryCode: 'IT' },
    { code: 'pt', name: 'Portuguese', nativeName: 'Português', countryCode: 'PT' },
    { code: 'zh-CN', name: 'Chinese (Simplified)', nativeName: '中文 (简体)', countryCode: 'CN' },
    { code: 'zh-TW', name: 'Chinese (Traditional)', nativeName: '中文 (繁體)', countryCode: 'TW' },
    { code: 'ja', name: 'Japanese', nativeName: '日本語', countryCode: 'JP' },
    { code: 'ru', name: 'Russian', nativeName: 'Русский', countryCode: 'RU' },
    { code: 'ar', name: 'Arabic', nativeName: 'العربية', countryCode: 'SA' },
    { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', countryCode: 'IN' },
    { code: 'ko', name: 'Korean', nativeName: '한국어', countryCode: 'KR' },
    { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', countryCode: 'VN' },
    { code: 'th', name: 'Thai', nativeName: 'ไทย', countryCode: 'TH' },
    { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', countryCode: 'TR' },
    { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', countryCode: 'NL' },
    { code: 'sv', name: 'Swedish', nativeName: 'Svenska', countryCode: 'SE' },
    { code: 'pl', name: 'Polish', nativeName: 'Polski', countryCode: 'PL' },
    { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', countryCode: 'ID' },
    { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu', countryCode: 'MY' },
    { code: 'fil', name: 'Filipino', nativeName: 'Filipino', countryCode: 'PH' },
    { code: 'he', name: 'Hebrew', nativeName: 'עברית', countryCode: 'IL' },
    { code: 'fa', name: 'Persian', nativeName: 'فارسی', countryCode: 'IR' },
    { code: 'ur', name: 'Urdu', nativeName: 'اردو', countryCode: 'PK' },
    { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', countryCode: 'BD' },
    { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', countryCode: 'UA' },
    { code: 'cs', name: 'Czech', nativeName: 'Čeština', countryCode: 'CZ' },
    { code: 'el', name: 'Greek', nativeName: 'Ελληνικά', countryCode: 'GR' },
    { code: 'ro', name: 'Romanian', nativeName: 'Română', countryCode: 'RO' },
    { code: 'da', name: 'Danish', nativeName: 'Dansk', countryCode: 'DK' },
    { code: 'fi', name: 'Finnish', nativeName: 'Suomi', countryCode: 'FI' },
    { code: 'no', name: 'Norwegian', nativeName: 'Norsk', countryCode: 'NO' },
    { code: 'hu', name: 'Hungarian', nativeName: 'Magyar', countryCode: 'HU' },
    { code: 'sk', name: 'Slovak', nativeName: 'Slovenčina', countryCode: 'SK' },
    { code: 'bg', name: 'Bulgarian', nativeName: 'Български', countryCode: 'BG' },
    { code: 'hr', name: 'Croatian', nativeName: 'Hrvatski', countryCode: 'HR' },
    { code: 'sr', name: 'Serbian', nativeName: 'Српски', countryCode: 'RS' },
    { code: 'sl', name: 'Slovenian', nativeName: 'Slovenščина', countryCode: 'SI' },
    { code: 'et', name: 'Estonian', nativeName: 'Eesti', countryCode: 'EE' },
    { code: 'lv', name: 'Latvian', nativeName: 'Latviešu', countryCode: 'LV' },
    { code: 'lt', name: 'Lithuanian', nativeName: 'Lietuvių', countryCode: 'LT' },
    { code: 'sq', name: 'Albanian', nativeName: 'Shqip', countryCode: 'AL' },
    { code: 'mk', name: 'Macedonian', nativeName: 'Македонски', countryCode: 'MK' },
    { code: 'ka', name: 'Georgian', nativeName: 'ქართული', countryCode: 'GE' },
    { code: 'hy', name: 'Armenian', nativeName: 'Հայերեն', countryCode: 'AM' },
    { code: 'az', name: 'Azerbaijani', nativeName: 'Azərbaycan', countryCode: 'AZ' },
    { code: 'kk', name: 'Kazakh', nativeName: 'Қазақ', countryCode: 'KZ' },
    { code: 'uz', name: 'Uzbek', nativeName: 'Oʻzbek', countryCode: 'UZ' },
    { code: 'cy', name: 'Welsh', nativeName: 'Cymraeg', countryCode: 'GB' },
    { code: 'ga', name: 'Irish', nativeName: 'Gaeilge', countryCode: 'IE' },
    { code: 'mt', name: 'Maltese', nativeName: 'Malti', countryCode: 'MT' },
    { code: 'is', name: 'Icelandic', nativeName: 'Íslenska', countryCode: 'IS' },
    { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', countryCode: 'KE' },
    { code: 'am', name: 'Amharic', nativeName: 'አማርኛ', countryCode: 'ET' },
    { code: 'yo', name: 'Yoruba', nativeName: 'Yorùbá', countryCode: 'NG' },
    { code: 'ig', name: 'Igbo', nativeName: 'Igbo', countryCode: 'NG' },
    { code: 'zu', name: 'Zulu', nativeName: 'isiZulu', countryCode: 'ZA' },
    { code: 'xh', name: 'Xhosa', nativeName: 'isiXhosa', countryCode: 'ZA' },
    { code: 'af', name: 'Afrikaans', nativeName: 'Afrikaans', countryCode: 'ZA' },
    { code: 'mg', name: 'Malagasy', nativeName: 'Malagasy', countryCode: 'MG' },
    { code: 'sn', name: 'Shona', nativeName: 'chiShona', countryCode: 'ZW' },
    { code: 'ha', name: 'Hausa', nativeName: 'Hausa', countryCode: 'NG' },
    { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', countryCode: 'IN' },
    { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', countryCode: 'IN' },
    { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', countryCode: 'IN' },
    { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', countryCode: 'IN' },
    { code: 'mr', name: 'Marathi', nativeName: 'मराठी', countryCode: 'IN' },
    { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', countryCode: 'IN' },
    { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', countryCode: 'IN' },
    { code: 'si', name: 'Sinhala', nativeName: 'සිංහල', countryCode: 'LK' },
    { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', countryCode: 'NP' },
    { code: 'my', name: 'Burmese', nativeName: 'မြန်မာ', countryCode: 'MM' },
    { code: 'km', name: 'Khmer', nativeName: 'ខ្មែរ', countryCode: 'KH' },
    { code: 'lo', name: 'Lao', nativeName: 'ລາວ', countryCode: 'LA' },
    { code: 'mn', name: 'Mongolian', nativeName: 'Монгол', countryCode: 'MN' },
    { code: 'sd', name: 'Sindhi', nativeName: 'سنڌي', countryCode: 'PK' },
    { code: 'ps', name: 'Pashto', nativeName: 'پښتو', countryCode: 'AF' },
    { code: 'ku', name: 'Kurdish', nativeName: 'Kurdî', countryCode: 'IQ' },
    { code: 'so', name: 'Somali', nativeName: 'Soomaali', countryCode: 'SO' },
    { code: 'rw', name: 'Kinyarwanda', nativeName: 'Kinyarwanda', countryCode: 'RW' },
    { code: 'ny', name: 'Chichewa', nativeName: 'Chichewa', countryCode: 'MW' },
    { code: 'st', name: 'Sesotho', nativeName: 'Sesotho', countryCode: 'LS' },
    { code: 'uz', name: 'Uzbek', nativeName: 'Oʻzbek', countryCode: 'UZ' },
    { code: 'tk', name: 'Turkmen', nativeName: 'Türkmen', countryCode: 'TM' },
    { code: 'ky', name: 'Kyrgyz', nativeName: 'Кыргыз', countryCode: 'KG' },
    { code: 'tg', name: 'Tajik', nativeName: 'Тоҷикӣ', countryCode: 'TJ' },
    { code: 'ug', name: 'Uyghur', nativeName: 'ئۇيغۇرچە', countryCode: 'CN' }
];

export const AIRPORTS: Airport[] = [
    { code: 'JFK', name: 'John F. Kennedy', city: 'New York', country: 'US', lat: 40.6413, lng: -73.7781 },
    { code: 'LHR', name: 'Heathrow', city: 'London', country: 'GB', lat: 51.4700, lng: -0.4543 },
    { code: 'CDG', name: 'Charles de Gaulle', city: 'Paris', country: 'FR', lat: 49.0097, lng: 2.5479 },
    { code: 'DXB', name: 'Dubai International', city: 'Dubai', country: 'AE', lat: 25.2532, lng: 55.3657 },
    { code: 'SIN', name: 'Changi', city: 'Singapore', country: 'SG', lat: 1.3644, lng: 103.9915 },
    { code: 'HND', name: 'Haneda', city: 'Tokyo', country: 'JP', lat: 35.5494, lng: 139.7798 },
    { code: 'SYD', name: 'Kingsford Smith', city: 'Sydney', country: 'AU', lat: -33.9399, lng: 151.1753 },
    { code: 'FRA', name: 'Frankfurt', city: 'Frankfurt', country: 'DE', lat: 50.0379, lng: 8.5622 },
    { code: 'LAX', name: 'Los Angeles Intl', city: 'Los Angeles', country: 'US', lat: 33.9416, lng: -118.4085 },
    { code: 'YYZ', name: 'Pearson', city: 'Toronto', country: 'CA', lat: 43.6777, lng: -79.6248 },
];

export const FAQS: FaqItem[] = [
    { question: "How do I reset my password?", answer: "You can reset your password by going to the Settings page and selecting 'Change Password'. You'll need to verify your identity via email or SMS." },
    { question: "What are the fees for international transfers?", answer: "International wire transfers incur a flat fee of $45. Currency conversion fees may apply depending on the destination currency." },
    { question: "Is my account FDIC insured?", answer: "Yes, all deposit accounts at First Pacific Bank are FDIC insured up to $250,000 per depositor, per ownership category." },
    { question: "How do I report a lost card?", answer: "Go to the 'Cards' tab, select the card, and toggle 'Lock Card'. Then contact support immediately to request a replacement." },
    { question: "Can I use my card abroad?", answer: "Yes, ensure 'International Transactions' is enabled in your Card Controls settings before you travel." },
];

export const ATM_LOCATIONS: AtmLocation[] = [
    { id: 'atm1', name: 'Downtown Branch', address: '123 Main St', city: 'New York', state: 'NY', zip: '10001', network: 'Premium Reserved Bank', lat: 40.7128, lng: -74.0060 },
    { id: 'atm2', name: 'Airport Terminal 4', address: 'JFK Intl Airport', city: 'Queens', state: 'NY', zip: '11430', network: 'Allpoint', lat: 40.6413, lng: -73.7781 },
    { id: 'atm3', name: 'Midtown Center', address: '45 Rockefeller Plaza', city: 'New York', state: 'NY', zip: '10111', network: 'Visa Plus', lat: 40.7587, lng: -73.9787 },
    { id: 'atm4', name: 'Financial District', address: '88 Wall St', city: 'New York', state: 'NY', zip: '10005', network: 'Cirrus', lat: 40.7056, lng: -74.0083 },
    { id: 'atm5', name: 'Brooklyn Heights', address: '200 Cadman Plaza W', city: 'Brooklyn', state: 'NY', zip: '11201', network: 'Allpoint', lat: 40.6946, lng: -73.9903 },
];

export const LEGAL_CONTENT: Record<string, { title: string, content: string }> = {
    terms: {
        title: "Terms of Service",
        content: `<h3>1. Introduction</h3><p>Welcome to First Pacific Bank. By accessing our services, you agree to these terms.</p><h3>2. Account Usage</h3><p>You agree to use your account for lawful purposes only.</p><h3>3. Privacy</h3><p>Your data is protected according to our Privacy Policy.</p>`
    },
    privacy: {
        title: "Privacy Policy",
        content: `<h3>1. Data Collection</h3><p>We collect information to provide better services.</p><h3>2. Data Usage</h3><p>We do not sell your personal data.</p><h3>3. Security</h3><p>We use bank-grade encryption.</p>`
    },
    licenses: {
        title: "Licenses & Disclosures",
        content: `<h3>1. FDIC Insurance</h3><p>Member FDIC.</p><h3>2. Equal Housing Lender</h3><p>We do business in accordance with Federal Fair Lending Laws.</p>`
    }
};

export const generateRealisticTradeHistory = (currentPrice: number): Trade[] => {
    return Array.from({ length: 15 }).map((_, i) => ({
        id: `trade_${Date.now()}_${i}`,
        price: currentPrice * (1 + (Math.random() * 0.005 - 0.0025)),
        size: Math.random() * 2 + 0.1,
        time: new Date(Date.now() - i * 10000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        type: Math.random() > 0.5 ? 'buy' : 'sell'
    }));
};

export { MASTER_WALLPAPERS as WALLPAPER_BACKGROUNDS } from './bankingImageAssets';
