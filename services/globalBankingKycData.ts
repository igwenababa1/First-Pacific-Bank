import { Country } from '../types';
export { getFlagUrl } from '../utils/flags';

export interface AcceptedGovernmentId {
  id: string;
  name: string;
  category: 'PASSPORT' | 'DRIVERS_LICENSE' | 'NATIONAL_ID' | 'RESIDENCE_PERMIT' | 'TAX_CARD' | 'MILITARY_ID' | 'VOTER_ID';
  requiresBackSide: boolean;
  sampleNumberFormat: string;
  placeholder: string;
  legalBasis: string;
  description?: string;
}

export interface CountryTaxIdInfo {
  label: string;
  shortCode: string;
  placeholder: string;
  formatHelp: string;
  regexPattern: string;
  isNumericOnly: boolean;
  expectedLengthDescription: string;
}

export interface GlobalBankingCountry extends Country {
  demonym: string;
  callingCode: string;
  region: 'North America' | 'Europe' | 'Asia-Pacific' | 'Middle East' | 'Latin America' | 'Africa' | 'Oceania';
  bankingAuthority: string;
  kycFramework: string;
  acceptedGovernmentIds: AcceptedGovernmentId[];
  taxIdentifier: CountryTaxIdInfo;
  isPopular?: boolean;
}

// Fallback generator for any world jurisdiction
export const createDefaultAcceptedIdsForCountry = (countryName: string, countryCode: string): AcceptedGovernmentId[] => [
  {
    id: `${countryCode}_PASSPORT`,
    name: `${countryName} Official National Passport`,
    category: 'PASSPORT',
    requiresBackSide: false,
    sampleNumberFormat: '8 to 10 alphanumeric characters',
    placeholder: 'P12345678',
    legalBasis: 'ICAO Doc 9303 Machine Readable Travel Document Standard',
    description: 'Primary international biometric travel and identification document with machine-readable zone.'
  },
  {
    id: `${countryCode}_NATIONAL_ID`,
    name: `${countryName} National Identity Card (Citizen / DNI / CNI)`,
    category: 'NATIONAL_ID',
    requiresBackSide: true,
    sampleNumberFormat: 'Official National Registration Number',
    placeholder: 'ID-987654321',
    legalBasis: 'National Government Civil Registration & Banking KYC Mandate',
    description: 'Government-issued photocard certifying legal citizenship and permanent civil identification.'
  },
  {
    id: `${countryCode}_DRIVERS_LICENSE`,
    name: `${countryName} Government Photocard Driver's License`,
    category: 'DRIVERS_LICENSE',
    requiresBackSide: true,
    sampleNumberFormat: 'Official Transport Authority License Number',
    placeholder: 'DL-88291039',
    legalBasis: 'State / National Motor Vehicle Administration Photo Verification',
    description: 'Official photocard issued by government transport ministry verifying identity and address.'
  },
  {
    id: `${countryCode}_RESIDENCE_PERMIT`,
    name: `${countryName} Biometric Residence Permit / Permanent Resident Card`,
    category: 'RESIDENCE_PERMIT',
    requiresBackSide: true,
    sampleNumberFormat: 'Immigration & Naturalization Reference Number',
    placeholder: 'RP-44589211',
    legalBasis: 'Immigration Ministry Legal Status Clearance Standard',
    description: 'Certified biometric authorization granting permanent residence or legal banking authorization.'
  },
  {
    id: `${countryCode}_TAX_CERT`,
    name: `${countryName} National Tax Identification Card / Revenue Certificate`,
    category: 'TAX_CARD',
    requiresBackSide: false,
    sampleNumberFormat: 'State Revenue Department Tax Identifier',
    placeholder: 'TIN-09283719',
    legalBasis: 'OECD Common Reporting Standard (CRS) & National Tax Clearance',
    description: 'Official revenue authority document establishing registered taxpayer residency status.'
  }
];

export const createDefaultTaxIdentifier = (countryName: string): CountryTaxIdInfo => ({
  label: `${countryName} National Tax ID (TIN)`,
  shortCode: 'TIN',
  placeholder: 'TIN-XXXXXXXX',
  formatHelp: `Official taxpayer registration identifier required under OECD Common Reporting Standard (CRS) and FATF KYC rules for ${countryName}.`,
  regexPattern: '^[A-Za-z0-9-]{6,20}$',
  isNumericOnly: false,
  expectedLengthDescription: '6 to 20 alphanumeric characters'
});

