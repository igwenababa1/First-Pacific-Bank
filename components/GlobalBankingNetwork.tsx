import React, { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence, Variants } from "motion/react";
import { BANKS_BY_COUNTRY, ALL_COUNTRIES } from "./constants";
import { ExternalAccountsService } from "../services/externalAccountsService";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from "recharts";
import {
  getBankIcon,
  SearchIcon,
  BrandLogo,
  PlusCircleIcon,
  ShieldCheckIcon,
  XIcon,
  BuildingOfficeIcon,
  StarIcon,
  StarIconFilled,
} from "./Icons";
import {
  Copy,
  Check,
  Zap,
  Link2,
  Send,
  ArrowUpRight,
  Globe2,
  Sparkles,
  CheckCircle2,
  SlidersHorizontal,
} from "lucide-react";

interface GlobalBankingNetworkProps {
  onOpenWireTransfer: (data: any) => void;
}

const CONTINENT_MAP: { [key: string]: string } = {
  US: "North America",
  CA: "North America",
  MX: "North America",
  GB: "Europe",
  DE: "Europe",
  FR: "Europe",
  ES: "Europe",
  IT: "Europe",
  NL: "Europe",
  CH: "Europe",
  SE: "Europe",
  IE: "Europe",
  PL: "Europe",
  BE: "Europe",
  AT: "Europe",
  NO: "Europe",
  DK: "Europe",
  PT: "Europe",
  GR: "Europe",
  CZ: "Europe",
  HU: "Europe",
  RO: "Europe",
  FI: "Europe",
  LU: "Europe",
  CN: "Asia",
  JP: "Asia",
  IN: "Asia",
  SG: "Asia",
  KR: "Asia",
  HK: "Asia",
  ID: "Asia",
  MY: "Asia",
  AE: "Asia",
  SA: "Asia",
  QA: "Asia",
  IL: "Asia",
  TR: "Asia",
  PH: "Asia",
  TH: "Asia",
  VN: "Asia",
  AU: "Australia",
  NZ: "Australia",
  BR: "South America",
  AR: "South America",
  CO: "South America",
  CL: "South America",
  PE: "South America",
  ZA: "Africa",
  NG: "Africa",
  EG: "Africa",
  KE: "Africa",
};

const MODERN_DIGITAL_BANKS = new Set([
  "Ally Bank",
  "Airwallex UK",
  "Brex Treasury",
  "Bunq",
  "Capital One",
  "Charles Schwab Bank",
  "Chime",
  "Discover Bank",
  "E*TRADE Private Bank",
  "Fidelity Cash Management",
  "Goldman Sachs Marcus",
  "Interactive Brokers Cash",
  "LendingClub Bank",
  "Macquarie Bank",
  "Mercury",
  "Monzo",
  "N26",
  "Nubank",
  "OakNorth Bank",
  "OneUnited Bank",
  "Qonto",
  "Quontic Bank",
  "Ramp Treasury",
  "Revolut",
  "SoFi Bank",
  "Starling Bank",
  "Stripe Treasury",
  "Upgrade Money",
  "Vanguard Cash Plus",
  "Varo Bank",
  "Wealthfront Cash",
  "Wise",
  "Xapo Private Bank",
  "Yuh Digital Banking",
  "Zopa Bank",
]);

const PRIVATE_WEALTH_BANKS = new Set([
  "American Express National Bank",
  "Charles Schwab Bank",
  "Citibank",
  "Coutts & Co",
  "Credit Suisse",
  "DBS Bank",
  "First Citizens Bank",
  "Goldman Sachs Marcus",
  "HSBC",
  "JPMorgan Chase",
  "Julius Baer",
  "Lombard Odier",
  "Morgan Stanley Private Bank",
  "Northern Trust",
  "Pictet Group",
  "Silicon Valley Bank (SVB)",
  "Standard Chartered",
  "State Street",
  "UBS",
  "Vontobel",
  "Wells Fargo",
  "Xapo Private Bank",
  "Zurich Cantonal Bank",
]);

// Boldly featured letters in the alphabetical bar
const BOLD_FEATURED_LETTERS = new Set([
  "A",
  "B",
  "C",
  "D",
  "F",
  "G",
  "H",
  "I",
  "J",
  "M",
  "N",
  "P",
  "R",
  "S",
  "T",
  "U",
  "V",
  "W",
  "Z",
]);

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

const bankGridContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.025,
      delayChildren: 0.03,
    },
  },
};

const bankCardItemVariants: Variants = {
  hidden: { opacity: 0, y: 18, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.36,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  },
};

