import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  CreditCard,
  ShoppingBag,
  FileText,
  Printer,
  Headphones,
  PhoneCall,
  Gift,
  Award,
  Dice5,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Zap,
  MapPin,
  ExternalLink,
  ShieldCheck,
  Send,
  Star,
  RefreshCw,
  Clock,
  Sparkles,
  Globe,
  Phone,
  MessageSquare,
  Lock,
  Unlock,
  Building2,
  DollarSign,
  TrendingUp,
  Receipt,
  Download,
  Share2,
  Calendar,
  UserCheck,
  CheckCircle
} from "lucide-react";
import { BrandLogo, getBankIcon } from "./Icons";
import { Account, UserProfile, TransactionStatus } from "../types";

export interface CorrespondentBankDetails {
  id: string;
  letter: string;
  name: string;
  division: string;
  abaRouting: string;
  swiftBic: string;
  railFeature: string;
  city: string;
  domain: string;
  headquartersAddress: string;
  officialPhone: string;
  conciergePhone: string;
  conciergeEmail: string;
  privateBanker: {
    name: string;
    title: string;
    phone: string;
    email: string;
    awards: string[];
  };
  executiveSignatory: {
    name: string;
    title: string;
    division: string;
  };
  cardPresets: {
    debit: {
      name: string;
      network: "VISA" | "Mastercard";
      skin: string;
      tierLabel: string;
      perks: string[];
    };
    credit: {
      name: string;
      network: "VISA" | "Mastercard" | "Amex";
      skin: string;
      limit: number;
      tierLabel: string;
      perks: string[];
    };
    platinum: {
      name: string;
      network: "VISA" | "Mastercard" | "Amex";
      skin: string;
      facilityLimit: number;
      tierLabel: string;
      perks: string[];
    };
  };
  holidayGift: {
    title: string;
    cashBonus: number;
    luxuryGiftName: string;
    luxuryGiftDesc: string;
    pointsMultiplier: string;
  };
  staffRoster: {
    id: string;
    name: string;
    role: string;
    department: string;
    rating: number;
    reviewsCount: number;
    accolade: string;
    badge: string;
  }[];
  bettingCorridor: {
    partnerName: string;
    partnerDomain: string;
    clearingSpeed: string;
    licensing: string;
  };
}

