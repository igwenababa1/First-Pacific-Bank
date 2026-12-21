import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Building2,
  Calculator,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  Globe,
  Landmark,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  Account,
  LoanApplication,
  LoanApplicationStatus,
  LoanProduct,
  NotificationType,
} from '../types';

export interface DashboardLoansWidgetProps {
  accounts: Account[];
  totalNetWorth: number;
  loanApplications?: LoanApplication[];
  onApplyLoan?: (
    application: Omit<LoanApplication, 'id' | 'submittedDate' | 'status'> & {
      status?: LoanApplicationStatus;
    }
  ) => void;
  addNotification?: (
    type: NotificationType,
    title: string,
    message: string
  ) => void;
}

type WidgetTab = 'programs' | 'lenders' | 'calculator' | 'policy';
type LenderRegion = 'All' | 'United States' | 'Europe' | 'Asia-Pacific';

interface LoanProgramCard {
  id: string;
  product: LoanProduct;
  category: string;
  image: string;
  imageAlt: string;
  defaultAmount: number;
  defaultTerm: number;
  defaultApr: number;
  termRange: string;
  originationFee: string;
  sourceLabel: string;
  sourceUrl: string;
}

interface GlobalLender {
  id: string;
  name: string;
  region: Exclude<LenderRegion, 'All'>;
  country: string;
  regulator: string;
  type: 'Bank' | 'Digital Bank' | 'Marketplace / Fintech' | 'Community Lender';
  aprSummary: string;
  maxLoan: string;
  note: string;
  website: string;
  acceptingNew?: boolean;
}

const LOAN_PROGRAMS: LoanProgramCard[] = [
  {
    id: 'prog_personal',
    category: 'Personal Lending',
    image: '/assets/loans/personal_apply.jpg',
    imageAlt: 'Customer applying for a personal loan on a laptop in a sunlit room',
    defaultAmount: 15000,
    defaultTerm: 36,
    defaultApr: 11.99,
    termRange: '12 – 60 mo',
    originationFee: '0% – 5%',
    sourceLabel: 'Forbes Advisor Stats',
    sourceUrl: 'https://www.forbes.com/advisor/personal-loans/statistics/',
    product: {
      id: 'fpb_personal_fixed',
      name: 'Personal Fixed-Rate Loan',
      description:
        'Unsecured fixed-rate financing for debt consolidation, major purchases, or personal expenses with predictable monthly installments.',
      benefits: [
        'Fixed APR with autopay 0.25% rate reduction',
        'No prepayment penalties',
        'Soft-pull rate check before hard inquiry',
      ],
      interestRate: { min: 6.49, max: 24.99 },
      maxAmount: 100000,
      collateralRequired: false,
    },
  },
  {
    id: 'prog_major_bank',
    category: 'Prime Bank Loans',
    image: '/assets/loans/bank_advisor.jpg',
    imageAlt: 'Couple reviewing personal loan terms with a bank loan officer',
    defaultAmount: 25000,
    defaultTerm: 48,
    defaultApr: 9.74,
    termRange: '12 – 84 mo',
    originationFee: '$0',
    sourceLabel: 'Investopedia Bank Guide',
    sourceUrl:
      'https://www.investopedia.com/articles/personal-finance/111815/6-biggest-banks-offering-personal-loans.asp',
    product: {
      id: 'fpb_prime_relationship',
      name: 'Premier Relationship Loan',
      description:
        'Tiered unsecured credit for established banking clients featuring zero origination fees and relationship rate discounts.',
      benefits: [
        'Zero origination or application fees',
        'Same-day funding for approved checking clients',
        'Flexible repayment dates',
      ],
      interestRate: { min: 6.74, max: 21.49 },
      maxAmount: 100000,
      collateralRequired: false,
    },
  },
  {
    id: 'prog_how_loans_work',
    category: 'Consumer Credit',
    image: '/assets/loans/guide_signing.jpg',
    imageAlt: 'Customer signing a loan agreement on a clean marble desk',
    defaultAmount: 10000,
    defaultTerm: 36,
    defaultApr: 13.44,
    termRange: '12 – 60 mo',
    originationFee: '0% – 3%',
    sourceLabel: 'How US Loans Work',
    sourceUrl:
      'https://www.uslanguageservices.com/guides-resources/how-do-loans-work-in-the-united-states/',
    product: {
      id: 'fpb_credit_builder',
      name: 'Standard Installment Loan',
      description:
        'Transparent principal-and-interest installment loan structured under US Truth in Lending disclosures for everyday borrowing.',
      benefits: [
        'Clear TILA Box showing APR & total cost',
        'Monthly reporting to major credit bureaus',
        'Fixed schedule with early payoff option',
      ],
      interestRate: { min: 7.99, max: 29.99 },
      maxAmount: 50000,
      collateralRequired: false,
    },
  },
  {
    id: 'prog_real_estate',
    category: 'Real Estate-Secured',
    image: '/assets/loans/real_estate.jpg',
    imageAlt: 'Homeowners reviewing real estate loan approval documents with house keys',
    defaultAmount: 85000,
    defaultTerm: 120,
    defaultApr: 6.95,
    termRange: '60 – 240 mo',
    originationFee: '0% – 1%',
    sourceLabel: 'Real Estate Collateral Guide',
    sourceUrl:
      'https://alloydev.org/what-type-of-loans-use-real-estate-for-security/',
    product: {
      id: 'fpb_home_equity',
      name: 'Home Equity / Property-Secured',
      description:
        'Lower-rate term financing secured by residential or commercial real estate equity, subject to independent property appraisal.',
      benefits: [
        'Lower secured rates vs. unsecured credit',
        'Up to 80% combined loan-to-value (CLTV)',
        'Full Closing Disclosure & 3-day rescission right',
      ],
      interestRate: { min: 6.25, max: 11.49 },
      maxAmount: 500000,
      collateralRequired: true,
    },
  },
  {
    id: 'prog_commercial_legal',
    category: 'Commercial & Legal Review',
    image: '/assets/loans/legal_advisory.jpg',
    imageAlt: 'Business owner and legal advisor reviewing commercial financing terms',
    defaultAmount: 60000,
    defaultTerm: 60,
    defaultApr: 10.25,
    termRange: '24 – 84 mo',
    originationFee: '1% – 2%',
    sourceLabel: 'NYSBA Industry Briefing',
    sourceUrl:
      'https://nysba.org/new-yorks-unregulated-litigation-lending-industry/?srsltid=AY6E963PSEnRP_Vu9OoNIHj50N8kqyHsz0KjrLl7ihkEBJbZt1LmXq80',
    product: {
      id: 'fpb_commercial_structured',
      name: 'Structured Business Financing',
      description:
        'Regulated commercial term credit with attorney-ready fee disclosures—transparent alternative to unregulated non-recourse funding.',
      benefits: [
        'Full written APR & fee cap transparency',
        'No hidden compounding service charges',
        'Dedicated commercial underwriting review',
      ],
      interestRate: { min: 7.49, max: 16.99 },
      maxAmount: 250000,
      collateralRequired: true,
    },
  },
  {
    id: 'prog_small_business',
    category: 'Small Business',
    image: '/assets/loans/small_business.jpg',
    imageAlt: 'Small business owner applying for working capital on a tablet in her shop',
    defaultAmount: 35000,
    defaultTerm: 36,
    defaultApr: 11.4,
    termRange: '12 – 60 mo',
    originationFee: '0% – 3%',
    sourceLabel: 'BBB Accredited Reference',
    sourceUrl:
      'https://www.bbb.org/us/oh/west-jefferson/profile/loans/americas-loan-company-llc-0332-70034639',
    product: {
      id: 'fpb_working_capital',
      name: 'Small Business Working Capital',
      description:
        'Flexible inventory, equipment, and payroll financing designed for sole proprietors and growing local enterprises.',
      benefits: [
        'Streamlined revenue-based underwriting',
        'Clear BBB-aligned complaint resolution policy',
        'No early-payoff surcharge',
      ],
      interestRate: { min: 8.25, max: 22.99 },
      maxAmount: 150000,
      collateralRequired: false,
    },
  },
];

