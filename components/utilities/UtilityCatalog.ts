export type UtilityCategoryId =
  | 'electricity'
  | 'water'
  | 'gas'
  | 'internet'
  | 'mobile'
  | 'waste';

export interface UtilityCategory {
  id: UtilityCategoryId;
  name: string;
  shortName: string;
  subtitle: string;
  defaultAmount: number;
  presets: number[];
  accountLabel: string;
  accountPlaceholder: string;
}

export interface UtilityProvider {
  id: string;
  name: string;
  shortName?: string;
  category: UtilityCategoryId;
  country: string;
  state: string;
  city: string;
  typicalCycle: string;
  defaultAmount?: number;
  national?: boolean;
  featuredRank?: number;
  brandBg: string;
  brandText: string;
  brandAccent: string;
  brandMark: string;
  logoUrl?: string;
}

export interface UtilityReceipt {
  id: string;
  reference: string;
  category: UtilityCategoryId;
  categoryName: string;
  providerName: string;
  country: string;
  state: string;
  city: string;
  meterOrAccount: string;
  amount: number;
  accountId: string;
  accountName: string;
  accountMask: string;
  paidAt: string;
}

export const UTILITY_RECEIPTS_KEY = 'fpb_utility_receipts_v1';

export const UTILITY_CATEGORIES: UtilityCategory[] = [
  {
    id: 'electricity',
    name: 'Electricity & Power',
    shortName: 'Electric',
    subtitle: 'Residential & commercial power bills',
    defaultAmount: 128,
    presets: [65, 128, 185, 260],
    accountLabel: 'Account or meter number',
    accountPlaceholder: 'e.g. 0482-9104-77',
  },
  {
    id: 'water',
    name: 'Water & Sewer',
    shortName: 'Water',
    subtitle: 'Municipal water & drainage statements',
    defaultAmount: 58,
    presets: [35, 58, 95, 140],
    accountLabel: 'Customer or meter ID',
    accountPlaceholder: 'e.g. WTR-882410',
  },
  {
    id: 'gas',
    name: 'Natural Gas',
    shortName: 'Gas',
    subtitle: 'Heating, cooking & gas supply',
    defaultAmount: 74,
    presets: [45, 74, 120, 190],
    accountLabel: 'Service account number',
    accountPlaceholder: 'e.g. 773-294-110',
  },
  {
    id: 'internet',
    name: 'Internet & Fiber',
    shortName: 'Internet',
    subtitle: 'Home broadband, fiber & cable',
    defaultAmount: 85,
    presets: [55, 85, 110, 150],
    accountLabel: 'Subscriber account number',
    accountPlaceholder: 'e.g. 8299-4001-312',
  },
  {
    id: 'mobile',
    name: 'Mobile & Telecom',
    shortName: 'Mobile',
    subtitle: 'Postpaid lines & wireless plans',
    defaultAmount: 65,
    presets: [35, 65, 95, 130],
    accountLabel: 'Mobile number or account ID',
    accountPlaceholder: 'e.g. +1 (555) 234-8910',
  },
  {
    id: 'waste',
    name: 'Sanitation & Waste',
    shortName: 'Waste',
    subtitle: 'City recycling & refuse collection',
    defaultAmount: 42,
    presets: [28, 42, 65, 90],
    accountLabel: 'Customer reference ID',
    accountPlaceholder: 'e.g. WM-502914',
  },
];

export const UTILITY_COUNTRIES: string[] = [
  'United States',
  'United Kingdom',
  'Canada',
  'Nigeria',
  'Germany',
  'France',
  'United Arab Emirates',
  'Australia',
];

export const UTILITY_LOCATIONS: Record<string, Record<string, string[]>> = {
  'United States': {
    Alabama: ['Guntersville', 'Birmingham', 'Huntsville', 'Mobile', 'Montgomery'],
    Arizona: ['Phoenix', 'Tucson', 'Mesa'],
    California: ['Los Angeles', 'San Francisco', 'San Diego', 'San Jose', 'Sacramento'],
    Colorado: ['Denver', 'Aurora'],
    Florida: ['Miami', 'Orlando', 'Tampa', 'Jacksonville'],
    Georgia: ['Atlanta', 'Savannah', 'Augusta'],
    Illinois: ['Chicago', 'Naperville', 'Springfield'],
    Maryland: ['Baltimore', 'Bethesda'],
    Massachusetts: ['Boston', 'Cambridge'],
    Michigan: ['Detroit', 'Grand Rapids'],
    'New Jersey': ['Newark', 'Jersey City'],
    'New York': ['New York City', 'Buffalo', 'Albany'],
    'North Carolina': ['Charlotte', 'Raleigh'],
    Ohio: ['Columbus', 'Cleveland', 'Cincinnati'],
    Pennsylvania: ['Philadelphia', 'Pittsburgh'],
    Texas: ['Houston', 'Dallas', 'Austin', 'San Antonio'],
    Virginia: ['Richmond', 'Virginia Beach', 'Arlington'],
    Washington: ['Seattle', 'Tacoma'],
  },
  'United Kingdom': {
    England: ['London', 'Manchester', 'Birmingham'],
    Scotland: ['Edinburgh', 'Glasgow'],
  },
  Canada: {
    Ontario: ['Toronto', 'Ottawa'],
    'British Columbia': ['Vancouver', 'Victoria'],
  },
  Nigeria: {
    Lagos: ['Ikeja', 'Victoria Island', 'Lekki'],
    'FCT Abuja': ['Abuja'],
    Rivers: ['Port Harcourt'],
  },
  Germany: {
    Berlin: ['Berlin'],
    Bavaria: ['Munich'],
  },
  France: {
    'Île-de-France': ['Paris'],
    'Auvergne-Rhône-Alpes': ['Lyon'],
  },
  'United Arab Emirates': {
    Dubai: ['Dubai'],
    'Abu Dhabi': ['Abu Dhabi'],
  },
  Australia: {
    'New South Wales': ['Sydney'],
    Victoria: ['Melbourne'],
  },
};