export const US_CORRESPONDENT_BANKS: CorrespondentBankDetails[] = [
  {
    id: "bofa",
    letter: "B",
    name: "Bank of America",
    division: "Private Bank · US Trust",
    abaRouting: "026009593",
    swiftBic: "BOFAUS3NXXX",
    railFeature: "Fedwire Same-Day & RTP Instant",
    city: "Charlotte · New York",
    domain: "bankofamerica.com",
    headquartersAddress: "100 North Tryon St, Charlotte, NC 28255 · One Bryant Park, NY",
    officialPhone: "1-800-432-1000",
    conciergePhone: "1-800-878-7878",
    conciergeEmail: "concierge@privatebank.bankofamerica.com",
    privateBanker: {
      name: "Katherine Vance",
      title: "Managing Director, Senior Private Wealth Advisor",
      phone: "+1 (800) 878-7878 ext. 401",
      email: "katherine.vance@privatebank.bankofamerica.com",
      awards: ["Barron's Top 100 Advisor", "Chairman's Council 2026", "20-Year Trust Veteran"],
    },
    executiveSignatory: {
      name: "Katy Knox",
      title: "President, Bank of America Private Bank",
      division: "Executive Committee · Global Wealth",
    },
    cardPresets: {
      debit: {
        name: "Preferred Rewards Diamond Debit",
        network: "VISA",
        skin: "obsidian-carbon",
        tierLabel: "DIAMOND PREFERRED DEBIT",
        perks: ["No International ATM Surcharges", "$50k Daily Purchase Limit", "Concierge Assist"],
      },
      credit: {
        name: "Premium Rewards Elite Metal Card",
        network: "VISA",
        skin: "gold-mirror",
        limit: 200000,
        tierLabel: "PREMIUM REWARDS ELITE",
        perks: ["$200,000 Verified Credit Line", "Priority Pass Worldwide", "3.5x Points Multiplier"],
      },
      platinum: {
        name: "U.S. Trust Ultra Sovereign Line",
        network: "VISA",
        skin: "platinum-damascus",
        facilityLimit: 1500000,
        tierLabel: "U.S. TRUST SOVEREIGN FACILITY",
        perks: ["$1.5M Overnight Liquidity", "FedNow Direct Interbank Clearing", "Securities Margin"],
      },
    },
    holidayGift: {
      title: "Annual Client Holiday Present & Executive Bonus",
      cashBonus: 500,
      luxuryGiftName: "Fortnum & Mason Sovereign Holiday Hamper & Cristal Reserve",
      luxuryGiftDesc: "Complimentary private client holiday gift package dispatched to your verified residence.",
      pointsMultiplier: "5x Reward Acceleration on Holiday Spend",
    },
    staffRoster: [
      {
        id: "bofa_1",
        name: "Katherine Vance",
        role: "Managing Director, Senior Private Wealth Advisor",
        department: "U.S. Trust Private Banking",
        rating: 5,
        reviewsCount: 142,
        accolade: "Top Wealth Advisor of the Quarter",
        badge: "PRESIDENT'S CLUB",
      },
      {
        id: "bofa_2",
        name: "David Sterling",
        role: "Lead Fedwire & Liquidity Officer",
        department: "Global Treasury Operations",
        rating: 4.9,
        reviewsCount: 98,
        accolade: "RTP & Fedwire Zero-Delay Award",
        badge: "TREASURY LEAD",
      },
      {
        id: "bofa_3",
        name: "Sarah Jenkins",
        role: "Senior BSA/AML Compliance Officer",
        department: "Institutional Risk & Compliance",
        rating: 5,
        reviewsCount: 77,
        accolade: "Zero Regulatory Exceptions 2026",
        badge: "COMPLIANCE",
      },
    ],
    bettingCorridor: {
      partnerName: "DraftKings VIP Sportsbook Liquidity",
      partnerDomain: "draftkings.com",
      clearingSpeed: "Sub-Second Direct ACH Clearing",
      licensing: "Licensed US Gaming & Sports Corridor",
    },
  },
  {
    id: "citi",
    letter: "C",
    name: "Citibank, N.A.",
    division: "Citi Private Bank",
    abaRouting: "021000089",
    swiftBic: "CITIUS33XXX",
    railFeature: "Global Multi-Currency Clearing",
    city: "New York · Tribeca",
    domain: "citi.com",
    headquartersAddress: "388 Greenwich St, New York, NY 10013",
    officialPhone: "1-800-374-9700",
    conciergePhone: "1-800-285-3000",
    conciergeEmail: "concierge@citiprivatebank.com",
    privateBanker: {
      name: "Alexander Wright",
      title: "Director, Global Family Office Group",
      phone: "+1 (800) 285-3000 ext. 102",
      email: "alexander.wright@citiprivatebank.com",
      awards: ["Global Private Banker Award", "Family Office Leader 2026", "FX Master"],
    },
    executiveSignatory: {
      name: "Ida Liu",
      title: "Global Head of Citi Private Bank",
      division: "Citigroup Wealth Management",
    },
    cardPresets: {
      debit: {
        name: "Citi Private Bank World Elite Debit",
        network: "Mastercard",
        skin: "obsidian-carbon",
        tierLabel: "WORLD ELITE DEBIT",
        perks: ["Zero FX Margins in 45 Currencies", "Overnight Courier Replacement", "Airport VIP Fast-Track"],
      },
      credit: {
        name: "Citi Strata Elite World Elite Metal",
        network: "Mastercard",
        skin: "gold-mirror",
        limit: 175000,
        tierLabel: "STRATA ELITE METAL",
        perks: ["$175,000 Credit Facility", "10x ThankYou Points on Hotels & Flights", "Four Seasons VIP"],
      },
      platinum: {
        name: "Citigroup Institutional Multi-Currency Reserve",
        network: "Mastercard",
        skin: "emerald-sovereign",
        facilityLimit: 1250000,
        tierLabel: "CITIGROUP REPO RESERVE",
        perks: ["$1.25M Multi-Currency Facility", "Continuous Linked Settlement (CLS)", "Global Custody"],
      },
    },
    holidayGift: {
      title: "Citigroup Annual Sovereign Client Present",
      cashBonus: 500,
      luxuryGiftName: "Baccarat Crystal Champagne Flutes & Caviar Presentation",
      luxuryGiftDesc: "Presented with the warm compliments of the Citi Private Bank Global Executive Board.",
      pointsMultiplier: "10x Citi ThankYou Points on Holiday Travel",
    },
    staffRoster: [
      {
        id: "citi_1",
        name: "Alexander Wright",
        role: "Director, Global Family Office Group",
        department: "Family Office & Sovereign Wealth",
        rating: 5,
        reviewsCount: 165,
        accolade: "Private Banker of the Year",
        badge: "CHAIRMAN'S CIRCLE",
      },
      {
        id: "citi_2",
        name: "Elena Rostova",
        role: "VP, Cross-Border FX Liquidity",
        department: "Global Currency Solutions",
        rating: 4.9,
        reviewsCount: 110,
        accolade: "Interbank FX Spread Optimization",
        badge: "FX SPECIALIST",
      },
      {
        id: "citi_3",
        name: "Marcus Sterling",
        role: "Head of Fiduciary & Trust Services",
        department: "Citi Trust Delaware & Zurich",
        rating: 5,
        reviewsCount: 89,
        accolade: "Sovereign Estate Structuring Award",
        badge: "TRUST OFFICER",
      },
    ],
    bettingCorridor: {
      partnerName: "FanDuel Sportsbook VIP Corridor",
      partnerDomain: "fanduel.com",
      clearingSpeed: "Instant Fedwire & ISO-20022 Direct",
      licensing: "Regulated State Gaming Settlement",
    },
  },
  {
    id: "gs",
    letter: "G",
    name: "Goldman Sachs",
    division: "Private Wealth Management",
    abaRouting: "026014667",
    swiftBic: "GOLDUS33XXX",
    railFeature: "Institutional Treasury & Repo",
    city: "200 West St · NY",
    domain: "goldmansachs.com",
    headquartersAddress: "200 West St, New York, NY 10282",
    officialPhone: "1-800-323-5678",
    conciergePhone: "1-212-902-1000",
    conciergeEmail: "pwm.concierge@gs.com",
    privateBanker: {
      name: "Julian Sterling",
      title: "Partner, Asset & Wealth Management",
      phone: "+1 (212) 902-1000 ext. 88",
      email: "julian.sterling@gs.com",
      awards: ["Goldman Sachs Partner", "Forbes Top Wealth Manager", "Institutional Macro Lead"],
    },
    executiveSignatory: {
      name: "John E. Waldron",
      title: "President & Chief Operating Officer",
      division: "The Goldman Sachs Group, Inc.",
    },
    cardPresets: {
      debit: {
        name: "Goldman Sachs Signature Asset Debit",
        network: "VISA",
        skin: "platinum-damascus",
        tierLabel: "SIGNATURE ASSET DEBIT",
        perks: ["Direct Money Market Yield Sweep", "$75k Daily Limit", "Private Aviation Perks"],
      },
      credit: {
        name: "Century Titanium Metal Line",
        network: "VISA",
        skin: "gold-mirror",
        limit: 250000,
        tierLabel: "CENTURY TITANIUM CREDIT",
        perks: ["$250,000 Verified Line", "Daily 3% Cash Back", "Zero Late / FX Fees"],
      },
      platinum: {
        name: "GS PWM Securities-Backed Line of Credit",
        network: "VISA",
        skin: "obsidian-carbon",
        facilityLimit: 2000000,
        tierLabel: "PWM TREASURY FACILITY",
        perks: ["$2.0M Collateralized Repo", "Fed Funds Rate + 0.35%", "Instant Securities Margin"],
      },
    },
    holidayGift: {
      title: "Goldman Sachs Annual Executive Partner Gift",
      cashBonus: 500,
      luxuryGiftName: "Patek Philippe Private Client Dual Watch Winder",
      luxuryGiftDesc: "Crafted exclusively for Goldman Sachs Private Wealth clients.",
      pointsMultiplier: "Daily 3% Unlimited Cash Back on All Holiday Charges",
    },
    staffRoster: [
      {
        id: "gs_1",
        name: "Julian Sterling",
        role: "Partner, Asset & Wealth Management",
        department: "Executive PWM Advisory",
        rating: 5,
        reviewsCount: 198,
        accolade: "Goldman Sachs Managing Partner of the Year",
        badge: "PARTNER",
      },
      {
        id: "gs_2",
        name: "Chloe Vance",
        role: "Executive Director, Macro Strategy",
        department: "Global Investment Research",
        rating: 4.9,
        reviewsCount: 134,
        accolade: "Alpha Yield Generation Award",
        badge: "MACRO DESK",
      },
      {
        id: "gs_3",
        name: "Arthur Pendelton",
        role: "Head of Settlement Operations",
        department: "Institutional Clearing & Repo",
        rating: 5,
        reviewsCount: 92,
        accolade: "Zero Fails Clearing Merit 2026",
        badge: "CUSTODY LEAD",
      },
    ],
    bettingCorridor: {
      partnerName: "BetMGM Sovereign High-Roller Rail",
      partnerDomain: "betmgm.com",
      clearingSpeed: "Sub-Second Fedwire Clearance",
      licensing: "Licensed US Regulated Sports Corridor",
    },
  },
  {
    id: "jpm",
    letter: "J",
    name: "J.P. Morgan",
    division: "U.S. Private Bank",
    abaRouting: "021000021",
    swiftBic: "CHASUS33XXX",
    railFeature: "FedNow & ISO-20022 Direct",
    city: "270 Park Ave · NY",
    domain: "chase.com",
    headquartersAddress: "270 Park Ave, New York, NY 10017",
    officialPhone: "1-800-922-9999",
    conciergePhone: "1-888-262-5974",
    conciergeEmail: "jpm.privatebank.concierge@jpmorgan.com",
    privateBanker: {
      name: "Marcus Sterling",
      title: "Managing Director & Senior Wealth Advisor",
      phone: "+1 (888) 262-5974 ext. 770",
      email: "marcus.sterling@jpmorgan.com",
      awards: ["J.P. Morgan Chairman's Circle", "Barron's #1 Wealth Advisor", "FedNow Advisory Council"],
    },
    executiveSignatory: {
      name: "David Frame",
      title: "Chief Executive Officer, U.S. Private Bank",
      division: "JPMorgan Chase & Co.",
    },
    cardPresets: {
      debit: {
        name: "J.P. Morgan Palladium Sovereign Debit",
        network: "VISA",
        skin: "obsidian-carbon",
        tierLabel: "PALLADIUM SOVEREIGN DEBIT",
        perks: ["Laser-Etched Palladium Metal", "Unlimited Free Wire Transits", "Direct FedNow Channel"],
      },
      credit: {
        name: "J.P. Morgan Reserve Palladium & Brass Card",
        network: "VISA",
        skin: "gold-mirror",
        limit: 250000,
        tierLabel: "J.P. MORGAN RESERVE",
        perks: ["$250,000 Discretionary Limit", "Palladium Alloy 27g Heavy Metal", "J.P. Morgan Private Concierge"],
      },
      platinum: {
        name: "Institutional Overnight Repo & Treasury Liquidity",
        network: "VISA",
        skin: "platinum-damascus",
        facilityLimit: 1000000,
        tierLabel: "OVERNIGHT REPO LINE",
        perks: ["$1.0M Same-Day Cash Advance", "Zero Collateral Drag", "ISO-20022 Interbank Channel"],
      },
    },
    holidayGift: {
      title: "J.P. Morgan Annual Private Client Holiday Present",
      cashBonus: 500,
      luxuryGiftName: "Tiffany & Co. Crystal Decanter & Reserve Single Malt",
      luxuryGiftDesc: "An exclusive holiday celebration token presented to U.S. Private Bank client families.",
      pointsMultiplier: "5x Chase Ultimate Rewards Points Across All Merchants",
    },
    staffRoster: [
      {
        id: "jpm_1",
        name: "Marcus Sterling",
        role: "Managing Director & Senior Wealth Advisor",
        department: "U.S. Private Bank 270 Park Desk",
        rating: 5,
        reviewsCount: 220,
        accolade: "Private Banker of the Year",
        badge: "CHAIRMAN'S CIRCLE",
      },
      {
        id: "jpm_2",
        name: "Jonathan Reed",
        role: "Executive Director, FedNow & RTP Infrastructure",
        department: "Global Payments & Clearing",
        rating: 4.9,
        reviewsCount: 145,
        accolade: "FedNow Direct Clearing Excellence",
        badge: "FEDNOW LEAD",
      },
      {
        id: "jpm_3",
        name: "Melissa Chen",
        role: "Senior Fiduciary Strategist",
        department: "Estate & Multi-Generational Wealth",
        rating: 5,
        reviewsCount: 104,
        accolade: "Fiduciary Merit Recognition 2026",
        badge: "FIDUCIARY LEAD",
      },
    ],
    bettingCorridor: {
      partnerName: "DraftKings & Sovereign Sportsbook Liquidity",
      partnerDomain: "draftkings.com",
      clearingSpeed: "Direct RTP & FedNow Instant Settlement",
      licensing: "Regulated US Sports Betting Clearing",
    },
  },
  {
    id: "ms",
    letter: "M",
    name: "Morgan Stanley",
    division: "Reserved Private Wealth",
    abaRouting: "021000089",
    swiftBic: "MSNYUS33XXX",
    railFeature: "Automated Cash Sweep & Custody",
    city: "1585 Broadway · NY",
    domain: "morganstanley.com",
    headquartersAddress: "1585 Broadway, New York, NY 10036",
    officialPhone: "1-888-454-3965",
    conciergePhone: "1-800-869-3326",
    conciergeEmail: "concierge@morganstanleypwm.com",
    privateBanker: {
      name: "Victoria Montgomery",
      title: "Executive Director, Wealth Management",
      phone: "+1 (800) 869-3326 ext. 204",
      email: "victoria.montgomery@morganstanley.com",
      awards: ["Morgan Stanley Master Class", "Private Client Guild 2026", "Alternative Investment Fellow"],
    },
    executiveSignatory: {
      name: "Andy Saperstein",
      title: "Co-President & Head of Wealth Management",
      division: "Morgan Stanley",
    },
    cardPresets: {
      debit: {
        name: "Morgan Stanley Reserved World Elite Debit",
        network: "Mastercard",
        skin: "obsidian-carbon",
        tierLabel: "RESERVED ELITE DEBIT",
        perks: ["Direct Bank Deposit Program", "$50k Daily Point-of-Sale", "Emergency Cash Dispatch"],
      },
      credit: {
        name: "Morgan Stanley Platinum Card by American Express",
        network: "Amex",
        skin: "platinum-damascus",
        limit: 200000,
        tierLabel: "MS PLATINUM AMEX",
        perks: ["$200,000 Credit Limit", "$695 Annual Engagement Bonus", "Centurion Lounge Access"],
      },
      platinum: {
        name: "Portfolio Margin & Treasury Facility",
        network: "Amex",
        skin: "emerald-sovereign",
        facilityLimit: 1500000,
        tierLabel: "PORTFOLIO MARGIN LINE",
        perks: ["$1.5M Discretionary Margin", "Prime Brokerage Rates", "Same-Day Collateral Liquidity"],
      },
    },
    holidayGift: {
      title: "Morgan Stanley Annual Private Wealth Gift Box",
      cashBonus: 500,
      luxuryGiftName: "Harrods Knightsbridge Curated Gourmet & Fine Wine Selection",
      luxuryGiftDesc: "Delivered to your home office with compliments of the Private Wealth Council.",
      pointsMultiplier: "5x Membership Rewards on Holiday Spend",
    },
    staffRoster: [
      {
        id: "ms_1",
        name: "Victoria Montgomery",
        role: "Executive Director, Wealth Management",
        department: "Private Wealth Advisory",
        rating: 5,
        reviewsCount: 178,
        accolade: "Wealth Advisor of the Quarter",
        badge: "EXECUTIVE DIR",
      },
      {
        id: "ms_2",
        name: "Liam Gallagher",
        role: "Director of Alternative Assets",
        department: "Private Equity & Private Credit",
        rating: 4.9,
        reviewsCount: 115,
        accolade: "Institutional Yield Leadership",
        badge: "ALTS DESK",
      },
      {
        id: "ms_3",
        name: "Diana Prince",
        role: "Senior Fiduciary Legal Counsel",
        department: "Trust & Legal Strategy",
        rating: 5,
        reviewsCount: 88,
        accolade: "Sovereign Compliance Merit",
        badge: "LEGAL COUNSEL",
      },
    ],
    bettingCorridor: {
      partnerName: "DraftKings & Caesars Sovereign Liquidity Rail",
      partnerDomain: "draftkings.com",
      clearingSpeed: "Real-Time Fedwire Settlement",
      licensing: "Licensed US Regulated Gaming Rail",
    },
  },
  {
    id: "wf",
    letter: "W",
    name: "Wells Fargo",
    division: "The Private Bank",
    abaRouting: "121000248",
    swiftBic: "WFBIUS6SXXX",
    railFeature: "Commercial Treasury & ACH",
    city: "San Francisco · NY",
    domain: "wellsfargo.com",
    headquartersAddress: "420 Montgomery St, San Francisco, CA 94104 · 30 Hudson Yards, NY",
    officialPhone: "1-800-869-3557",
    conciergePhone: "1-800-352-8179",
    conciergeEmail: "theprivatebank@wellsfargo.com",
    privateBanker: {
      name: "Robert Chen",
      title: "Regional Managing Director, Wealth Management",
      phone: "+1 (800) 352-8179 ext. 505",
      email: "robert.chen@wellsfargo.com",
      awards: ["Wells Fargo Premier Fellow", "Top Commercial Wealth Strategist", "30-Year Banking Lead"],
    },
    executiveSignatory: {
      name: "Barry Sommers",
      title: "CEO, Wealth & Investment Management",
      division: "Wells Fargo & Company",
    },
    cardPresets: {
      debit: {
        name: "Wells Fargo Private Bank Visa Signature Debit",
        network: "VISA",
        skin: "emerald-sovereign",
        tierLabel: "SIGNATURE PRIVATE DEBIT",
        perks: ["Zero Foreign Transaction Fees", "$50k Daily Limit", "Wells Fargo Stagecoach Concierge"],
      },
      credit: {
        name: "Wells Fargo Autograph Journey Metal Card",
        network: "VISA",
        skin: "gold-mirror",
        limit: 150000,
        tierLabel: "AUTOGRAPH JOURNEY METAL",
        perks: ["$150,000 Credit Line", "5x Points on Travel & Airlines", "Comprehensive Travel Insurance"],
      },
      platinum: {
        name: "Wells Fargo Institutional Commercial Credit",
        network: "VISA",
        skin: "obsidian-carbon",
        facilityLimit: 1000000,
        tierLabel: "COMMERCIAL REPO LINE",
        perks: ["$1.0M Commercial Repo Line", "ACH Commercial Volume Discounts", "Fedwire Direct Access"],
      },
    },
    holidayGift: {
      title: "Wells Fargo Private Bank Annual Holiday Gift",
      cashBonus: 500,
      luxuryGiftName: "Napa Valley Private Reserve Vineyard Crate",
      luxuryGiftDesc: "Hand-selected by the Private Bank Hospitality Directorate.",
      pointsMultiplier: "4x Journey Rewards Across All Dining & Holiday Retail",
    },
    staffRoster: [
      {
        id: "wf_1",
        name: "Robert Chen",
        role: "Regional Managing Director, Wealth Management",
        department: "The Private Bank Executive Suite",
        rating: 5,
        reviewsCount: 185,
        accolade: "Regional Banker of the Year",
        badge: "LEAD DIRECTOR",
      },
      {
        id: "wf_2",
        name: "Samantha Hayes",
        role: "Senior VP, Treasury & Liquidity Solutions",
        department: "Commercial Clearing Desk",
        rating: 4.9,
        reviewsCount: 122,
        accolade: "Commercial Treasury Innovation",
        badge: "TREASURY LEAD",
      },
      {
        id: "wf_3",
        name: "Peter Walsh",
        role: "Fiduciary & Estate Planning Strategist",
        department: "Private Fiduciary Services",
        rating: 5,
        reviewsCount: 95,
        accolade: "National Trust & Estate Excellence",
        badge: "FIDUCIARY",
      },
    ],
    bettingCorridor: {
      partnerName: "Caesars Sportsbook VIP Gaming Corridor",
      partnerDomain: "caesars.com",
      clearingSpeed: "Direct ACH & Fedwire Settlement",
      licensing: "Regulated State Gaming Settlement",
    },
  },
];