const GLOBAL_LENDERS: GlobalLender[] = [
  // United States
  {
    id: 'us_sofi',
    name: 'SoFi',
    region: 'United States',
    country: 'USA',
    regulator: 'OCC / FDIC',
    type: 'Digital Bank',
    aprSummary: '6.49% – 35.49% APR',
    maxLoan: 'Up to $100,000',
    note: 'Autopay and relationship discounts; optional $0 origination fee.',
    website: 'https://www.sofi.com/personal-loans',
    acceptingNew: true,
  },
  {
    id: 'us_discover',
    name: 'Discover Personal Loans',
    region: 'United States',
    country: 'USA',
    regulator: 'FDIC / CFPB',
    type: 'Bank',
    aprSummary: '6.99% – 24.99% APR',
    maxLoan: 'Up to $40,000',
    note: 'No origination fee; direct payoff option for debt consolidation.',
    website: 'https://www.discover.com/personal-loans',
    acceptingNew: true,
  },
  {
    id: 'us_wellsfargo',
    name: 'Wells Fargo',
    region: 'United States',
    country: 'USA',
    regulator: 'OCC / FDIC',
    type: 'Bank',
    aprSummary: '6.74% – 25.74% APR',
    maxLoan: 'Up to $100,000',
    note: '0.25% autopay discount; typically requires 12+ months relationship.',
    website: 'https://www.wellsfargo.com/personal-loans',
    acceptingNew: true,
  },
  {
    id: 'us_citi',
    name: 'Citibank',
    region: 'United States',
    country: 'USA',
    regulator: 'OCC / FDIC',
    type: 'Bank',
    aprSummary: '10.24% – 18.49% APR',
    maxLoan: 'Up to $30,000',
    note: 'Fixed-rate personal loans with autopay discount for eligible clients.',
    website: 'https://www.citi.com',
    acceptingNew: true,
  },
  {
    id: 'us_upstart',
    name: 'Upstart',
    region: 'United States',
    country: 'USA',
    regulator: 'CFPB / State',
    type: 'Marketplace / Fintech',
    aprSummary: '6.10% – 35.99% APR',
    maxLoan: 'Up to $50,000',
    note: 'Considers education and income history alongside credit score.',
    website: 'https://www.upstart.com',
    acceptingNew: true,
  },
  {
    id: 'us_happen',
    name: 'Happen Bank (formerly LendingClub)',
    region: 'United States',
    country: 'USA',
    regulator: 'OCC / FDIC',
    type: 'Marketplace / Fintech',
    aprSummary: '5.96% – 35.99% APR',
    maxLoan: 'Up to $40,000',
    note: 'Supports joint personal loan applications and balance consolidation.',
    website: 'https://www.happenbank.com',
    acceptingNew: true,
  },
  {
    id: 'us_alc',
    name: "America's Loan Company, LLC",
    region: 'United States',
    country: 'USA (Ohio)',
    regulator: 'State Licensed · BBB A+',
    type: 'Community Lender',
    aprSummary: 'State-regulated fixed rates',
    maxLoan: 'Varies by state',
    note: 'West Jefferson, OH personal installment lender with BBB A+ rating.',
    website: 'https://www.americasloancompany.com/',
    acceptingNew: true,
  },
  {
    id: 'us_lightstream',
    name: 'LightStream (Truist)',
    region: 'United States',
    country: 'USA',
    regulator: 'Fed / FDIC',
    type: 'Bank',
    aprSummary: 'Ref. 9.99% – 25.79% APR',
    maxLoan: 'Up to $100,000',
    note: 'No longer accepting new personal loan applications (late 2026); servicing active loans.',
    website: 'https://www.lightstream.com',
    acceptingNew: false,
  },
  {
    id: 'us_marcus',
    name: 'Marcus by Goldman Sachs',
    region: 'United States',
    country: 'USA',
    regulator: 'Fed / FDIC',
    type: 'Bank',
    aprSummary: 'Ref. 6.99% – 24.99% APR',
    maxLoan: 'Historical',
    note: 'Discontinued new personal loan originations; maintains existing accounts.',
    website: 'https://www.marcus.com',
    acceptingNew: false,
  },
  // Europe
  {
    id: 'eu_santander',
    name: 'Santander',
    region: 'Europe',
    country: 'UK & Spain',
    regulator: 'FCA / Bank of Spain',
    type: 'Bank',
    aprSummary: 'Representative APR per tier',
    maxLoan: 'Up to £25,000 / €60,000',
    note: 'Fixed monthly personal & auto loans under CCD2 and FCA Consumer Duty.',
    website: 'https://www.santander.co.uk',
    acceptingNew: true,
  },
  {
    id: 'eu_bnpp',
    name: 'BNP Paribas Personal Finance',
    region: 'Europe',
    country: 'France / EU',
    regulator: 'ACPR / ECB',
    type: 'Bank',
    aprSummary: 'SECCI standardized APR',
    maxLoan: 'Up to €75,000',
    note: 'Major pan-European consumer lender providing 14-day withdrawal rights.',
    website: 'https://personal-finance.bnpparibas',
    acceptingNew: true,
  },
  {
    id: 'eu_db',
    name: 'Deutsche Bank',
    region: 'Europe',
    country: 'Germany',
    regulator: 'BaFin / ECB',
    type: 'Bank',
    aprSummary: 'Fixed & tailored PrivatKredit',
    maxLoan: 'Up to €80,000',
    note: 'Installment lending with mandatory creditworthiness affordability checks.',
    website: 'https://www.deutsche-bank.de',
    acceptingNew: true,
  },
  {
    id: 'eu_hsbc',
    name: 'HSBC UK',
    region: 'Europe',
    country: 'United Kingdom',
    regulator: 'PRA / FCA',
    type: 'Bank',
    aprSummary: 'Representative APR disclosed',
    maxLoan: 'Up to £50,000',
    note: 'Eligibility check available with no credit-score impact before applying.',
    website: 'https://www.hsbc.co.uk',
    acceptingNew: true,
  },
  {
    id: 'eu_revolut',
    name: 'Revolut',
    region: 'Europe',
    country: 'UK / EEA',
    regulator: 'FCA / Bank of Lithuania',
    type: 'Digital Bank',
    aprSummary: 'Personalized fixed APR',
    maxLoan: 'Varies by jurisdiction',
    note: 'App-based personal loans with transparent total-cost preview.',
    website: 'https://www.revolut.com',
    acceptingNew: true,
  },
  // Asia-Pacific
  {
    id: 'ap_dbs',
    name: 'DBS Bank',
    region: 'Asia-Pacific',
    country: 'Singapore',
    regulator: 'MAS',
    type: 'Bank',
    aprSummary: 'Fixed + EIR disclosed',
    maxLoan: 'Up to 10× monthly income',
    note: 'Strict MAS borrowing-limit rules and full Effective Interest Rate disclosure.',
    website: 'https://www.dbs.com.sg',
    acceptingNew: true,
  },
  {
    id: 'ap_ocbc',
    name: 'OCBC Bank',
    region: 'Asia-Pacific',
    country: 'Singapore / Asia',
    regulator: 'MAS',
    type: 'Bank',
    aprSummary: 'Published EIR schedule',
    maxLoan: 'Up to 6× monthly income',
    note: 'Personal installment and credit line products with transparent fee tables.',
    website: 'https://www.ocbc.com',
    acceptingNew: true,
  },
  {
    id: 'ap_sc',
    name: 'Standard Chartered',
    region: 'Asia-Pacific',
    country: 'Singapore / Hong Kong / Asia',
    regulator: 'MAS / HKMA / PRA',
    type: 'Bank',
    aprSummary: 'CashOne fixed monthly rate',
    maxLoan: 'Up to S$250,000',
    note: 'Cross-regional retail lending with published representative EIR.',
    website: 'https://www.sc.com',
    acceptingNew: true,
  },
  {
    id: 'ap_rakuten',
    name: 'Rakuten Bank',
    region: 'Asia-Pacific',
    country: 'Japan',
    regulator: 'Japan FSA',
    type: 'Digital Bank',
    aprSummary: 'Statutory cap compliant',
    maxLoan: 'Up to ¥8,000,000',
    note: 'Online-first Japanese bank regulated under the Money Lending Business Act.',
    website: 'https://www.rakuten-bank.co.jp/english',
    acceptingNew: true,
  },
  {
    id: 'ap_bajaj',
    name: 'Bajaj Finserv',
    region: 'Asia-Pacific',
    country: 'India',
    regulator: 'RBI (NBFC)',
    type: 'Marketplace / Fintech',
    aprSummary: 'Key Fact Statement (KFS)',
    maxLoan: 'Up to ₹55,00,000',
    note: 'Digital personal & flexi term loans following RBI fair-practice disclosures.',
    website: 'https://www.bajajfinserv.in',
    acceptingNew: true,
  },
];

