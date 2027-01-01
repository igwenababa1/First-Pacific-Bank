import React, { useEffect, useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileCheck2,
  Landmark,
  Lock,
  Mail,
  PiggyBank,
  ShieldCheck,
  Tag,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { Account, UserProfile } from '../types';
import { db } from '../services/database';
import { registerWithServer } from '../services/authSession';
import { sendOnboardingEmail } from '../services/emailService';
import { generateUserAvatar } from '../services/avatarService';
import { triggerAccountCreationSuccessHaptic } from '../utils/haptics';
import {
  applyBankPdfBackgroundAndWatermark,
  embedVerificationQrCodeBlock,
  generateQrCodeDataUrl,
} from '../utils/pdfWatermarkAndQr';
import { SmartyAddressInput, AddressDetails } from './SmartyAddressInput';
import {
  cleanPostalCode,
  isLikelyCompletePostalCode,
  lookupPostalCode,
} from '../utils/addressLookup';
import { CitizenshipSelector } from './CitizenshipSelector';
import {
  getGlobalBankingCountry,
  GlobalBankingCountry,
} from '../services/globalBankingKycData';
import { PremiumReservedBankLogo } from './Icons';
import type { SelectedAccountPlan } from './ModernBankingShowcaseSections';

interface AccountCreationFlowProps {
  onBackToLogin: () => void;
  onCreateAccountSuccess: (profile: UserProfile, accounts: Account[]) => void;
  onVerificationRequired: (email: string) => void;
  initialAccountType?: 'standard' | 'wealth' | 'business';
  initialSelectedPlan?: SelectedAccountPlan | null;
}

const getRegionalRateByZip = (zip: string): { region: string; savingsApy: string; checkingApy: string } => {
  const prefix = parseInt((zip || '94111').slice(0, 1), 10);
  if ([0, 1].includes(prefix)) return { region: 'Northeast Region', savingsApy: '4.65% APY', checkingApy: '0.45% APY' };
  if ([2, 3].includes(prefix)) return { region: 'Southeast Region', savingsApy: '4.60% APY', checkingApy: '0.40% APY' };
  if ([4, 5, 6].includes(prefix)) return { region: 'Midwest Region', savingsApy: '4.55% APY', checkingApy: '0.40% APY' };
  if ([7, 8].includes(prefix)) return { region: 'Southwest & Mountain', savingsApy: '4.65% APY', checkingApy: '0.45% APY' };
  return { region: 'Pacific Coast Region', savingsApy: '4.75% APY', checkingApy: '0.50% APY' };
};

const STEP_LABELS: Array<{ num: 1 | 2 | 3 | 4 | 5; label: string }> = [
  { num: 1, label: 'Personal' },
  { num: 2, label: 'Contact' },
  { num: 3, label: 'Employment' },
  { num: 4, label: 'Co-applicant' },
  { num: 5, label: 'Finish up' },
];

type AccountCategory = 'Checking' | 'Savings' | 'Wealth' | 'Business';

const ACCOUNT_OPTIONS: Array<{
  type: AccountCategory;
  serverKey: string;
  title: string;
  subtitle: string;
  rate: string;
}> = [
  {
    type: 'Checking',
    serverKey: 'checking',
    title: 'First Pacific Checking',
    subtitle: 'Daily liquidity, domestic wires, ACH & card issuance.',
    rate: '0.45% APY',
  },
  {
    type: 'Savings',
    serverKey: 'savings',
    title: 'High-Yield Reserve',
    subtitle: 'Capital preservation with automated interest accrual.',
    rate: '4.65% APY',
  },
  {
    type: 'Wealth',
    serverKey: 'wealth',
    title: 'Private Wealth Reserve',
    subtitle: 'Dedicated relationship desk & IntraFi sweep coverage.',
    rate: '5.15% APY',
  },
  {
    type: 'Business',
    serverKey: 'business',
    title: 'Commercial Treasury',
    subtitle: 'Corporate operating account, payroll & Fedwire access.',
    rate: 'Treasury',
  },
];

const SOURCES_OF_WEALTH = [
  'Employment Income',
  'Business Ownership',
  'Investment Returns',
  'Real Estate',
  'Inheritance / Trust',
  'Other',
];

const DRAFT_STORAGE_KEY = 'fpb_onboarding_draft_v2';

export const AccountCreationFlow: React.FC<AccountCreationFlowProps> = ({
  onBackToLogin,
  onCreateAccountSuccess,
  initialAccountType,
  initialSelectedPlan,
}) => {
  const defaultType: AccountCategory =
    initialSelectedPlan?.category ||
    (initialAccountType === 'wealth'
      ? 'Wealth'
      : initialAccountType === 'business'
        ? 'Business'
        : 'Checking');

  // Stage 0 = Pre-application summary ("We're so happy you're here. Let's get started.")
  const [showSummaryIntro, setShowSummaryIntro] = useState(true);
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOcrLoading, setIsOcrLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showSuccessView, setShowSuccessView] = useState(false);
  const [createdProfile, setCreatedProfile] = useState<UserProfile | null>(null);
  const [createdAccounts, setCreatedAccounts] = useState<Account[]>([]);

  // Modern bank summary controls (mandatory real ZIP verification modal, offer toggle, savings bundle, accordions)
  const [zipModalOpen, setZipModalOpen] = useState(false);
  const [zipDraft, setZipDraft] = useState('');
  const [zipError, setZipError] = useState<string | null>(null);
  const [zipVerifying, setZipVerifying] = useState(false);
  const [zipVerified, setZipVerified] = useState(false);
  const [zipResolvedLocation, setZipResolvedLocation] = useState('');
  const [stepZipError, setStepZipError] = useState<string | null>(null);
  const [stepZipVerifying, setStepZipVerifying] = useState(false);
  const [offerApplied, setOfferApplied] = useState<boolean>(
    initialSelectedPlan ? initialSelectedPlan.offerApplied : true
  );
  const [bundleSavings, setBundleSavings] = useState(false);
  const [showPlanFees, setShowPlanFees] = useState(false);
  const [showSavingsFees, setShowSavingsFees] = useState(false);
  const [showChecklist, setShowChecklist] = useState(false);

  const [formData, setFormData] = useState({
    accountType: defaultType as AccountCategory,
    selectedPlanName: initialSelectedPlan?.name || 'First Pacific Relationship Banking',
    businessName: '',
    ein: '',
    firstName: '',
    middleName: '',
    lastName: '',
    suffix: '',
    email: '',
    phone: '',
    dob: '',
    citizenship: 'United States',
    citizenshipCountryCode: 'US',
    isUsCitizen: 'yes' as 'yes' | 'no',
    hasDualCitizenship: 'no' as 'yes' | 'no',
    addressStreet: '',
    addressCity: '',
    addressState: '',
    addressZip: '',
    employmentStatus: 'Employed',
    sourceOfWealth: 'Employment Income',
    ssn: '',
    governmentIdType: 'National Passport',
    governmentIdNumber: '',
    governmentIdBase64: '',
    addCoApplicant: false,
    coApplicantName: '',
    coApplicantEmail: '',
    coApplicantRelation: 'Spouse / Partner',
    password: '',
    confirmPassword: '',
    pin: '',
    consentAccepted: false,
  });

  const regionalRates = useMemo(
    () => getRegionalRateByZip(formData.addressZip),
    [formData.addressZip]
  );

  const activeCountry: GlobalBankingCountry = useMemo(() => {
    return getGlobalBankingCountry(
      formData.citizenshipCountryCode || formData.citizenship
    );
  }, [formData.citizenshipCountryCode, formData.citizenship]);

  // Restore non-sensitive draft
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed?.formData) {
        setFormData((prev) => ({
          ...prev,
          ...parsed.formData,
          accountType:
            initialAccountType === 'wealth'
              ? 'Wealth'
              : initialAccountType === 'business'
                ? 'Business'
                : parsed.formData.accountType || prev.accountType,
          password: '',
          confirmPassword: '',
          pin: '',
        }));
      }
    } catch {
      // Ignore malformed draft
    }
  }, [initialAccountType]);

  // Persist lightweight draft (excluding credentials)
  useEffect(() => {
    if (showSuccessView) return;
    try {
      const { password: _p, confirmPassword: _cp, pin: _pin, ...safeDraft } =
        formData;
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ formData: safeDraft, savedAt: Date.now() })
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [formData, showSuccessView]);

  const getAge = (dobStr: string): number => {
    if (!dobStr) return 0;
    const birth = new Date(dobStr);
    if (Number.isNaN(birth.getTime())) return 0;
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age -= 1;
    return age;
  };

  const passwordChecks = useMemo(() => {
    const p = formData.password;
    return {
      lengthOk: p.length >= 8 && p.length <= 128,
      hasLetter: /[A-Za-z]/.test(p),
      hasDigitOrSymbol: /[0-9!@#$%^&*(),.?":{}|<>]/.test(p),
      matches: p.length > 0 && p === formData.confirmPassword,
    };
  }, [formData.password, formData.confirmPassword]);

  const verifyStepZip = async (rawZip: string, countryRef?: string): Promise<boolean> => {
    const cc = countryRef || activeCountry?.code || formData.citizenshipCountryCode || 'US';
    const cleaned = cleanPostalCode(rawZip, cc);
    if (!cleaned || !isLikelyCompletePostalCode(cleaned, cc)) {
      setZipVerified(false);
      setZipResolvedLocation('');
      setStepZipError('Please enter a real, complete ZIP or postal code.');
      return false;
    }
    setStepZipVerifying(true);
    setStepZipError(null);
    try {
      const resolved = await lookupPostalCode(cleaned, cc);
      if (!resolved || !resolved.city) {
        setZipVerified(false);
        setZipResolvedLocation('');
        setStepZipError('ZIP/postal code could not be verified. Enter a real postal code for your address.');
        return false;
      }
      const loc = [resolved.city, resolved.stateCode || resolved.state].filter(Boolean).join(', ');
      setFormData((prev) => ({
        ...prev,
        addressZip: cleaned,
        addressCity: resolved.city || prev.addressCity,
        addressState: resolved.stateCode || resolved.state || prev.addressState,
      }));
      setZipVerified(true);
      setZipResolvedLocation(loc);
      setStepZipError(null);
      return true;
    } finally {
      setStepZipVerifying(false);
    }
  };

  const handleFieldChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setError(null);
    if (name === 'pin') {
      setFormData((prev) => ({
        ...prev,
        pin: value.replace(/\D/g, '').slice(0, 4),
      }));
      return;
    }
    if (name === 'addressZip') {
      const cc = activeCountry?.code || formData.citizenshipCountryCode || 'US';
      const cleaned = cleanPostalCode(value, cc);
      setZipVerified(false);
      setZipResolvedLocation('');
      setStepZipError(null);
      setFormData((prev) => ({ ...prev, addressZip: cleaned }));
      if (isLikelyCompletePostalCode(cleaned, cc)) {
        void verifyStepZip(cleaned, cc);
      }
      return;
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCitizenshipSelect = (country: GlobalBankingCountry) => {
    setError(null);
    setFormData((prev) => ({
      ...prev,
      citizenship: country.name,
      citizenshipCountryCode: country.code,
      governmentIdType:
        country.acceptedGovernmentIds[0]?.name || 'National Passport',
    }));
  };

  const handleOptionalIdUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
      setError('Uploaded document must be PNG, JPG, or PDF.');
      return;
    }
    setError(null);
    setIsOcrLoading(true);
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const base64 = String(ev.target?.result || '');
      setFormData((prev) => ({ ...prev, governmentIdBase64: base64 }));
      try {
        const res = await fetch('/api/gemini/ocr-id', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ base64Image: base64 }),
        });
        if (res.ok) {
          const data = await res.json();
          setFormData((prev) => ({
            ...prev,
            firstName: prev.firstName || data.firstName || '',
            lastName: prev.lastName || data.lastName || '',
            dob: prev.dob || data.dob || '',
          }));
        }
      } catch {
        // Optional auto-fill failure is non-blocking
      } finally {
        setIsOcrLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const validateStep = (targetStep: 1 | 2 | 3 | 4 | 5): boolean => {
    if (targetStep === 1) {
      if (!formData.firstName.trim() || !formData.lastName.trim()) {
        setError('Please enter your first and last legal name.');
        return false;
      }
      if (formData.dob && getAge(formData.dob) < 18) {
        setError('Applicants must be at least 18 years old.');
        return false;
      }
      if (formData.accountType === 'Business' && !formData.businessName.trim()) {
        setError('Please enter your registered business or entity name.');
        return false;
      }
      return true;
    }

    if (targetStep === 2) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
        setError('Please enter a valid email address.');
        return false;
      }
      const digits = formData.phone.replace(/\D/g, '');
      if (formData.phone.trim() && (digits.length < 7 || digits.length > 15)) {
        setError('Please enter a valid phone number (7–15 digits).');
        return false;
      }
      if (!formData.addressZip.trim()) {
        setStepZipError('Your real ZIP / postal code is required to locate your residential address.');
        setError('Please enter and verify your real ZIP / postal code to locate your residential address.');
        return false;
      }
      if (!zipVerified) {
        setError('Please enter a real, verified ZIP / postal code to locate your residential address.');
        return false;
      }
      if (!formData.addressStreet.trim() || !formData.addressCity.trim()) {
        setError('Please provide your residential street address and city.');
        return false;
      }
      return true;
    }

    if (targetStep === 3) {
      return true;
    }

    if (targetStep === 4) {
      if (formData.addCoApplicant) {
        if (!formData.coApplicantName.trim()) {
          setError('Please enter the co-applicant’s full legal name.');
          return false;
        }
        if (
          formData.coApplicantEmail.trim() &&
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.coApplicantEmail.trim())
        ) {
          setError('Please enter a valid co-applicant email address.');
          return false;
        }
      }
      return true;
    }

    if (targetStep === 5) {
      if (
        !passwordChecks.lengthOk ||
        !passwordChecks.hasLetter ||
        !passwordChecks.hasDigitOrSymbol
      ) {
        setError(
          'Password must be 8+ characters and include letters plus a number or symbol.'
        );
        return false;
      }
      if (!passwordChecks.matches) {
        setError('Passwords do not match.');
        return false;
      }
      if (!/^\d{4}$/.test(formData.pin)) {
        setError('Security PIN must be exactly 4 digits.');
        return false;
      }
      if (!formData.consentAccepted) {
        setError(
          'Please confirm the disclosure and account agreement notice to continue.'
        );
        return false;
      }
      return true;
    }
    return true;
  };

  const handleNextStep = async () => {
    if (step === 2) {
      if (!formData.addressZip.trim()) {
        setStepZipError('Your real ZIP / postal code is required.');
        setError('Please enter your real ZIP / postal code to locate your residential address.');
        return;
      }
      if (!zipVerified) {
        const ok = await verifyStepZip(formData.addressZip);
        if (!ok) {
          setError('Please enter a real, verified ZIP / postal code before continuing.');
          return;
        }
      }
    }
    if (!validateStep(step)) return;
    setError(null);
    setStep((prev) => (prev < 5 ? ((prev + 1) as 1 | 2 | 3 | 4 | 5) : prev));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveZip = async (e: React.FormEvent) => {
    e.preventDefault();
    const cc = activeCountry?.code || formData.citizenshipCountryCode || 'US';
    const cleaned = cleanPostalCode(zipDraft, cc);
    if (!cleaned || !isLikelyCompletePostalCode(cleaned, cc)) {
      setZipError('Please enter a valid ZIP or postal code.');
      return;
    }
    setZipVerifying(true);
    setZipError(null);
    try {
      const resolved = await lookupPostalCode(cleaned, cc);
      if (!resolved || !resolved.city) {
        setZipError('We could not verify this ZIP/postal code. Please enter your real residential ZIP/postal code.');
        setZipVerified(false);
        setZipResolvedLocation('');
        return;
      }
      const loc = [resolved.city, resolved.stateCode || resolved.state].filter(Boolean).join(', ');
      setFormData((prev) => ({
        ...prev,
        addressZip: cleaned,
        addressCity: resolved.city || prev.addressCity,
        addressState: resolved.stateCode || resolved.state || prev.addressState,
      }));
      setZipVerified(true);
      setZipResolvedLocation(loc);
      setStepZipError(null);
      setZipModalOpen(false);
    } finally {
      setZipVerifying(false);
    }
  };

  const generateOfficialDossierPdf = async (
    profileData?: UserProfile | null,
    accountList?: Account[]
  ) => {
    const doc = new jsPDF();
    const targetProfile = profileData || createdProfile;
    const primaryAcct = (accountList || createdAccounts)?.[0];
    const bankId = targetProfile?.bankIdNumber || 'FPB-PENDING';

    applyBankPdfBackgroundAndWatermark(doc, {
      title: 'Official Account Application & Reserved Coordinates',
      documentRef: `REF: ${bankId}`,
    });

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(13);
    doc.text('Applicant & Verification Status', 20, 50);
    doc.setFontSize(10);
    doc.text(
      `Applicant Name: ${formData.firstName} ${formData.lastName}`.trim(),
      20,
      60
    );
    doc.text(`Email: ${formData.email.trim().toLowerCase()}`, 20, 68);
    doc.text(
      `Citizenship: ${formData.citizenship} (${activeCountry.code})`,
      20,
      76
    );
    doc.text(
      `Address: ${[formData.addressStreet, formData.addressCity, formData.addressState, formData.addressZip].filter(Boolean).join(', ')}`,
      20,
      84
    );
    doc.text(
      'Compliance Status: Pending Customer Service Verification (Outbound Transfers Restricted)',
      20,
      94
    );

    doc.setFontSize(13);
    doc.text('Reserved First Pacific Bank Coordinates', 20, 112);
    doc.setFontSize(10);
    doc.text(`Official Bank ID: ${bankId}`, 20, 122);
    doc.text(`Account Tier: ${formData.accountType}`, 20, 130);
    doc.text(
      `Reserved Account Number: ${primaryAcct?.fullAccountNumber || primaryAcct?.accountNumber || 'Assigned Upon Activation'}`,
      20,
      138
    );
    doc.text(`ABA Routing Number: ${primaryAcct?.routingNumber || '121000358'}`, 20, 146);
    doc.text(`SWIFT / BIC Code: ${primaryAcct?.swiftBic || 'FPACUS33XXX'}`, 20, 154);

    if (formData.accountType === 'Business' && formData.businessName) {
      doc.text(`Registered Entity: ${formData.businessName}`, 20, 164);
    }

    doc.setFontSize(9);
    doc.text(
      'Please retain these coordinates for your records. Full ledger access is enabled once Customer Service completes review.',
      20,
      184
    );

    const originHost =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://firstpacificbank.com';
    const qrDataUrl = await generateQrCodeDataUrl(
      `${originHost}/verify?ref=${encodeURIComponent(bankId)}`,
      180
    );
    embedVerificationQrCodeBlock(doc, qrDataUrl, 20, 240, {
      width: 170,
      height: 22,
    });

    return doc;
  };

  const handleDownloadDossier = async () => {
    const doc = await generateOfficialDossierPdf();
    doc.save(
      `FirstPacificBank_Application_${(formData.lastName || 'Applicant').replace(/\s+/g, '_')}.pdf`
    );
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(5)) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const fullName = `${formData.firstName.trim()} ${formData.lastName.trim()}`;
      const cleanEmail = formData.email.trim().toLowerCase();
      const composedAddress = [
        formData.addressStreet.trim(),
        formData.addressCity.trim(),
        [formData.addressState.trim(), formData.addressZip.trim()]
          .filter(Boolean)
          .join(' '),
        formData.citizenship,
      ]
        .filter(Boolean)
        .join(', ');

      let avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=0F172A&color=fff`;
      try {
        const generated = await Promise.race([
          generateUserAvatar(fullName),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
        ]);
        if (generated) avatarUrl = generated;
      } catch {
        // Fallback to clean monogram avatar
      }

      const selectedOption =
        ACCOUNT_OPTIONS.find((opt) => opt.type === formData.accountType) ||
        ACCOUNT_OPTIONS[0];

      const serverReg = await registerWithServer({
        name: fullName,
        email: cleanEmail,
        password: formData.password,
        pin: formData.pin,
        phone: formData.phone.trim(),
        accountType: selectedOption.serverKey,
        address: composedAddress,
        addressStreet: formData.addressStreet.trim(),
        addressCity: formData.addressCity.trim(),
        addressState: formData.addressState.trim(),
        addressZip: formData.addressZip.trim(),
        addressCountry: formData.citizenship,
        citizenship: formData.citizenship,
        dateOfBirth: formData.dob,
        businessName:
          formData.accountType === 'Business'
            ? formData.businessName.trim()
            : undefined,
        ein: formData.accountType === 'Business' ? formData.ein.trim() : undefined,
        profilePictureUrl: avatarUrl,
      });

      if (!serverReg || !serverReg.success) {
        throw new Error(
          serverReg?.message || 'Unable to register this account with the bank server. Please try again.'
        );
      }

      const profile: UserProfile = {
        name: fullName,
        email: cleanEmail,
        phone: formData.phone.trim(),
        profilePictureUrl: serverReg?.user?.profilePictureUrl || avatarUrl,
        lastLogin: { date: new Date(), from: 'First Pacific Onboarding Portal' },
        citizenship: formData.citizenship,
        citizenshipCountryCode: formData.citizenshipCountryCode,
        taxIdLabel: activeCountry.taxIdentifier?.label,
        ssn: formData.ssn.trim(),
        addressStreet: formData.addressStreet.trim(),
        addressCity: formData.addressCity.trim(),
        addressState: formData.addressState.trim(),
        addressZip: formData.addressZip.trim(),
        addressCountry: formData.citizenship,
        address: composedAddress,
        governmentIdType: formData.governmentIdType,
        governmentIdNumber: formData.governmentIdNumber.trim(),
        governmentIdBase64: formData.governmentIdBase64 || undefined,
        employmentStatus: formData.employmentStatus,
        sourceOfWealth: formData.sourceOfWealth,
        accountType: formData.accountType,
        accountTier: serverReg?.user?.tier || selectedOption.title,
        bankIdNumber:
          serverReg?.user?.bankIdNumber ||
          `FPB-${Math.floor(10000000 + Math.random() * 90000000)}`,
        kycStatus: (serverReg?.user?.kycStatus as any) || 'verified',
        accountStatus: (serverReg?.user?.accountStatus as any) || 'active',
        isRestricted: Boolean(serverReg?.user?.isRestricted ?? false),
        restrictionReason: serverReg?.user?.restrictionReason || '',
        disabledFeatures: Array.isArray(serverReg?.user?.disabledFeatures)
          ? serverReg.user.disabledFeatures
          : [],
        registrationSubmittedAt: new Date().toISOString(),
        dateOfBirth: formData.dob,
        ...(formData.accountType === 'Business'
          ? {
              businessName: formData.businessName.trim(),
              ein: formData.ein.trim(),
            }
          : {}),
      };

      const canonicalId = serverReg?.user?.id;
      if (serverReg?.accounts && serverReg.accounts.length > 0) {
        await db.saveAccounts(cleanEmail, serverReg.accounts).catch(() => {});
      }
      try {
        await db.createUser(
          profile,
          formData.password,
          formData.pin,
          false,
          canonicalId
        );
      } catch (dbErr) {
        // Server already registered user; ignore duplicate local error
        if (!serverReg?.success) throw dbErr;
      }

      const localAccounts = await db.getAccounts(cleanEmail);
      const finalAccounts =
        serverReg?.accounts && serverReg.accounts.length > 0
          ? serverReg.accounts
          : localAccounts;

      // Server already dispatches generatePendingRegistrationOfficialEmail on /api/auth/register;
      // dispatch client fallback only if server call fell back to offline mode.
      if (!serverReg?.success) {
        generateOfficialDossierPdf(profile, finalAccounts)
          .then(async (doc) => {
            const pdfBase64 = doc.output('datauristring').split(',')[1];
            const sysOpts = await db.getSystemOptions().catch(() => null);
            await sendOnboardingEmail(
              {
                name: fullName,
                email: cleanEmail,
                bankIdNumber: profile.bankIdNumber,
              },
              finalAccounts,
              formData.password,
              formData.pin,
              0,
              sysOpts || undefined,
              pdfBase64,
              true
            );
          })
          .catch(() => {});
      }

      localStorage.removeItem(DRAFT_STORAGE_KEY);
      triggerAccountCreationSuccessHaptic();
      setCreatedProfile(profile);
      setCreatedAccounts(finalAccounts);
      setShowSuccessView(true);
    } catch (err: any) {
      setError(err?.message || 'Unable to complete account application.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = (label: string, value: string) => {
    if (!value) return;
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 1800);
  };

  if (showSuccessView && createdProfile) {
    const primaryAccount = createdAccounts[0];
    const displayAccountNum =
      primaryAccount?.fullAccountNumber ||
      primaryAccount?.accountNumber ||
      'Pending Allocation';
    const displayRouting = primaryAccount?.routingNumber || '121000358';
    const displaySwift = primaryAccount?.swiftBic || 'FPACUS33XXX';
    const bankId = createdProfile.bankIdNumber || 'FPB-PENDING';

    return (
      <div
        data-keep-light="true"
        data-native-theme="true"
        className="min-h-screen bg-[#F3F4F6] text-[#111827] flex flex-col justify-between"
      >
        {/* Top FDIC Bar & White Header */}
        <div>
          <div className="w-full bg-[#F3F4F6] border-b border-[#E5E7EB] py-2 px-4 text-center text-[11px] text-[#374151]">
            First Pacific Bank deposit products:{' '}
            <strong className="font-bold text-[#012169] tracking-wider">FDIC</strong>{' '}
            <span>FDIC-Insured — Backed by the full faith and credit of the U.S. Government</span>
          </div>
          <header className="w-full bg-[#FFFFFF] border-b border-[#E5E7EB]">
            <div className="max-w-5xl mx-auto px-5 sm:px-8 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <PremiumReservedBankLogo className="w-7 h-7 text-[#012169] shrink-0" />
                <span className="font-serif text-base sm:text-lg font-bold tracking-[0.12em] uppercase text-[#012169]">
                  First Pacific Bank
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-[#4B5563] whitespace-nowrap shrink-0">
                <Lock className="w-3.5 h-3.5" />
                <span>Secure Page</span>
              </div>
            </div>
          </header>
        </div>

        <main className="flex-1 w-full bg-[#FFFFFF] flex items-center justify-center px-5 py-12 sm:px-8">
          <div className="w-full max-w-2xl">
            <div className="pb-6 border-b border-[#D1D5DB] flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-full bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-[#15803D]" />
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#15803D]">
                    Approved &amp; Active
                  </span>
                  <h1 className="font-serif text-2xl sm:text-3xl font-normal text-[#012169] tracking-tight mt-0.5">
                    Account Ready — First Pacific Bank
                  </h1>
                </div>
              </div>
              <PremiumReservedBankLogo className="w-8 h-8 text-[#012169] shrink-0" />
            </div>

            <div className="py-7 space-y-7">
              <div className="pb-6 border-b border-[#E5E7EB] flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-[#374151] leading-relaxed">
                  <p className="font-semibold text-[#111827]">
                    Full Banking Access Enabled
                  </p>
                  <p className="mt-1">
                    Your official First Pacific Bank coordinates are active below.
                    You can sign in immediately and use transfers, cards, wires,
                    deposits, and all client portal features.
                  </p>
                </div>
              </div>

              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4B5563] mb-3">
                  Reserved Banking Coordinates
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { label: 'Official Bank ID', value: bankId },
                    { label: 'Reserved Account Number', value: displayAccountNum },
                    { label: 'ABA Routing Number', value: displayRouting },
                    { label: 'SWIFT / BIC Code', value: displaySwift },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between gap-3 bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-[#4B5563]">
                          {item.label}
                        </p>
                        <p className="text-sm font-mono font-semibold text-[#111827] tabular-nums truncate mt-0.5">
                          {item.value}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(item.label, item.value)}
                        className="p-1.5 rounded-lg text-[#4B5563] hover:text-[#012169] hover:bg-[#E5E7EB] transition-colors cursor-pointer"
                        title={`Copy ${item.label}`}
                      >
                        {copiedField === item.label ? (
                          <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 pb-5 border-b border-[#E5E7EB] flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#012169] shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-[#374151] leading-relaxed">
                  <span className="font-semibold text-[#111827] block">
                    Official Account Confirmation Sent
                  </span>
                  Your active banking coordinates and dossier have been sent to{' '}
                  <span className="font-mono font-medium text-[#111827]">
                    {createdProfile.email}
                  </span>
                  . You can sign in at any time using your email, Bank ID, or
                  account number.
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleDownloadDossier}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full border border-[#012169] bg-[#FFFFFF] hover:bg-[#F3F4F6] text-[#012169] text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download Official Dossier
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onCreateAccountSuccess(createdProfile, createdAccounts)
                  }
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-[#012169] hover:bg-[#00184d] text-[#FFFFFF] text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span>Open Client Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="text-center">
                <button
                  type="button"
                  onClick={onBackToLogin}
                  className="text-xs font-semibold text-[#4B5563] hover:text-[#012169] transition-colors cursor-pointer"
                >
                  Return to Sign In
                </button>
              </div>
            </div>
          </div>
        </main>

        <footer className="w-full bg-[#012169] text-[#E5E7EB] py-5 px-5 text-center text-xs">
          First Pacific Bank, N.A. Member FDIC · Equal Housing Lender · © {new Date().getFullYear()}
        </footer>
      </div>
    );
  }

  // Stage 0: Classic White & Light Grey Pre-Application Summary
  if (showSummaryIntro) {
    return (
      <div
        data-keep-light="true"
        data-native-theme="true"
        className="min-h-screen bg-[#FFFFFF] text-[#111827] flex flex-col justify-between"
      >
        {/* Top FDIC Bar & Brand Header */}
        <div>
          <div className="w-full bg-[#F3F4F6] border-b border-[#E5E7EB] py-2 px-4 text-center text-[11px] text-[#374151]">
            First Pacific Bank deposit products:{' '}
            <strong className="font-bold text-[#012169] tracking-wider">FDIC</strong>{' '}
            <span>FDIC-Insured — Backed by the full faith and credit of the U.S. Government</span>
          </div>

          <header className="w-full bg-[#FFFFFF] border-b border-[#E5E7EB]">
            <div className="max-w-5xl mx-auto px-5 sm:px-8 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <PremiumReservedBankLogo className="w-7 h-7 text-[#012169] shrink-0" />
                <span className="font-serif text-base sm:text-lg font-bold tracking-[0.12em] uppercase text-[#012169]">
                  First Pacific Bank
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-[#4B5563] whitespace-nowrap shrink-0">
                <Lock className="w-3.5 h-3.5" />
                <span>Secure Page</span>
              </div>
            </div>
          </header>
        </div>

        {/* Main Summary Container */}
        <main className="flex-1 w-full bg-[#FFFFFF]">
          <div className="w-full max-w-3xl mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-10">
            <h1 className="font-serif text-3xl sm:text-4xl font-light tracking-tight text-[#111827] leading-tight text-balance">
              We&apos;re so happy you&apos;re here. Let&apos;s get started.
            </h1>

            {/* Applying for today */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5E7EB]">
                <h2 className="text-sm sm:text-base font-bold text-[#111827]">
                  Applying for today
                </h2>
                <div className="flex items-center gap-2 text-xs sm:text-sm text-[#4B5563] tabular-nums">
                  <span>
                    ZIP code:{' '}
                    {formData.addressZip && zipVerified ? (
                      <strong className="font-semibold text-[#15803D]">
                        {formData.addressZip}
                        {zipResolvedLocation ? ` (${zipResolvedLocation})` : ''}
                      </strong>
                    ) : (
                      <strong className="font-semibold text-[#B91C1C]">
                        Required — Enter real ZIP
                      </strong>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setZipDraft(formData.addressZip);
                      setZipError(null);
                      setZipModalOpen(true);
                    }}
                    className="text-[#012169] font-semibold underline underline-offset-2 hover:text-[#00184d] cursor-pointer"
                  >
                    {formData.addressZip && zipVerified ? 'Change' : 'Enter ZIP'}
                  </button>
                </div>
              </div>

              <div className="flex items-start gap-4 pt-1">
                <div className="w-10 h-10 rounded-full border border-[#C41230] bg-[#FEF2F2] flex items-center justify-center shrink-0 text-[#C41230] font-bold text-base">
                  $
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-lg font-medium text-[#111827] leading-snug">
                      {formData.selectedPlanName}
                    </p>
                    <span className="text-xs font-mono text-[#4B5563] tabular-nums">
                      {regionalRates.region} · {formData.accountType === 'Checking' ? regionalRates.checkingApy : 'Up to 5.15% APY'}
                    </span>
                  </div>

                  {offerApplied && (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
                      <Tag className="w-3.5 h-3.5" />
                      <span>Offer applied</span>
                    </p>
                  )}

                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() => setShowPlanFees((v) => !v)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F2937] hover:underline cursor-pointer"
                    >
                      <span>Details &amp; fees</span>
                      {showPlanFees ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                    {showPlanFees && (
                      <div className="mt-2.5 p-3.5 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] text-xs text-[#374151] space-y-1.5 leading-relaxed">
                        <p><strong className="text-[#111827]">Monthly maintenance fee:</strong> Waived when qualifying direct deposit or minimum daily balance requirement is met.</p>
                        <p><strong className="text-[#111827]">Opening deposit:</strong> $25 minimum online opening deposit (or $0 during promotional enrollment).</p>
                        <p><strong className="text-[#111827]">Interest rate ({formData.addressZip}):</strong> {regionalRates.checkingApy} variable in {regionalRates.region}.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Offers applied */}
            <section className="space-y-3 pt-6 border-t border-[#E5E7EB]">
              <h2 className="text-sm sm:text-base font-bold text-[#111827]">
                Offers applied
              </h2>
              {offerApplied ? (
                <div className="flex items-start justify-between gap-4 py-2">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] flex items-center justify-center shrink-0">
                      <Tag className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm sm:text-base font-medium text-[#111827]">
                        {initialSelectedPlan?.offerTitle || 'Up to $500 New Checking Offer for Eligible Accounts'}
                      </p>
                      <p className="text-xs text-[#4B5563] mt-0.5">
                        Terms and conditions apply. Offer expires January 31, 2027.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOfferApplied(false)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5563] hover:text-[#B91C1C] cursor-pointer whitespace-nowrap shrink-0 pt-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-4 py-2 text-xs sm:text-sm text-[#4B5563]">
                  <span>No promotional offer currently applied.</span>
                  <button
                    type="button"
                    onClick={() => setOfferApplied(true)}
                    className="font-semibold text-[#012169] hover:underline cursor-pointer"
                  >
                    Re-apply $500 offer
                  </button>
                </div>
              )}
            </section>

            {/* Add a savings account? */}
            <section className="space-y-3 pt-6 border-t border-[#E5E7EB]">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#111827]">
                  Add a savings account?
                </h2>
                <p className="text-xs text-[#4B5563] mt-0.5">
                  You can save time when you bundle your application.
                </p>
              </div>

              <div className="flex items-center justify-between gap-4 py-2">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-[#FEF2F2] border border-[#FECACA] text-[#C41230] flex items-center justify-center shrink-0">
                    <PiggyBank className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-base font-medium text-[#111827]">
                      First Pacific Advantage Savings
                    </p>
                    <p className="text-xs text-[#4B5563] tabular-nums mt-0.5">
                      {regionalRates.savingsApy} variable ({regionalRates.region})
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowSavingsFees((v) => !v)}
                      className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#1F2937] hover:underline cursor-pointer"
                    >
                      <span>Details &amp; fees</span>
                      {showSavingsFees ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                    {showSavingsFees && (
                      <p className="mt-2 p-3 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] text-xs text-[#374151] max-w-md leading-relaxed">
                        $0 monthly maintenance fee when linked to Relationship Banking or with $500+ minimum daily balance. FDIC insured up to $250,000 per depositor.
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setBundleSavings((v) => !v)}
                  className={`px-6 py-2 rounded-full text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    bundleSavings
                      ? 'bg-[#15803D] border-[#15803D] text-[#FFFFFF] hover:bg-[#166534]'
                      : 'bg-[#FFFFFF] border-[#012169] text-[#012169] hover:bg-[#F3F4F6]'
                  }`}
                >
                  {bundleSavings ? 'Added' : 'Add'}
                </button>
              </div>
            </section>

            {/* What you'll need to apply */}
            <section className="pt-6 border-t border-[#E5E7EB]">
              <button
                type="button"
                onClick={() => setShowChecklist((v) => !v)}
                className="w-full flex items-center justify-between text-left cursor-pointer"
              >
                <h2 className="text-sm sm:text-base font-bold text-[#111827]">
                  What you&apos;ll need to apply
                </h2>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#374151]">
                  <span>{showChecklist ? 'Hide details' : 'Show details'}</span>
                  {showChecklist ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </span>
              </button>

              {showChecklist && (
                <ul className="mt-4 p-4 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-[#374151]">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" /><span>Government-issued photo ID or passport</span></li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" /><span>Social Security or Tax ID number</span></li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" /><span>Current residential address &amp; email</span></li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" /><span>Mobile phone number for security MFA</span></li>
                </ul>
              )}
            </section>

            {/* Bottom Navigation Buttons */}
            <div className="flex items-center justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={onBackToLogin}
                className="px-7 py-2.5 rounded-full bg-[#FFFFFF] border border-[#9CA3AF] text-sm font-semibold text-[#111827] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!formData.addressZip.trim() || !zipVerified) {
                    setZipDraft(formData.addressZip);
                    setZipError('Please enter and verify your real ZIP / postal code to continue.');
                    setZipModalOpen(true);
                    return;
                  }
                  setShowSummaryIntro(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-8 py-2.5 rounded-full bg-[#012169] hover:bg-[#00184d] text-[#FFFFFF] text-sm font-semibold transition-colors cursor-pointer"
              >
                Begin application
              </button>
            </div>
          </div>
        </main>

        {/* Institutional Navy Footer */}
        <footer className="w-full bg-[#012169] text-[#E5E7EB] py-6 px-5 text-center text-xs space-y-1.5">
          <p className="font-medium text-[#FFFFFF]">
            Locations &nbsp;|&nbsp; Contact Us &nbsp;|&nbsp; Help &amp; Support
          </p>
          <p className="text-[#E5E7EB]">
            First Pacific Bank, N.A. Member FDIC. Equal Housing Lender · ABA 121000358 · SWIFT FPACUS33XXX
          </p>
          <p className="text-[#D1D5DB]">
            © {new Date().getFullYear()} First Pacific Bank Corporation. All rights reserved.
          </p>
        </footer>

        {/* ZIP Code Modal */}
        {zipModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-2xl bg-[#FFFFFF] border border-[#D1D5DB] p-6 sm:p-8 shadow-2xl relative text-[#111827]">
              <button
                type="button"
                onClick={() => setZipModalOpen(false)}
                aria-label="Close ZIP code dialog"
                className="absolute top-5 right-5 p-1.5 rounded-full text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <form onSubmit={handleSaveZip} className="space-y-4">
                <h3 className="text-xl font-bold text-[#111827]">
                  Enter your real ZIP / postal code
                </h3>
                <p className="text-sm text-[#374151] leading-relaxed">
                  Every new account requires a real, verified ZIP or postal code to locate your residential address and assign accurate regional account terms.
                </p>

                <div>
                  <label htmlFor="fpb-zip-input" className="block text-xs font-semibold text-[#111827] mb-1.5">
                    ZIP / postal code *
                  </label>
                  <input
                    id="fpb-zip-input"
                    type="text"
                    required
                    maxLength={12}
                    autoFocus
                    value={zipDraft}
                    onChange={(e) => {
                      setZipError(null);
                      const cc = activeCountry?.code || formData.citizenshipCountryCode || 'US';
                      setZipDraft(cleanPostalCode(e.target.value, cc));
                    }}
                    placeholder="e.g. 94111 or SW1A 1AA"
                    className="w-full rounded-md border-2 border-[#9CA3AF] focus:border-[#012169] bg-[#FFFFFF] px-3.5 py-2.5 text-base font-mono tabular-nums text-[#111827] placeholder-[#6B7280] outline-none"
                  />
                  {zipError && (
                    <p className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                      {zipError}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={zipVerifying}
                  className="w-full py-2.5 rounded-full bg-[#012169] hover:bg-[#00184d] disabled:opacity-60 text-[#FFFFFF] text-sm font-semibold transition-colors cursor-pointer"
                >
                  {zipVerifying ? 'Verifying real ZIP code...' : 'Verify & continue'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      data-keep-light="true"
      data-native-theme="true"
      className="min-h-screen bg-[#FFFFFF] text-[#111827] flex flex-col"
    >
      {/* Top FDIC Strip & Brand Bar */}
      <div>
        <div className="w-full bg-[#F3F4F6] border-b border-[#E5E7EB] py-2 px-4 text-center text-[11px] text-[#374151]">
          First Pacific Bank deposit products:{' '}
          <strong className="font-bold text-[#012169] tracking-wider">FDIC</strong>{' '}
          <span>FDIC-Insured — Backed by the full faith and credit of the U.S. Government</span>
        </div>

        <header className="w-full bg-[#FFFFFF] border-b border-[#E5E7EB]">
          <div className="max-w-4xl mx-auto px-5 sm:px-8 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <PremiumReservedBankLogo className="w-6 h-6 text-[#012169] shrink-0" />
              <span className="font-serif text-sm sm:text-base font-bold tracking-[0.12em] uppercase text-[#012169]">
                First Pacific Bank
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setError(null);
                if (step === 1) {
                  setShowSummaryIntro(true);
                } else {
                  setStep((prev) => (prev - 1) as 1 | 2 | 3 | 4 | 5);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFFFFF] border border-[#9CA3AF] text-xs font-semibold text-[#111827] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{step === 1 ? 'Summary' : 'Back'}</span>
            </button>
          </div>
        </header>
      </div>

      <div className="w-full max-w-3xl mx-auto px-5 sm:px-8 py-10 flex-1">
        {/* 5-Step Progress Stepper */}
        <div className="mb-8" role="navigation" aria-label="Application progress">
          <div className="relative flex items-center justify-between">
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-2.5 h-0.5 bg-[#D1D5DB]"
            />
            {STEP_LABELS.map((item) => {
              const isCurrent = item.num === step;
              const isCompleted = item.num < step;
              return (
                <button
                  key={item.num}
                  type="button"
                  disabled={!isCompleted}
                  onClick={() => {
                    if (isCompleted) {
                      setError(null);
                      setStep(item.num);
                    }
                  }}
                  className={`relative z-10 flex flex-col items-center gap-1.5 ${
                    isCompleted ? 'cursor-pointer' : 'cursor-default'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                      isCurrent
                        ? 'bg-[#FFFFFF] border-[#012169]'
                        : isCompleted
                          ? 'bg-[#012169] border-[#012169]'
                          : 'bg-[#E5E7EB] border-[#D1D5DB]'
                    }`}
                  >
                    {isCurrent && (
                      <span className="w-2 h-2 rounded-full bg-[#012169]" />
                    )}
                  </span>
                  <span
                    className={`text-[11px] sm:text-xs whitespace-nowrap ${
                      isCurrent
                        ? 'font-bold text-[#111827]'
                        : isCompleted
                          ? 'font-medium text-[#012169]'
                          : 'text-[#6B7280]'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSubmitApplication} className="space-y-6">
          {error && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs sm:text-sm font-medium text-[#B91C1C]">
              {error}
            </div>
          )}

          {/* STEP 1: PERSONAL */}
          {step === 1 && (
            <div className="space-y-7">
              <div className="p-4 sm:p-5 rounded-xl bg-[#F3F4F6] border border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-[#FFFFFF] border border-[#D1D5DB] flex items-center justify-center shrink-0">
                    <PremiumReservedBankLogo className="w-5 h-5 text-[#012169]" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#111827]">
                      Already a customer?
                    </p>
                    <p className="text-xs text-[#4B5563]">
                      Save time and prefill your application by signing in.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onBackToLogin}
                  className="px-5 py-2 rounded-full bg-[#FFFFFF] border border-[#012169] text-xs font-semibold text-[#012169] hover:bg-[#E5E7EB] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Log in
                </button>
              </div>

              <div>
                <h1 className="font-serif text-3xl sm:text-4xl font-light tracking-tight text-[#111827]">
                  Let&apos;s learn about you
                </h1>
                <p className="text-sm text-[#4B5563] mt-1.5">
                  Enter your information as it appears on your government-issued ID.
                </p>
              </div>

              {/* Compact Account Tier Selector */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#4B5563] mb-2">
                  Selected Account Tier
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ACCOUNT_OPTIONS.map((opt) => {
                    const selected = formData.accountType === opt.type;
                    return (
                      <button
                        key={opt.type}
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            accountType: opt.type,
                            selectedPlanName: opt.title,
                          }))
                        }
                        className={`px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#012169] bg-[#F3F4F6] text-[#012169]'
                            : 'border-[#D1D5DB] bg-[#FFFFFF] text-[#374151] hover:bg-[#F9FAFB]'
                        }`}
                      >
                        {opt.type}
                      </button>
                    );
                  })}
                </div>
              </div>

              {formData.accountType === 'Business' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 border-y border-[#E5E7EB]">
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                      Registered Business Name *
                    </label>
                    <input
                      type="text"
                      name="businessName"
                      value={formData.businessName}
                      onChange={handleFieldChange}
                      placeholder="e.g., Pacific Holdings LLC"
                      className="w-full rounded-md border border-[#9CA3AF] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#012169] focus:border-[#012169]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                      EIN / Tax Registration (Optional)
                    </label>
                    <input
                      type="text"
                      name="ein"
                      value={formData.ein}
                      onChange={handleFieldChange}
                      placeholder="XX-XXXXXXX"
                      className="w-full rounded-md border border-[#9CA3AF] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#012169] focus:border-[#012169]"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <h2 className="text-base font-bold text-[#111827]">
                  Name &amp; date of birth
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                      First name *
                    </label>
                    <input
                      type="text"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleFieldChange}
                      className="w-full rounded-md border border-[#9CA3AF] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#012169] focus:border-[#012169]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                      Middle name
                    </label>
                    <input
                      type="text"
                      name="middleName"
                      value={formData.middleName}
                      onChange={handleFieldChange}
                      className="w-full rounded-md border border-[#9CA3AF] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#012169] focus:border-[#012169]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                      Last name *
                    </label>
                    <input
                      type="text"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleFieldChange}
                      className="w-full rounded-md border border-[#9CA3AF] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#012169] focus:border-[#012169]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                      Suffix
                    </label>
                    <select
                      name="suffix"
                      value={formData.suffix}
                      onChange={handleFieldChange}
                      className="w-full rounded-md border border-[#9CA3AF] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#012169] focus:border-[#012169]"
                    >
                      <option value="">Select</option>
                      <option value="Jr.">Jr.</option>
                      <option value="Sr.">Sr.</option>
                      <option value="II">II</option>
                      <option value="III">III</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                      Date of birth
                    </label>
                    <input
                      type="date"
                      name="dob"
                      value={formData.dob}
                      onChange={handleFieldChange}
                      className="w-full rounded-md border border-[#9CA3AF] bg-[#FFFFFF] px-3.5 py-2.5 text-sm tabular-nums text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#012169] focus:border-[#012169]"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-5 border-t border-[#E5E7EB]">
                <h2 className="text-base font-bold text-[#111827]">
                  Identification
                </h2>
                <p className="text-xs text-[#4B5563] leading-relaxed">
                  First Pacific Bank, like all U.S. financial institutions, is required by Federal law to obtain, verify, and record information that identifies each customer who opens an account.
                </p>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#1F2937]">
                    Do you have U.S. citizenship? *
                  </p>
                  <div className="flex items-center gap-6 text-sm text-[#111827]">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="isUsCitizen"
                        checked={formData.isUsCitizen === 'yes'}
                        onChange={() => setFormData((p) => ({ ...p, isUsCitizen: 'yes' }))}
                        className="accent-[#012169]"
                      />
                      <span>Yes</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="isUsCitizen"
                        checked={formData.isUsCitizen === 'no'}
                        onChange={() => setFormData((p) => ({ ...p, isUsCitizen: 'no' }))}
                        className="accent-[#012169]"
                      />
                      <span>No</span>
                    </label>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#1F2937]">
                    Do you have a dual citizenship?
                  </p>
                  <div className="flex items-center gap-6 text-sm text-[#111827]">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="hasDualCitizenship"
                        checked={formData.hasDualCitizenship === 'yes'}
                        onChange={() => setFormData((p) => ({ ...p, hasDualCitizenship: 'yes' }))}
                        className="accent-[#012169]"
                      />
                      <span>Yes</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="hasDualCitizenship"
                        checked={formData.hasDualCitizenship === 'no'}
                        onChange={() => setFormData((p) => ({ ...p, hasDualCitizenship: 'no' }))}
                        className="accent-[#012169]"
                      />
                      <span>No</span>
                    </label>
                  </div>
                </div>

                <div className="max-w-md">
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                    Country of residence *
                  </label>
                  <CitizenshipSelector
                    selectedCountryCodeOrName={
                      formData.citizenshipCountryCode || formData.citizenship
                    }
                    onSelect={handleCitizenshipSelect}
                    id="fpb-citizenship-select"
                    lightOnly
                  />
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="px-9 py-2.5 rounded-full bg-[#012169] hover:bg-[#00184d] text-[#FFFFFF] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Next</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: CONTACT */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h1 className="font-serif text-3xl font-light tracking-tight text-[#111827]">
                  Contact &amp; address
                </h1>
                <p className="text-sm text-[#4B5563] mt-1">
                  We&apos;ll send your account coordinates, card shipment updates, and security alerts here.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                    Email address *
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleFieldChange}
                    placeholder="name@example.com"
                    className="w-full rounded-md border border-[#9CA3AF] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#012169] focus:border-[#012169]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                    Mobile phone number
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleFieldChange}
                    placeholder="+1 415 555 0192"
                    className="w-full rounded-md border border-[#9CA3AF] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#012169] focus:border-[#012169]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                  Residential street address *
                </label>
                <SmartyAddressInput
                  name="addressStreet"
                  countryIso3={activeCountry?.code || formData.citizenshipCountryCode || 'US'}
                  value={formData.addressStreet}
                  onChange={handleFieldChange}
                  placeholder="Enter your real street address or ZIP code"
                  lightOnly
                  onAddressSelect={(details: AddressDetails) => {
                    const nextZip = details.zip || formData.addressZip;
                    setFormData((prev) => ({
                      ...prev,
                      addressStreet: details.street,
                      addressCity: details.city || prev.addressCity,
                      addressState: details.state || prev.addressState,
                      addressZip: nextZip,
                    }));
                    if (details.zip) {
                      setZipVerified(true);
                      setZipResolvedLocation([details.city, details.state].filter(Boolean).join(', '));
                      setStepZipError(null);
                    }
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                    City *
                  </label>
                  <input
                    type="text"
                    name="addressCity"
                    value={formData.addressCity}
                    onChange={handleFieldChange}
                    className="w-full rounded-md border border-[#9CA3AF] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#012169] focus:border-[#012169]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                    State / Province
                  </label>
                  <input
                    type="text"
                    name="addressState"
                    value={formData.addressState}
                    onChange={handleFieldChange}
                    className="w-full rounded-md border border-[#9CA3AF] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#012169] focus:border-[#012169]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                    ZIP / Postal code *
                  </label>
                  <input
                    type="text"
                    name="addressZip"
                    required
                    value={formData.addressZip}
                    onChange={handleFieldChange}
                    onBlur={() => {
                      if (formData.addressZip.trim()) {
                        void verifyStepZip(formData.addressZip);
                      } else {
                        setStepZipError('Your real ZIP / postal code is required.');
                      }
                    }}
                    placeholder="e.g. 94111"
                    className={`w-full rounded-md border bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#111827] focus:outline-none focus:ring-2 ${
                      stepZipError
                        ? 'border-[#DC2626] focus:ring-[#DC2626]/20'
                        : zipVerified
                          ? 'border-[#15803D] focus:ring-[#15803D]/20'
                          : 'border-[#9CA3AF] focus:ring-[#012169] focus:border-[#012169]'
                    }`}
                  />
                  {stepZipVerifying && (
                    <p className="mt-1 text-[11px] font-medium text-[#012169]">Verifying real ZIP/postal code...</p>
                  )}
                  {!stepZipVerifying && zipVerified && zipResolvedLocation && (
                    <p className="mt-1 text-[11px] font-semibold text-[#15803D]">Verified: {zipResolvedLocation}</p>
                  )}
                  {!stepZipVerifying && stepZipError && (
                    <p className="mt-1 text-[11px] font-medium text-[#B91C1C]">{stepZipError}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-6 py-2.5 rounded-full bg-[#FFFFFF] border border-[#9CA3AF] text-sm font-semibold text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="px-9 py-2.5 rounded-full bg-[#012169] hover:bg-[#00184d] text-[#FFFFFF] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Next</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: EMPLOYMENT & OPTIONAL ID */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h1 className="font-serif text-3xl font-light tracking-tight text-[#111827]">
                  Employment &amp; verification
                </h1>
                <p className="text-sm text-[#4B5563] mt-1">
                  Tell us about your primary income source. Uploading an ID is optional and accelerates review.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                    Employment status
                  </label>
                  <select
                    name="employmentStatus"
                    value={formData.employmentStatus}
                    onChange={handleFieldChange}
                    className="w-full rounded-md border border-[#9CA3AF] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#012169] focus:border-[#012169]"
                  >
                    <option value="Employed">Employed</option>
                    <option value="Self-Employed">Self-Employed</option>
                    <option value="Executive / Director">Executive / Director</option>
                    <option value="Retired">Retired</option>
                    <option value="Student">Student</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                    Primary source of funds
                  </label>
                  <select
                    name="sourceOfWealth"
                    value={formData.sourceOfWealth}
                    onChange={handleFieldChange}
                    className="w-full rounded-md border border-[#9CA3AF] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#012169] focus:border-[#012169]"
                  >
                    {SOURCES_OF_WEALTH.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-5 border-t border-[#E5E7EB] space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Landmark className="w-4 h-4 text-[#012169]" />
                    <span className="text-xs font-semibold text-[#111827]">
                      Identity Verification Details (Optional)
                    </span>
                  </div>
                  <span className="text-xs font-mono text-[#4B5563]">{activeCountry.code}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1">
                      Government ID Type
                    </label>
                    <select
                      name="governmentIdType"
                      value={formData.governmentIdType}
                      onChange={handleFieldChange}
                      className="w-full rounded-md border border-[#9CA3AF] bg-[#FFFFFF] px-3 py-2 text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#012169]"
                    >
                      {activeCountry.acceptedGovernmentIds.map((doc) => (
                        <option key={doc.id} value={doc.name}>{doc.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1">
                      ID / {activeCountry.taxIdentifier?.label || 'Tax ID'} Number
                    </label>
                    <input
                      type="text"
                      name="governmentIdNumber"
                      value={formData.governmentIdNumber}
                      onChange={handleFieldChange}
                      placeholder="Optional"
                      className="w-full rounded-md border border-[#9CA3AF] bg-[#FFFFFF] px-3 py-2 text-sm text-[#111827] placeholder-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#012169]"
                    />
                  </div>
                </div>

                <div>
                  <input
                    id="fpb-id-upload"
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={handleOptionalIdUpload}
                    className="hidden"
                  />
                  <label
                    htmlFor="fpb-id-upload"
                    className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-[#9CA3AF] bg-[#F9FAFB] px-4 py-3 cursor-pointer hover:border-[#012169] hover:bg-[#F3F4F6] transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <UploadCloud className="w-4 h-4 text-[#4B5563] shrink-0" />
                      <span className="text-xs text-[#374151]">
                        {isOcrLoading
                          ? 'Reading document details...'
                          : formData.governmentIdBase64
                            ? 'ID Document Attached'
                            : 'Attach Passport / Driver License (Optional)'}
                      </span>
                    </div>
                    {formData.governmentIdBase64 && (
                      <FileCheck2 className="w-4 h-4 text-[#15803D] shrink-0" />
                    )}
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-6 py-2.5 rounded-full bg-[#FFFFFF] border border-[#9CA3AF] text-sm font-semibold text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="px-9 py-2.5 rounded-full bg-[#012169] hover:bg-[#00184d] text-[#FFFFFF] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Next</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: CO-APPLICANT (OPTIONAL) */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h1 className="font-serif text-3xl font-light tracking-tight text-[#111827]">
                  Add a co-applicant?
                </h1>
                <p className="text-sm text-[#4B5563] mt-1">
                  You can open this account individually or include a joint co-applicant with equal access.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setFormData((p) => ({ ...p, addCoApplicant: false }))}
                  className={`p-5 rounded-xl border text-left transition-colors cursor-pointer ${
                    !formData.addCoApplicant
                      ? 'border-[#012169] bg-[#F3F4F6]'
                      : 'border-[#D1D5DB] bg-[#FFFFFF] hover:bg-[#F9FAFB]'
                  }`}
                >
                  <p className="text-sm font-bold text-[#111827]">Just me (Individual)</p>
                  <p className="text-xs text-[#4B5563] mt-1">
                    Single-owner account under your legal name.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setFormData((p) => ({ ...p, addCoApplicant: true }))}
                  className={`p-5 rounded-xl border text-left transition-colors cursor-pointer ${
                    formData.addCoApplicant
                      ? 'border-[#012169] bg-[#F3F4F6]'
                      : 'border-[#D1D5DB] bg-[#FFFFFF] hover:bg-[#F9FAFB]'
                  }`}
                >
                  <p className="text-sm font-bold text-[#111827]">Add a co-applicant (Joint)</p>
                  <p className="text-xs text-[#4B5563] mt-1">
                    Include a spouse, partner, or family co-owner.
                  </p>
                </button>
              </div>

              {formData.addCoApplicant && (
                <div className="pt-5 border-t border-[#E5E7EB] grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                      Co-applicant full legal name *
                    </label>
                    <input
                      type="text"
                      name="coApplicantName"
                      value={formData.coApplicantName}
                      onChange={handleFieldChange}
                      placeholder="Full legal name"
                      className="w-full rounded-md border border-[#9CA3AF] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#012169]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                      Email address
                    </label>
                    <input
                      type="email"
                      name="coApplicantEmail"
                      value={formData.coApplicantEmail}
                      onChange={handleFieldChange}
                      placeholder="coapplicant@example.com"
                      className="w-full rounded-md border border-[#9CA3AF] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#012169]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                      Relationship
                    </label>
                    <select
                      name="coApplicantRelation"
                      value={formData.coApplicantRelation}
                      onChange={handleFieldChange}
                      className="w-full rounded-md border border-[#9CA3AF] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#012169]"
                    >
                      <option value="Spouse / Partner">Spouse / Partner</option>
                      <option value="Family Member">Family Member</option>
                      <option value="Business Partner">Business Partner</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-4 border-t border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="px-6 py-2.5 rounded-full bg-[#FFFFFF] border border-[#9CA3AF] text-sm font-semibold text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="px-9 py-2.5 rounded-full bg-[#012169] hover:bg-[#00184d] text-[#FFFFFF] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Next</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: FINISH UP */}
          {step === 5 && (
            <div className="space-y-6">
              <div>
                <h1 className="font-serif text-3xl font-light tracking-tight text-[#111827]">
                  Finish up &amp; secure your account
                </h1>
                <p className="text-sm text-[#4B5563] mt-1">
                  Create your login credentials and review your application summary before submitting.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                    Account password *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={formData.password}
                      onChange={handleFieldChange}
                      placeholder="Min 8 chars, letter + number/symbol"
                      className="w-full rounded-md border border-[#9CA3AF] bg-[#FFFFFF] px-3.5 py-2.5 pr-10 text-sm text-[#111827] placeholder-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#012169] focus:border-[#012169]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                    Confirm password *
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleFieldChange}
                    placeholder="Re-enter password"
                    className="w-full rounded-md border border-[#9CA3AF] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#012169] focus:border-[#012169]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                <span className={passwordChecks.lengthOk ? 'text-[#15803D] font-semibold' : 'text-[#6B7280]'}>
                  {passwordChecks.lengthOk ? '✓' : '•'} 8+ characters
                </span>
                <span className={passwordChecks.hasLetter ? 'text-[#15803D] font-semibold' : 'text-[#6B7280]'}>
                  {passwordChecks.hasLetter ? '✓' : '•'} Includes a letter
                </span>
                <span className={passwordChecks.hasDigitOrSymbol ? 'text-[#15803D] font-semibold' : 'text-[#6B7280]'}>
                  {passwordChecks.hasDigitOrSymbol ? '✓' : '•'} Includes a number or symbol
                </span>
                <span className={passwordChecks.matches ? 'text-[#15803D] font-semibold' : 'text-[#6B7280]'}>
                  {passwordChecks.matches ? '✓' : '•'} Passwords match
                </span>
              </div>

              <div className="max-w-xs">
                <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                  4-digit security PIN *
                </label>
                <input
                  type="password"
                  name="pin"
                  inputMode="numeric"
                  maxLength={4}
                  value={formData.pin}
                  onChange={handleFieldChange}
                  placeholder="••••"
                  className="w-full rounded-md border border-[#9CA3AF] bg-[#FFFFFF] px-3.5 py-2.5 text-center text-lg font-mono tracking-[0.6em] text-[#111827] placeholder-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#012169]"
                />
              </div>

              {/* Complete Application Summary */}
              <div className="p-5 rounded-xl bg-[#F3F4F6] border border-[#E5E7EB] space-y-3 text-xs sm:text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#111827] flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#012169]" />
                    Application summary
                  </span>
                  <span className="font-mono text-xs text-[#374151] tabular-nums">
                    ZIP {formData.addressZip} · {regionalRates.region}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#D1D5DB]">
                  <div>
                    <span className="text-[#4B5563] text-xs block">Primary Account</span>
                    <span className="font-semibold text-[#111827]">{formData.selectedPlanName}</span>
                  </div>
                  <div>
                    <span className="text-[#4B5563] text-xs block">Applicant</span>
                    <span className="font-semibold text-[#111827]">
                      {formData.firstName} {formData.middleName} {formData.lastName} {formData.suffix}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#4B5563] text-xs block">Promotional Offer</span>
                    <span className="font-medium text-[#15803D]">
                      {offerApplied ? 'Up to $500 New Checking Offer' : 'None'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#4B5563] text-xs block">Bundled Savings</span>
                    <span className="font-medium text-[#111827]">
                      {bundleSavings ? `Advantage Savings (${regionalRates.savingsApy})` : 'Not added'}
                    </span>
                  </div>
                  {formData.addCoApplicant && formData.coApplicantName && (
                    <div className="sm:col-span-2">
                      <span className="text-[#4B5563] text-xs block">Co-applicant</span>
                      <span className="font-medium text-[#111827]">
                        {formData.coApplicantName} ({formData.coApplicantRelation})
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <label className="flex items-start gap-3 cursor-pointer py-2 transition-colors">
                <input
                  type="checkbox"
                  checked={formData.consentAccepted}
                  onChange={(e) => {
                    setError(null);
                    setFormData((prev) => ({
                      ...prev,
                      consentAccepted: e.target.checked,
                    }));
                  }}
                  className="mt-0.5 w-4 h-4 rounded accent-[#012169]"
                />
                <span className="text-xs text-[#374151] leading-relaxed">
                  I agree to the First Pacific Bank Account Agreement, E-SIGN electronic disclosures, and authorize verification of my identity under Federal banking regulations.
                </span>
              </label>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="px-6 py-2.5 rounded-full bg-[#FFFFFF] border border-[#9CA3AF] text-sm font-semibold text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-8 py-3 rounded-full bg-[#012169] hover:bg-[#00184d] disabled:opacity-50 text-[#FFFFFF] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{isSubmitting ? 'Submitting...' : 'Submit application'}</span>
                </button>
              </div>
            </div>
          )}
        </form>
      </div>

      {/* Institutional Footer */}
      <footer className="w-full bg-[#012169] text-[#E5E7EB] py-5 px-5 text-center text-xs">
        First Pacific Bank, N.A. Member FDIC · Equal Housing Lender · © {new Date().getFullYear()}
      </footer>
    </div>
  );
};

export default AccountCreationFlow;