// -------------------------------------------------------------
// 1. REAL-TIME CARD DEDUCTION & POS SIMULATOR MODAL
// -------------------------------------------------------------
interface DeductionModalProps {
  isOpen: boolean;
  onClose: () => void;
  correspondent: CorrespondentBankDetails;
  activeAccount: Account;
  userProfile: UserProfile;
  formatCurrency: (val: number) => string;
  creditCardSpent: number;
  creditCardLimit: number;
  onExecuteDeduction: (
    merchant: string,
    amount: number,
    cardType: "debit" | "credit",
    category: string
  ) => void;
  showNotice: (msg: string) => void;
}

export const DeductionModal: React.FC<DeductionModalProps> = ({
  isOpen,
  onClose,
  correspondent,
  activeAccount,
  userProfile,
  formatCurrency,
  creditCardSpent,
  creditCardLimit,
  onExecuteDeduction,
  showNotice,
}) => {
  const [selectedMerchant, setSelectedMerchant] = useState("Apple Fifth Avenue");
  const [customMerchant, setCustomMerchant] = useState("");
  const [selectedAmount, setSelectedAmount] = useState<number>(1899.0);
  const [customAmount, setCustomAmount] = useState<string>("");
  const [cardType, setCardType] = useState<"debit" | "credit">("debit");
  const [category, setCategory] = useState("Technology & Hardware");
  const [isAuthorizing, setIsAuthorizing] = useState(false);
  const [completedReceipt, setCompletedReceipt] = useState<{
    authCode: string;
    terminalId: string;
    merchant: string;
    amount: number;
    cardType: "debit" | "credit";
    date: string;
    cardMask: string;
  } | null>(null);

  const MERCHANT_PRESETS = [
    { name: "Apple Fifth Avenue", amount: 1899.0, category: "Technology & Hardware" },
    { name: "Harrods Knightsbridge", amount: 640.0, category: "Luxury Retail" },
    { name: "British Airways First Class", amount: 4250.0, category: "Travel & Airlines" },
    { name: "Nobu 57 New York", amount: 385.0, category: "Fine Dining" },
    { name: "Tiffany & Co. New York", amount: 2850.0, category: "Jewelry & Luxury" },
    { name: "Tesla Supercharger", amount: 42.5, category: "Automotive" },
    { name: "Amazon Prime Business", amount: 189.99, category: "Office Supplies" },
  ];

  if (!isOpen) return null;

  const currentAvailableBalance =
    cardType === "debit"
      ? activeAccount.balance || 0
      : Math.max(0, creditCardLimit - creditCardSpent);

  const finalAmount = customAmount ? parseFloat(customAmount) || 0 : selectedAmount;
  const finalMerchant = customMerchant.trim() || selectedMerchant;

  const handleAuthorize = async () => {
    if (finalAmount <= 0) {
      showNotice("Please enter a valid deduction amount greater than $0.");
      return;
    }

    if (finalAmount > currentAvailableBalance) {
      showNotice(
        `Insufficient funds. Requested $${finalAmount.toFixed(2)}, available: ${formatCurrency(
          currentAvailableBalance
        )}.`
      );
      return;
    }

    setIsAuthorizing(true);
    await new Promise((res) => setTimeout(res, 850));

    const auth = `AUTH-${Math.floor(100000 + Math.random() * 900000)}`;
    const terminal = `TERM-${Math.floor(1000 + Math.random() * 9000)}`;

    onExecuteDeduction(finalMerchant, finalAmount, cardType, category);

    setCompletedReceipt({
      authCode: auth,
      terminalId: terminal,
      merchant: finalMerchant,
      amount: finalAmount,
      cardType,
      date: new Date().toLocaleString(),
      cardMask: `•••• ${String(activeAccount.accountNumber).slice(-4)}`,
    });

    setIsAuthorizing(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
      <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-xl w-full p-6 text-slate-900 dark:text-white shadow-2xl relative overflow-hidden max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Real-Time Card POS Terminal</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                  LIVE DEDUCTION
                </span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Authorize live merchant charges with direct ledger debit or credit utilization
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Modal Content */}
        <div className="py-4 space-y-4 overflow-y-auto pr-1 flex-1 text-xs">
          {completedReceipt ? (
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-emerald-500/40 space-y-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  Transaction Approved & Balance Deducted
                </span>
                <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
                  {completedReceipt.authCode}
                </span>
              </div>

              {/* Thermal Receipt Paper Aesthetic */}
              <div className="bg-white text-slate-900 p-4 rounded-xl font-mono text-[11px] space-y-2 shadow-inner">
                <div className="text-center pb-2 border-b border-dashed border-slate-300">
                  <p className="font-black text-xs uppercase tracking-wider">
                    {completedReceipt.merchant}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Terminal #{completedReceipt.terminalId} · Verified Merchant
                  </p>
                  <p className="text-[9px] text-slate-400">{completedReceipt.date}</p>
                </div>

                <div className="space-y-1 py-1 border-b border-dashed border-slate-300">
                  <div className="flex justify-between">
                    <span>Cardholder</span>
                    <span className="font-bold">{userProfile.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Account Rail</span>
                    <span>{correspondent.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Card Account</span>
                    <span>{completedReceipt.cardMask}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Method</span>
                    <span className="uppercase font-bold">
                      {completedReceipt.cardType} EMV Chip Contactless
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Auth Code</span>
                    <span className="font-bold">{completedReceipt.authCode}</span>
                  </div>
                </div>

                <div className="flex justify-between text-sm font-black pt-1">
                  <span>TOTAL CHARGED</span>
                  <span>{formatCurrency(completedReceipt.amount)}</span>
                </div>
                <p className="text-[9px] text-center text-slate-400 pt-1">
                  Thank you for banking with {correspondent.name} Private Wealth.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCompletedReceipt(null)}
                  className="bank-btn-gold px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  New Purchase
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Card & Balance Selector */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-400 font-medium">Select Payment Source:</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCardType("debit")}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        cardType === "debit"
                          ? "bg-emerald-500 text-slate-950 shadow-sm"
                          : "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
                      }`}
                    >
                      Titanium Debit
                    </button>
                    <button
                      type="button"
                      onClick={() => setCardType("credit")}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        cardType === "credit"
                          ? "bg-amber-400 text-slate-950 shadow-sm"
                          : "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
                      }`}
                    >
                      Century Credit ($150k Line)
                    </button>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
                  <span className="text-slate-600 dark:text-slate-400">
                    {cardType === "debit" ? "Available Checking Balance:" : "Available Credit Line:"}
                  </span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm tabular-nums">
                    {formatCurrency(currentAvailableBalance)}
                  </span>
                </div>
              </div>

              {/* Merchant Presets Grid */}
              <div className="space-y-1.5">
                <label className="text-slate-600 dark:text-slate-400 block font-medium">
                  Select Certified Merchant Preset:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {MERCHANT_PRESETS.map((m) => {
                    const isSelected = selectedMerchant === m.name && !customMerchant;
                    return (
                      <button
                        key={m.name}
                        type="button"
                        onClick={() => {
                          setSelectedMerchant(m.name);
                          setCustomMerchant("");
                          setSelectedAmount(m.amount);
                          setCustomAmount("");
                          setCategory(m.category);
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? "bg-amber-400/15 border-amber-500 text-slate-950 dark:text-white"
                            : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700"
                        }`}
                      >
                        <div className="font-bold truncate text-[11px]">{m.name}</div>
                        <div className="flex justify-between items-center mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                          <span>{m.category}</span>
                          <span className="font-mono font-bold text-slate-900 dark:text-white">${m.amount.toFixed(2)}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Merchant & Amount Fields */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-slate-600 dark:text-slate-400 block mb-1 text-[11px]">Or Custom Merchant:</label>
                  <input
                    type="text"
                    placeholder="e.g. Four Seasons Hotel"
                    value={customMerchant}
                    onChange={(e) => setCustomMerchant(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-400 text-xs"
                  />
                </div>
                <div>
                  <label className="text-slate-600 dark:text-slate-400 block mb-1 text-[11px]">Or Custom Amount ($ USD):</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 250.00"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-400 text-xs font-mono"
                  />
                </div>
              </div>

              {/* Transaction Summary Card */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-white/5 space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Merchant Name:</span>
                  <span className="font-bold text-slate-900 dark:text-white">{finalMerchant}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Card Method:</span>
                  <span className="text-amber-600 dark:text-amber-300 font-bold uppercase">{cardType} Card</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Clearing Network:</span>
                  <span className="text-slate-700 dark:text-slate-300">{correspondent.name} Direct EMV</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-800 font-bold">
                  <span className="text-slate-800 dark:text-slate-200">Total Deduction:</span>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400 text-sm">
                    {formatCurrency(finalAmount)}
                  </span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Modal Footer */}
        {!completedReceipt && (
          <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-600 dark:text-slate-400">
              Immediate Ledger Posting · ISO-20022 Direct
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAuthorize}
                disabled={isAuthorizing || finalAmount <= 0}
                className="bank-btn-gold px-5 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
              >
                {isAuthorizing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Authorizing POS...</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Authorize & Deduct {formatCurrency(finalAmount)}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// 2. OFFICIAL BANK LETTERHEAD MODAL
// -------------------------------------------------------------
interface LetterheadModalProps {
  isOpen: boolean;
  onClose: () => void;
  correspondent: CorrespondentBankDetails;
  activeAccount: Account;
  userProfile: UserProfile;
  totalNetWorth: number;
  formatCurrency: (val: number) => string;
  showNotice: (msg: string) => void;
}

export const LetterheadModal: React.FC<LetterheadModalProps> = ({
  isOpen,
  onClose,
  correspondent,
  activeAccount,
  userProfile,
  totalNetWorth,
  formatCurrency,
  showNotice,
}) => {
  if (!isOpen) return null;

  const letterRefId = `LTR-${new Date().getFullYear()}-${correspondent.id.toUpperCase()}-${Math.floor(
    100000 + Math.random() * 900000
  )}`;
  const dateStr = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
      <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full p-6 text-slate-900 dark:text-white shadow-2xl relative overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header Bar */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Official Bank Letterhead & Balance Attestation
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Printable legal certification with executive signatory & FDIC seals
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Printable Letterhead Paper Viewport */}
        <div className="py-4 overflow-y-auto pr-1 flex-1">
          <div
            id="printable-bank-letterhead"
            className="bg-white text-slate-950 p-7 sm:p-9 rounded-2xl shadow-xl space-y-6 font-serif relative"
            style={{ minHeight: "560px" }}
          >
            {/* Watermark Crest */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.04] select-none">
              <Building2 className="w-96 h-96 text-slate-950" />
            </div>

            {/* Letterhead Top Banner */}
            <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
              <div className="flex items-center gap-3">
                <BrandLogo
                  domain={correspondent.domain}
                  name={correspondent.name}
                  fallback={getBankIcon(correspondent.name)}
                  className="w-12 h-12 object-contain"
                />
                <div>
                  <h1 className="text-xl font-black uppercase tracking-tight text-slate-900 font-sans">
                    {correspondent.name}
                  </h1>
                  <p className="text-xs text-slate-600 font-sans tracking-wide">
                    {correspondent.division} · Global Wealth Management
                  </p>
                </div>
              </div>

              <div className="text-right text-[10px] text-slate-600 font-sans space-y-0.5">
                <p className="font-bold text-slate-900">{correspondent.headquartersAddress}</p>
                <p>Tel: {correspondent.officialPhone} · SWIFT: {correspondent.swiftBic}</p>
                <p>ABA Routing: {correspondent.abaRouting} · FDIC Certificate #3510</p>
                <p className="text-slate-500">Official Web: {correspondent.domain}</p>
              </div>
            </div>

            {/* Letter Metadata */}
            <div className="flex justify-between items-start text-xs font-sans text-slate-600">
              <div>
                <p className="font-bold text-slate-900">{dateStr}</p>
                <p className="mt-2 text-slate-800">
                  CONFIDENTIAL & PRIVILEGED<br />
                  Attn: {userProfile.name}<br />
                  Private Client Identification: FPB-{String(activeAccount.accountNumber).slice(-4)}
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-[11px] font-bold text-slate-900">
                  Ref: {letterRefId}
                </p>
                <p className="text-[10px] text-emerald-700 font-semibold mt-1">
                  ● Verified Electronic Bank Attestation
                </p>
              </div>
            </div>

            {/* Subject */}
            <div className="border-t border-b border-slate-200 py-2.5 font-sans">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">
                SUBJECT: CERTIFICATION OF AVAILABLE BALANCES & INSTITUTIONAL SOLVENCY
              </h4>
            </div>

            {/* Letter Body */}
            <div className="text-xs leading-relaxed text-slate-800 space-y-3 font-sans">
              <p>
                To Whom It May Concern,
              </p>
              <p>
                We hereby certify that <strong>{userProfile.name}</strong> maintains designated
                high-net-worth depository, liquidity sweep, and custody accounts in good standing
                with <strong>{correspondent.name}</strong> under the auspices of our {correspondent.division}.
              </p>
              <p>
                As of the date of this certification ({dateStr}), the verified consolidated balance and
                liquid reserve availability across the client's clearing accounts stands at:
              </p>

              {/* Balance Highlight Box */}
              <div className="p-3.5 bg-slate-50 border border-slate-300 rounded-xl my-3 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest block font-bold">
                    VERIFIED CONSOLIDATED LIQUIDITY
                  </span>
                  <span className="text-lg font-black text-slate-900 font-mono">
                    {formatCurrency(totalNetWorth)}
                  </span>
                </div>
                <div className="text-right text-[11px]">
                  <span className="text-slate-500 block">Clearing Rail Status:</span>
                  <span className="font-bold text-emerald-700">Active · Unencumbered · Full Discretion</span>
                </div>
              </div>

              <p className="text-[11px] text-slate-600">
                All funds are cleared under Fedwire ISO-20022 and eligible for multi-million dollar FDIC sweep
                protections. There are no pending encumbrances, legal liens, or regulatory freezes recorded
                against this relationship.
              </p>
            </div>

            {/* Signatures & Seal */}
            <div className="pt-6 border-t border-slate-300 flex items-end justify-between font-sans">
              <div className="space-y-1">
                <div className="h-10 italic font-serif text-lg font-bold text-slate-800 select-none">
                  {correspondent.executiveSignatory.name}
                </div>
                <p className="text-xs font-bold text-slate-900">
                  {correspondent.executiveSignatory.name}
                </p>
                <p className="text-[10px] text-slate-600">
                  {correspondent.executiveSignatory.title} · {correspondent.executiveSignatory.division}
                </p>
                <p className="text-[9px] text-slate-500">{correspondent.name}</p>
              </div>

              {/* Digital Seal */}
              <div className="w-24 h-24 rounded-full border-2 border-amber-600/60 p-1 flex flex-col items-center justify-center text-center text-amber-800 select-none">
                <ShieldCheck className="w-5 h-5 text-amber-700" />
                <span className="text-[7px] font-black uppercase tracking-wider mt-0.5">
                  OFFICIAL SEAL
                </span>
                <span className="text-[6px] font-mono font-bold">{correspondent.swiftBic}</span>
                <span className="text-[6px] text-slate-500">SEC / FINRA REG</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
          <span className="text-[11px] text-slate-600 dark:text-slate-400">
            Certified ISO-20022 Executive Proof
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(
                  `Certified Bank Letterhead Reference: ${letterRefId}\nInstitution: ${correspondent.name}\nClient: ${userProfile.name}\nVerified Liquidity: ${formatCurrency(totalNetWorth)}\nABA: ${correspondent.abaRouting}\nSWIFT: ${correspondent.swiftBic}`
                );
                showNotice("Letterhead text & attestation reference copied to clipboard.");
              }}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Copy Data</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="bank-btn-gold px-4 py-2 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Download PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// 3. 24/7 PRIORITY CONCIERGE & CUSTOMER SERVICE MODAL
// -------------------------------------------------------------
interface CustomerServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  correspondent: CorrespondentBankDetails;
  userProfile: UserProfile;
  showNotice: (msg: string) => void;
}

export const CustomerServiceModal: React.FC<CustomerServiceModalProps> = ({
  isOpen,
  onClose,
  correspondent,
  userProfile,
  showNotice,
}) => {
  const [activeTab, setActiveTab] = useState<"concierge" | "chat" | "security">("concierge");
  const [chatMessages, setChatMessages] = useState<
    { sender: "user" | "banker"; text: string; time: string }[]
  >([
    {
      sender: "banker",
      text: `Good day, ${userProfile.name}. I am ${correspondent.privateBanker.name}, your dedicated Senior Private Wealth Advisor at ${correspondent.name}. How may I assist your portfolio or wire instructions today?`,
      time: "Just now",
    },
  ]);
  const [userInput, setUserInput] = useState("");
  const [isCalling, setIsCalling] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [isCardFrozen, setIsCardFrozen] = useState(false);

  useEffect(() => {
    let interval: any;
    if (isCalling) {
      interval = setInterval(() => setCallDuration((d) => d + 1), 1000);
    } else {
      setCallDuration(0);
    }
    return () => clearInterval(interval);
  }, [isCalling]);

  if (!isOpen) return null;

  const handleSendMessage = () => {
    if (!userInput.trim()) return;
    const text = userInput.trim();
    setUserInput("");

    setChatMessages((prev) => [
      ...prev,
      { sender: "user", text, time: "Now" },
    ]);

    setTimeout(() => {
      let reply = `Thank you, ${userProfile.name}. I have acknowledged your request regarding "${text.slice(0, 30)}..." and have expedited it with our ${correspondent.division} treasury desk. You will receive an encrypted confirmation shortly.`;
      if (text.toLowerCase().includes("wire") || text.toLowerCase().includes("transfer")) {
        reply = `Wire operations for ${correspondent.name} are operating on real-time Fedwire & ISO-20022 direct rails. Your priority routing code is ${correspondent.abaRouting}. Would you like me to reserve same-day clearing liquidity?`;
      } else if (text.toLowerCase().includes("card") || text.toLowerCase().includes("limit")) {
        reply = `Your ${correspondent.cardPresets.credit.name} carries an active discretionary limit of $150,000. I can submit an instantaneous high-net-worth increase to $250,000 upon your verbal authorization.`;
      }
      setChatMessages((prev) => [
        ...prev,
        { sender: "banker", text: reply, time: "Just now" },
      ]);
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
      <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-xl w-full p-6 text-slate-900 dark:text-white shadow-2xl relative overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header Bar */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30">
              <Headphones className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>24/7 Dedicated Private Wealth Concierge</span>
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {correspondent.name} · Direct Banker Line & Fraud Protection Desk
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-2 pt-3 pb-2 border-b border-slate-200 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => setActiveTab("concierge")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === "concierge"
                ? "bg-sky-500 text-slate-950 shadow-sm"
                : "bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
            }`}
          >
            Private Banker Profile
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("chat")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === "chat"
                ? "bg-sky-500 text-slate-950 shadow-sm"
                : "bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
            }`}
          >
            Direct Banker Chat
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("security")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === "security"
                ? "bg-rose-500 text-white shadow-sm"
                : "bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
            }`}
          >
            Security & Card Lock
          </button>
        </div>

        {/* Tab Body */}
        <div className="py-4 overflow-y-auto pr-1 flex-1 text-xs space-y-4">
          {activeTab === "concierge" && (
            <>
              {/* Banker Card */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-amber-700 dark:text-amber-300 font-bold text-xl shrink-0">
                  {correspondent.privateBanker.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                      {correspondent.privateBanker.name}
                    </h4>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-500/30">
                      Tier 1 Assigned
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 text-xs mt-0.5">
                    {correspondent.privateBanker.title}
                  </p>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    {correspondent.name} · {correspondent.city}
                  </p>

                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {correspondent.privateBanker.awards.map((aw) => (
                      <span
                        key={aw}
                        className="px-2 py-0.5 rounded bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[10px] text-slate-700 dark:text-slate-300 flex items-center gap-1"
                      >
                        <Award className="w-3 h-3 text-amber-500 dark:text-amber-400" />
                        {aw}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Direct Calling & Official Telephony Desk */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <span className="font-bold text-slate-700 dark:text-slate-300 text-xs block">
                  Official Communication Desks
                </span>

                <div className="space-y-2">
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-white/5">
                    <div className="flex items-center gap-2.5">
                      <Phone className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <div>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                          Banker Direct VIP Line
                        </span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {correspondent.privateBanker.phone}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCalling(!isCalling);
                        if (!isCalling) {
                          showNotice(`Connecting secure audio line to ${correspondent.privateBanker.name}...`);
                        }
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
                        isCalling
                          ? "bg-rose-500 text-white"
                          : "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                      }`}
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>{isCalling ? `End (${callDuration}s)` : "Call Banker"}</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-white/5">
                    <div className="flex items-center gap-2.5">
                      <Building2 className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                      <div>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                          24/7 Global Headquarters
                        </span>
                        <span className="text-slate-900 dark:text-white text-xs">{correspondent.headquartersAddress}</span>
                      </div>
                    </div>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        correspondent.name + " " + correspondent.headquartersAddress
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs flex items-center gap-1"
                    >
                      <MapPin className="w-3 h-3 text-amber-500 dark:text-amber-400" />
                      <span>Map</span>
                    </a>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-white/5">
                    <div className="flex items-center gap-2.5">
                      <Globe className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                      <div>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Official Online Portal</span>
                        <span className="text-sky-600 dark:text-sky-300 font-mono text-xs">{correspondent.domain}</span>
                      </div>
                    </div>
                    <a
                      href={`https://${correspondent.domain}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3 text-sky-600 dark:text-sky-400" />
                      <span>Portal</span>
                    </a>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === "chat" && (
            <div className="space-y-3 flex flex-col h-80">
              <div className="flex-1 overflow-y-auto space-y-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                {chatMessages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex flex-col ${
                      msg.sender === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`p-3 rounded-2xl max-w-[85%] text-xs leading-relaxed ${
                        msg.sender === "user"
                          ? "bg-amber-400 text-slate-950 font-medium rounded-tr-none"
                          : "bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-tl-none border border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="text-[9px] text-slate-500 mt-1 px-1">{msg.time}</span>
                  </div>
                ))}
              </div>

              {/* Chat Input */}
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Ask your private banker a question..."
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-sky-400 text-xs"
                />
                <button
                  type="button"
                  onClick={handleSendMessage}
                  className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === "security" && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-rose-300 dark:border-rose-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-rose-500 dark:text-rose-400" />
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-xs">Instant Emergency Card Lock</h4>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        Immediately halt all POS card transactions and ATM withdrawals worldwide
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCardFrozen(!isCardFrozen);
                      showNotice(
                        !isCardFrozen
                          ? "EMERGENCY: Card locked across all international payment rails."
                          : "SECURITY: Card unlocked. Normal spending limits restored."
                      );
                    }}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      isCardFrozen
                        ? "bg-rose-500 text-white shadow-lg"
                        : "bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {isCardFrozen ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    <span>{isCardFrozen ? "FROZEN" : "UNFROZEN"}</span>
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="font-bold text-slate-800 dark:text-slate-300 text-xs block">
                  International Travel Notification
                </span>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  Automatic AI fraud exemptions are enabled for Europe, United Kingdom, Switzerland, Singapore, and Japan.
                  No advance travel notification required for transactions up to $100,000/day.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-bold cursor-pointer"
          >
            Close Concierge
          </button>
        </div>
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// 4. CHRISTMAS PRESENTS & HOLIDAY CLIENT GIFTS MODAL
// -------------------------------------------------------------
interface ChristmasPresentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  correspondent: CorrespondentBankDetails;
  userProfile: UserProfile;
  hasClaimed: boolean;
  onUnwrapPresent: () => void;
  formatCurrency: (val: number) => string;
}

export const ChristmasPresentsModal: React.FC<ChristmasPresentsModalProps> = ({
  isOpen,
  onClose,
  correspondent,
  userProfile,
  hasClaimed,
  onUnwrapPresent,
  formatCurrency,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
      <div className="bg-white dark:bg-slate-950 border border-rose-300 dark:border-rose-500/40 rounded-3xl max-w-lg w-full p-6 text-slate-900 dark:text-white shadow-2xl relative overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 relative z-10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Annual Client Christmas Presents & Gifts</span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {correspondent.name} Executive Holiday Appreciation Program
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="py-6 space-y-5 text-center relative z-10">
          {/* Gift Box Presentation */}
          <div className="flex flex-col items-center justify-center">
            <div
              className={`w-28 h-28 rounded-3xl flex items-center justify-center transition-all duration-700 shadow-xl border ${
                hasClaimed
                  ? "bg-emerald-500/15 border-emerald-400/50 scale-105"
                  : "bg-gradient-to-tr from-rose-600 via-amber-500 to-rose-700 border-amber-300"
              }`}
            >
              {hasClaimed ? (
                <Sparkles className="w-14 h-14 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Gift className="w-14 h-14 text-white drop-shadow-md" />
              )}
            </div>

            <h4 className="text-lg font-black text-slate-900 dark:text-white mt-4 font-serif">
              {hasClaimed
                ? "Holiday Gift Box Unwrapped!"
                : `${correspondent.holidayGift.title}`}
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm mt-1">
              {hasClaimed
                ? `Your $${correspondent.holidayGift.cashBonus.toFixed(
                    2
                  )} Holiday Cash Bonus has been credited directly to your Operating Checking balance.`
                : correspondent.holidayGift.luxuryGiftDesc}
            </p>
          </div>

          {/* Perks Grid */}
          <div className="grid grid-cols-2 gap-2.5 text-left text-xs">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                CASH BONUS DEPOSIT
              </span>
              <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm">
                +{formatCurrency(correspondent.holidayGift.cashBonus)}
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">Direct Checking Credit</span>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                SEASONAL REWARDS
              </span>
              <span className="font-bold text-amber-600 dark:text-amber-300 text-sm">
                {correspondent.holidayGift.pointsMultiplier}
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">Zero Foreign FX Fees</span>
            </div>
          </div>

          {/* Exclusive Luxury Concierge Hamper Item */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-amber-300 dark:border-amber-500/20 text-left text-xs flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Sparkles className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" />
              <div>
                <span className="font-bold text-slate-900 dark:text-white block">
                  {correspondent.holidayGift.luxuryGiftName}
                </span>
                <span className="text-[10px] text-slate-600 dark:text-slate-400">
                  Complimentary holiday parcel dispatched to verified address
                </span>
              </div>
            </div>
            <span className="px-2 py-1 rounded bg-amber-400/20 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
              DELIVERED
            </span>
          </div>
        </div>

        {/* Footer Action */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2 relative z-10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
          {!hasClaimed && (
            <button
              type="button"
              onClick={onUnwrapPresent}
              className="bank-btn-gold px-5 py-2 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5"
            >
              <Gift className="w-3.5 h-3.5" />
              <span>Unwrap $500 Holiday Bonus</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// 5. STAFF AWARDS & RECOGNITION MODAL
// -------------------------------------------------------------
interface StaffAwardsModalProps {
  isOpen: boolean;
  onClose: () => void;
  correspondent: CorrespondentBankDetails;
  showNotice: (msg: string) => void;
}

export const StaffAwardsModal: React.FC<StaffAwardsModalProps> = ({
  isOpen,
  onClose,
  correspondent,
  showNotice,
}) => {
  const [ratedStaff, setRatedStaff] = useState<Record<string, number>>({});
  const [submittedNotes, setSubmittedNotes] = useState<Record<string, boolean>>({});

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
      <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-xl w-full p-6 text-slate-900 dark:text-white shadow-2xl relative overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-yellow-500/15 text-yellow-600 dark:text-yellow-400 border border-yellow-500/30">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Staff Awards & Client Commendations</span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {correspondent.name} Quarterly Wealth Advisory Merit Board
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="py-4 space-y-3.5 overflow-y-auto pr-1 flex-1 text-xs">
          <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">
            Recognize and award excellence across your private banking advisory and compliance
            operations. Client reviews directly influence quarterly advisory bonuses.
          </p>

          <div className="space-y-3">
            {correspondent.staffRoster.map((staff) => {
              const currentRating = ratedStaff[staff.id] || staff.rating;
              const hasSubmitted = submittedNotes[staff.id];

              return (
                <div
                  key={staff.id}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/30 flex items-center justify-center font-bold text-amber-700 dark:text-amber-300">
                        {staff.name.charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-white text-xs">{staff.name}</h4>
                        <p className="text-slate-600 dark:text-slate-400 text-[11px]">{staff.role}</p>
                        <p className="text-slate-500 text-[10px]">{staff.department}</p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-400/20 text-amber-700 dark:text-amber-300 border border-amber-400/30">
                      {staff.badge}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-white/5 flex items-center justify-between text-[11px]">
                    <span className="text-slate-600 dark:text-slate-400">{staff.accolade}</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => {
                            setRatedStaff((prev) => ({ ...prev, [staff.id]: star }));
                            showNotice(`Awarded ${star} stars to ${staff.name}.`);
                          }}
                          className="cursor-pointer"
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              star <= currentRating
                                ? "text-amber-400 fill-amber-400"
                                : "text-slate-300 dark:text-slate-600"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={hasSubmitted}
                      onClick={() => {
                        setSubmittedNotes((prev) => ({ ...prev, [staff.id]: true }));
                        showNotice(`Commendation formally filed with ${correspondent.name} Executive Board.`);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      {hasSubmitted ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          <span>Commendation Submitted</span>
                        </>
                      ) : (
                        <>
                          <Award className="w-3 h-3 text-amber-500 dark:text-amber-400" />
                          <span>Submit Official Commendation</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-bold cursor-pointer"
          >
            Close Board
          </button>
        </div>
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// 6. REGULATED BETTING & SPORTSBOOK CORRIDOR MODAL
// -------------------------------------------------------------
interface BettingCorridorModalProps {
  isOpen: boolean;
  onClose: () => void;
  correspondent: CorrespondentBankDetails;
  activeAccount: Account;
  bettingBalance: number;
  formatCurrency: (val: number) => string;
  onDepositToBetting: (amt: number) => void;
  onWithdrawFromBetting: (amt: number) => void;
  showNotice: (msg: string) => void;
}

export const BettingCorridorModal: React.FC<BettingCorridorModalProps> = ({
  isOpen,
  onClose,
  correspondent,
  activeAccount,
  bettingBalance,
  formatCurrency,
  onDepositToBetting,
  onWithdrawFromBetting,
  showNotice,
}) => {
  const [depositAmount, setDepositAmount] = useState<string>("500");
  const [withdrawAmount, setWithdrawAmount] = useState<string>("500");
  const [selectedSport, setSelectedSport] = useState<string>("all");
  const [activeTab, setActiveTab] = useState<"wallet" | "sportsbook">("wallet");
  const [simulatedBets, setSimulatedBets] = useState<
    { id: string; match: string; pick: string; stake: number; odds: number; status: "WON" | "PENDING" }[]
  >([]);

  const SPORTS_EVENTS = [
    {
      id: "ev1",
      sport: "Soccer",
      match: "Arsenal vs Real Madrid",
      time: "Live 64'",
      pickA: "Arsenal (+140)",
      pickB: "Real Madrid (+190)",
      pickDraw: "Draw (+220)",
      oddsA: 2.4,
      oddsB: 2.9,
    },
    {
      id: "ev2",
      sport: "NFL",
      match: "Kansas City Chiefs vs San Francisco 49ers",
      time: "Tonight 8:15 PM EST",
      pickA: "KC Chiefs (-110)",
      pickB: "SF 49ers (+105)",
      pickDraw: "Over 47.5 (-105)",
      oddsA: 1.91,
      oddsB: 2.05,
    },
    {
      id: "ev3",
      sport: "NBA",
      match: "Boston Celtics vs Los Angeles Lakers",
      time: "Tomorrow 7:30 PM",
      pickA: "Celtics -4.5 (-115)",
      pickB: "Lakers +4.5 (-105)",
      pickDraw: "Over 224.5 (-110)",
      oddsA: 1.87,
      oddsB: 1.95,
    },
  ];

  if (!isOpen) return null;

  const handlePlaceBet = (match: string, pick: string, odds: number) => {
    const stake = 100;
    if (bettingBalance < stake) {
      showNotice("Insufficient betting corridor balance. Please deposit from checking first.");
      return;
    }

    onWithdrawFromBetting(stake); // stake deduction

    const isWin = Math.random() > 0.45;
    const payout = isWin ? Math.round(stake * odds) : 0;

    const betRecord = {
      id: `bet_${Date.now()}`,
      match,
      pick,
      stake,
      odds,
      status: (isWin ? "WON" : "PENDING") as "WON" | "PENDING",
    };

    setSimulatedBets((prev) => [betRecord, ...prev]);

    if (isWin) {
      setTimeout(() => {
        onDepositToBetting(payout);
        showNotice(`🎉 Bet WON! ${match} (${pick}) paid out ${formatCurrency(payout)} directly!`);
      }, 1200);
    } else {
      showNotice(`Bet Placed: $${stake} on ${match} (${pick}).`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
      <div className="bg-white dark:bg-slate-950 border border-purple-300 dark:border-purple-500/40 rounded-3xl max-w-xl w-full p-6 text-slate-900 dark:text-white shadow-2xl relative overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 relative z-10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/30">
              <Dice5 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Regulated Gaming & Sportsbook Liquidity Corridor</span>
                <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30">
                  FEDWIRE RAPID
                </span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Partnered clearing with {correspondent.bettingCorridor.partnerName} · Licensed Gaming
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-2 pt-3 pb-2 border-b border-slate-200 dark:border-slate-800/80 relative z-10">
          <button
            type="button"
            onClick={() => setActiveTab("wallet")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === "wallet"
                ? "bg-purple-600 text-white shadow-sm"
                : "bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
            }`}
          >
            Corridor Liquidity & Wallets
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("sportsbook")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === "sportsbook"
                ? "bg-purple-600 text-white shadow-sm"
                : "bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
            }`}
          >
            Live Sports Odds & Wagers
          </button>
        </div>

        {/* Content */}
        <div className="py-4 space-y-4 overflow-y-auto pr-1 flex-1 text-xs relative z-10">
          {/* Liquidity Strip */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-purple-200 dark:border-purple-500/30 grid grid-cols-2 gap-3 items-center">
            <div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-widest block font-bold">
                SPORTSBOOK WALLET LIQUIDITY
              </span>
              <p className="font-mono text-xl font-black text-purple-700 dark:text-purple-300 mt-0.5 tabular-nums">
                {formatCurrency(bettingBalance)}
              </p>
              <span className="text-[10px] text-slate-500">
                Direct ACH via {correspondent.name}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-widest block font-bold">
                CHECKING OPERATING BALANCE
              </span>
              <p className="font-mono text-xl font-black text-slate-900 dark:text-white mt-0.5 tabular-nums">
                {formatCurrency(activeAccount.balance || 0)}
              </p>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400">Available to Transfer</span>
            </div>
          </div>

          {activeTab === "wallet" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Deposit to Sportsbook Box */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <span className="font-bold text-slate-900 dark:text-white text-xs block">
                  Fund Sportsbook Corridor
                </span>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-tight">
                  Instantly debit Operating Checking and credit Regulated Sportsbook wallet.
                </p>

                <div className="space-y-1.5">
                  <label className="text-slate-600 dark:text-slate-400 text-[10px] block">Amount to Deposit ($):</label>
                  <input
                    type="number"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-mono text-xs focus:outline-none focus:border-purple-400"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const amt = parseFloat(depositAmount);
                    if (amt > 0) onDepositToBetting(amt);
                  }}
                  className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Deposit Funds</span>
                </button>
              </div>

              {/* Withdraw Winnings Box */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <span className="font-bold text-slate-900 dark:text-white text-xs block">
                  Withdraw Winnings to Checking
                </span>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-tight">
                  Same-day settlement of gaming balances back into your checking account.
                </p>

                <div className="space-y-1.5">
                  <label className="text-slate-600 dark:text-slate-400 text-[10px] block">Amount to Withdraw ($):</label>
                  <input
                    type="number"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-mono text-xs focus:outline-none focus:border-purple-400"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const amt = parseFloat(withdrawAmount);
                    if (amt > 0) onWithdrawFromBetting(amt);
                  }}
                  className="w-full py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-200 font-bold text-xs cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Withdraw Winnings</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <span className="font-bold text-slate-700 dark:text-slate-300 text-xs block">
                Featured Live & Upcoming Matches:
              </span>

              <div className="space-y-2.5">
                {SPORTS_EVENTS.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                  >
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-700 dark:text-purple-300 font-bold">
                        {ev.sport}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">{ev.time}</span>
                    </div>

                    <h4 className="font-bold text-slate-900 dark:text-white text-xs">{ev.match}</h4>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handlePlaceBet(ev.match, ev.pickA, ev.oddsA)}
                        className="p-2 rounded-xl bg-white dark:bg-slate-950 hover:bg-purple-50 dark:hover:bg-purple-950/60 border border-slate-200 dark:border-slate-800 hover:border-purple-400 text-left cursor-pointer transition-colors"
                      >
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">{ev.pickA}</div>
                        <div className="font-mono font-bold text-purple-700 dark:text-purple-300 text-xs mt-0.5">
                          {ev.oddsA}x Payout ($100 → ${Math.round(100 * ev.oddsA)})
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handlePlaceBet(ev.match, ev.pickB, ev.oddsB)}
                        className="p-2 rounded-xl bg-white dark:bg-slate-950 hover:bg-purple-50 dark:hover:bg-purple-950/60 border border-slate-200 dark:border-slate-800 hover:border-purple-400 text-left cursor-pointer transition-colors"
                      >
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">{ev.pickB}</div>
                        <div className="font-mono font-bold text-purple-700 dark:text-purple-300 text-xs mt-0.5">
                          {ev.oddsB}x Payout ($100 → ${Math.round(100 * ev.oddsB)})
                        </div>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between relative z-10 text-[11px] text-slate-600 dark:text-slate-400">
          <span>Responsible Gaming 21+ · Licensed Partner Rail</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-bold cursor-pointer"
          >
            Close Corridor
          </button>
        </div>
      </div>
    </div>
  );
};