const CREDIT_BENCHMARKS = [
  { tier: 'Excellent (800 – 850)', yr3: '10.99%', yr5: '16.11%' },
  { tier: 'Very Good (740 – 799)', yr3: '11.80% – 13.44%', yr5: '18.23% – 18.70%' },
  { tier: 'Good / Fair (670 – 739)', yr3: '19.58%', yr5: '24.03%' },
  { tier: 'Fair / Building (580 – 669)', yr3: '28.15% – 32.07%', yr5: '31.46% – 32.87%' },
];

const POLICY_SECTIONS = [
  {
    title: 'US Truth in Lending Act (TILA / Regulation Z)',
    region: 'United States',
    detail:
      'Before consummation of any consumer loan, borrowers receive standardized disclosures stating the exact Annual Percentage Rate (APR), total finance charge, amount financed, payment schedule, and total of payments—eliminating hidden fees.',
  },
  {
    title: 'Equal Credit Opportunity Act (ECOA / Regulation B)',
    region: 'United States',
    detail:
      'Underwriting evaluates strictly creditworthiness, income, debt-to-income (DTI), and collateral value—never race, religion, national origin, sex, marital status, or age. Applicants receive a written adverse action notice within 30 days if declined.',
  },
  {
    title: 'Soft-Pull Pre-Qualification vs. Hard Inquiry',
    region: 'Global Standard',
    detail:
      'Initial rate estimates use a soft credit check with zero impact on your credit score. A hard inquiry is performed only after you review the full loan terms and explicitly authorize a final credit application.',
  },
  {
    title: 'EU Consumer Credit Directive (CCD2 — Directive 2023/2225)',
    region: 'European Union',
    detail:
      'Standardizes pre-contractual SECCI forms, mandates thorough affordability assessments to prevent over-indebtedness, covers digital credit and BNPL agreements, and guarantees a penalty-free 14-day right of withdrawal.',
  },
  {
    title: 'UK FCA Consumer Duty (PRIN 2A)',
    region: 'United Kingdom',
    detail:
      'Requires lenders to deliver fair price and value, ensure plain-language understanding of fees and risks, prevent avoidable harm, and provide proactive workout support for borrowers experiencing financial hardship.',
  },
  {
    title: 'Asia-Pacific Responsible Lending (MAS · FSA · RBI)',
    region: 'Asia-Pacific',
    detail:
      'Follows jurisdictional income-multiple caps (e.g., MAS Singapore), mandatory Effective Interest Rate / Key Fact Statement disclosures (EIR / KFS), statutory rate ceilings (Japan FSA), and fair-practice collection standards.',
  },
  {
    title: 'Structured Commercial & Litigation Lending Notice',
    region: 'First Pacific Standard',
    detail:
      'Consistent with NYSBA guidance on unregulated litigation funding, First Pacific Bank originates only regulated, transparent fixed-term or real-estate-secured facilities with capped fees and zero compounding surprise charges.',
  },
];