const PALETTES = {
  att: { brandBg: 'linear-gradient(145deg,#0066a1 0%,#009fdb 100%)', brandText: '#ffffff', brandAccent: '#d6f2ff', brandMark: 'AT&T' },
  verizon: { brandBg: 'linear-gradient(145deg,#111214 0%,#26272b 100%)', brandText: '#ffffff', brandAccent: '#ee1c25', brandMark: 'VZ' },
  tmobile: { brandBg: 'linear-gradient(145deg,#b5005a 0%,#e20074 100%)', brandText: '#ffffff', brandAccent: '#ffd1e8', brandMark: 'T' },
  xfinity: { brandBg: 'linear-gradient(145deg,#2b1c4f 0%,#5b33b5 100%)', brandText: '#ffffff', brandAccent: '#d8cbff', brandMark: 'XF' },
  spectrum: { brandBg: 'linear-gradient(145deg,#0d213d 0%,#00529b 100%)', brandText: '#ffffff', brandAccent: '#8ec7ff', brandMark: 'SP' },
  cox: { brandBg: 'linear-gradient(145deg,#005092 0%,#0078c8 100%)', brandText: '#ffffff', brandAccent: '#b8e1ff', brandMark: 'CX' },
  electric: { brandBg: 'linear-gradient(145deg,#181b22 0%,#2c313f 100%)', brandText: '#ffffff', brandAccent: '#f2c96b', brandMark: 'EL' },
  duke: { brandBg: 'linear-gradient(145deg,#0b2545 0%,#134074 100%)', brandText: '#ffffff', brandAccent: '#8dd8ff', brandMark: 'DK' },
  coned: { brandBg: 'linear-gradient(145deg,#004d7a 0%,#0079b8 100%)', brandText: '#ffffff', brandAccent: '#a8e4ff', brandMark: 'CE' },
  pge: { brandBg: 'linear-gradient(145deg,#003c5f 0%,#00629b 100%)', brandText: '#ffffff', brandAccent: '#ffd166', brandMark: 'PG&E' },
  fpl: { brandBg: 'linear-gradient(145deg,#0a3656 0%,#0d6e8f 100%)', brandText: '#ffffff', brandAccent: '#a5f3fc', brandMark: 'FPL' },
  water: { brandBg: 'linear-gradient(145deg,#0f2a3d 0%,#16516d 100%)', brandText: '#ffffff', brandAccent: '#8ad8f5', brandMark: 'H2O' },
  gas: { brandBg: 'linear-gradient(145deg,#2b1c17 0%,#542d1f 100%)', brandText: '#ffffff', brandAccent: '#f6b189', brandMark: 'GAS' },
  waste: { brandBg: 'linear-gradient(145deg,#0d3b26 0%,#166534 100%)', brandText: '#ffffff', brandAccent: '#facc15', brandMark: 'WM' },
  republic: { brandBg: 'linear-gradient(145deg,#0f2e4c 0%,#1c4e80 100%)', brandText: '#ffffff', brandAccent: '#bae6fd', brandMark: 'RS' },
  telecom: { brandBg: 'linear-gradient(145deg,#181c24 0%,#2b3242 100%)', brandText: '#ffffff', brandAccent: '#cbd5e1', brandMark: 'TL' },
  directv: { brandBg: 'linear-gradient(145deg,#07233f 0%,#0d4575 100%)', brandText: '#ffffff', brandAccent: '#7dd3fc', brandMark: 'DTV' },
  dish: { brandBg: 'linear-gradient(145deg,#7f1d1d 0%,#c81e1e 100%)', brandText: '#ffffff', brandAccent: '#fecaca', brandMark: 'DSH' },
  starlink: { brandBg: 'linear-gradient(145deg,#0f1115 0%,#232730 100%)', brandText: '#ffffff', brandAccent: '#e2e8f0', brandMark: 'SL' },
  google: { brandBg: 'linear-gradient(145deg,#172554 0%,#1d4ed8 100%)', brandText: '#ffffff', brandAccent: '#93c5fd', brandMark: 'GF' },
};

