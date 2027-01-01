export type IdMeProgramId =
  | 'government'
  | 'identity'
  | 'military'
  | 'healthcare'
  | 'responder'
  | 'education'
  | 'discounts';

export interface IdMeProgram {
  id: IdMeProgramId;
  name: string;
  shortName: string;
  tag: string;
  subtitle: string;
  credentialLabel: string;
  documentTypes: string[];
  purposes: string[];
  officialUrl: string;
  officialLabel: string;
}

export interface IdMeAgency {
  id: string;
  name: string;
  program: IdMeProgramId;
  country: string;
  state: string;
  city: string;
  turnaround: string;
}

export interface IdMeFiling {
  id: string;
  reference: string;
  programId: IdMeProgramId;
  programName: string;
  agencyName: string;
  purpose: string;
  country: string;
  state: string;
  city: string;
  fullName: string;
  email: string;
  documentType: string;
  documentLast4: string;
  note?: string;
  status: 'Filed & Verified';
  filedAt: string;
}

export const IDME_FILINGS_KEY = 'fpb_idme_filings_v1';

export const IDME_PROGRAMS: IdMeProgram[] = [
  {
    id: 'government',
    name: 'Government & Tax Filing',
    shortName: 'Gov & Tax',
    tag: 'IRS · SSA · STATE',
    subtitle: 'Tax accounts, benefits, labor & municipal filings',
    credentialLabel: 'Gov Access',
    documentTypes: [
      "State ID / Driver's License",
      'National Passport',
      'Taxpayer Notice Letter (Ref)',
      'Permanent Resident Card',
    ],
    purposes: [
      'Tax account filing & transcript',
      'Benefits or unemployment claim',
      'Municipal permit or record filing',
      'Identity re-verification',
    ],
    officialUrl: 'https://www.id.me/individuals/government',
    officialLabel: 'id.me/government',
  },
  {
    id: 'identity',
    name: 'Digital Identity Wallet',
    shortName: 'Identity',
    tag: 'IAL2 VERIFIED',
    subtitle: 'Reusable identity packet for banks & portals',
    credentialLabel: 'Verified ID',
    documentTypes: [
      'National Passport',
      "Driver's License / State ID",
      'National Identity Card',
      'State Utility Proof + Photo ID',
    ],
    purposes: [
      'New identity wallet setup',
      'Address & legal name attestation',
      'Cross-border KYC packet',
      'Annual credential renewal',
    ],
    officialUrl: 'https://wallet.id.me',
    officialLabel: 'wallet.id.me',
  },
  {
    id: 'military',
    name: 'Military & Veteran',
    shortName: 'Military',
    tag: 'VA · DOD · FAMILY',
    subtitle: 'Active duty, veterans, retirees & eligible family',
    credentialLabel: 'Service ID',
    documentTypes: [
      'DD-214 (Member 4 Copy)',
      'Veteran Health ID Card (VHIC)',
      'Uniformed Services ID',
      'Active Duty Service Record',
    ],
    purposes: [
      'VA health & benefits filing',
      'Veteran status verification',
      'Family member eligibility',
      'Military transition records',
    ],
    officialUrl: 'https://www.id.me/individuals/group-discounts/military',
    officialLabel: 'id.me/military',
  },
  {
    id: 'healthcare',
    name: 'Healthcare & Nurse',
    shortName: 'Healthcare',
    tag: 'RN · MD · NPI',
    subtitle: 'Nurses, clinicians, pharmacists & hospital staff',
    credentialLabel: 'Clinical ID',
    documentTypes: [
      'State Nursing License (RN/LPN)',
      'NPI Provider Registry Number',
      'Medical Board License',
      'Hospital Staff Credential',
    ],
    purposes: [
      'Provider portal access',
      'State licensing verification',
      'Hospital affiliation filing',
      'Medical benefits enrollment',
    ],
    officialUrl: 'https://www.id.me/individuals/group-discounts/nurses',
    officialLabel: 'id.me/nurses',
  },
  {
    id: 'responder',
    name: 'First Responder',
    shortName: 'Responder',
    tag: 'FIRE · EMS · LEO',
    subtitle: 'Firefighters, paramedics, EMTs & law enforcement',
    credentialLabel: 'Duty ID',
    documentTypes: [
      'State EMS / EMT Certification',
      'Fire Department Service ID',
      'Law Enforcement Credential',
      'Dispatch Agency Verification',
    ],
    purposes: [
      'Duty status verification',
      'Municipal benefits filing',
      'Emergency credential renewal',
      'Community program access',
    ],
    officialUrl: 'https://www.id.me/individuals/group-discounts/first-responders',
    officialLabel: 'id.me/first-responders',
  },
  {
    id: 'education',
    name: 'Student & Educator',
    shortName: 'Education',
    tag: 'K-12 · HIGHER ED',
    subtitle: 'Students, faculty, researchers & school staff',
    credentialLabel: 'Campus ID',
    documentTypes: [
      'University / School ID Card',
      'Institutional Email (.edu / .ac)',
      'Current Enrollment Letter',
      'State Teaching Certificate',
    ],
    purposes: [
      'Financial aid identity filing',
      'Campus status verification',
      'Educator grant documentation',
      'Academic program access',
    ],
    officialUrl: 'https://www.id.me/individuals/group-discounts/students',
    officialLabel: 'id.me/education',
  },
  {
    id: 'discounts',
    name: 'Community & Benefits',
    shortName: 'Community',
    tag: 'MEMBER ACCESS',
    subtitle: 'Verified eligibility for partner offers & relief',
    credentialLabel: 'Member Pass',
    documentTypes: [
      'Verified Group Eligibility ID',
      "State ID / Driver's License",
      'Employer Confirmation Letter',
      'Utility / Residency Statement',
    ],
    purposes: [
      'Local relief program access',
      'Verified member benefits',
      'Family household attestation',
      'Partner offer eligibility',
    ],
    officialUrl: 'https://shop.id.me',
    officialLabel: 'shop.id.me',
  },
];