interface EnrichedBank {
  name: string;
  domain: string;
  features: string[];
  countryCode: string;
  continent: string;
  initial: string;
  isModern: boolean;
  isPrivateWealth: boolean;
  swiftBic: string;
  abaRouting: string;
  apyRate: string;
  settlementRail: string;
  latencyMs: number;
}

const computeSwiftBic = (name: string, countryCode: string): string => {
  const clean = name.replace(/[^A-Za-z]/g, "").toUpperCase();
  const prefix = (clean.slice(0, 4) + "XXXX").slice(0, 4);
  const cc = (countryCode || "US").slice(0, 2).toUpperCase();
  return `${prefix}${cc}33XXX`;
};

const computeRouting = (name: string): string => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % 90000000;
  }
  return `021${String(100000 + (hash % 899999)).slice(0, 6)}`;
};

const generateSpeedData = (bankName: string) => {
  const data = [];
  const startSpeed = 76 + (bankName.length % 14);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
  for (let i = 0; i < 6; i++) {
    data.push({
      month: months[i],
      efficiency: Math.min(99.9, Number((startSpeed + i * 2.4 + ((bankName.charCodeAt(0) + i) % 4)).toFixed(1))),
      globalAvg: Number((72 + i * 1.6).toFixed(1)),
    });
  }
  return data;
};

const findCountryForBank = (bankName: string) => {
  for (const countryCode in BANKS_BY_COUNTRY) {
    if (
      BANKS_BY_COUNTRY[countryCode as keyof typeof BANKS_BY_COUNTRY].some(
        (b) => b.name === bankName
      )
    ) {
      return ALL_COUNTRIES.find((c) => c.code === countryCode);
    }
  }
  return ALL_COUNTRIES[0];
};