export const UTILITY_PROVIDERS: UtilityProvider[] = [
  // ---- FEATURED NATIONWIDE US BILLERS (Top 4 Gallery + Shifting Pages) ----
  { id: 'us-att-wireless', name: 'AT&T Wireless', shortName: 'AT&T', category: 'mobile', country: 'United States', state: 'Texas', city: 'Dallas', typicalCycle: 'Monthly', defaultAmount: 85, national: true, featuredRank: 1, ...PALETTES.att },
  { id: 'us-verizon-wireless', name: 'Verizon Wireless', shortName: 'Verizon', category: 'mobile', country: 'United States', state: 'New York', city: 'New York City', typicalCycle: 'Monthly', defaultAmount: 92, national: true, featuredRank: 2, ...PALETTES.verizon },
  { id: 'us-ny-coned', name: 'Con Edison', shortName: 'ConEd', category: 'electricity', country: 'United States', state: 'New York', city: 'New York City', typicalCycle: 'Monthly', defaultAmount: 146, featuredRank: 3, ...PALETTES.coned },
  { id: 'us-duke-energy', name: 'Duke Energy', shortName: 'Duke', category: 'electricity', country: 'United States', state: 'North Carolina', city: 'Charlotte', typicalCycle: 'Monthly', defaultAmount: 138, featuredRank: 4, ...PALETTES.duke },

  // Page 2 of Gallery Shift
  { id: 'us-tmobile', name: 'T-Mobile', shortName: 'T-Mobile', category: 'mobile', country: 'United States', state: 'Washington', city: 'Seattle', typicalCycle: 'Monthly', defaultAmount: 75, national: true, featuredRank: 5, ...PALETTES.tmobile },
  { id: 'us-ca-xfinity', name: 'Xfinity (Comcast)', shortName: 'Xfinity', category: 'internet', country: 'United States', state: 'Pennsylvania', city: 'Philadelphia', typicalCycle: 'Monthly', defaultAmount: 89, national: true, featuredRank: 6, ...PALETTES.xfinity },
  { id: 'us-ca-pge', name: 'PG&E', shortName: 'PG&E', category: 'electricity', country: 'United States', state: 'California', city: 'San Francisco', typicalCycle: 'Monthly', defaultAmount: 182, featuredRank: 7, ...PALETTES.pge },
  { id: 'us-fl-fpl', name: 'Florida Power & Light', shortName: 'FPL', category: 'electricity', country: 'United States', state: 'Florida', city: 'Miami', typicalCycle: 'Monthly', defaultAmount: 154, featuredRank: 8, ...PALETTES.fpl },

  // Page 3 of Gallery Shift
  { id: 'us-att-fiber', name: 'AT&T Fiber & Internet', shortName: 'AT&T Fiber', category: 'internet', country: 'United States', state: 'Alabama', city: 'Guntersville', typicalCycle: 'Monthly', defaultAmount: 80, national: true, featuredRank: 9, ...PALETTES.att },
  { id: 'us-ny-fios', name: 'Verizon Fios', shortName: 'Fios', category: 'internet', country: 'United States', state: 'New York', city: 'New York City', typicalCycle: 'Monthly', defaultAmount: 79, national: true, featuredRank: 10, ...PALETTES.verizon },
  { id: 'us-spectrum', name: 'Spectrum Internet', shortName: 'Spectrum', category: 'internet', country: 'United States', state: 'New York', city: 'New York City', typicalCycle: 'Monthly', defaultAmount: 84, national: true, featuredRank: 11, ...PALETTES.spectrum },
  { id: 'us-wm-nat', name: 'Waste Management (WM)', shortName: 'WM', category: 'waste', country: 'United States', state: 'Texas', city: 'Houston', typicalCycle: 'Monthly', defaultAmount: 42, national: true, featuredRank: 12, ...PALETTES.waste },

  // ---- MORE REAL US TELECOM, INTERNET & CABLE ----
  { id: 'us-cox', name: 'Cox Communications', category: 'internet', country: 'United States', state: 'Arizona', city: 'Phoenix', typicalCycle: 'Monthly', defaultAmount: 79, national: true, ...PALETTES.cox },
  { id: 'us-frontier', name: 'Frontier Fiber', category: 'internet', country: 'United States', state: 'Texas', city: 'Dallas', typicalCycle: 'Monthly', defaultAmount: 69, national: true, ...PALETTES.telecom, brandMark: 'FR' },
  { id: 'us-centurylink', name: 'CenturyLink / Quantum', category: 'internet', country: 'United States', state: 'Colorado', city: 'Denver', typicalCycle: 'Monthly', defaultAmount: 65, national: true, ...PALETTES.water, brandMark: 'CL' },
  { id: 'us-optimum', name: 'Optimum Broadband', category: 'internet', country: 'United States', state: 'New Jersey', city: 'Newark', typicalCycle: 'Monthly', defaultAmount: 75, ...PALETTES.spectrum, brandMark: 'OP' },
  { id: 'us-google-fiber', name: 'Google Fiber', category: 'internet', country: 'United States', state: 'Texas', city: 'Austin', typicalCycle: 'Monthly', defaultAmount: 70, national: true, ...PALETTES.google },
  { id: 'us-starlink', name: 'Starlink Internet', category: 'internet', country: 'United States', state: 'California', city: 'Los Angeles', typicalCycle: 'Monthly', defaultAmount: 120, national: true, ...PALETTES.starlink },
  { id: 'us-directv', name: 'DIRECTV', category: 'internet', country: 'United States', state: 'California', city: 'Los Angeles', typicalCycle: 'Monthly', defaultAmount: 98, national: true, ...PALETTES.directv },
  { id: 'us-dish', name: 'DISH Network', category: 'internet', country: 'United States', state: 'Colorado', city: 'Denver', typicalCycle: 'Monthly', defaultAmount: 84, national: true, ...PALETTES.dish },
  { id: 'us-cricket', name: 'Cricket Wireless', category: 'mobile', country: 'United States', state: 'Georgia', city: 'Atlanta', typicalCycle: 'Monthly', defaultAmount: 55, national: true, ...PALETTES.waste, brandMark: 'CR' },
  { id: 'us-mint', name: 'Mint Mobile', category: 'mobile', country: 'United States', state: 'California', city: 'Los Angeles', typicalCycle: 'Quarterly', defaultAmount: 90, national: true, ...PALETTES.waste, brandMark: 'MM' },

  // ---- US ELECTRIC & POWER ----
  { id: 'us-al-power', name: 'Alabama Power', category: 'electricity', country: 'United States', state: 'Alabama', city: 'Guntersville', typicalCycle: 'Monthly', defaultAmount: 132, ...PALETTES.electric, brandMark: 'AP' },
  { id: 'us-al-huntsville', name: 'Huntsville Utilities', category: 'electricity', country: 'United States', state: 'Alabama', city: 'Huntsville', typicalCycle: 'Monthly', defaultAmount: 124, ...PALETTES.electric, brandMark: 'HU' },
  { id: 'us-ga-power', name: 'Georgia Power', category: 'electricity', country: 'United States', state: 'Georgia', city: 'Atlanta', typicalCycle: 'Monthly', defaultAmount: 141, ...PALETTES.electric, brandMark: 'GP' },
  { id: 'us-va-dominion', name: 'Dominion Energy', category: 'electricity', country: 'United States', state: 'Virginia', city: 'Richmond', typicalCycle: 'Monthly', defaultAmount: 129, ...PALETTES.duke, brandMark: 'DE' },
  { id: 'us-ca-ladwp', name: 'LADWP', category: 'electricity', country: 'United States', state: 'California', city: 'Los Angeles', typicalCycle: 'Bi-monthly', defaultAmount: 196, ...PALETTES.pge, brandMark: 'LA' },
  { id: 'us-ca-sce', name: 'Southern California Edison', category: 'electricity', country: 'United States', state: 'California', city: 'Los Angeles', typicalCycle: 'Monthly', defaultAmount: 168, ...PALETTES.pge, brandMark: 'SCE' },
  { id: 'us-ca-sdge', name: 'SDG&E', category: 'electricity', country: 'United States', state: 'California', city: 'San Diego', typicalCycle: 'Monthly', defaultAmount: 162, ...PALETTES.coned, brandMark: 'SD' },
  { id: 'us-tx-oncor', name: 'Oncor Electric Delivery', category: 'electricity', country: 'United States', state: 'Texas', city: 'Dallas', typicalCycle: 'Monthly', defaultAmount: 142, ...PALETTES.electric, brandMark: 'ON' },
  { id: 'us-tx-txu', name: 'TXU Energy', category: 'electricity', country: 'United States', state: 'Texas', city: 'Dallas', typicalCycle: 'Monthly', defaultAmount: 149, ...PALETTES.coned, brandMark: 'TXU' },
  { id: 'us-tx-reliant', name: 'Reliant Energy', category: 'electricity', country: 'United States', state: 'Texas', city: 'Houston', typicalCycle: 'Monthly', defaultAmount: 138, ...PALETTES.cox, brandMark: 'RL' },
  { id: 'us-il-comed', name: 'ComEd', category: 'electricity', country: 'United States', state: 'Illinois', city: 'Chicago', typicalCycle: 'Monthly', defaultAmount: 118, ...PALETTES.electric, brandMark: 'CE' },
  { id: 'us-ma-eversource', name: 'Eversource Energy', category: 'electricity', country: 'United States', state: 'Massachusetts', city: 'Boston', typicalCycle: 'Monthly', defaultAmount: 165, ...PALETTES.duke, brandMark: 'EV' },
  { id: 'us-nj-pseg', name: 'PSE&G', category: 'electricity', country: 'United States', state: 'New Jersey', city: 'Newark', typicalCycle: 'Monthly', defaultAmount: 134, ...PALETTES.electric, brandMark: 'PS' },
  { id: 'us-az-aps', name: 'APS (Arizona Public Service)', category: 'electricity', country: 'United States', state: 'Arizona', city: 'Phoenix', typicalCycle: 'Monthly', defaultAmount: 174, ...PALETTES.fpl, brandMark: 'APS' },
  { id: 'us-az-srp', name: 'SRP Power', category: 'electricity', country: 'United States', state: 'Arizona', city: 'Mesa', typicalCycle: 'Monthly', defaultAmount: 162, ...PALETTES.coned, brandMark: 'SRP' },
  { id: 'us-mi-dte', name: 'DTE Energy', category: 'electricity', country: 'United States', state: 'Michigan', city: 'Detroit', typicalCycle: 'Monthly', defaultAmount: 126, ...PALETTES.duke, brandMark: 'DTE' },
  { id: 'us-co-xcel', name: 'Xcel Energy', category: 'electricity', country: 'United States', state: 'Colorado', city: 'Denver', typicalCycle: 'Monthly', defaultAmount: 119, ...PALETTES.dish, brandMark: 'XC' },
  { id: 'us-wa-pse', name: 'Puget Sound Energy', category: 'electricity', country: 'United States', state: 'Washington', city: 'Seattle', typicalCycle: 'Monthly', defaultAmount: 112, ...PALETTES.waste, brandMark: 'PSE' },
  { id: 'us-md-pepco', name: 'Pepco', category: 'electricity', country: 'United States', state: 'Maryland', city: 'Bethesda', typicalCycle: 'Monthly', defaultAmount: 131, ...PALETTES.duke, brandMark: 'PP' },
  { id: 'us-oh-aep', name: 'AEP Ohio', category: 'electricity', country: 'United States', state: 'Ohio', city: 'Columbus', typicalCycle: 'Monthly', defaultAmount: 121, ...PALETTES.dish, brandMark: 'AEP' },

  // ---- US WATER & SEWER ----
  { id: 'us-al-gville-water', name: 'Guntersville Water Works', category: 'water', country: 'United States', state: 'Alabama', city: 'Guntersville', typicalCycle: 'Monthly', defaultAmount: 54, ...PALETTES.water, brandMark: 'GW' },
  { id: 'us-al-bham-water', name: 'Birmingham Water Works', category: 'water', country: 'United States', state: 'Alabama', city: 'Birmingham', typicalCycle: 'Monthly', defaultAmount: 62, ...PALETTES.water, brandMark: 'BW' },
  { id: 'us-ca-sfpuc', name: 'SFPUC Water', category: 'water', country: 'United States', state: 'California', city: 'San Francisco', typicalCycle: 'Monthly', defaultAmount: 68, ...PALETTES.water, brandMark: 'SF' },
  { id: 'us-ny-water', name: 'NYC Water Board', category: 'water', country: 'United States', state: 'New York', city: 'New York City', typicalCycle: 'Quarterly', defaultAmount: 115, ...PALETTES.water, brandMark: 'NYC' },
  { id: 'us-tx-austinwater', name: 'Austin Water', category: 'water', country: 'United States', state: 'Texas', city: 'Austin', typicalCycle: 'Monthly', defaultAmount: 61, ...PALETTES.water, brandMark: 'AW' },
  { id: 'us-tx-houstonwater', name: 'Houston Public Works', category: 'water', country: 'United States', state: 'Texas', city: 'Houston', typicalCycle: 'Monthly', defaultAmount: 57, ...PALETTES.water, brandMark: 'HPW' },
  { id: 'us-fl-miamiwater', name: 'Miami-Dade Water & Sewer', category: 'water', country: 'United States', state: 'Florida', city: 'Miami', typicalCycle: 'Quarterly', defaultAmount: 96, ...PALETTES.water, brandMark: 'MDW' },
  { id: 'us-ga-atlwater', name: 'Atlanta Watershed', category: 'water', country: 'United States', state: 'Georgia', city: 'Atlanta', typicalCycle: 'Monthly', defaultAmount: 64, ...PALETTES.water, brandMark: 'AWM' },
  { id: 'us-il-chiwater', name: 'Chicago Dept. of Water', category: 'water', country: 'United States', state: 'Illinois', city: 'Chicago', typicalCycle: 'Bi-monthly', defaultAmount: 78, ...PALETTES.water, brandMark: 'CDW' },
  { id: 'us-pa-phlwater', name: 'Philadelphia Water', category: 'water', country: 'United States', state: 'Pennsylvania', city: 'Philadelphia', typicalCycle: 'Monthly', defaultAmount: 59, ...PALETTES.water, brandMark: 'PWD' },
  { id: 'us-wa-seawater', name: 'Seattle Public Utilities', category: 'water', country: 'United States', state: 'Washington', city: 'Seattle', typicalCycle: 'Bi-monthly', defaultAmount: 84, ...PALETTES.water, brandMark: 'SPU' },
  { id: 'us-co-denwater', name: 'Denver Water', category: 'water', country: 'United States', state: 'Colorado', city: 'Denver', typicalCycle: 'Monthly', defaultAmount: 52, ...PALETTES.water, brandMark: 'DW' },

  // ---- US NATURAL GAS ----
  { id: 'us-al-spire', name: 'Spire Alabama Gas', category: 'gas', country: 'United States', state: 'Alabama', city: 'Birmingham', typicalCycle: 'Monthly', defaultAmount: 68, ...PALETTES.gas, brandMark: 'SP' },
  { id: 'us-ca-socalgas', name: 'SoCalGas', category: 'gas', country: 'United States', state: 'California', city: 'Los Angeles', typicalCycle: 'Monthly', defaultAmount: 76, ...PALETTES.gas, brandMark: 'SCG' },
  { id: 'us-ny-natgrid', name: 'National Grid Gas', category: 'gas', country: 'United States', state: 'New York', city: 'New York City', typicalCycle: 'Monthly', defaultAmount: 94, ...PALETTES.gas, brandMark: 'NG' },
  { id: 'us-tx-centerpoint', name: 'CenterPoint Energy', category: 'gas', country: 'United States', state: 'Texas', city: 'Houston', typicalCycle: 'Monthly', defaultAmount: 62, ...PALETTES.gas, brandMark: 'CP' },
  { id: 'us-tx-atmos', name: 'Atmos Energy', category: 'gas', country: 'United States', state: 'Texas', city: 'Dallas', typicalCycle: 'Monthly', defaultAmount: 66, ...PALETTES.gas, brandMark: 'AE' },
  { id: 'us-il-nicor', name: 'Nicor Gas', category: 'gas', country: 'United States', state: 'Illinois', city: 'Naperville', typicalCycle: 'Monthly', defaultAmount: 81, ...PALETTES.gas, brandMark: 'NC' },
  { id: 'us-il-peoples', name: 'Peoples Gas', category: 'gas', country: 'United States', state: 'Illinois', city: 'Chicago', typicalCycle: 'Monthly', defaultAmount: 85, ...PALETTES.gas, brandMark: 'PG' },
  { id: 'us-nc-piedmont', name: 'Piedmont Natural Gas', category: 'gas', country: 'United States', state: 'North Carolina', city: 'Charlotte', typicalCycle: 'Monthly', defaultAmount: 58, ...PALETTES.gas, brandMark: 'PNG' },
  { id: 'us-oh-columbia', name: 'Columbia Gas', category: 'gas', country: 'United States', state: 'Ohio', city: 'Columbus', typicalCycle: 'Monthly', defaultAmount: 72, ...PALETTES.gas, brandMark: 'CG' },
  { id: 'us-mi-consumers', name: 'Consumers Energy', category: 'gas', country: 'United States', state: 'Michigan', city: 'Grand Rapids', typicalCycle: 'Monthly', defaultAmount: 79, ...PALETTES.gas, brandMark: 'CE' },

  // ---- US SANITATION & WASTE ----
  { id: 'us-republic', name: 'Republic Services', category: 'waste', country: 'United States', state: 'Arizona', city: 'Phoenix', typicalCycle: 'Monthly', defaultAmount: 38, national: true, ...PALETTES.republic },
  { id: 'us-ca-recology', name: 'Recology', category: 'waste', country: 'United States', state: 'California', city: 'San Francisco', typicalCycle: 'Quarterly', defaultAmount: 96, ...PALETTES.waste, brandMark: 'RC' },
  { id: 'us-waste-conn', name: 'Waste Connections', category: 'waste', country: 'United States', state: 'Texas', city: 'Houston', typicalCycle: 'Monthly', defaultAmount: 36, national: true, ...PALETTES.republic, brandMark: 'WC' },
  { id: 'us-al-wm', name: 'Waste Management Alabama', category: 'waste', country: 'United States', state: 'Alabama', city: 'Birmingham', typicalCycle: 'Monthly', defaultAmount: 39, ...PALETTES.waste, brandMark: 'WM' },

  // ---- UNITED KINGDOM ----
  { id: 'uk-octopus', name: 'Octopus Energy', category: 'electricity', country: 'United Kingdom', state: 'England', city: 'London', typicalCycle: 'Monthly', defaultAmount: 112, ...PALETTES.xfinity, brandMark: 'OCT' },
  { id: 'uk-britishgas', name: 'British Gas', category: 'gas', country: 'United Kingdom', state: 'England', city: 'London', typicalCycle: 'Monthly', defaultAmount: 98, ...PALETTES.coned, brandMark: 'BG' },
  { id: 'uk-thames', name: 'Thames Water', category: 'water', country: 'United Kingdom', state: 'England', city: 'London', typicalCycle: 'Monthly', defaultAmount: 48, ...PALETTES.water, brandMark: 'TW' },
  { id: 'uk-bt', name: 'BT Broadband', category: 'internet', country: 'United Kingdom', state: 'England', city: 'Manchester', typicalCycle: 'Monthly', defaultAmount: 44, ...PALETTES.xfinity, brandMark: 'BT' },
  { id: 'uk-vodafone', name: 'Vodafone UK', category: 'mobile', country: 'United Kingdom', state: 'England', city: 'London', typicalCycle: 'Monthly', defaultAmount: 38, ...PALETTES.dish, brandMark: 'VF' },
  { id: 'uk-scottishpower', name: 'ScottishPower', category: 'electricity', country: 'United Kingdom', state: 'Scotland', city: 'Edinburgh', typicalCycle: 'Monthly', defaultAmount: 105, ...PALETTES.electric, brandMark: 'SP' },

  // ---- CANADA ----
  { id: 'ca-torontohydro', name: 'Toronto Hydro', category: 'electricity', country: 'Canada', state: 'Ontario', city: 'Toronto', typicalCycle: 'Monthly', defaultAmount: 96, ...PALETTES.electric, brandMark: 'TH' },
  { id: 'ca-enbridge', name: 'Enbridge Gas', category: 'gas', country: 'Canada', state: 'Ontario', city: 'Toronto', typicalCycle: 'Monthly', defaultAmount: 78, ...PALETTES.gas, brandMark: 'EB' },
  { id: 'ca-bchydro', name: 'BC Hydro', category: 'electricity', country: 'Canada', state: 'British Columbia', city: 'Vancouver', typicalCycle: 'Bi-monthly', defaultAmount: 120, ...PALETTES.water, brandMark: 'BCH' },
  { id: 'ca-bell', name: 'Bell Fiber', category: 'internet', country: 'Canada', state: 'Ontario', city: 'Toronto', typicalCycle: 'Monthly', defaultAmount: 72, ...PALETTES.duke, brandMark: 'BL' },
  { id: 'ca-rogers', name: 'Rogers Wireless', category: 'mobile', country: 'Canada', state: 'Ontario', city: 'Toronto', typicalCycle: 'Monthly', defaultAmount: 68, ...PALETTES.dish, brandMark: 'RG' },

  // ---- NIGERIA ----
  { id: 'ng-ikedc', name: 'IKEDC (Ikeja Electric)', category: 'electricity', country: 'Nigeria', state: 'Lagos', city: 'Ikeja', typicalCycle: 'Prepaid / Monthly', defaultAmount: 45, ...PALETTES.electric, brandMark: 'IK' },
  { id: 'ng-ekedc', name: 'EKEDC (Eko Electric)', category: 'electricity', country: 'Nigeria', state: 'Lagos', city: 'Victoria Island', typicalCycle: 'Prepaid / Monthly', defaultAmount: 50, ...PALETTES.coned, brandMark: 'EK' },
  { id: 'ng-aedc', name: 'AEDC (Abuja Electric)', category: 'electricity', country: 'Nigeria', state: 'FCT Abuja', city: 'Abuja', typicalCycle: 'Prepaid / Monthly', defaultAmount: 42, ...PALETTES.duke, brandMark: 'AE' },
  { id: 'ng-phed', name: 'PHED Power', category: 'electricity', country: 'Nigeria', state: 'Rivers', city: 'Port Harcourt', typicalCycle: 'Prepaid / Monthly', defaultAmount: 38, ...PALETTES.electric, brandMark: 'PH' },
  { id: 'ng-mtn', name: 'MTN Nigeria', category: 'mobile', country: 'Nigeria', state: 'Lagos', city: 'Lekki', typicalCycle: 'Monthly', defaultAmount: 22, ...PALETTES.pge, brandMark: 'MTN' },
  { id: 'ng-airtel', name: 'Airtel Nigeria', category: 'mobile', country: 'Nigeria', state: 'FCT Abuja', city: 'Abuja', typicalCycle: 'Monthly', defaultAmount: 20, ...PALETTES.dish, brandMark: 'AT' },
  { id: 'ng-spectranet', name: 'Spectranet Fiber', category: 'internet', country: 'Nigeria', state: 'Lagos', city: 'Victoria Island', typicalCycle: 'Monthly', defaultAmount: 30, ...PALETTES.cox, brandMark: 'SN' },
  { id: 'ng-lawma', name: 'LAWMA Waste', category: 'waste', country: 'Nigeria', state: 'Lagos', city: 'Ikeja', typicalCycle: 'Monthly', defaultAmount: 12, ...PALETTES.waste, brandMark: 'LW' },

  // ---- GERMANY / FRANCE / UAE / AUSTRALIA ----
  { id: 'de-vattenfall', name: 'Vattenfall Europe', category: 'electricity', country: 'Germany', state: 'Berlin', city: 'Berlin', typicalCycle: 'Monthly', defaultAmount: 92, ...PALETTES.electric, brandMark: 'VF' },
  { id: 'de-telekom', name: 'Deutsche Telekom', category: 'internet', country: 'Germany', state: 'Bavaria', city: 'Munich', typicalCycle: 'Monthly', defaultAmount: 49, ...PALETTES.tmobile, brandMark: 'DT' },
  { id: 'fr-edf', name: 'EDF France', category: 'electricity', country: 'France', state: 'Île-de-France', city: 'Paris', typicalCycle: 'Monthly', defaultAmount: 88, ...PALETTES.coned, brandMark: 'EDF' },
  { id: 'fr-eauparis', name: 'Eau de Paris', category: 'water', country: 'France', state: 'Île-de-France', city: 'Paris', typicalCycle: 'Quarterly', defaultAmount: 65, ...PALETTES.water, brandMark: 'EP' },
  { id: 'fr-orange', name: 'Orange France', category: 'mobile', country: 'France', state: 'Île-de-France', city: 'Paris', typicalCycle: 'Monthly', defaultAmount: 36, ...PALETTES.gas, brandMark: 'OR' },
  { id: 'ae-dewa', name: 'DEWA (Electricity & Water)', category: 'electricity', country: 'United Arab Emirates', state: 'Dubai', city: 'Dubai', typicalCycle: 'Monthly', defaultAmount: 140, ...PALETTES.waste, brandMark: 'DW' },
  { id: 'ae-taqa', name: 'TAQA Distribution', category: 'water', country: 'United Arab Emirates', state: 'Abu Dhabi', city: 'Abu Dhabi', typicalCycle: 'Monthly', defaultAmount: 95, ...PALETTES.water, brandMark: 'TQ' },
  { id: 'ae-etisalat', name: 'e& (Etisalat)', category: 'internet', country: 'United Arab Emirates', state: 'Dubai', city: 'Dubai', typicalCycle: 'Monthly', defaultAmount: 89, ...PALETTES.dish, brandMark: 'e&' },
  { id: 'au-origin', name: 'Origin Energy', category: 'electricity', country: 'Australia', state: 'New South Wales', city: 'Sydney', typicalCycle: 'Quarterly', defaultAmount: 210, ...PALETTES.gas, brandMark: 'OR' },
  { id: 'au-sydwater', name: 'Sydney Water', category: 'water', country: 'Australia', state: 'New South Wales', city: 'Sydney', typicalCycle: 'Quarterly', defaultAmount: 118, ...PALETTES.water, brandMark: 'SW' },
  { id: 'au-telstra', name: 'Telstra', category: 'mobile', country: 'Australia', state: 'Victoria', city: 'Melbourne', typicalCycle: 'Monthly', defaultAmount: 55, ...PALETTES.duke, brandMark: 'TL' },
];