// Comprehensive catalog of world nations with specialized Tier-1 banking regulations
export const GLOBAL_BANKING_COUNTRIES: GlobalBankingCountry[] = [
  // --- NORTH AMERICA ---
  {
    code: 'US',
    name: 'United States',
    demonym: 'American',
    currency: 'USD',
    symbol: '$',
    callingCode: '+1',
    region: 'North America',
    bankingAuthority: 'FinCEN, Office of the Comptroller of the Currency (OCC) & Federal Reserve',
    kycFramework: 'USA PATRIOT Act Section 326 Customer Identification Program (CIP) & FinCEN CDD Rule',
    isPopular: true,
    taxIdentifier: {
      label: 'Social Security Number (SSN) / ITIN',
      shortCode: 'SSN',
      placeholder: 'XXX-XX-XXXX',
      formatHelp: '9-digit US Federal Social Security Number or Individual Taxpayer Identification Number required for US banking.',
      regexPattern: '^\\d{3}-\\d{2}-\\d{4}$|^\\d{9}$',
      isNumericOnly: true,
      expectedLengthDescription: '9 digits'
    },
    acceptedGovernmentIds: [
      {
        id: 'US_PASSPORT',
        name: 'US Passport / Passport Book',
        category: 'PASSPORT',
        requiresBackSide: false,
        sampleNumberFormat: '9 digits (e.g. 123456789)',
        placeholder: '123456789',
        legalBasis: 'US Dept of State ICAO-Compliant Biometric Document',
        description: 'Federal biometric passport issued by the Department of State.'
      },
      {
        id: 'US_DRIVERS_LICENSE',
        name: 'State Issued Driver\'s License (REAL ID Compliant)',
        category: 'DRIVERS_LICENSE',
        requiresBackSide: true,
        sampleNumberFormat: 'State alphanumeric format (7-12 characters)',
        placeholder: 'D12345678',
        legalBasis: 'Federal REAL ID Act of 2005 & State DMV Verification',
        description: 'Gold-star REAL ID or standard state driver\'s license with barcode.'
      },
      {
        id: 'US_STATE_ID',
        name: 'State Non-Driver Identification Card',
        category: 'NATIONAL_ID',
        requiresBackSide: true,
        sampleNumberFormat: 'State DMV identification serial number',
        placeholder: 'ID987654321',
        legalBasis: 'State Government Identity Certification (REAL ID Standard)',
        description: 'Official state photo identification card.'
      },
      {
        id: 'US_GREEN_CARD',
        name: 'US Permanent Resident Card (Form I-551 / Green Card)',
        category: 'RESIDENCE_PERMIT',
        requiresBackSide: true,
        sampleNumberFormat: '3 letters + 10 digits (e.g. EAC1234567890)',
        placeholder: 'EAC1234567890',
        legalBasis: 'USCIS Immigration and Nationality Act § 264(e)',
        description: 'Biometric permanent resident credential issued by USCIS.'
      },
      {
        id: 'US_MILITARY_ID',
        name: 'US Uniformed Services ID / Common Access Card (CAC)',
        category: 'MILITARY_ID',
        requiresBackSide: true,
        sampleNumberFormat: '10-digit DoD EDIPI Number',
        placeholder: '1234567890',
        legalBasis: 'US Department of Defense Directive 8520.02',
        description: 'Smart chip smartcard issued to active duty and reserve service members.'
      }
    ]
  },
  {
    code: 'CA',
    name: 'Canada',
    demonym: 'Canadian',
    currency: 'CAD',
    symbol: 'C$',
    callingCode: '+1',
    region: 'North America',
    bankingAuthority: 'Financial Transactions and Reports Analysis Centre of Canada (FINTRAC) & OSFI',
    kycFramework: 'Proceeds of Crime (Money Laundering) and Terrorist Financing Act (PCMLTFA)',
    isPopular: true,
    taxIdentifier: {
      label: 'Social Insurance Number (SIN)',
      shortCode: 'SIN',
      placeholder: 'XXX-XXX-XXX',
      formatHelp: '9-digit Canadian Social Insurance Number required under Canada Revenue Agency (CRA) bank reporting.',
      regexPattern: '^\\d{3}-\\d{3}-\\d{3}$|^\\d{9}$',
      isNumericOnly: true,
      expectedLengthDescription: '9 digits'
    },
    acceptedGovernmentIds: [
      {
        id: 'CA_PASSPORT',
        name: 'Canadian Passport',
        category: 'PASSPORT',
        requiresBackSide: false,
        sampleNumberFormat: '2 letters + 6 digits (e.g. AB123456)',
        placeholder: 'AB123456',
        legalBasis: 'Passport Canada / Immigration, Refugees and Citizenship Canada (IRCC)',
        description: 'Official Canadian 36-page biometric travel document.'
      },
      {
        id: 'CA_DRIVERS_LICENSE',
        name: 'Provincial / Territorial Driver\'s Licence',
        category: 'DRIVERS_LICENSE',
        requiresBackSide: true,
        sampleNumberFormat: 'Provincial format (e.g. Ontario 1 letter + 14 digits)',
        placeholder: 'S1234-56789-01234',
        legalBasis: 'Provincial Ministry of Transportation FINTRAC Dual Method',
        description: 'Provincially issued photo driver\'s licence.'
      },
      {
        id: 'CA_PHOTO_CARD',
        name: 'Provincial Photo Identification Card',
        category: 'NATIONAL_ID',
        requiresBackSide: true,
        sampleNumberFormat: 'Provincial registration serial',
        placeholder: 'PC98765432',
        legalBasis: 'Provincial Identity Cards Act (FINTRAC Single Process ID)',
        description: 'Government photo card for non-driving Canadian residents.'
      },
      {
        id: 'CA_PR_CARD',
        name: 'Canadian Permanent Resident (PR) Card',
        category: 'RESIDENCE_PERMIT',
        requiresBackSide: true,
        sampleNumberFormat: '8 digits or 1 letter + 9 digits',
        placeholder: '1234-5678',
        legalBasis: 'IRCC Immigration and Refugee Protection Act (IRPA)',
        description: 'Biometric permanent resident wallet-sized card.'
      },
      {
        id: 'CA_SECURE_INDIAN_STATUS',
        name: 'Secure Certificate of Indian Status (SCIS)',
        category: 'NATIONAL_ID',
        requiresBackSide: true,
        sampleNumberFormat: '10 digits registry number',
        placeholder: '1234567890',
        legalBasis: 'Indigenous Services Canada / Indian Act § 5-7',
        description: 'Federally issued smartcard with digital signature and photo.'
      }
    ]
  },
  {
    code: 'MX',
    name: 'Mexico',
    demonym: 'Mexican',
    currency: 'MXN',
    symbol: 'Mex$',
    callingCode: '+52',
    region: 'Latin America',
    bankingAuthority: 'Comisión Nacional Bancaria y de Valores (CNBV) & SHCP',
    kycFramework: 'Ley Federal para la Prevención e Identificación de Operaciones con Recursos de Procedencia Ilícita (LFPIORPI)',
    isPopular: true,
    taxIdentifier: {
      label: 'CURP (Clave Única de Registro de Población) / RFC',
      shortCode: 'CURP',
      placeholder: 'AAAA000000AAAAAA00',
      formatHelp: '18-character alphanumeric Mexican civil population code mandatory for all bank accounts.',
      regexPattern: '^[A-Z]{4}\\d{6}[HM][A-Z]{5}[A-Z0-9]\\d$',
      isNumericOnly: false,
      expectedLengthDescription: '18 characters'
    },
    acceptedGovernmentIds: [
      {
        id: 'MX_INE',
        name: 'Credencial para Votar (INE / IFE Voting Card)',
        category: 'NATIONAL_ID',
        requiresBackSide: true,
        sampleNumberFormat: '13-18 digits / OCR Clave de Elector',
        placeholder: 'ABCD01020304H100',
        legalBasis: 'Instituto Nacional Electoral (INE) Official Banking Clearance Standard',
        description: 'Primary Mexican national photographic identity document.'
      },
      {
        id: 'MX_PASSPORT',
        name: 'Mexican Passport (Pasaporte Mexicano)',
        category: 'PASSPORT',
        requiresBackSide: false,
        sampleNumberFormat: 'Letter G or digit + 8 digits (e.g. G12345678)',
        placeholder: 'G12345678',
        legalBasis: 'Secretaría de Relaciones Exteriores (SRE) Biometric Passport',
        description: 'Mexican electronic biometric passport.'
      },
      {
        id: 'MX_CEDULA',
        name: 'Cédula Profesional (Professional License)',
        category: 'NATIONAL_ID',
        requiresBackSide: true,
        sampleNumberFormat: '7-8 numeric digits',
        placeholder: '1234567',
        legalBasis: 'Secretaría de Educación Pública (SEP) Federal Register',
        description: 'Official national license issued to certified professionals.'
      },
      {
        id: 'MX_CARTILLA',
        name: 'Cartilla del Servicio Militar Nacional Liberada',
        category: 'MILITARY_ID',
        requiresBackSide: true,
        sampleNumberFormat: 'Class letter + Matricula number',
        placeholder: 'D-1234567',
        legalBasis: 'Secretaría de la Defensa Nacional (SEDENA)',
        description: 'Certified national military service identification booklet.'
      }
    ]
  },

  // --- EUROPE ---
  {
    code: 'GB',
    name: 'United Kingdom',
    demonym: 'British',
    currency: 'GBP',
    symbol: '£',
    callingCode: '+44',
    region: 'Europe',
    bankingAuthority: 'Financial Conduct Authority (FCA) & Prudential Regulation Authority (PRA)',
    kycFramework: 'Money Laundering, Terrorist Financing and Transfer of Funds Regulations 2017 & JMLSG Guidance',
    isPopular: true,
    taxIdentifier: {
      label: 'National Insurance Number (NINO)',
      shortCode: 'NINO',
      placeholder: 'QQ 12 34 56 C',
      formatHelp: '9-character UK National Insurance code issued by HM Revenue & Customs (HMRC).',
      regexPattern: '^[A-CEGHJ-PR-TW-Z]{1}[A-CEGHJ-NPR-TW-Z]{1}[0-9]{6}[A-D]{1}$',
      isNumericOnly: false,
      expectedLengthDescription: '9 alphanumeric characters'
    },
    acceptedGovernmentIds: [
      {
        id: 'GB_PASSPORT',
        name: 'UK British Passport',
        category: 'PASSPORT',
        requiresBackSide: false,
        sampleNumberFormat: '9 digits (e.g. 501234567)',
        placeholder: '501234567',
        legalBasis: 'HM Passport Office (HMPO) Tier-1 Certified ID',
        description: 'British Citizen blue/burgundy biometric passport.'
      },
      {
        id: 'GB_DRIVING_LICENCE',
        name: 'UK Full Photocard Driving Licence (DVLA / DVA)',
        category: 'DRIVERS_LICENSE',
        requiresBackSide: true,
        sampleNumberFormat: '16 alphanumeric (e.g. SMITH901021AB9IJ)',
        placeholder: 'SMITH901021AB9IJ',
        legalBasis: 'Driver and Vehicle Licensing Agency (DVLA) Proof of Identity',
        description: 'Full or provisional UK photocard driving licence.'
      },
      {
        id: 'GB_BRP',
        name: 'UK Biometric Residence Permit (BRP) / eVisa Share Code',
        category: 'RESIDENCE_PERMIT',
        requiresBackSide: true,
        sampleNumberFormat: '9 alphanumeric (e.g. RF1234567)',
        placeholder: 'RF1234567',
        legalBasis: 'UK Home Office Immigration Status Verification',
        description: 'Smartcard certifying lawful settlement or leave to remain.'
      },
      {
        id: 'GB_ARMED_FORCES',
        name: 'HM Armed Forces Veteran Card / MOD ID',
        category: 'MILITARY_ID',
        requiresBackSide: true,
        sampleNumberFormat: 'Service reference serial number',
        placeholder: 'MOD-991203',
        legalBasis: 'Ministry of Defence Certified Identification Scheme',
        description: 'Official photographic defence credential.'
      }
    ]
  },
  {
    code: 'DE',
    name: 'Germany',
    demonym: 'German',
    currency: 'EUR',
    symbol: '€',
    callingCode: '+49',
    region: 'Europe',
    bankingAuthority: 'Bundesanstalt für Finanzdienstleistungsaufsicht (BaFin) & Deutsche Bundesbank',
    kycFramework: 'Geldwäschegesetz (GwG / German Anti-Money Laundering Act) & EU 6AMLD',
    isPopular: true,
    taxIdentifier: {
      label: 'Steuer-Identifikationsnummer (Steuer-ID / TIN)',
      shortCode: 'Steuer-ID',
      placeholder: 'XX XXX XXX XXX',
      formatHelp: '11-digit German permanent tax identification number issued by Bundeszentralamt für Steuern.',
      regexPattern: '^\\d{11}$',
      isNumericOnly: true,
      expectedLengthDescription: '11 digits'
    },
    acceptedGovernmentIds: [
      {
        id: 'DE_PERSONALAUSWEIS',
        name: 'Personalausweis (German National Identity Card - eID)',
        category: 'NATIONAL_ID',
        requiresBackSide: true,
        sampleNumberFormat: '9-10 alphanumeric (e.g. L01X00T47)',
        placeholder: 'L01X00T47',
        legalBasis: 'Personalausweisgesetz (PAuswG) & BaFin GwG § 12 Compliance',
        description: 'German electronic ID card with biometric contactless chip.'
      },
      {
        id: 'DE_REISEPASS',
        name: 'Reisepass (German Passport)',
        category: 'PASSPORT',
        requiresBackSide: false,
        sampleNumberFormat: '9-10 alphanumeric characters',
        placeholder: 'C01X00T47',
        legalBasis: 'Passgesetz (PassG) Biometric Document Standard',
        description: 'German Federal biometric passport.'
      },
      {
        id: 'DE_FUEHRERSCHEIN',
        name: 'EU-Kartenführerschein (German Driver\'s License)',
        category: 'DRIVERS_LICENSE',
        requiresBackSide: true,
        sampleNumberFormat: '11 alphanumeric characters',
        placeholder: 'B072R123456',
        legalBasis: 'Fahrerlaubnis-Verordnung (FeV) EU Photocard',
        description: 'Standardized European Union plastic driving permit.'
      },
      {
        id: 'DE_EAT',
        name: 'Elektronischer Aufenthaltstitel (eAT - Residence Permit)',
        category: 'RESIDENCE_PERMIT',
        requiresBackSide: true,
        sampleNumberFormat: 'Letter + 8 digits',
        placeholder: 'E12345678',
        legalBasis: 'Aufenthaltsgesetz (AufenthG) § 78',
        description: 'Electronic residence card issued to non-EU foreign residents.'
      }
    ]
  },
  {
    code: 'FR',
    name: 'France',
    demonym: 'French',
    currency: 'EUR',
    symbol: '€',
    callingCode: '+33',
    region: 'Europe',
    bankingAuthority: 'Autorité de Contrôle Prudentiel et de Résolution (ACPR) & Banque de France',
    kycFramework: 'Code Monétaire et Financier (Articles L. 561-1 et suivants) & EU 6AMLD',
    isPopular: true,
    taxIdentifier: {
      label: 'Numéro Fiscal de Référence / Numéro de Sécurité Sociale (NIR)',
      shortCode: 'NIF',
      placeholder: 'XX XX XX XXX XXX XX',
      formatHelp: '13-digit French tax or social identification registration number.',
      regexPattern: '^[0-9]{13,15}$',
      isNumericOnly: true,
      expectedLengthDescription: '13 to 15 digits'
    },
    acceptedGovernmentIds: [
      {
        id: 'FR_CNI',
        name: 'Carte Nationale d\'Identité (CNI - Biométrique)',
        category: 'NATIONAL_ID',
        requiresBackSide: true,
        sampleNumberFormat: '9 or 12 alphanumeric characters',
        placeholder: '21AB12345',
        legalBasis: 'Ministère de l\'Intérieur & ACPR Arrêté KYC 2021',
        description: 'French national biometric identity card.'
      },
      {
        id: 'FR_PASSPORT',
        name: 'Passeport Français (French Passport)',
        category: 'PASSPORT',
        requiresBackSide: false,
        sampleNumberFormat: '2 digits + 2 letters + 5 digits (e.g. 12AB34567)',
        placeholder: '12AB34567',
        legalBasis: 'Imprimerie Nationale Passeport Biométrique OACI',
        description: 'French biometric international passport.'
      },
      {
        id: 'FR_PERMIS',
        name: 'Permis de Conduire Format Carte Bancaire',
        category: 'DRIVERS_LICENSE',
        requiresBackSide: true,
        sampleNumberFormat: '12 numeric digits',
        placeholder: '123456789012',
        legalBasis: 'Sécurité Routière Titre Sécurisé ANTS',
        description: 'Credit-card sized photocard driving licence.'
      },
      {
        id: 'FR_TITRE_SEJOUR',
        name: 'Titre de Séjour Biométrique (Residence Permit)',
        category: 'RESIDENCE_PERMIT',
        requiresBackSide: true,
        sampleNumberFormat: '10 alphanumeric characters',
        placeholder: '9912345678',
        legalBasis: 'Code de l\'Entrée et du Séjour des Étrangers (CESEDA)',
        description: 'French official residence permit card.'
      }
    ]
  },
  {
    code: 'CH',
    name: 'Switzerland',
    demonym: 'Swiss',
    currency: 'CHF',
    symbol: 'CHF',
    callingCode: '+41',
    region: 'Europe',
    bankingAuthority: 'Swiss Financial Market Supervisory Authority (FINMA)',
    kycFramework: 'Swiss Anti-Money Laundering Act (AMLA / GwG) & Agreement on Due Diligence (CDB 20)',
    isPopular: true,
    taxIdentifier: {
      label: 'AHV / AVS Social Insurance Number',
      shortCode: 'AHV',
      placeholder: '756.XXXX.XXXX.XX',
      formatHelp: '13-digit Swiss social insurance number starting with 756 mandatory for Swiss bank onboarding.',
      regexPattern: '^756\\.?\\d{4}\\.?\\d{4}\\.?\\d{2}$',
      isNumericOnly: false,
      expectedLengthDescription: '13 digits (756 prefix)'
    },
    acceptedGovernmentIds: [
      {
        id: 'CH_PASSPORT',
        name: 'Schweizer Pass / Passeport Suisse (Swiss Passport)',
        category: 'PASSPORT',
        requiresBackSide: false,
        sampleNumberFormat: '1 letter + 7 digits (e.g. S1234567)',
        placeholder: 'S1234567',
        legalBasis: 'Fedpol Swiss Federal Passport Office CDB 20 Standard',
        description: 'Official red Swiss biometric passport.'
      },
      {
        id: 'CH_ID_CARD',
        name: 'Identitätskarte / Carte d\'Identité (Swiss ID Card)',
        category: 'NATIONAL_ID',
        requiresBackSide: true,
        sampleNumberFormat: '1 letter + 7 digits or 8 digits',
        placeholder: 'C1234567',
        legalBasis: 'Fedpol Identity Card Act & FINMA Circular 2016/7',
        description: 'Swiss national identity card.'
      },
      {
        id: 'CH_RESIDENCE_PERMIT',
        name: 'Ausländerausweis / Titre de Séjour (Permit B, C, L, G)',
        category: 'RESIDENCE_PERMIT',
        requiresBackSide: true,
        sampleNumberFormat: 'Biometric card serial number',
        placeholder: 'CH-98765432',
        legalBasis: 'State Secretariat for Migration (SEM) Biometric Standard',
        description: 'Credit-card format Swiss biometric residence permit.'
      },
      {
        id: 'CH_DRIVERS_LICENSE',
        name: 'Führerausweis im Kreditkartenformat (FAK)',
        category: 'DRIVERS_LICENSE',
        requiresBackSide: true,
        sampleNumberFormat: 'Cantonal 9-digit PIN number',
        placeholder: '123.456.789',
        legalBasis: 'Association of Road Traffic Offices (asa) Switzerland',
        description: 'Swiss photocard driving licence.'
      }
    ]
  },
  {
    code: 'ES',
    name: 'Spain',
    demonym: 'Spanish',
    currency: 'EUR',
    symbol: '€',
    callingCode: '+34',
    region: 'Europe',
    bankingAuthority: 'Banco de España & SEPBLAC (Servicio Ejecutivo de Prevención de Blanqueo)',
    kycFramework: 'Ley 10/2010 de prevención del blanqueo de capitales & EU 6AMLD',
    taxIdentifier: {
      label: 'NIF (Número de Identificación Fiscal) / NIE',
      shortCode: 'NIF/NIE',
      placeholder: '12345678Z / Y1234567Z',
      formatHelp: '9-character Spanish tax identity number with control letter.',
      regexPattern: '^[0-9XYZ][0-9]{7}[TRWAGMYFPDXBNJZSQVHLCKE]$',
      isNumericOnly: false,
      expectedLengthDescription: '9 characters'
    },
    acceptedGovernmentIds: [
      {
        id: 'ES_DNI',
        name: 'Documento Nacional de Identidad (DNI 4.0 - Chip Biométrico)',
        category: 'NATIONAL_ID',
        requiresBackSide: true,
        sampleNumberFormat: '8 numbers + 1 letter (e.g. 12345678Z)',
        placeholder: '12345678Z',
        legalBasis: 'Cuerpo Nacional de Policía & SEPBLAC Diligencia Debida',
        description: 'Spanish national identity card with electronic signature.'
      },
      {
        id: 'ES_PASSPORT',
        name: 'Pasaporte Español (Spanish Passport)',
        category: 'PASSPORT',
        requiresBackSide: false,
        sampleNumberFormat: '3 letters + 6 digits or 2 letters + 7 digits',
        placeholder: 'AAA123456',
        legalBasis: 'Ministerio del Interior Biometric Passport',
        description: 'Spanish biometric international travel passport.'
      },
      {
        id: 'ES_TIE',
        name: 'Tarjeta de Identidad de Extranjero (TIE / NIE)',
        category: 'RESIDENCE_PERMIT',
        requiresBackSide: true,
        sampleNumberFormat: 'Letter X/Y/Z + 7 numbers + letter',
        placeholder: 'Y1234567Z',
        legalBasis: 'Oficina de Extranjería / Real Decreto 557/2011',
        description: 'Biometric residence card for foreign nationals in Spain.'
      },
      {
        id: 'ES_DRIVING_LICENSE',
        name: 'Permiso de Conducción Español (DGT)',
        category: 'DRIVERS_LICENSE',
        requiresBackSide: true,
        sampleNumberFormat: 'Equal to DNI or NIE number',
        placeholder: '12345678Z',
        legalBasis: 'Dirección General de Tráfico (DGT) Photocard',
        description: 'Official Spanish driving permit.'
      }
    ]
  },
  {
    code: 'IT',
    name: 'Italy',
    demonym: 'Italian',
    currency: 'EUR',
    symbol: '€',
    callingCode: '+39',
    region: 'Europe',
    bankingAuthority: 'Banca d\'Italia & UIF (Unità di Informazione Finanziaria)',
    kycFramework: 'Decreto Legislativo 231/2007 (Antiriciclaggio) & EU 6AMLD',
    taxIdentifier: {
      label: 'Codice Fiscale (CF)',
      shortCode: 'CF',
      placeholder: 'RSSMRA85M01H501Z',
      formatHelp: '16-character alphanumeric Italian tax identification code.',
      regexPattern: '^[A-Z]{6}[0-9LMNPQRSTUV]{2}[A-EHLMPR-T][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$',
      isNumericOnly: false,
      expectedLengthDescription: '16 characters'
    },
    acceptedGovernmentIds: [
      {
        id: 'IT_CIE',
        name: 'Carta d\'Identità Elettronica (CIE 3.0)',
        category: 'NATIONAL_ID',
        requiresBackSide: true,
        sampleNumberFormat: '2 letters + 5 numbers + 2 letters (e.g. CA12345AA)',
        placeholder: 'CA12345AA',
        legalBasis: 'Ministero dell\'Interno & Banca d\'Italia Provvedimento KYC',
        description: 'Italian electronic identity card with NFC chip.'
      },
      {
        id: 'IT_PASSPORT',
        name: 'Passaporto Elettronico Italiano',
        category: 'PASSPORT',
        requiresBackSide: false,
        sampleNumberFormat: '2 letters + 7 numbers (e.g. YA1234567)',
        placeholder: 'YA1234567',
        legalBasis: 'Polizia di Stato Passaporto Biometrico OACI',
        description: 'Italian biometric passport.'
      },
      {
        id: 'IT_PATENTE',
        name: 'Patente di Guida Italiana (Motorizzazione Civile)',
        category: 'DRIVERS_LICENSE',
        requiresBackSide: true,
        sampleNumberFormat: '10 alphanumeric characters',
        placeholder: 'U1D123456X',
        legalBasis: 'Ministero delle Infrastrutture e dei Trasporti',
        description: 'European format plastic driving licence.'
      },
      {
        id: 'IT_PERMESSO',
        name: 'Permesso di Soggiorno Elettronico (PSE)',
        category: 'RESIDENCE_PERMIT',
        requiresBackSide: true,
        sampleNumberFormat: '1 letter + 8 numbers (e.g. I12345678)',
        placeholder: 'I12345678',
        legalBasis: 'Questura / Testo Unico sull\'Immigrazione (D.Lgs. 286/98)',
        description: 'Biometric residence card for non-EU citizens residing in Italy.'
      }
    ]
  },
  {
    code: 'NL',
    name: 'Netherlands',
    demonym: 'Dutch',
    currency: 'EUR',
    symbol: '€',
    callingCode: '+31',
    region: 'Europe',
    bankingAuthority: 'De Nederlandsche Bank (DNB) & AFM',
    kycFramework: 'Wet ter voorkoming van witwassen en financieren van terrorisme (Wwft)',
    taxIdentifier: {
      label: 'Burgerservicenummer (BSN)',
      shortCode: 'BSN',
      placeholder: '123456789',
      formatHelp: '9-digit citizen service number assigned to Dutch residents.',
      regexPattern: '^\\d{9}$',
      isNumericOnly: true,
      expectedLengthDescription: '9 digits'
    },
    acceptedGovernmentIds: [
      {
        id: 'NL_PASSPORT',
        name: 'Nederlands Paspoort (Dutch Passport)',
        category: 'PASSPORT',
        requiresBackSide: false,
        sampleNumberFormat: '2 letters + 7 alphanumeric (e.g. NX1234567)',
        placeholder: 'NX1234567',
        legalBasis: 'Ministerie van Binnenlandse Zaken Wwft Standard',
        description: 'Dutch biometric travel document.'
      },
      {
        id: 'NL_ID_CARD',
        name: 'Nederlandse Identiteitskaart (ID-kaart)',
        category: 'NATIONAL_ID',
        requiresBackSide: true,
        sampleNumberFormat: '9 alphanumeric characters',
        placeholder: 'I12345678',
        legalBasis: 'Paspoortwet & DNB Identity Verification Guideline',
        description: 'Dutch national identity card.'
      },
      {
        id: 'NL_RIJBEWIJS',
        name: 'Nederlands Rijbewijs (RDW Driving Licence)',
        category: 'DRIVERS_LICENSE',
        requiresBackSide: true,
        sampleNumberFormat: '10 digits',
        placeholder: '1234567890',
        legalBasis: 'RDW Vehicle Authority Photo Identification',
        description: 'Dutch photocard driving licence.'
      },
      {
        id: 'NL_VERBLIJFSDOCUMENT',
        name: 'Verblijfsdocument (IND Residence Permit)',
        category: 'RESIDENCE_PERMIT',
        requiresBackSide: true,
        sampleNumberFormat: '10 characters V-number',
        placeholder: 'V123456789',
        legalBasis: 'Immigratie- en Naturalisatiedienst (IND)',
        description: 'Biometric residence card for foreign nationals in the Netherlands.'
      }
    ]
  },

  // --- ASIA-PACIFIC ---
  {
    code: 'IN',
    name: 'India',
    demonym: 'Indian',
    currency: 'INR',
    symbol: '₹',
    callingCode: '+91',
    region: 'Asia-Pacific',
    bankingAuthority: 'Reserve Bank of India (RBI)',
    kycFramework: 'RBI Master Direction - Know Your Customer (KYC) Direction, 2016 & Prevention of Money Laundering Act (PMLA)',
    isPopular: true,
    taxIdentifier: {
      label: 'Permanent Account Number (PAN) / Aadhaar',
      shortCode: 'PAN',
      placeholder: 'ABCDE1234F',
      formatHelp: '10-character alphanumeric PAN issued by the Income Tax Department or 12-digit Aadhaar number.',
      regexPattern: '^[A-Z]{5}[0-9]{4}[A-Z]{1}$|^\\d{12}$',
      isNumericOnly: false,
      expectedLengthDescription: '10 alphanumeric (PAN) or 12 digits (Aadhaar)'
    },
    acceptedGovernmentIds: [
      {
        id: 'IN_AADHAAR',
        name: 'Aadhaar Card (UIDAI QR / Masked Biometric)',
        category: 'NATIONAL_ID',
        requiresBackSide: true,
        sampleNumberFormat: '12 digits (e.g. 5482 1934 9120)',
        placeholder: '5482 1934 9120',
        legalBasis: 'Unique Identification Authority of India (UIDAI) PMLA Section 11A',
        description: '12-digit individual identification card with QR code and biometric registration.'
      },
      {
        id: 'IN_PAN',
        name: 'Permanent Account Number (PAN Card)',
        category: 'TAX_CARD',
        requiresBackSide: false,
        sampleNumberFormat: '5 letters + 4 digits + 1 letter (e.g. ABCDE1234F)',
        placeholder: 'ABCDE1234F',
        legalBasis: 'Income Tax Department of India Mandatory Banking Instrument',
        description: 'Laminated national tax identification card.'
      },
      {
        id: 'IN_PASSPORT',
        name: 'Indian Passport (Republic of India)',
        category: 'PASSPORT',
        requiresBackSide: true,
        sampleNumberFormat: '1 letter + 7 digits (e.g. Z1234567)',
        placeholder: 'Z1234567',
        legalBasis: 'Ministry of External Affairs (MEA) Consular Passport Division',
        description: 'Standard 36/60-page biometric passport.'
      },
      {
        id: 'IN_VOTER_ID',
        name: 'Voter ID Card (EPIC - Election Commission of India)',
        category: 'VOTER_ID',
        requiresBackSide: true,
        sampleNumberFormat: '3 letters + 7 digits (e.g. ABC1234567)',
        placeholder: 'ABC1234567',
        legalBasis: 'Election Commission of India Officially Valid Document (OVD)',
        description: 'Electors Photo Identity Card.'
      },
      {
        id: 'IN_DRIVING_LICENCE',
        name: 'Indian Driving Licence (Sarathi / MoRTH)',
        category: 'DRIVERS_LICENSE',
        requiresBackSide: true,
        sampleNumberFormat: 'State code + RTO code + year + 7 digits',
        placeholder: 'MH12 20200012345',
        legalBasis: 'Ministry of Road Transport and Highways (MoRTH)',
        description: 'Smart card driving licence with microchip.'
      }
    ]
  },
  {
    code: 'SG',
    name: 'Singapore',
    demonym: 'Singaporean',
    currency: 'SGD',
    symbol: 'S$',
    callingCode: '+65',
    region: 'Asia-Pacific',
    bankingAuthority: 'Monetary Authority of Singapore (MAS)',
    kycFramework: 'MAS Notice 626 (Prevention of Money Laundering and Countering the Financing of Terrorism)',
    isPopular: true,
    taxIdentifier: {
      label: 'NRIC / FIN Number / Tax Reference',
      shortCode: 'NRIC/FIN',
      placeholder: 'S1234567A',
      formatHelp: '9-character Singapore National Registration Identity Card or Foreign Identification Number.',
      regexPattern: '^[STFGMP][0-9]{7}[A-Z]$',
      isNumericOnly: false,
      expectedLengthDescription: '9 characters'
    },
    acceptedGovernmentIds: [
      {
        id: 'SG_NRIC',
        name: 'NRIC (National Registration Identity Card - Pink / Blue)',
        category: 'NATIONAL_ID',
        requiresBackSide: true,
        sampleNumberFormat: '1 letter + 7 digits + 1 checksum letter (e.g. S1234567A)',
        placeholder: 'S1234567A',
        legalBasis: 'Immigration & Checkpoints Authority (ICA) MAS Notice 626 Tier-1',
        description: 'Primary identity card for Singapore Citizens (Pink) and PRs (Blue).'
      },
      {
        id: 'SG_PASSPORT',
        name: 'Singapore Biometric Passport',
        category: 'PASSPORT',
        requiresBackSide: false,
        sampleNumberFormat: 'Letter E or K + 7 digits + 1 letter (e.g. E1234567A)',
        placeholder: 'E1234567A',
        legalBasis: 'ICA Singapore ICAO Biometric Standard',
        description: 'Red biometric Singapore passport.'
      },
      {
        id: 'SG_PASS_FIN',
        name: 'Employment Pass / S-Pass / Long Term Visit Pass (FIN Card)',
        category: 'RESIDENCE_PERMIT',
        requiresBackSide: true,
        sampleNumberFormat: 'Letter F/G/M + 7 digits + 1 letter',
        placeholder: 'G1234567X',
        legalBasis: 'Ministry of Manpower (MOM) / ICA Singpass Digital Pass',
        description: 'Smartcard issued to foreign professionals working and residing in Singapore.'
      },
      {
        id: 'SG_DRIVING_LICENCE',
        name: 'Singapore Driving Licence (Traffic Police)',
        category: 'DRIVERS_LICENSE',
        requiresBackSide: true,
        sampleNumberFormat: 'Equal to NRIC or FIN number',
        placeholder: 'S1234567A',
        legalBasis: 'Singapore Police Force (SPF) Road Traffic Act',
        description: 'Photocard driving licence.'
      }
    ]
  },
  {
    code: 'JP',
    name: 'Japan',
    demonym: 'Japanese',
    currency: 'JPY',
    symbol: '¥',
    callingCode: '+81',
    region: 'Asia-Pacific',
    bankingAuthority: 'Financial Services Agency (FSA) & Bank of Japan',
    kycFramework: 'Act on Prevention of Transfer of Criminal Proceeds (犯罪収益移転防止法) & FSA Guidelines',
    isPopular: true,
    taxIdentifier: {
      label: 'Individual Number / My Number (マイナンバー)',
      shortCode: 'MyNumber',
      placeholder: '1234 5678 9012',
      formatHelp: '12-digit Individual Number issued to all Japanese residents under the Social Security and Tax Number System.',
      regexPattern: '^\\d{4}\\s?\\d{4}\\s?\\d{4}$|^\\d{12}$',
      isNumericOnly: true,
      expectedLengthDescription: '12 digits'
    },
    acceptedGovernmentIds: [
      {
        id: 'JP_MY_NUMBER_CARD',
        name: 'Individual Number Card (マイナンバーカード / My Number Card)',
        category: 'NATIONAL_ID',
        requiresBackSide: true,
        sampleNumberFormat: '12 digits + IC Chip',
        placeholder: '1234 5678 9012',
        legalBasis: 'Digital Agency of Japan & FSA Certified KYC Primary Document',
        description: 'Plastic smartcard with photo, IC chip, and electronic certificate.'
      },
      {
        id: 'JP_DRIVERS_LICENSE',
        name: 'Driver\'s License (運転免許証 / Unten Menkyoshō)',
        category: 'DRIVERS_LICENSE',
        requiresBackSide: true,
        sampleNumberFormat: '12 numeric digits',
        placeholder: '301234567890',
        legalBasis: 'National Public Safety Commission & Prefectural Police',
        description: 'Official Japanese photocard driving license with IC chip.'
      },
      {
        id: 'JP_PASSPORT',
        name: 'Japanese Passport (日本国旅券 / Nihonkoku Ryoken)',
        category: 'PASSPORT',
        requiresBackSide: false,
        sampleNumberFormat: '2 letters + 7 digits (e.g. TK1234567)',
        placeholder: 'TK1234567',
        legalBasis: 'Ministry of Foreign Affairs (MOFA) Biometric Passport',
        description: 'Japanese electronic passport.'
      },
      {
        id: 'JP_RESIDENCE_CARD',
        name: 'Residence Card (在留カード / Zairyū Card)',
        category: 'RESIDENCE_PERMIT',
        requiresBackSide: true,
        sampleNumberFormat: '2 letters + 8 digits + 2 letters (e.g. AB12345678CD)',
        placeholder: 'AB12345678CD',
        legalBasis: 'Immigration Services Agency of Japan (ISA)',
        description: 'Smartcard issued to mid-to-long-term foreign residents in Japan.'
      }
    ]
  },
  {
    code: 'AU',
    name: 'Australia',
    demonym: 'Australian',
    currency: 'AUD',
    symbol: 'A$',
    callingCode: '+61',
    region: 'Oceania',
    bankingAuthority: 'Australian Transaction Reports and Analysis Centre (AUSTRAC) & APRA',
    kycFramework: 'Anti-Money Laundering and Counter-Terrorism Financing Act 2006 (AML/CTF Act)',
    isPopular: true,
    taxIdentifier: {
      label: 'Tax File Number (TFN)',
      shortCode: 'TFN',
      placeholder: '123 456 789',
      formatHelp: '8 or 9-digit Australian Tax File Number issued by the Australian Taxation Office (ATO).',
      regexPattern: '^\\d{8,9}$',
      isNumericOnly: true,
      expectedLengthDescription: '8 to 9 digits'
    },
    acceptedGovernmentIds: [
      {
        id: 'AU_PASSPORT',
        name: 'Australian Passport',
        category: 'PASSPORT',
        requiresBackSide: false,
        sampleNumberFormat: '1 letter + 7 digits (e.g. N1234567)',
        placeholder: 'N1234567',
        legalBasis: 'Australian Passport Office (DFAT) 70-Point Identity Standard',
        description: 'R-series biometric Australian passport.'
      },
      {
        id: 'AU_DRIVERS_LICENCE',
        name: 'State / Territory Driver Licence',
        category: 'DRIVERS_LICENSE',
        requiresBackSide: true,
        sampleNumberFormat: 'State alphanumeric format (e.g. NSW 8 digits)',
        placeholder: '12345678',
        legalBasis: 'State Transport Authority (Services NSW, VicRoads, etc.) Primary ID',
        description: 'Australian state photo driver licence with card number.'
      },
      {
        id: 'AU_PHOTO_CARD',
        name: 'State Proof of Age / Photo Card',
        category: 'NATIONAL_ID',
        requiresBackSide: true,
        sampleNumberFormat: 'State identification number',
        placeholder: 'PC12345678',
        legalBasis: 'State Government Proof of Identity (AUSTRAC Primary Photographic)',
        description: 'Government identity card for non-driving Australian citizens.'
      },
      {
        id: 'AU_IMMICARD',
        name: 'Australian ImmiCard / Evidence of Permanent Residency',
        category: 'RESIDENCE_PERMIT',
        requiresBackSide: true,
        sampleNumberFormat: '9-digit Client ID number',
        placeholder: '123456789',
        legalBasis: 'Department of Home Affairs (VEVO Verified)',
        description: 'Official biometric credential issued to permanent visa holders.'
      }
    ]
  },

  // --- MIDDLE EAST ---
  {
    code: 'AE',
    name: 'United Arab Emirates',
    demonym: 'Emirati',
    currency: 'AED',
    symbol: 'د.إ',
    callingCode: '+971',
    region: 'Middle East',
    bankingAuthority: 'Central Bank of the United Arab Emirates (CBUAE) & Executive Office for AML/CTF',
    kycFramework: 'Federal Decree-Law No. (20) of 2018 on Anti-Money Laundering & CBUAE Standards',
    isPopular: true,
    taxIdentifier: {
      label: 'Emirates Unified Number (UID) / Tax Registration Number (TRN)',
      shortCode: 'UID/TRN',
      placeholder: '784-XXXX-XXXXXXX-X',
      formatHelp: '15-digit Emirates ID identity number or UAE Federal Tax Authority (FTA) TRN.',
      regexPattern: '^784-\\d{4}-\\d{7}-\\d{1}$|^\\d{15}$',
      isNumericOnly: false,
      expectedLengthDescription: '15 digits'
    },
    acceptedGovernmentIds: [
      {
        id: 'AE_EMIRATES_ID',
        name: 'Emirates ID Card (Federal Authority for Identity & Citizenship - ICP)',
        category: 'NATIONAL_ID',
        requiresBackSide: true,
        sampleNumberFormat: '784-YYYY-XXXXXXX-Z (15 digits)',
        placeholder: '784-1990-1234567-1',
        legalBasis: 'Federal Authority for Identity, Citizenship, Customs & Port Security (ICP) CBUAE Rule',
        description: 'Mandatory national electronic smartcard with biometric fingerprints and PKI chip.'
      },
      {
        id: 'AE_PASSPORT',
        name: 'UAE Passport (Special & Regular Biometric)',
        category: 'PASSPORT',
        requiresBackSide: false,
        sampleNumberFormat: 'Letter + 7 digits (e.g. A1234567)',
        placeholder: 'A1234567',
        legalBasis: 'Ministry of Interior / ICP Biometric Travel Document',
        description: 'Official UAE national passport.'
      },
      {
        id: 'AE_RESIDENCE_VISA',
        name: 'UAE Residence Permit / Golden Visa Digital Card',
        category: 'RESIDENCE_PERMIT',
        requiresBackSide: true,
        sampleNumberFormat: 'File Number (e.g. 201/2023/1234567)',
        placeholder: '201/2023/1234567',
        legalBasis: 'General Directorate of Residency and Foreigners Affairs (GDRFA)',
        description: 'Residency card or 10-year Golden Visa permit.'
      },
      {
        id: 'AE_DRIVING_LICENSE',
        name: 'UAE Driving License (RTA Dubai / Abu Dhabi Police)',
        category: 'DRIVERS_LICENSE',
        requiresBackSide: true,
        sampleNumberFormat: '7 or 8 numeric digits',
        placeholder: '1234567',
        legalBasis: 'Roads and Transport Authority (RTA) Photocard',
        description: 'Official UAE motor vehicle driving permit.'
      }
    ]
  },
  {
    code: 'SA',
    name: 'Saudi Arabia',
    demonym: 'Saudi',
    currency: 'SAR',
    symbol: 'ر.س',
    callingCode: '+966',
    region: 'Middle East',
    bankingAuthority: 'Saudi Central Bank (SAMA)',
    kycFramework: 'Anti-Money Laundering Law (Royal Decree M/20) & SAMA Banking Control Rules',
    isPopular: true,
    taxIdentifier: {
      label: 'National ID Number / Iqama Number / ZATCA TIN',
      shortCode: 'NID/Iqama',
      placeholder: '1XXXXXXXXX / 2XXXXXXXXX',
      formatHelp: '10-digit Saudi National ID (starts with 1) or Iqama Residency number (starts with 2).',
      regexPattern: '^[12]\\d{9}$',
      isNumericOnly: true,
      expectedLengthDescription: '10 digits'
    },
    acceptedGovernmentIds: [
      {
        id: 'SA_NATIONAL_ID',
        name: 'Saudi National ID Card (Batakat Al-Hawiya Al-Wataniya)',
        category: 'NATIONAL_ID',
        requiresBackSide: true,
        sampleNumberFormat: '10 digits starting with 1 (e.g. 1012345678)',
        placeholder: '1012345678',
        legalBasis: 'Civil Affairs Agency (Absher Platform) SAMA Primary ID',
        description: 'Official smartcard identity card for Saudi citizens.'
      },
      {
        id: 'SA_IQAMA',
        name: 'Muqeem Residency Card (Iqama)',
        category: 'RESIDENCE_PERMIT',
        requiresBackSide: true,
        sampleNumberFormat: '10 digits starting with 2 (e.g. 2012345678)',
        placeholder: '2012345678',
        legalBasis: 'General Directorate of Passports (Jawazat)',
        description: 'Smartcard issued to expatriates residing and working in Saudi Arabia.'
      },
      {
        id: 'SA_PASSPORT',
        name: 'Saudi Passport (Jawazat Biometric)',
        category: 'PASSPORT',
        requiresBackSide: false,
        sampleNumberFormat: '1 letter + 7 digits (e.g. A1234567)',
        placeholder: 'A1234567',
        legalBasis: 'Ministry of Interior Biometric Electronic Passport',
        description: 'Electronic passport of the Kingdom of Saudi Arabia.'
      },
      {
        id: 'SA_DRIVING_LICENSE',
        name: 'Saudi Driving License (Moroor)',
        category: 'DRIVERS_LICENSE',
        requiresBackSide: true,
        sampleNumberFormat: 'Equal to 10-digit National ID or Iqama',
        placeholder: '1012345678',
        legalBasis: 'General Department of Traffic (Moroor)',
        description: 'Photocard driving license.'
      }
    ]
  },

  // --- AFRICA ---
  {
    code: 'NG',
    name: 'Nigeria',
    demonym: 'Nigerian',
    currency: 'NGN',
    symbol: '₦',
    callingCode: '+234',
    region: 'Africa',
    bankingAuthority: 'Central Bank of Nigeria (CBN) & Nigerian Financial Intelligence Unit (NFIU)',
    kycFramework: 'CBN Anti-Money Laundering, Combating Financing of Terrorism and Countering Proliferation Financing of Weapons of Mass Destruction in Financial Institutions Regulations, 2022',
    isPopular: true,
    taxIdentifier: {
      label: 'National Identification Number (NIN) / Bank Verification Number (BVN)',
      shortCode: 'NIN/BVN',
      placeholder: '11 digits (e.g. 12345678901)',
      formatHelp: '11-digit NIN issued by NIMC or 11-digit BVN issued by NIBSS mandatory for all Nigerian accounts.',
      regexPattern: '^\\d{11}$',
      isNumericOnly: true,
      expectedLengthDescription: '11 digits'
    },
    acceptedGovernmentIds: [
      {
        id: 'NG_NIN_SLIP',
        name: 'National Identification Number (NIN) Card / Standard Digital Slip (NIMC)',
        category: 'NATIONAL_ID',
        requiresBackSide: true,
        sampleNumberFormat: '11 digits (e.g. 12345678901)',
        placeholder: '12345678901',
        legalBasis: 'National Identity Management Commission (NIMC) Act 2007 & CBN KYC Directive',
        description: 'Federal digital identity slip or smartcard with biometric NIN verification.'
      },
      {
        id: 'NG_PASSPORT',
        name: 'Nigerian International e-Passport (NIS)',
        category: 'PASSPORT',
        requiresBackSide: false,
        sampleNumberFormat: '1 letter + 8 digits (e.g. A01234567)',
        placeholder: 'A01234567',
        legalBasis: 'Nigeria Immigration Service (NIS) Biometric Enhanced Passport',
        description: 'Standard 32/64-page Nigerian biometric international passport.'
      },
      {
        id: 'NG_DRIVERS_LICENCE',
        name: 'Federal Road Safety Corps (FRSC) National Driver\'s Licence',
        category: 'DRIVERS_LICENSE',
        requiresBackSide: true,
        sampleNumberFormat: '3 letters + 8 digits + 1 letter',
        placeholder: 'ABC12345678A',
        legalBasis: 'Federal Road Safety Corps (FRSC) Tier-1 Banking ID Standard',
        description: 'Biometric driving licence with national database linking.'
      },
      {
        id: 'NG_PVC',
        name: 'Permanent Voter\'s Card (PVC - INEC)',
        category: 'VOTER_ID',
        requiresBackSide: true,
        sampleNumberFormat: '19 alphanumeric characters VIN',
        placeholder: '90F5B12345678901234',
        legalBasis: 'Independent National Electoral Commission (INEC)',
        description: 'Smartcard voter credential with embedded chip.'
      }
    ]
  },
  {
    code: 'ZA',
    name: 'South Africa',
    demonym: 'South African',
    currency: 'ZAR',
    symbol: 'R',
    callingCode: '+27',
    region: 'Africa',
    bankingAuthority: 'South African Reserve Bank (SARB) & Financial Intelligence Centre (FIC)',
    kycFramework: 'Financial Intelligence Centre Act (FICA) No. 38 of 2001 (as amended)',
    isPopular: true,
    taxIdentifier: {
      label: 'South African ID Number / SARS Tax Reference',
      shortCode: 'ZA-ID',
      placeholder: 'YYMMDD SSSS C A Z',
      formatHelp: '13-digit South African national identity number containing date of birth and gender.',
      regexPattern: '^\\d{13}$',
      isNumericOnly: true,
      expectedLengthDescription: '13 digits'
    },
    acceptedGovernmentIds: [
      {
        id: 'ZA_SMART_ID',
        name: 'South African Smart ID Card (Department of Home Affairs)',
        category: 'NATIONAL_ID',
        requiresBackSide: true,
        sampleNumberFormat: '13 digits (e.g. 9001015009087)',
        placeholder: '9001015009087',
        legalBasis: 'Department of Home Affairs FICA Primary Document',
        description: 'Smartcard identity card with laser engraving and biometric chip.'
      },
      {
        id: 'ZA_GREEN_BOOK',
        name: 'Green Barcoded Identity Document Book',
        category: 'NATIONAL_ID',
        requiresBackSide: true,
        sampleNumberFormat: '13 digits with barcode',
        placeholder: '9001015009087',
        legalBasis: 'Identification Act 68 of 1997',
        description: 'Official South African green barcoded identity booklet.'
      },
      {
        id: 'ZA_PASSPORT',
        name: 'South African Tourist / Official Passport',
        category: 'PASSPORT',
        requiresBackSide: false,
        sampleNumberFormat: '1 letter + 8 digits (e.g. A01234567)',
        placeholder: 'A01234567',
        legalBasis: 'Department of Home Affairs ICAO Standard Document',
        description: 'Standard South African passport.'
      },
      {
        id: 'ZA_DRIVERS_LICENCE',
        name: 'South African Driving Licence Card (DLCA)',
        category: 'DRIVERS_LICENSE',
        requiresBackSide: true,
        sampleNumberFormat: 'Card serial alphanumeric number',
        placeholder: 'DL-98765432',
        legalBasis: 'National Road Traffic Act & Driving Licence Card Account (DLCA)',
        description: 'Credit-card format driving licence.'
      }
    ]
  },

  // --- LATIN AMERICA ---
  {
    code: 'BR',
    name: 'Brazil',
    demonym: 'Brazilian',
    currency: 'BRL',
    symbol: 'R$',
    callingCode: '+55',
    region: 'Latin America',
    bankingAuthority: 'Banco Central do Brasil (BACEN) & COAF (Conselho de Controle de Atividades Financeiras)',
    kycFramework: 'Circular BACEN nº 3.978/2020 & Resolução CMN nº 4.753/2019 (Abertura de Contas)',
    isPopular: true,
    taxIdentifier: {
      label: 'Cadastro de Pessoas Físicas (CPF)',
      shortCode: 'CPF',
      placeholder: 'XXX.XXX.XXX-XX',
      formatHelp: '11-digit Brazilian taxpayer registry number issued by Receita Federal do Brasil.',
      regexPattern: '^\\d{3}\\.?\\d{3}\\.?\\d{3}-?\\d{2}$|^\\d{11}$',
      isNumericOnly: true,
      expectedLengthDescription: '11 digits'
    },
    acceptedGovernmentIds: [
      {
        id: 'BR_CIN_RG',
        name: 'Carteira de Identidade Nacional (CIN / Novo RG)',
        category: 'NATIONAL_ID',
        requiresBackSide: true,
        sampleNumberFormat: 'Equal to CPF number (11 digits) or State RG',
        placeholder: '123.456.789-00',
        legalBasis: 'Decreto Federal nº 10.977/2022 & BACEN Resolução 4.753',
        description: 'National identity card with unified CPF numbering and QR Code.'
      },
      {
        id: 'BR_CNH',
        name: 'Carteira Nacional de Habilitação (CNH Digital / Física)',
        category: 'DRIVERS_LICENSE',
        requiresBackSide: true,
        sampleNumberFormat: '11 numeric digits',
        placeholder: '12345678901',
        legalBasis: 'SENATRAN / CONTRAN Resolução nº 884',
        description: 'Brazilian driver\'s license with Vio QR code security verification.'
      },
      {
        id: 'BR_PASSPORT',
        name: 'Passaporte Brasileiro (Polícia Federal)',
        category: 'PASSPORT',
        requiresBackSide: false,
        sampleNumberFormat: '2 letters + 6 digits (e.g. CS123456)',
        placeholder: 'CS123456',
        legalBasis: 'Polícia Federal & Casa da Moeda do Brasil ICAO Document',
        description: 'Biometric Brazilian passport.'
      },
      {
        id: 'BR_CRNM',
        name: 'Carteira de Registro Nacional Migratório (CRNM / RNE)',
        category: 'RESIDENCE_PERMIT',
        requiresBackSide: true,
        sampleNumberFormat: '1 letter + 6 or 7 digits + 1 letter',
        placeholder: 'V123456-X',
        legalBasis: 'Ministério da Justiça e Segurança Pública / Lei de Migração',
        description: 'Official identity card for foreign permanent residents in Brazil.'
      }
    ]
  }
];