function calculateAmortization(principal: number, annualApr: number, months: number) {
  const safePrincipal = Math.max(0, principal);
  const safeMonths = Math.max(1, months);
  const monthlyRate = annualApr / 100 / 12;

  if (monthlyRate <= 0) {
    return {
      monthlyPayment: safePrincipal / safeMonths,
      totalPayment: safePrincipal,
      totalInterest: 0,
    };
  }

  const factor = Math.pow(1 + monthlyRate, safeMonths);
  const monthlyPayment = (safePrincipal * (monthlyRate * factor)) / (factor - 1);
  const totalPayment = monthlyPayment * safeMonths;
  const totalInterest = Math.max(0, totalPayment - safePrincipal);

  return { monthlyPayment, totalPayment, totalInterest };
}

const formatUsd = (amount: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount >= 10000 ? 0 : 2,
  }).format(amount);

export const DashboardLoansWidget: React.FC<DashboardLoansWidgetProps> = ({
  loanApplications = [],
  onApplyLoan,
  addNotification,
}) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<WidgetTab>('programs');
  const [regionFilter, setRegionFilter] = useState<LenderRegion>('All');
  const [lenderSearch, setLenderSearch] = useState('');

  // Interactive Calculator state
  const [calcAmount, setCalcAmount] = useState(25000);
  const [calcTerm, setCalcTerm] = useState(36);
  const [calcApr, setCalcApr] = useState(11.99);

  // Application Modal state
  const [selectedProgram, setSelectedProgram] = useState<LoanProgramCard | null>(null);
  const [applyAmount, setApplyAmount] = useState(15000);
  const [applyTerm, setApplyTerm] = useState(36);
  const [applyPurpose, setApplyPurpose] = useState('Debt Consolidation');
  const [annualIncome, setAnnualIncome] = useState('85000');
  const [monthlyDebt, setMonthlyDebt] = useState('1400');
  const [acceptedPolicy, setAcceptedPolicy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const calcResult = useMemo(
    () => calculateAmortization(calcAmount, calcApr, calcTerm),
    [calcAmount, calcApr, calcTerm]
  );

  const filteredLenders = useMemo(() => {
    const q = lenderSearch.trim().toLowerCase();
    return GLOBAL_LENDERS.filter((lender) => {
      if (regionFilter !== 'All' && lender.region !== regionFilter) return false;
      if (!q) return true;
      return (
        lender.name.toLowerCase().includes(q) ||
        lender.country.toLowerCase().includes(q) ||
        lender.regulator.toLowerCase().includes(q) ||
        lender.note.toLowerCase().includes(q)
      );
    });
  }, [regionFilter, lenderSearch]);

  const openApplyModal = (
    program: LoanProgramCard,
    overrideAmount?: number,
    overrideTerm?: number
  ) => {
    setSelectedProgram(program);
    setApplyAmount(overrideAmount ?? program.defaultAmount);
    setApplyTerm(overrideTerm ?? program.defaultTerm);
    setAcceptedPolicy(false);
    setFormError(null);
    setSubmittedRef(null);
  };

  const closeApplyModal = () => {
    setSelectedProgram(null);
    setFormError(null);
    setSubmittedRef(null);
  };

  const estimatedMonthlyForModal = useMemo(() => {
    if (!selectedProgram) return 0;
    return calculateAmortization(applyAmount, selectedProgram.defaultApr, applyTerm)
      .monthlyPayment;
  }, [selectedProgram, applyAmount, applyTerm]);

  const estimatedDti = useMemo(() => {
    const monthlyIncome = (parseFloat(annualIncome) || 0) / 12;
    if (monthlyIncome <= 0) return 0;
    const totalDebt = (parseFloat(monthlyDebt) || 0) + estimatedMonthlyForModal;
    return Math.round((totalDebt / monthlyIncome) * 100);
  }, [annualIncome, monthlyDebt, estimatedMonthlyForModal]);

  const handleSubmitApplication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProgram) return;

    const maxAllowed = selectedProgram.product.maxAmount || 100000;
    if (applyAmount < 1000 || applyAmount > maxAllowed) {
      setFormError(`Please enter an amount between $1,000 and ${formatUsd(maxAllowed)}.`);
      return;
    }
    if ((parseFloat(annualIncome) || 0) < 12000) {
      setFormError('Minimum annual gross income of $12,000 is required for review.');
      return;
    }
    if (!acceptedPolicy) {
      setFormError(
        'Please confirm you have read the TILA, ECOA, and Responsible Lending disclosures.'
      );
      return;
    }

    const refId = `FPB-LN-${Date.now().toString().slice(-6)}`;
    onApplyLoan?.({
      loanProduct: selectedProgram.product,
      amount: applyAmount,
      term: applyTerm,
      collateralAsset: selectedProgram.product.collateralRequired ? 'Real Estate' : undefined,
      status: LoanApplicationStatus.PENDING,
    });

    addNotification?.(
      NotificationType.LOAN,
      'Loan Application Submitted',
      `${selectedProgram.product.name} for ${formatUsd(applyAmount)} (${applyTerm} mo) submitted under ref ${refId}.`
    );

    setFormError(null);
    setSubmittedRef(refId);
  };

  const principalShare =
    calcResult.totalPayment > 0
      ? Math.round((calcAmount / calcResult.totalPayment) * 100)
      : 100;

  return (
    <section
      id="dashboard-loans-widget"
      className="bg-white dark:bg-[#0F141E] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-7 text-slate-900 dark:text-slate-100 shadow-sm"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <Landmark className="w-5 h-5 text-slate-700 dark:text-slate-300" />
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Loans
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
            Personal, real estate-secured, and commercial financing with transparent APR disclosures and verified US, European, and Asian lending partners.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => openApplyModal(LOAN_PROGRAMS[0])}
            className="px-4 py-2 rounded-lg bg-[#0B192C] hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
          >
            Apply for a Loan
          </button>
          <button
            type="button"
            onClick={() => navigate('/loans')}
            className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>Loan Center</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Key Metrics Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 py-5 border-b border-slate-100 dark:border-slate-800">
        <div className="px-3.5 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Active Applications
          </p>
          <p className="text-lg font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
            {loanApplications.length}
          </p>
        </div>
        <div className="px-3.5 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Starting Fixed APR
          </p>
          <p className="text-lg font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
            6.25% – 14.96%
          </p>
        </div>
        <div className="px-3.5 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Global Lending Partners
          </p>
          <p className="text-lg font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
            {GLOBAL_LENDERS.length} verified
          </p>
        </div>
        <div className="px-3.5 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Pre-Qualification
          </p>
          <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 mt-1">
            Soft pull · No score impact
          </p>
        </div>
      </div>

      {/* Minimal Underline Tabs */}
      <div
        role="tablist"
        aria-label="Loans sections"
        className="flex items-center gap-6 border-b border-slate-200 dark:border-slate-800 overflow-x-auto scrollbar-hide mt-2"
      >
        {(
          [
            { id: 'programs', label: 'Loan Programs', icon: Building2 },
            { id: 'lenders', label: 'US, Europe & Asia Lenders', icon: Globe },
            { id: 'calculator', label: 'Payment Calculator', icon: Calculator },
            { id: 'policy', label: 'Policy & Terms', icon: ShieldCheck },
          ] as const
        ).map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-1.5 py-3 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'border-[#0B192C] dark:border-white text-slate-900 dark:text-white font-semibold'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: LOAN PROGRAMS WITH REALISTIC PHOTOGRAPHY */}
      {activeTab === 'programs' && (
        <div className="pt-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {LOAN_PROGRAMS.map((prog) => (
              <article
                key={prog.id}
                className="group rounded-2xl overflow-hidden border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/50 flex flex-col hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <div className="aspect-[16/9] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={prog.image}
                    alt={prog.imageAlt}
                    loading="lazy"
                    className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>

                <div className="p-4 flex flex-col flex-1">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {prog.category}
                  </p>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white mt-0.5 leading-snug">
                    {prog.product.name}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed flex-1">
                    {prog.product.description}
                  </p>

                  <div className="grid grid-cols-2 gap-2 pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 text-xs tabular-nums">
                    <div>
                      <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                        APR Range
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {prog.product.interestRate.min.toFixed(2)}% –{' '}
                        {prog.product.interestRate.max.toFixed(2)}%
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                        Max Amount
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {formatUsd(prog.product.maxAmount || 100000)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-4">
                    <button
                      type="button"
                      onClick={() => openApplyModal(prog)}
                      className="flex-1 py-2 px-3 rounded-lg bg-[#0B192C] hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Apply
                    </button>
                    <a
                      href={prog.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                      title={prog.sourceLabel}
                    >
                      <span>Reference</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: REAL US, EUROPE & ASIA LENDERS */}
      {activeTab === 'lenders' && (
        <div className="pt-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(['All', 'United States', 'Europe', 'Asia-Pacific'] as LenderRegion[]).map(
                (region) => (
                  <button
                    key={region}
                    type="button"
                    onClick={() => setRegionFilter(region)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      regionFilter === region
                        ? 'bg-[#0B192C] text-white border-[#0B192C] dark:bg-white dark:text-slate-950 dark:border-white'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {region}
                  </button>
                )
              )}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={lenderSearch}
                onChange={(e) => setLenderSearch(e.target.value)}
                placeholder="Search bank or country..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300 dark:focus:ring-slate-700"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-4">Institution</th>
                  <th className="py-2.5 px-3">Region</th>
                  <th className="py-2.5 px-3">Regulator</th>
                  <th className="py-2.5 px-3">Rate / Terms</th>
                  <th className="py-2.5 px-3">Typical Max</th>
                  <th className="py-2.5 px-4 text-right">Official Site</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredLenders.map((lender) => (
                  <tr
                    key={lender.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-900/50 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {lender.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 max-w-xs">
                        {lender.note}
                      </p>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-slate-700 dark:text-slate-300">
                      {lender.country}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-slate-600 dark:text-slate-400">
                      {lender.regulator}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-medium text-slate-900 dark:text-slate-200 tabular-nums">
                      {lender.aprSummary}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-slate-700 dark:text-slate-300 tabular-nums">
                      {lender.maxLoan}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <a
                        href={lender.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-slate-900 dark:text-sky-400 hover:underline font-medium"
                      >
                        <span>Visit</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Rates and availability reflect published disclosures and may vary by applicant credit profile, jurisdiction, and market conditions. Verify final terms directly on each lender&apos;s official website.
          </p>
        </div>
      )}

      {/* TAB 3: INTERACTIVE LOAN CALCULATOR */}
      {activeTab === 'calculator' && (
        <div className="pt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-5 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 bg-slate-50/60 dark:bg-slate-900/40">
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-medium">
                <label htmlFor="loan-calc-amount" className="text-slate-700 dark:text-slate-300">
                  Loan Amount
                </label>
                <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatUsd(calcAmount)}
                </span>
              </div>
              <input
                id="loan-calc-amount"
                type="range"
                min={1000}
                max={250000}
                step={1000}
                value={calcAmount}
                onChange={(e) => setCalcAmount(Number(e.target.value))}
                className="w-full accent-[#0B192C] dark:accent-white cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 tabular-nums">
                <span>$1,000</span>
                <span>$250,000</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-slate-700 dark:text-slate-300">Repayment Term</span>
                <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                  {calcTerm} months
                </span>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {[12, 24, 36, 48, 60, 120].map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setCalcTerm(term)}
                    className={`py-2 rounded-lg text-xs font-medium border tabular-nums transition-colors cursor-pointer ${
                      calcTerm === term
                        ? 'bg-[#0B192C] text-white border-[#0B192C] dark:bg-white dark:text-slate-950 dark:border-white'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {term} mo
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-medium">
                <label htmlFor="loan-calc-apr" className="text-slate-700 dark:text-slate-300">
                  Estimated APR
                </label>
                <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                  {calcApr.toFixed(2)}%
                </span>
              </div>
              <input
                id="loan-calc-apr"
                type="range"
                min={4.5}
                max={35.99}
                step={0.25}
                value={calcApr}
                onChange={(e) => setCalcApr(Number(e.target.value))}
                className="w-full accent-[#0B192C] dark:accent-white cursor-pointer"
              />
            </div>

            {/* Market APR Reference Table (Forbes Advisor) */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
              <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-2">
                US Average Fixed APR by Credit Tier (Forbes Advisor Benchmark)
              </p>
              <div className="grid grid-cols-3 text-[11px] font-medium text-slate-500 dark:text-slate-400 pb-1 border-b border-slate-200 dark:border-slate-800">
                <span>Credit Tier</span>
                <span className="text-right">3-Year Fixed</span>
                <span className="text-right">5-Year Fixed</span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs tabular-nums">
                {CREDIT_BENCHMARKS.map((row) => (
                  <div key={row.tier} className="grid grid-cols-3 py-1.5 text-slate-700 dark:text-slate-300">
                    <span className="truncate">{row.tier}</span>
                    <span className="text-right">{row.yr3}</span>
                    <span className="text-right">{row.yr5}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Summary Card */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between bg-white dark:bg-slate-900">
            <div className="space-y-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Estimated Monthly Payment
                </p>
                <p className="text-3xl sm:text-4xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white mt-1">
                  {formatUsd(calcResult.monthlyPayment)}
                  <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
                    /mo
                  </span>
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="h-2.5 w-full rounded-full overflow-hidden bg-slate-200 dark:bg-slate-800 flex">
                  <div
                    className="h-full bg-[#0B192C] dark:bg-white transition-all duration-200"
                    style={{ width: `${principalShare}%` }}
                  />
                  <div
                    className="h-full bg-slate-400 dark:bg-slate-600 transition-all duration-200"
                    style={{ width: `${100 - principalShare}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>Principal ({principalShare}%)</span>
                  <span>Interest ({100 - principalShare}%)</span>
                </div>
              </div>

              <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Principal Amount</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {formatUsd(calcAmount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Total Interest</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {formatUsd(calcResult.totalInterest)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-100 dark:border-slate-800 font-semibold">
                  <span className="text-slate-900 dark:text-white">Total Repayment</span>
                  <span className="text-slate-900 dark:text-white">
                    {formatUsd(calcResult.totalPayment)}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openApplyModal(LOAN_PROGRAMS[0], calcAmount, calcTerm)}
              className="mt-6 w-full py-2.5 rounded-lg bg-[#0B192C] hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
            >
              Apply with these terms
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: BANKING POLICY, DISCLOSURES & TERMS */}
      {activeTab === 'policy' && (
        <div className="pt-5 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {POLICY_SECTIONS.map((item) => (
              <div
                key={item.title}
                className="p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <FileCheck2 className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                    <span>{item.title}</span>
                  </h3>
                  <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                    {item.region}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-2">
            Equal Housing Lender · Member FDIC · All loan approvals are subject to credit review, identity verification, and applicable federal, state, EU, UK, or Asia-Pacific consumer lending regulations.
          </p>
        </div>
      )}

      {/* Recent Submitted Applications */}
      {loanApplications.length > 0 && (
        <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
              Your Recent Loan Applications
            </h3>
            <button
              type="button"
              onClick={() => navigate('/loans')}
              className="text-xs text-slate-600 dark:text-slate-400 hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {loanApplications.slice(-3).reverse().map((app) => (
              <div
                key={app.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs bg-white dark:bg-slate-900/40"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {app.loanProduct.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {formatUsd(app.amount)} · {app.term} months
                  </p>
                </div>
                <span className="font-medium text-amber-700 dark:text-amber-400">
                  {app.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Functional Loan Application Modal */}
      {selectedProgram && (
        <div
          className="fixed inset-0 z-[1000] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeApplyModal}
        >
          <div
            className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 p-5 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  First Pacific Bank · Loan Application
                </p>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {selectedProgram.product.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeApplyModal}
                aria-label="Close application"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {submittedRef ? (
              <div className="p-6 text-center space-y-4">
                <div className="w-11 h-11 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-bold text-slate-900 dark:text-white">
                    Application Received
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Reference <span className="font-mono font-semibold text-slate-900 dark:text-white">{submittedRef}</span> ·{' '}
                    {formatUsd(applyAmount)} for {applyTerm} months (Est.{' '}
                    {formatUsd(estimatedMonthlyForModal)}/mo)
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                    Status: Pending underwriting review. Under ECOA, you will receive a decision notice within 30 days.
                  </p>
                </div>
                <div className="flex gap-2 justify-center pt-2">
                  <button
                    type="button"
                    onClick={closeApplyModal}
                    className="px-4 py-2 rounded-lg bg-[#0B192C] dark:bg-white text-white dark:text-slate-950 text-xs font-semibold cursor-pointer"
                  >
                    Done
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeApplyModal();
                      navigate('/loans');
                    }}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    View in Loan Center
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitApplication} className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Requested Amount ($)
                    </label>
                    <input
                      type="number"
                      min={1000}
                      max={selectedProgram.product.maxAmount || 100000}
                      step={500}
                      value={applyAmount}
                      onChange={(e) => setApplyAmount(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm tabular-nums text-slate-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Term (Months)
                    </label>
                    <select
                      value={applyTerm}
                      onChange={(e) => setApplyTerm(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                    >
                      {[12, 24, 36, 48, 60, 84, 120].map((m) => (
                        <option key={m} value={m}>
                          {m} months
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Primary Loan Purpose
                  </label>
                  <select
                    value={applyPurpose}
                    onChange={(e) => setApplyPurpose(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  >
                    <option>Debt Consolidation</option>
                    <option>Home Improvement / Real Estate</option>
                    <option>Small Business Working Capital</option>
                    <option>Medical / Major Personal Expense</option>
                    <option>Vehicle or Equipment Purchase</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Annual Gross Income ($)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={annualIncome}
                      onChange={(e) => setAnnualIncome(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm tabular-nums text-slate-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Monthly Housing / Debt ($)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={monthlyDebt}
                      onChange={(e) => setMonthlyDebt(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm tabular-nums text-slate-900 dark:text-white"
                      required
                    />
                  </div>
                </div>

                {/* Live TILA Summary Strip */}
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-2 text-xs tabular-nums">
                  <div>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                      Est. Payment
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {formatUsd(estimatedMonthlyForModal)}/mo
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                      Illustrative APR
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {selectedProgram.defaultApr.toFixed(2)}%
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                      Est. DTI Ratio
                    </span>
                    <span
                      className={`font-bold ${
                        estimatedDti <= 36
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : estimatedDti <= 43
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {estimatedDti}%
                    </span>
                  </div>
                </div>

                <label className="flex items-start gap-2.5 text-[11px] text-slate-600 dark:text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedPolicy}
                    onChange={(e) => setAcceptedPolicy(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 dark:border-slate-600"
                  />
                  <span>
                    I acknowledge the TILA (Reg Z) cost disclosures, ECOA fair-lending rights, soft-pull pre-qualification notice, and applicable regional responsible-lending policies (CCD2 / FCA / MAS / FSA / RBI). Final APR requires formal underwriting approval.
                  </span>
                </label>

                {formError && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {formError}
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={closeApplyModal}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#0B192C] hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-xs font-semibold cursor-pointer"
                  >
                    Submit Application
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