const PROVIDER_LOGO_MAP: Record<string, string> = {
  'us-att-wireless': '/assets/utilities/att.svg',
  'us-att-fiber': '/assets/utilities/att.svg',
  'us-verizon-wireless': '/assets/utilities/verizon.svg',
  'us-ny-fios': '/assets/utilities/verizon.svg',
  'us-ny-coned': '/assets/utilities/coned.svg',
  'us-duke-energy': '/assets/utilities/duke.svg',
  'us-tmobile': '/assets/utilities/tmobile.svg',
  'us-ca-xfinity': '/assets/utilities/xfinity.svg',
  'us-ca-pge': '/assets/utilities/pge.svg',
  'us-fl-fpl': '/assets/utilities/fpl.svg',
  'us-spectrum': '/assets/utilities/spectrum.svg',
  'us-wm-nat': '/assets/utilities/wm.svg',
  'us-al-wm': '/assets/utilities/wm.svg',
  'us-al-power': '/assets/utilities/alabamapower.svg',
  'us-al-huntsville': '/assets/utilities/huntsville.png',
  'us-al-spire': '/assets/utilities/spire.svg',
  'us-cox': '/assets/utilities/cox.svg',
  'us-frontier': '/assets/utilities/frontier.svg',
  'us-optimum': '/assets/utilities/optimum.png',
  'us-google-fiber': '/assets/utilities/googlefiber.svg',
  'us-starlink': '/assets/utilities/starlink.svg',
  'us-directv': '/assets/utilities/directv.png',
  'us-dish': '/assets/utilities/dish.svg',
  'us-cricket': '/assets/utilities/cricket.svg',
  'us-mint': '/assets/utilities/mint.svg',
  'us-ga-power': '/assets/utilities/georgiapower.svg',
  'us-va-dominion': '/assets/utilities/dominion.svg',
  'us-ca-ladwp': '/assets/utilities/ladwp.svg',
  'us-ca-sce': '/assets/utilities/sce.png',
  'us-tx-txu': '/assets/utilities/txu.png',
  'us-tx-reliant': '/assets/utilities/reliant.png',
  'us-tx-centerpoint': '/assets/utilities/centerpoint.svg',
  'us-tx-atmos': '/assets/utilities/atmos.svg',
  'us-il-comed': '/assets/utilities/comed.png',
  'us-il-nicor': '/assets/utilities/nicor.png',
  'us-il-peoples': '/assets/utilities/peoplesgas.png',
  'us-ma-eversource': '/assets/utilities/eversource.svg',
  'us-nj-pseg': '/assets/utilities/pseg.png',
  'us-az-aps': '/assets/utilities/aps.png',
  'us-mi-dte': '/assets/utilities/dte.svg',
  'us-md-pepco': '/assets/utilities/pepco.png',
  'us-nc-piedmont': '/assets/utilities/piedmont.png',
  'us-ny-natgrid': '/assets/utilities/nationalgrid.svg',
  'us-republic': '/assets/utilities/republic.svg',
  'us-ca-recology': '/assets/utilities/recology.png',
  'us-waste-conn': '/assets/utilities/wasteconnections.png',
  'uk-octopus': '/assets/utilities/octopus.svg',
  'uk-britishgas': '/assets/utilities/britishgas.svg',
  'uk-thames': '/assets/utilities/thameswater.png',
  'uk-bt': '/assets/utilities/bt.png',
  'ca-bchydro': '/assets/utilities/bchydro.png',
  'ca-bell': '/assets/utilities/bell.png',
  'ca-rogers': '/assets/utilities/rogers.png',
  'ng-ikedc': '/assets/utilities/ikedc.png',
  'ng-ekedc': '/assets/utilities/ekedc.png',
  'ng-mtn': '/assets/utilities/mtn.svg',
  'ng-airtel': '/assets/utilities/airtel.png',
  'de-vattenfall': '/assets/utilities/vattenfall.png',
  'de-telekom': '/assets/utilities/telekom.svg',
  'fr-edf': '/assets/utilities/edf.svg',
  'fr-orange': '/assets/utilities/orange.png',
  'ae-dewa': '/assets/utilities/dewa.png',
  'ae-etisalat': '/assets/utilities/etisalat.png',
  'au-origin': '/assets/utilities/originenergy.png',
  'au-sydwater': '/assets/utilities/sydneywater.png',
  'au-telstra': '/assets/utilities/telstra.png',
};