// Helper to quickly look up a country by code or name
export const getGlobalBankingCountry = (countryCodeOrName: string): GlobalBankingCountry => {
  const query = (countryCodeOrName || '').trim().toLowerCase();
  
  // 1. Search predefined list by code
  let match = GLOBAL_BANKING_COUNTRIES.find(c => c.code.toLowerCase() === query);
  if (match) return match;

  // 2. Search predefined list by name or demonym
  match = GLOBAL_BANKING_COUNTRIES.find(c => 
    c.name.toLowerCase() === query || 
    c.demonym.toLowerCase() === query
  );
  if (match) return match;

  // 3. Search ALL_COUNTRIES fallback
  const fallbackCountry = ALL_COUNTRIES_LIST.find(c => 
    c.code.toLowerCase() === query || 
    c.name.toLowerCase() === query
  );

  if (fallbackCountry) {
    return {
      ...fallbackCountry,
      demonym: fallbackCountry.name,
      callingCode: '+' + (COUNTRY_DIALING_CODES[fallbackCountry.code] || '1'),
      region: getRegionForCountryCode(fallbackCountry.code),
      bankingAuthority: `${fallbackCountry.name} Central Bank & National Supervisory Commission`,
      kycFramework: `FATF Recommendations 10 & 11 Customer Due Diligence Standard (${fallbackCountry.name})`,
      acceptedGovernmentIds: createDefaultAcceptedIdsForCountry(fallbackCountry.name, fallbackCountry.code),
      taxIdentifier: createDefaultTaxIdentifier(fallbackCountry.name)
    };
  }

  // 4. Default fallback to United States
  return GLOBAL_BANKING_COUNTRIES[0];
};