export const IDME_COUNTRIES: string[] = [
  'United States',
  'United Kingdom',
  'Canada',
  'Nigeria',
  'Germany',
  'France',
  'United Arab Emirates',
  'Australia',
];

export const IDME_LOCATIONS: Record<string, Record<string, string[]>> = {
  'United States': {
    Alabama: ['Guntersville', 'Birmingham', 'Huntsville', 'Mobile'],
    California: ['Los Angeles', 'San Francisco', 'San Diego', 'Sacramento'],
    'New York': ['New York City', 'Albany', 'Buffalo'],
    Texas: ['Austin', 'Houston', 'Dallas'],
    Illinois: ['Chicago', 'Springfield'],
    Florida: ['Miami', 'Orlando', 'Tallahassee'],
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

export const IDME_AGENCIES: IdMeAgency[] = [
  // United States - Alabama
  { id: 'us-al-rev', name: 'Alabama Dept. of Revenue', program: 'government', country: 'United States', state: 'Alabama', city: 'Guntersville', turnaround: 'Same day' },
  { id: 'us-al-labor', name: 'Alabama Dept. of Labor', program: 'government', country: 'United States', state: 'Alabama', city: 'Birmingham', turnaround: '1–2 business days' },
  { id: 'us-al-gville', name: 'City of Guntersville Clerk', program: 'government', country: 'United States', state: 'Alabama', city: 'Guntersville', turnaround: 'Same day' },
  { id: 'us-al-va', name: 'VA Regional Office — Montgomery', program: 'military', country: 'United States', state: 'Alabama', city: 'Birmingham', turnaround: '1–3 business days' },
  { id: 'us-al-bon', name: 'Alabama Board of Nursing', program: 'healthcare', country: 'United States', state: 'Alabama', city: 'Birmingham', turnaround: 'Same day' },
  { id: 'us-al-ems', name: 'Alabama EMS & Fire Registry', program: 'responder', country: 'United States', state: 'Alabama', city: 'Huntsville', turnaround: 'Same day' },
  { id: 'us-al-edu', name: 'Alabama Higher Education Portal', program: 'education', country: 'United States', state: 'Alabama', city: 'Huntsville', turnaround: 'Same day' },

  // United States - Federal & Multi-State
  { id: 'us-fed-irs', name: 'IRS Federal Tax Portal', program: 'government', country: 'United States', state: 'New York', city: 'New York City', turnaround: 'Instant packet' },
  { id: 'us-fed-ssa', name: 'Social Security Administration', program: 'government', country: 'United States', state: 'California', city: 'Sacramento', turnaround: '1–2 business days' },
  { id: 'us-ca-edd', name: 'California EDD Benefits', program: 'government', country: 'United States', state: 'California', city: 'Los Angeles', turnaround: '1–2 business days' },
  { id: 'us-ny-dol', name: 'NY State Dept. of Labor', program: 'government', country: 'United States', state: 'New York', city: 'Albany', turnaround: '1–2 business days' },
  { id: 'us-tx-twc', name: 'Texas Workforce Commission', program: 'government', country: 'United States', state: 'Texas', city: 'Austin', turnaround: '1–2 business days' },
  { id: 'us-il-dor', name: 'Illinois Dept. of Revenue', program: 'government', country: 'United States', state: 'Illinois', city: 'Chicago', turnaround: 'Same day' },
  { id: 'us-fl-deo', name: 'Florida Commerce / Reemployment', program: 'government', country: 'United States', state: 'Florida', city: 'Tallahassee', turnaround: '1–2 business days' },
  { id: 'us-fed-va', name: 'U.S. Dept. of Veterans Affairs', program: 'military', country: 'United States', state: 'Texas', city: 'Houston', turnaround: 'Same day' },
  { id: 'us-fed-npi', name: 'NPPES National Provider Registry', program: 'healthcare', country: 'United States', state: 'New York', city: 'New York City', turnaround: 'Same day' },
  { id: 'us-fed-fema', name: 'National Responder Registry', program: 'responder', country: 'United States', state: 'California', city: 'San Francisco', turnaround: 'Same day' },
  { id: 'us-fed-fsa', name: 'Federal Student Aid Registry', program: 'education', country: 'United States', state: 'California', city: 'Los Angeles', turnaround: 'Same day' },
  { id: 'us-id-wallet', name: 'ID.me U.S. Identity Registry', program: 'identity', country: 'United States', state: 'Alabama', city: 'Guntersville', turnaround: 'Instant packet' },
  { id: 'us-comm-pass', name: 'ID.me Community Benefits Hub', program: 'discounts', country: 'United States', state: 'Alabama', city: 'Guntersville', turnaround: 'Instant packet' },

  // United Kingdom
  { id: 'uk-hmrc', name: 'HMRC Government Gateway', program: 'government', country: 'United Kingdom', state: 'England', city: 'London', turnaround: '1 business day' },
  { id: 'uk-nhs', name: 'NHS Staff Identity Desk', program: 'healthcare', country: 'United Kingdom', state: 'England', city: 'Manchester', turnaround: 'Same day' },
  { id: 'uk-mod', name: 'UK Veterans Recognition', program: 'military', country: 'United Kingdom', state: 'Scotland', city: 'Edinburgh', turnaround: '1–2 business days' },
  { id: 'uk-id', name: 'UK One Login Identity File', program: 'identity', country: 'United Kingdom', state: 'England', city: 'London', turnaround: 'Instant packet' },

  // Canada
  { id: 'ca-cra', name: 'Canada Revenue Agency (CRA)', program: 'government', country: 'Canada', state: 'Ontario', city: 'Ottawa', turnaround: '1 business day' },
  { id: 'ca-vac', name: 'Veterans Affairs Canada', program: 'military', country: 'Canada', state: 'Ontario', city: 'Ottawa', turnaround: '1–2 business days' },
  { id: 'ca-bc-id', name: 'BC Digital Identity Office', program: 'identity', country: 'Canada', state: 'British Columbia', city: 'Vancouver', turnaround: 'Instant packet' },

  // Nigeria
  { id: 'ng-nimc', name: 'NIMC National Identity Desk', program: 'identity', country: 'Nigeria', state: 'FCT Abuja', city: 'Abuja', turnaround: 'Same day' },
  { id: 'ng-firs', name: 'FIRS TaxPro Identity Filing', program: 'government', country: 'Nigeria', state: 'Lagos', city: 'Ikeja', turnaround: '1 business day' },
  { id: 'ng-lirs', name: 'Lagos Internal Revenue (LIRS)', program: 'government', country: 'Nigeria', state: 'Lagos', city: 'Victoria Island', turnaround: 'Same day' },

  // Germany / France / UAE / Australia
  { id: 'de-elster', name: 'ELSTER Tax Identity Desk', program: 'government', country: 'Germany', state: 'Berlin', city: 'Berlin', turnaround: '1 business day' },
  { id: 'fr-impots', name: 'FranceConnect / Impôts', program: 'government', country: 'France', state: 'Île-de-France', city: 'Paris', turnaround: 'Same day' },
  { id: 'ae-uaepass', name: 'UAE Pass Identity Filing', program: 'identity', country: 'United Arab Emirates', state: 'Dubai', city: 'Dubai', turnaround: 'Instant packet' },
  { id: 'au-mygov', name: 'myGov / ATO Digital ID', program: 'government', country: 'Australia', state: 'New South Wales', city: 'Sydney', turnaround: '1 business day' },
];

export function getIdMeProgram(id: IdMeProgramId): IdMeProgram {
  return IDME_PROGRAMS.find((p) => p.id === id) || IDME_PROGRAMS[0];
}

export function getMatchingAgencies(
  program: IdMeProgramId,
  country: string,
  state?: string,
  city?: string
): IdMeAgency[] {
  const exact = IDME_AGENCIES.filter(
    (a) =>
      a.program === program &&
      a.country === country &&
      (!state || a.state === state) &&
      (!city || a.city === city)
  );
  if (exact.length > 0) return exact;

  const byState = IDME_AGENCIES.filter(
    (a) => a.program === program && a.country === country && (!state || a.state === state)
  );
  if (byState.length > 0) return byState;

  const byCountry = IDME_AGENCIES.filter(
    (a) => a.program === program && a.country === country
  );
  if (byCountry.length > 0) return byCountry;

  const anyCountry = IDME_AGENCIES.filter((a) => a.country === country);
  if (anyCountry.length > 0) return anyCountry.slice(0, 4);

  return IDME_AGENCIES.filter((a) => a.program === program).slice(0, 4);
}

export function loadIdMeFilings(): IdMeFiling[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(IDME_FILINGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendIdMeFiling(filing: IdMeFiling): IdMeFiling[] {
  try {
    const existing = loadIdMeFilings();
    const next = [filing, ...existing.filter((f) => f.id !== filing.id)].slice(0, 100);
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(IDME_FILINGS_KEY, JSON.stringify(next));
    }
    return next;
  } catch {
    return [];
  }
}