export function getProviderLogoUrl(provider?: UtilityProvider): string | undefined {
  if (!provider) return undefined;
  return provider.logoUrl || PROVIDER_LOGO_MAP[provider.id];
}

export function getUtilityCategory(id: UtilityCategoryId): UtilityCategory {
  return UTILITY_CATEGORIES.find((c) => c.id === id) || UTILITY_CATEGORIES[0];
}

export function getFeaturedUtilityProviders(): UtilityProvider[] {
  return UTILITY_PROVIDERS.filter((p) => typeof p.featuredRank === 'number').sort(
    (a, b) => (a.featuredRank || 99) - (b.featuredRank || 99)
  );
}

export function getMatchingProviders(
  category: UtilityCategoryId,
  country: string,
  state?: string,
  city?: string
): UtilityProvider[] {
  const exact = UTILITY_PROVIDERS.filter(
    (p) =>
      p.category === category &&
      p.country === country &&
      (!state || p.state === state) &&
      (!city || p.city === city)
  );
  const byState = UTILITY_PROVIDERS.filter(
    (p) => p.category === category && p.country === country && (!state || p.state === state)
  );
  const nationalInCountry = UTILITY_PROVIDERS.filter(
    (p) => p.category === category && p.country === country && p.national
  );
  const byCountry = UTILITY_PROVIDERS.filter(
    (p) => p.category === category && p.country === country
  );

  // Merge prioritizing exact -> state -> national (so AT&T/Verizon/T-Mobile/Xfinity always appear in US) -> country
  const merged: UtilityProvider[] = [];
  const seen = new Set<string>();
  const addAll = (list: UtilityProvider[]) => {
    for (const item of list) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
      }
    }
  };

  addAll(exact);
  addAll(byState);
  addAll(nationalInCountry);
  addAll(byCountry);

  if (merged.length > 0) return merged;
  return UTILITY_PROVIDERS.filter((p) => p.category === category).slice(0, 6);
}

export function loadUtilityReceipts(): UtilityReceipt[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(UTILITY_RECEIPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendUtilityReceipt(receipt: UtilityReceipt): UtilityReceipt[] {
  try {
    const existing = loadUtilityReceipts();
    const next = [receipt, ...existing.filter((r) => r.id !== receipt.id)].slice(0, 100);
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(UTILITY_RECEIPTS_KEY, JSON.stringify(next));
    }
    return next;
  } catch {
    return [];
  }
}