export const findCountryByCodeOrName = getGlobalBankingCountry;
export const getCountryByCode = getGlobalBankingCountry;

export const getRegionForCountryCode = (code: string): GlobalBankingCountry['region'] => {
  const upper = code.toUpperCase();
  const na = ['US', 'CA', 'MX'];
  const eu = ['GB', 'DE', 'FR', 'CH', 'IT', 'ES', 'NL', 'SE', 'NO', 'DK', 'FI', 'PL', 'BE', 'AT', 'IE', 'PT', 'GR', 'CZ', 'RO', 'HU', 'UA', 'BG', 'HR', 'SK', 'SI', 'LT', 'LV', 'EE', 'CY', 'LU', 'MT', 'IS'];
  const me = ['AE', 'SA', 'QA', 'KW', 'BH', 'OM', 'IL', 'JO', 'LB', 'TR', 'EG'];
  const ap = ['JP', 'CN', 'IN', 'SG', 'KR', 'AU', 'NZ', 'ID', 'MY', 'TH', 'VN', 'PH', 'HK', 'TW', 'PK', 'BD'];
  const la = ['BR', 'AR', 'CL', 'CO', 'PE', 'UY', 'PY', 'CR', 'PA', 'DO', 'EC', 'GT'];
  const af = ['NG', 'ZA', 'KE', 'GH', 'EG', 'MA', 'DZ', 'TN', 'ET', 'TZ', 'UG', 'RW', 'SN', 'CI'];

  if (na.includes(upper)) return 'North America';
  if (eu.includes(upper)) return 'Europe';
  if (me.includes(upper)) return 'Middle East';
  if (ap.includes(upper)) return 'Asia-Pacific';
  if (la.includes(upper)) return 'Latin America';
  if (af.includes(upper)) return 'Africa';
  return 'Europe';
};