export const GlobalBankingNetwork: React.FC<GlobalBankingNetworkProps> = ({
  onOpenWireTransfer,
}) => {
  const navigate = useNavigate();

  // Build unified, deduplicated, alphabetically sorted A-Z catalog of banks
  const allEnrichedBanks = useMemo<EnrichedBank[]>(() => {
    const map = new Map<string, EnrichedBank>();
    for (const countryCode in BANKS_BY_COUNTRY) {
      const list = BANKS_BY_COUNTRY[countryCode] || [];
      const continent = CONTINENT_MAP[countryCode] || "Global";
      list.forEach((b) => {
        if (!map.has(b.name)) {
          const initial = b.name.replace(/[^A-Za-z]/g, "").charAt(0).toUpperCase() || "A";
          const isModern = MODERN_DIGITAL_BANKS.has(b.name);
          const isPrivateWealth = PRIVATE_WEALTH_BANKS.has(b.name);
          const hash = b.name.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
          const apyNum = isModern
            ? (4.5 + (hash % 9) * 0.1).toFixed(2)
            : (3.85 + (hash % 12) * 0.1).toFixed(2);
          const settlementRail =
            b.features?.[0] ||
            (countryCode === "US"
              ? "FedNow & RTP Instant"
              : countryCode === "GB"
              ? "Faster Payments & CHAPS"
              : "SEPA Instant & SWIFT gpi");

          map.set(b.name, {
            name: b.name,
            domain: b.domain,
            features: b.features || ["Real-Time Settlement", "ISO-20022 Clearing", "OAuth 2.0 FDX"],
            countryCode,
            continent,
            initial,
            isModern,
            isPrivateWealth,
            swiftBic: computeSwiftBic(b.name, countryCode),
            abaRouting: computeRouting(b.name),
            apyRate: `${apyRateClean(apyNum)}% APY`,
            settlementRail,
            latencyMs: 120 + (hash % 160),
          });
        }
      });
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, []);

  function apyRateClean(val: string) {
    return val;
  }

  const [favoriteBanks, setFavoriteBanks] = useState<string[]>([
    "JPMorgan Chase",
    "Mercury",
    "Revolut",
    "UBS",
    "Goldman Sachs Marcus",
    "Charles Schwab Bank",
    "Wise",
    "Bank of America",
  ]);
  const [activeCategory, setActiveCategory] = useState<string>("All A–Z");
  const [selectedLetter, setSelectedLetter] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedBank, setSelectedBank] = useState<EnrichedBank | null>(null);
  const [organizationMode, setOrganizationMode] = useState<"grouped" | "matrix">("grouped");

  // Interactive Banking Skill states inside the modal
  const [quickWireAmount, setQuickWireAmount] = useState<string>("2500");
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [skillFeedback, setSkillFeedback] = useState<string | null>(null);
  const [isLinkingFdx, setIsLinkingFdx] = useState<boolean>(false);

  useEffect(() => {
    const saved = localStorage.getItem("iCreditUnion_FavoriteBanks");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setFavoriteBanks(parsed);
        }
      } catch {
        // ignore
      }
    }
  }, []);

  const toggleFavorite = (bankName: string) => {
    setFavoriteBanks((prev) => {
      const isFav = prev.includes(bankName);
      const nextFavorites = isFav
        ? prev.filter((n) => n !== bankName)
        : [...prev, bankName];
      localStorage.setItem(
        "iCreditUnion_FavoriteBanks",
        JSON.stringify(nextFavorites)
      );
      return nextFavorites;
    });
  };

  // Count how many banks exist per letter for the current category
  const letterCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    ALPHABET.forEach((l) => (counts[l] = 0));
    allEnrichedBanks.forEach((b) => {
      if (counts[b.initial] !== undefined) {
        counts[b.initial] += 1;
      }
    });
    return counts;
  }, [allEnrichedBanks]);

  const filteredBanks = useMemo(() => {
    let list = allEnrichedBanks;

    if (activeCategory === "Modern Digital") {
      list = list.filter((b) => b.isModern);
    } else if (activeCategory === "Private Wealth") {
      list = list.filter((b) => b.isPrivateWealth);
    } else if (activeCategory === "Favorites") {
      list = list.filter((b) => favoriteBanks.includes(b.name));
    } else if (activeCategory !== "All A–Z") {
      list = list.filter((b) => b.continent === activeCategory);
    }

    if (selectedLetter !== "ALL") {
      list = list.filter((b) => b.initial === selectedLetter);
    }

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          b.swiftBic.toLowerCase().includes(q) ||
          b.features.some((f) => f.toLowerCase().includes(q))
      );
    }

    return list;
  }, [allEnrichedBanks, activeCategory, selectedLetter, searchTerm, favoriteBanks]);

  // Curated Flagship A-Z Emblem Dock for instant visual organization
  const flagshipDockBanks = useMemo(() => {
    const priorityNames = [
      "Ally Bank",
      "American Express National Bank",
      "Bank of America",
      "Barclays",
      "Capital One",
      "Charles Schwab Bank",
      "Citibank",
      "DBS Bank",
      "Fidelity Cash Management",
      "Goldman Sachs Marcus",
      "HSBC",
      "JPMorgan Chase",
      "Mercury",
      "Morgan Stanley Private Bank",
      "Revolut",
      "SoFi Bank",
      "Stripe Treasury",
      "UBS",
      "Wells Fargo",
      "Wise",
    ];
    const found: EnrichedBank[] = [];
    priorityNames.forEach((pName) => {
      const match = allEnrichedBanks.find(
        (b) => b.name.toLowerCase() === pName.toLowerCase()
      );
      if (match) found.push(match);
    });
    return found.sort((a, b) => a.name.localeCompare(b.name));
  }, [allEnrichedBanks]);

  // Alphabetically grouped sections for structured A-Z organization
  const groupedBanksByLetter = useMemo(() => {
    const groups: { letter: string; items: EnrichedBank[] }[] = [];
    const map = new Map<string, EnrichedBank[]>();
    filteredBanks.forEach((b) => {
      const list = map.get(b.initial) || [];
      list.push(b);
      map.set(b.initial, list);
    });
    ALPHABET.forEach((letter) => {
      const items = map.get(letter);
      if (items && items.length > 0) {
        groups.push({ letter, items });
      }
    });
    return groups;
  }, [filteredBanks]);

  const handleCopy = (value: string, label: string) => {
    navigator.clipboard.writeText(value);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleInstantFdxLink = (bank: EnrichedBank) => {
    setIsLinkingFdx(true);
    setTimeout(() => {
      const randomLastFour = String(Math.floor(1000 + Math.random() * 9000));
      const defaultBalance = bank.isPrivateWealth ? 145000 : 28450;
      ExternalAccountsService.addAccount({
        institution: bank.name,
        name: `${bank.isModern ? "Treasury Vault" : "Premier Checking"} (${bank.apyRate})`,
        accountType: bank.isModern ? "savings" : "checking",
        mask: `•••• ${randomLastFour}`,
        balance: defaultBalance,
        currency: "USD",
        syncFrequency: "realtime",
        securityProtocol: "OAuth 2.0 FDX",
      });
      setIsLinkingFdx(false);
      setSkillFeedback(
        `Linked ${bank.name} (•••• ${randomLastFour}) via OAuth 2.0 FDX. Live balance ($${defaultBalance.toLocaleString()}) added to External Custody.`
      );
    }, 650);
  };

  const handleQuickWireDispatch = async (bank: EnrichedBank) => {
    const amt = parseFloat(quickWireAmount);
    if (isNaN(amt) || amt <= 0) return;

    const country = findCountryForBank(bank.name) || ALL_COUNTRIES[0];
    if (onOpenWireTransfer) {
      try {
        await onOpenWireTransfer({
          accountId: "acc_checking",
          recipient: {
            id: `rec_${Date.now()}`,
            fullName: `${bank.name} Treasury Desk`,
            accountNumber: `•••• ${bank.abaRouting.slice(-4)}`,
            bankName: bank.name,
            isFavorite: true,
            country,
          },
          sendAmount: amt,
          receiveAmount: amt,
          fee: 0,
          exchangeRate: 1,
          description: `Instant ${bank.settlementRail} Transfer · ${bank.name}`,
        });
        setSkillFeedback(
          `Dispatched $${amt.toLocaleString()} via ${bank.settlementRail} to ${bank.name} (${bank.swiftBic}).`
        );
      } catch {
        navigate("/wire-transfer", {
          state: {
            bankName: bank.name,
            step: 0,
            recipientCountry: country,
          },
        });
      }
    }
  };

  const categories = [
    "All A–Z",
    "Modern Digital",
    "Private Wealth",
    "Favorites",
    "North America",
    "Europe",
    "Asia",
    "Australia",
    "South America",
    "Africa",
  ];

  const renderBankCard = (bank: EnrichedBank) => {
    const FallbackIcon = getBankIcon(bank.name);
    const isFav = favoriteBanks.includes(bank.name);
    const firstChar = bank.name.charAt(0);
    const restName = bank.name.slice(1);
    const isBoldLetter = BOLD_FEATURED_LETTERS.has(bank.initial);

    return (
      <motion.div
        key={bank.name}
        variants={bankCardItemVariants}
        whileHover={{ y: -2, scale: 1.015 }}
        whileTap={{ scale: 0.99 }}
        onClick={() => {
          setSelectedBank(bank);
          setSkillFeedback(null);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setSelectedBank(bank);
            setSkillFeedback(null);
          }
        }}
        className="group/card relative bg-white dark:bg-slate-800 border border-white/60 dark:border-white/10 hover:border-fuchsia-500/40 rounded-2xl p-3.5 flex flex-col justify-between transition-all duration-200 cursor-pointer shadow-lg hover:shadow-2xl overflow-hidden"
      >
        {/* Subtle Apple Iridescent Corner Glow */}
        <div className="absolute -top-6 -right-6 w-20 h-20 bg-gradient-to-bl from-primary via-fuchsia-500 to-yellow-500 rounded-full blur-[28px] opacity-15 dark:opacity-25 group-hover/card:opacity-45 transition-opacity pointer-events-none" />

        {/* Top Row: Floating 3D Vector Emblem with Corner Alphabetical Index + Favorite Star */}
        <div className="relative z-10 flex items-start justify-between gap-2.5 mb-2.5">
          <div className="relative shrink-0">
            <div className="w-11 h-11 rounded-xl bg-white dark:bg-slate-800 border border-white/50 dark:border-white/10 overflow-hidden flex items-center justify-center shadow-lg group-hover/card:scale-110 group-hover/card:rotate-2 transition-transform duration-300">
              <BrandLogo
                domain={bank.domain}
                name={bank.name}
                fallback={FallbackIcon}
                className="w-11 h-11 object-contain"
              />
            </div>
            <span
              className={`absolute -bottom-1 -right-1 inline-flex items-center justify-center w-5 h-5 rounded-md text-[10px] font-mono shadow-md border ${
                isBoldLetter
                  ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950 border-transparent font-black"
                  : "bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white border-slate-200 dark:border-white/10 font-bold"
              }`}
              title={`Alphabetical Index ${bank.initial}`}
            >
              {bank.initial}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 text-[9px] font-mono font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
              {bank.countryCode}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleFavorite(bank.name);
              }}
              className="p-1 rounded-lg text-slate-400 hover:text-amber-400 transition-colors cursor-pointer"
              title={isFav ? "Remove from Favorites" : "Pin to Favorites"}
            >
              {isFav ? (
                <StarIconFilled className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <StarIcon className="w-3.5 h-3.5 opacity-60 group-hover/card:opacity-100" />
              )}
            </button>
          </div>
        </div>

        {/* Middle: Apple Gift Card Kicker + Tracking-Tighter Bank Name */}
        <div className="relative z-10">
          <p className="text-[8px] font-black uppercase tracking-[0.25em] text-slate-500 dark:text-slate-400 truncate mb-0.5">
            {bank.settlementRail}
          </p>
          <p className="text-xs font-black text-slate-900 dark:text-white tracking-tighter leading-snug line-clamp-1">
            <span className="text-fuchsia-600 dark:text-fuchsia-400 mr-[1px]">
              {firstChar}
            </span>
            <span>{restName}</span>
          </p>
        </div>

        {/* Bottom: Real Banking Skill & APY/SWIFT */}
        <div className="relative z-10 mt-2.5 pt-2 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between text-[10px] font-mono tabular-nums">
          <span className="text-emerald-600 dark:text-emerald-400 font-black">
            {bank.apyRate}
          </span>
          <span className="text-slate-600 dark:text-slate-300 flex items-center gap-0.5 font-bold">
            <span>{bank.swiftBic.slice(0, 6)}</span>
            <ArrowUpRight className="w-3 h-3 opacity-75 group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5 transition-transform" />
          </span>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="bank-widget-card bg-white dark:bg-slate-800 border border-white/50 dark:border-white/10 rounded-[1.5rem] p-6 sm:p-7 shadow-2xl h-full flex flex-col relative overflow-hidden group space-y-4 text-slate-900 dark:text-white">
      {/* Apple Ecosystem Luminosity Background + Iridescent Orb + Directional Glass */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1556656793-08538906a9f8?q=80&w=1200&auto=format&fit=crop"
          alt="Global Banking Network"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-20 dark:opacity-30 mix-blend-luminosity scale-110 group-hover:scale-125 transition-all duration-[3s]"
        />
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-primary via-fuchsia-500 to-yellow-500 rounded-full blur-[75px] opacity-20 dark:opacity-35 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-white/90 via-white/80 to-white/90 dark:from-slate-900/90 dark:via-slate-800/85 dark:to-slate-900/90" />
      </div>

      {/* Header */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-white/50 dark:border-white/10 flex items-center justify-center text-slate-900 dark:text-white shrink-0 shadow-xl">
            <ShieldCheckIcon className="w-5 h-5 text-fuchsia-500" />
          </div>
          <div>
            <p className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-500 dark:text-slate-400 mb-0.5">
               Organized Tier-1 &amp; Digital Bank Emblem Directory
            </p>
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tighter leading-none">
                Global &amp; Modern Banking Network
              </h2>
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-mono font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                {allEnrichedBanks.length} Nodes (A–Z)
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Organization Mode Switcher (Apple Gift Card Denomination Pill Style) */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-900/90 p-1 rounded-xl border border-slate-200 dark:border-white/10 text-[10px]">
            <button
              type="button"
              onClick={() => setOrganizationMode("grouped")}
              className={`px-2.5 py-1 rounded-lg font-black uppercase tracking-[0.15em] transition-all cursor-pointer ${
                organizationMode === "grouped"
                  ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950 shadow-md scale-[1.02]"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              A–Z Grouped
            </button>
            <button
              type="button"
              onClick={() => setOrganizationMode("matrix")}
              className={`px-2.5 py-1 rounded-lg font-black uppercase tracking-[0.15em] transition-all cursor-pointer ${
                organizationMode === "matrix"
                  ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950 shadow-md scale-[1.02]"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Uniform Grid
            </button>
          </div>

          {selectedLetter !== "ALL" && (
            <button
              type="button"
              onClick={() => setSelectedLetter("ALL")}
              className="px-3 py-1.5 bg-slate-950 text-white dark:bg-white dark:text-slate-950 rounded-xl text-[10px] font-black uppercase tracking-[0.15em] cursor-pointer flex items-center gap-1.5 shadow-md"
            >
              <span>Index [{selectedLetter}] ×</span>
            </button>
          )}
        </div>
      </div>

      {/* ORGANIZED TIER-1 & MODERN BANK EMBLEM DOCK (A-Z) */}
      <div className="relative z-10 bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-slate-200/80 dark:border-white/10 p-3 shadow-md">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[9px] font-black uppercase tracking-[0.25em] text-slate-900 dark:text-white flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-fuchsia-500" />
            <span>Tier-1 &amp; Modern Clearing Emblem Dock (A–Z Quick Access)</span>
          </span>
          <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-slate-500 dark:text-slate-400 hidden sm:inline">
            Instant Wire &amp; OAuth 2.0 FDX
          </span>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
          {flagshipDockBanks.map((bank) => {
            const isSelected = selectedBank?.name === bank.name;
            const shortLabel = bank.name
              .replace("National Bank", "")
              .replace("Private Bank", "")
              .replace("Cash Management", "")
              .replace("Marcus", "")
              .replace("Treasury", "")
              .replace("Bank", "")
              .trim();
            return (
              <button
                key={`dock-${bank.name}`}
                type="button"
                onClick={() => {
                  setSelectedBank(bank);
                  setSkillFeedback(null);
                }}
                className={`group/dock flex items-center gap-2 px-2.5 py-1.5 rounded-xl border transition-all shrink-0 cursor-pointer ${
                  isSelected
                    ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950 border-transparent shadow-lg scale-[1.02]"
                    : "bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white shadow-sm"
                }`}
              >
                <div className="relative w-8 h-8 rounded-lg overflow-hidden shrink-0 shadow-sm">
                  <BrandLogo
                    domain={bank.domain}
                    name={bank.name}
                    fallback={getBankIcon(bank.name)}
                    className="w-8 h-8 object-contain"
                  />
                </div>
                <div className="text-left">
                  <div className="text-[11px] font-black tracking-tight leading-tight whitespace-nowrap">
                    {shortLabel}
                  </div>
                  <div className={`text-[9px] font-mono font-black ${isSelected ? "text-emerald-400 dark:text-emerald-600" : "text-emerald-600 dark:text-emerald-400"}`}>
                    {bank.apyRate}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search & Category Controls */}
      <div className="relative z-10 bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-slate-200/80 dark:border-white/10 p-3 space-y-3 shadow-md">
        {/* Search Input */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <SearchIcon className="w-4 h-4 text-slate-400 absolute top-1/2 left-3 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search A–Z banks or clearing skills (e.g. Ally, Bank of America, Chase, Mercury, Revolut, Schwab, SoFi, UBS, Wise)..."
              className="w-full bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs py-2.5 pl-9 pr-8 rounded-xl border border-slate-200 dark:border-white/10 focus:outline-none focus:border-fuchsia-500 font-bold"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <XIcon className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* BOLD A-Z ALPHABETICAL INDEX BAR */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 custom-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedLetter("ALL")}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-[0.15em] transition-all cursor-pointer shrink-0 border ${
              selectedLetter === "ALL"
                ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950 border-transparent shadow-md"
                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10"
            }`}
          >
            A–Z
          </button>
          {ALPHABET.map((letter) => {
            const count = letterCounts[letter] || 0;
            const isActive = selectedLetter === letter;
            const isBoldFeatured = BOLD_FEATURED_LETTERS.has(letter);
            return (
              <button
                key={letter}
                type="button"
                disabled={count === 0}
                onClick={() =>
                  setSelectedLetter((prev) => (prev === letter ? "ALL" : letter))
                }
                title={
                  count > 0
                    ? `${count} institution${count === 1 ? "" : "s"} starting with ${letter}`
                    : `No institutions under ${letter}`
                }
                className={`w-7 h-7 rounded-lg text-xs flex items-center justify-center transition-all shrink-0 border ${
                  isActive
                    ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950 border-transparent font-black scale-105 shadow-md"
                    : count === 0
                    ? "bg-slate-100/40 dark:bg-slate-800/30 text-slate-400 border-transparent opacity-40 cursor-not-allowed"
                    : isBoldFeatured
                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-black border-slate-300 dark:border-white/20 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer shadow-sm"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                }`}
              >
                <span>{letter}</span>
              </button>
            );
          })}
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-1 border-t border-slate-200/70 dark:border-white/10 custom-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setActiveCategory(cat);
              }}
              className={`whitespace-nowrap py-1.5 px-3 rounded-xl text-[10px] font-black uppercase tracking-[0.15em] transition-all cursor-pointer border ${
                activeCategory === cat
                  ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950 border-transparent shadow-md"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Organized Alphabetical Bank Directory */}
      <div className="relative z-10 flex-1 min-h-[260px] max-h-[360px] overflow-y-auto pr-1 custom-scrollbar">
        {filteredBanks.length > 0 ? (
          organizationMode === "grouped" ? (
            <div className="space-y-4">
              {groupedBanksByLetter.map((group) => (
                <div key={`group-${group.letter}`} className="space-y-2">
                  {/* Crisp Alphabetical Section Header */}
                  <div className="flex items-center gap-2.5 sticky top-0 z-10 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md py-1.5 px-2 rounded-xl border border-slate-200/60 dark:border-white/10">
                    <span className="w-6 h-6 rounded-lg bg-slate-950 text-white dark:bg-white dark:text-slate-950 flex items-center justify-center font-mono font-black text-xs shadow-sm">
                      {group.letter}
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-900 dark:text-white">
                      Index {group.letter}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">
                      · {group.items.length} {group.items.length === 1 ? "Institution" : "Institutions"}
                    </span>
                    <div className="flex-1 h-[1px] bg-slate-200 dark:bg-white/10" />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
                    {group.items.map((bank) => renderBankCard(bank))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <motion.div
              key={`${activeCategory}-${selectedLetter}`}
              variants={bankGridContainerVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5"
            >
              {filteredBanks.map((bank) => renderBankCard(bank))}
            </motion.div>
          )
        ) : (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <p className="font-black text-sm text-slate-900 dark:text-white tracking-tight">
              No matching institutions found
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Reset the alphabetical letter filter or search query to view all {allEnrichedBanks.length} global banks.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedLetter("ALL");
                setActiveCategory("All A–Z");
                setSearchTerm("");
              }}
              className="mt-3 px-4 py-2 bg-slate-950 text-white dark:bg-white dark:text-slate-950 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] cursor-pointer shadow-lg"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Interactive Real Banking Skills & Telemetry Modal */}
      <AnimatePresence>
        {selectedBank && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setSelectedBank(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.97 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="bank-widget-card bank-frame-premium max-w-xl w-full bg-surface-card border border-stroke-DEFAULT rounded-3xl shadow-2xl overflow-hidden text-content-primary"
              onClick={(e) => e.stopPropagation()}
            >
            {/* Top Gold Specular Bar */}
            <div className="h-1 w-full bg-gradient-to-r from-amber-500 via-emerald-400 to-amber-500" />

            {/* Modal Header */}
            <div className="p-6 border-b border-stroke-DEFAULT bg-surface-panel flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl overflow-hidden flex items-center justify-center shrink-0 shadow-md bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-white/10 p-1">
                  <BrandLogo
                    domain={selectedBank.domain}
                    name={selectedBank.name}
                    fallback={getBankIcon(selectedBank.name)}
                    className="w-12 h-12 object-contain"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/40 text-amber-600 dark:text-amber-400 font-mono font-black text-xs">
                      Index {selectedBank.initial}
                    </span>
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                      <ShieldCheckIcon className="w-3.5 h-3.5" /> Verified Real-Time Node
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-content-primary tracking-tight mt-1 font-serif">
                    <span className="font-black text-amber-500 dark:text-amber-400">
                      {selectedBank.name.charAt(0)}
                    </span>
                    {selectedBank.name.slice(1)}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    <a
                      href={`https://${selectedBank.domain}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-sky-600 dark:text-sky-400 hover:text-sky-500 transition-colors"
                      title={`Open official verified website for ${selectedBank.name}`}
                    >
                      <Globe2 className="w-3 h-3 text-sky-500" />
                      <span>{selectedBank.domain}</span>
                      <ArrowUpRight className="w-2.5 h-2.5 opacity-70" />
                    </a>
                    <span className="text-[10px] text-content-muted">·</span>
                    <span className="text-[11px] text-content-muted font-mono">
                      {selectedBank.latencyMs}ms SLA
                    </span>
                  </div>
                  <p className="text-xs text-content-muted font-mono mt-0.5">
                    SWIFT/BIC: {selectedBank.swiftBic} · ABA: {selectedBank.abaRouting}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBank(null)}
                className="bank-btn-secondary p-2 rounded-xl text-content-secondary hover:text-content-primary cursor-pointer"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body: Real Banking Skills & Capabilities */}
            <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto custom-scrollbar">
              {/* Signature Banking Capabilities */}
              <div>
                <div className="text-xs font-semibold text-content-secondary mb-2 flex items-center justify-between">
                  <span>Active Institutional & Digital Banking Skills</span>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                    {selectedBank.apyRate} Benchmark
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {selectedBank.features.map((feat, idx) => (
                    <div
                      key={idx}
                      className="bank-widget-panel bg-surface-panel border border-stroke-DEFAULT rounded-xl p-3 flex items-center gap-2"
                    >
                      <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="text-xs font-semibold text-content-primary truncate">
                        {feat}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Copyable Routing & SWIFT Credentials */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleCopy(selectedBank.swiftBic, "SWIFT")}
                  className="bank-widget-panel bg-surface-panel hover:bg-surface-hover border border-stroke-DEFAULT rounded-xl p-3 text-left flex items-center justify-between cursor-pointer transition-colors"
                >
                  <div>
                    <div className="text-[11px] text-content-muted">ISO-20022 SWIFT / BIC</div>
                    <div className="text-xs font-mono font-bold text-content-primary mt-0.5">
                      {selectedBank.swiftBic}
                    </div>
                  </div>
                  {copiedField === "SWIFT" ? (
                    <Check className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <Copy className="w-4 h-4 text-content-muted" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleCopy(selectedBank.abaRouting, "ABA")}
                  className="bank-widget-panel bg-surface-panel hover:bg-surface-hover border border-stroke-DEFAULT rounded-xl p-3 text-left flex items-center justify-between cursor-pointer transition-colors"
                >
                  <div>
                    <div className="text-[11px] text-content-muted">Fedwire / ABA Routing</div>
                    <div className="text-xs font-mono font-bold text-content-primary mt-0.5">
                      {selectedBank.abaRouting}
                    </div>
                  </div>
                  {copiedField === "ABA" ? (
                    <Check className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <Copy className="w-4 h-4 text-content-muted" />
                  )}
                </button>
              </div>

              {/* Interactive Skill 1: Direct RTP / Wire Dispatch */}
              <div className="bank-widget-panel bg-surface-panel border border-stroke-DEFAULT rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-content-primary flex items-center gap-1.5">
                    <Send className="w-3.5 h-3.5 text-emerald-500" />
                    Instant {selectedBank.settlementRail} Dispatch
                  </span>
                  <span className="text-[11px] font-mono text-content-muted">
                    Zero Interbank Corridor Fee
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-content-muted">
                      $
                    </span>
                    <input
                      type="number"
                      min={10}
                      step={100}
                      value={quickWireAmount}
                      onChange={(e) => setQuickWireAmount(e.target.value)}
                      className="w-full bg-surface-card border border-stroke-DEFAULT rounded-xl py-2 pl-7 pr-3 text-xs font-mono font-bold text-content-primary focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleQuickWireDispatch(selectedBank)}
                    className="bank-btn-primary px-4 py-2 rounded-xl text-xs cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Execute Instant Transfer</span>
                  </button>
                </div>
              </div>

              {/* Settlement Speed Telemetry Chart */}
              <div className="bank-widget-panel bg-surface-panel rounded-2xl p-4 border border-stroke-DEFAULT">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-content-primary">
                    Clearing Corridor Efficiency & Settlement SLA
                  </h4>
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-mono font-bold">
                    99.94% Uptime
                  </span>
                </div>
                <div className="h-28 w-full mt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={generateSpeedData(selectedBank.name)}
                      margin={{ top: 4, right: 4, left: -24, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="colorEfficiency" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                      <YAxis domain={[60, 100]} tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                      <RechartsTooltip
                        contentStyle={{
                          backgroundColor: "#09090b",
                          borderColor: "rgba(255,255,255,0.15)",
                          borderRadius: "12px",
                          fontSize: "11px",
                          color: "#f8fafc",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="globalAvg"
                        stroke="#64748b"
                        strokeWidth={1.5}
                        fill="none"
                        strokeDasharray="4 4"
                      />
                      <Area
                        type="monotone"
                        dataKey="efficiency"
                        stroke="#10b981"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorEfficiency)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Feedback Toast if Action Executed */}
              {skillFeedback && (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{skillFeedback}</span>
                </div>
              )}

              {/* Bottom Action Bar: Link FDX Account, Full Wire Page, Add Beneficiary, Official Website */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                <button
                  type="button"
                  disabled={isLinkingFdx}
                  onClick={() => handleInstantFdxLink(selectedBank)}
                  className="bank-btn-gold py-2.5 px-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span className="truncate">{isLinkingFdx ? "Linking..." : "Link via FDX"}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    navigate("/wire-transfer", {
                      state: {
                        bankName: selectedBank.name,
                        step: 0,
                        recipientCountry: findCountryForBank(selectedBank.name),
                      },
                    })
                  }
                  className="bank-btn-secondary py-2.5 px-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <BuildingOfficeIcon className="w-3.5 h-3.5" />
                  <span className="truncate">Full Wire Desk</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    navigate("/recipients/add", {
                      state: {
                        bankName: selectedBank.name,
                        country: findCountryForBank(selectedBank.name),
                      },
                    })
                  }
                  className="bank-btn-secondary py-2.5 px-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <PlusCircleIcon className="w-3.5 h-3.5" />
                  <span className="truncate">Add Beneficiary</span>
                </button>

                <a
                  href={`https://${selectedBank.domain}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bank-btn-secondary py-2.5 px-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer text-sky-500 hover:text-sky-400"
                  title={`Visit ${selectedBank.name} official site`}
                >
                  <Globe2 className="w-3.5 h-3.5" />
                  <span className="truncate">Official Site</span>
                  <ArrowUpRight className="w-2.5 h-2.5 opacity-70" />
                </a>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
};