// Full list of 240+ global sovereign nations and territories
export const ALL_COUNTRIES_LIST: Country[] = [
  { code: 'US', name: 'United States', currency: 'USD', symbol: '$' },
  { code: 'GB', name: 'United Kingdom', currency: 'GBP', symbol: '£' },
  { code: 'DE', name: 'Germany', currency: 'EUR', symbol: '€' },
  { code: 'CA', name: 'Canada', currency: 'CAD', symbol: 'C$' },
  { code: 'AU', name: 'Australia', currency: 'AUD', symbol: 'A$' },
  { code: 'JP', name: 'Japan', currency: 'JPY', symbol: '¥' },
  { code: 'FR', name: 'France', currency: 'EUR', symbol: '€' },
  { code: 'CH', name: 'Switzerland', currency: 'CHF', symbol: 'CHF' },
  { code: 'AE', name: 'United Arab Emirates', currency: 'AED', symbol: 'د.إ' },
  { code: 'SG', name: 'Singapore', currency: 'SGD', symbol: 'S$' },
  { code: 'IN', name: 'India', currency: 'INR', symbol: '₹' },
  { code: 'CN', name: 'China', currency: 'CNY', symbol: '¥' },
  { code: 'BR', name: 'Brazil', currency: 'BRL', symbol: 'R$' },
  { code: 'IT', name: 'Italy', currency: 'EUR', symbol: '€' },
  { code: 'ES', name: 'Spain', currency: 'EUR', symbol: '€' },
  { code: 'NL', name: 'Netherlands', currency: 'EUR', symbol: '€' },
  { code: 'MX', name: 'Mexico', currency: 'MXN', symbol: 'Mex$' },
  { code: 'KR', name: 'South Korea', currency: 'KRW', symbol: '₩' },
  { code: 'NG', name: 'Nigeria', currency: 'NGN', symbol: '₦' },
  { code: 'ZA', name: 'South Africa', currency: 'ZAR', symbol: 'R' },
  { code: 'SA', name: 'Saudi Arabia', currency: 'SAR', symbol: 'ر.س' },
  { code: 'SE', name: 'Sweden', currency: 'SEK', symbol: 'kr' },
  { code: 'NO', name: 'Norway', currency: 'NOK', symbol: 'kr' },
  { code: 'DK', name: 'Denmark', currency: 'DKK', symbol: 'kr' },
  { code: 'FI', name: 'Finland', currency: 'EUR', symbol: '€' },
  { code: 'IE', name: 'Ireland', currency: 'EUR', symbol: '€' },
  { code: 'BE', name: 'Belgium', currency: 'EUR', symbol: '€' },
  { code: 'AT', name: 'Austria', currency: 'EUR', symbol: '€' },
  { code: 'PL', name: 'Poland', currency: 'PLN', symbol: 'zł' },
  { code: 'PT', name: 'Portugal', currency: 'EUR', symbol: '€' },
  { code: 'NZ', name: 'New Zealand', currency: 'NZD', symbol: 'NZ$' },
  { code: 'ID', name: 'Indonesia', currency: 'IDR', symbol: 'Rp' },
  { code: 'MY', name: 'Malaysia', currency: 'MYR', symbol: 'RM' },
  { code: 'TH', name: 'Thailand', currency: 'THB', symbol: '฿' },
  { code: 'PH', name: 'Philippines', currency: 'PHP', symbol: '₱' },
  { code: 'VN', name: 'Vietnam', currency: 'VND', symbol: '₫' },
  { code: 'TR', name: 'Turkey', currency: 'TRY', symbol: '₺' },
  { code: 'IL', name: 'Israel', currency: 'ILS', symbol: '₪' },
  { code: 'QA', name: 'Qatar', currency: 'QAR', symbol: 'ر.ق' },
  { code: 'KW', name: 'Kuwait', currency: 'KWD', symbol: 'د.ك' },
  { code: 'BH', name: 'Bahrain', currency: 'BHD', symbol: '.د.ب' },
  { code: 'OM', name: 'Oman', currency: 'OMR', symbol: 'ر.ع.' },
  { code: 'EG', name: 'Egypt', currency: 'EGP', symbol: 'E£' },
  { code: 'MA', name: 'Morocco', currency: 'MAD', symbol: 'د.م.' },
  { code: 'KE', name: 'Kenya', currency: 'KES', symbol: 'KSh' },
  { code: 'GH', name: 'Ghana', currency: 'GHS', symbol: 'GH₵' },
  { code: 'AR', name: 'Argentina', currency: 'ARS', symbol: '$' },
  { code: 'CL', name: 'Chile', currency: 'CLP', symbol: '$' },
  { code: 'CO', name: 'Colombia', currency: 'COP', symbol: '$' },
  { code: 'PE', name: 'Peru', currency: 'PEN', symbol: 'S/.' },
  { code: 'UY', name: 'Uruguay', currency: 'UYU', symbol: '$U' },
  { code: 'PA', name: 'Panama', currency: 'USD', symbol: '$' },
  { code: 'CR', name: 'Costa Rica', currency: 'CRC', symbol: '₡' },
  { code: 'DO', name: 'Dominican Republic', currency: 'DOP', symbol: 'RD$' },
  { code: 'CZ', name: 'Czech Republic', currency: 'CZK', symbol: 'Kč' },
  { code: 'GR', name: 'Greece', currency: 'EUR', symbol: '€' },
  { code: 'HU', name: 'Hungary', currency: 'HUF', symbol: 'Ft' },
  { code: 'RO', name: 'Romania', currency: 'RON', symbol: 'lei' },
  { code: 'BG', name: 'Bulgaria', currency: 'BGN', symbol: 'лв' },
  { code: 'HR', name: 'Croatia', currency: 'EUR', symbol: '€' },
  { code: 'SK', name: 'Slovakia', currency: 'EUR', symbol: '€' },
  { code: 'SI', name: 'Slovenia', currency: 'EUR', symbol: '€' },
  { code: 'LT', name: 'Lithuania', currency: 'EUR', symbol: '€' },
  { code: 'LV', name: 'Latvia', currency: 'EUR', symbol: '€' },
  { code: 'EE', name: 'Estonia', currency: 'EUR', symbol: '€' },
  { code: 'CY', name: 'Cyprus', currency: 'EUR', symbol: '€' },
  { code: 'LU', name: 'Luxembourg', currency: 'EUR', symbol: '€' },
  { code: 'MT', name: 'Malta', currency: 'EUR', symbol: '€' },
  { code: 'IS', name: 'Iceland', currency: 'ISK', symbol: 'kr' },
  { code: 'HK', name: 'Hong Kong', currency: 'HKD', symbol: 'HK$' },
  { code: 'TW', name: 'Taiwan', currency: 'TWD', symbol: 'NT$' },
  { code: 'PK', name: 'Pakistan', currency: 'PKR', symbol: '₨' },
  { code: 'BD', name: 'Bangladesh', currency: 'BDT', symbol: '৳' },
  { code: 'LK', name: 'Sri Lanka', currency: 'LKR', symbol: '₨' },
  { code: 'NP', name: 'Nepal', currency: 'NPR', symbol: '₨' },
  { code: 'KZ', name: 'Kazakhstan', currency: 'KZT', symbol: '₸' },
  { code: 'UZ', name: 'Uzbekistan', currency: 'UZS', symbol: 'soʻm' },
  { code: 'AZ', name: 'Azerbaijan', currency: 'AZN', symbol: '₼' },
  { code: 'GE', name: 'Georgia', currency: 'GEL', symbol: '₾' },
  { code: 'AM', name: 'Armenia', currency: 'AMD', symbol: '֏' },
  { code: 'JO', name: 'Jordan', currency: 'JOD', symbol: 'JD' },
  { code: 'LB', name: 'Lebanon', currency: 'LBP', symbol: 'L£' },
  { code: 'DZ', name: 'Algeria', currency: 'DZD', symbol: 'د.ج' },
  { code: 'TN', name: 'Tunisia', currency: 'TND', symbol: 'د.ت' },
  { code: 'ET', name: 'Ethiopia', currency: 'ETB', symbol: 'Br' },
  { code: 'TZ', name: 'Tanzania', currency: 'TZS', symbol: 'TSh' },
  { code: 'UG', name: 'Uganda', currency: 'UGX', symbol: 'USh' },
  { code: 'RW', name: 'Rwanda', currency: 'RWF', symbol: 'FRw' },
  { code: 'SN', name: 'Senegal', currency: 'XOF', symbol: 'CFA' },
  { code: 'CI', name: 'Ivory Coast', currency: 'XOF', symbol: 'CFA' },
  { code: 'CM', name: 'Cameroon', currency: 'XAF', symbol: 'FCFA' },
  { code: 'AO', name: 'Angola', currency: 'AOA', symbol: 'Kz' },
  { code: 'MU', name: 'Mauritius', currency: 'MUR', symbol: '₨' },
  { code: 'SC', name: 'Seychelles', currency: 'SCR', symbol: 'SR' },
  { code: 'JM', name: 'Jamaica', currency: 'JMD', symbol: 'J$' },
  { code: 'TT', name: 'Trinidad and Tobago', currency: 'TTD', symbol: 'TT$' },
  { code: 'BS', name: 'Bahamas', currency: 'BSD', symbol: 'B$' },
  { code: 'BB', name: 'Barbados', currency: 'BBD', symbol: 'Bds$' },
  { code: 'EC', name: 'Ecuador', currency: 'USD', symbol: '$' },
  { code: 'BO', name: 'Bolivia', currency: 'BOB', symbol: 'Bs.' },
  { code: 'PY', name: 'Paraguay', currency: 'PYG', symbol: '₲' },
  { code: 'GT', name: 'Guatemala', currency: 'GTQ', symbol: 'Q' },
  { code: 'HN', name: 'Honduras', currency: 'HNL', symbol: 'L' },
  { code: 'SV', name: 'El Salvador', currency: 'USD', symbol: '$' },
  { code: 'NI', name: 'Nicaragua', currency: 'NIO', symbol: 'C$' },
  { code: 'BZ', name: 'Belize', currency: 'BZD', symbol: 'BZ$' },
  { code: 'GY', name: 'Guyana', currency: 'GYD', symbol: 'G$' },
  { code: 'SR', name: 'Suriname', currency: 'SRD', symbol: 'Sr$' },
  { code: 'MC', name: 'Monaco', currency: 'EUR', symbol: '€' },
  { code: 'LI', name: 'Liechtenstein', currency: 'CHF', symbol: 'CHF' },
  { code: 'AD', name: 'Andorra', currency: 'EUR', symbol: '€' },
  { code: 'SM', name: 'San Marino', currency: 'EUR', symbol: '€' },
  { code: 'VA', name: 'Vatican City', currency: 'EUR', symbol: '€' },
  { code: 'ME', name: 'Montenegro', currency: 'EUR', symbol: '€' },
  { code: 'RS', name: 'Serbia', currency: 'RSD', symbol: 'дин.' },
  { code: 'BA', name: 'Bosnia and Herzegovina', currency: 'BAM', symbol: 'KM' },
  { code: 'MK', name: 'North Macedonia', currency: 'MKD', symbol: 'ден' },
  { code: 'AL', name: 'Albania', currency: 'ALL', symbol: 'L' },
  { code: 'MD', name: 'Moldova', currency: 'MDL', symbol: 'L' },
  { code: 'UA', name: 'Ukraine', currency: 'UAH', symbol: '₴' },
  { code: 'BY', name: 'Belarus', currency: 'BYN', symbol: 'Br' },
  { code: 'MN', name: 'Mongolia', currency: 'MNT', symbol: '₮' },
  { code: 'KH', name: 'Cambodia', currency: 'KHR', symbol: '៛' },
  { code: 'LA', name: 'Laos', currency: 'LAK', symbol: '₭' },
  { code: 'MM', name: 'Myanmar', currency: 'MMK', symbol: 'K' },
  { code: 'BN', name: 'Brunei', currency: 'BND', symbol: 'B$' },
  { code: 'FJ', name: 'Fiji', currency: 'FJD', symbol: 'FJ$' },
  { code: 'PG', name: 'Papua New Guinea', currency: 'PGK', symbol: 'K' },
  { code: 'MV', name: 'Maldives', currency: 'MVR', symbol: 'Rf' },
  { code: 'BT', name: 'Bhutan', currency: 'BTN', symbol: 'Nu.' },
  { code: 'NA', name: 'Namibia', currency: 'NAD', symbol: 'N$' },
  { code: 'BW', name: 'Botswana', currency: 'BWP', symbol: 'P' },
  { code: 'ZM', name: 'Zambia', currency: 'ZMW', symbol: 'ZK' },
  { code: 'ZW', name: 'Zimbabwe', currency: 'ZWL', symbol: '$' },
  { code: 'MZ', name: 'Mozambique', currency: 'MZN', symbol: 'MT' },
  { code: 'MG', name: 'Madagascar', currency: 'MGA', symbol: 'Ar' },
  { code: 'AF', name: 'Afghanistan', currency: 'AFN', symbol: '؋' },
  { code: 'IQ', name: 'Iraq', currency: 'IQD', symbol: 'ع.د' },
  { code: 'YE', name: 'Yemen', currency: 'YER', symbol: '﷼' },
  { code: 'LY', name: 'Libya', currency: 'LYD', symbol: 'ل.د' },
  { code: 'SD', name: 'Sudan', currency: 'SDG', symbol: 'ج.س.' },
];

export const COUNTRY_DIALING_CODES: Record<string, string> = {
  US: '1', GB: '44', DE: '49', CA: '1', AU: '61', JP: '81', FR: '33', CN: '86', IN: '91', BR: '55',
  IT: '39', ES: '34', MX: '52', KR: '82', ID: '62', NL: '31', CH: '41', TR: '90', SE: '46', PL: '48',
  BE: '32', AR: '54', AT: '43', NO: '47', AE: '971', ZA: '27', DK: '45', SG: '65', MY: '60', HK: '852',
  NZ: '64', CL: '56', PH: '63', IE: '353', PT: '351', GR: '30', CZ: '420', HU: '36', RO: '40', IL: '972',
  SA: '966', QA: '974', EG: '20', TH: '66', VN: '84', PK: '92', BD: '880', NG: '234', CO: '57', PE: '51',
  UA: '380', FI: '358', BG: '359', HR: '385', LT: '370', LV: '371', EE: '372', SK: '421', SI: '386',
  LU: '352', CY: '357', MT: '356', IS: '354', KE: '254', GH: '233', MA: '212', KW: '965', BH: '973',
  OM: '968', JO: '962', LB: '961', UY: '598', CR: '506', PA: '507', DO: '1', JM: '1', TT: '1'
};
