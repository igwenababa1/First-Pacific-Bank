import React, { useEffect, useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileCheck2,
  Landmark,
  Lock,
  Mail,
  ShieldAlert,
  ShieldCheck,
  UploadCloud,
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
import { CitizenshipSelector } from './CitizenshipSelector';
import {
  getGlobalBankingCountry,
  GlobalBankingCountry,
} from '../services/globalBankingKycData';
import { PremiumReservedBankLogo } from './Icons';

interface AccountCreationFlowProps {
  onBackToLogin: () => void;
  onCreateAccountSuccess: (profile: UserProfile, accounts: Account[]) => void;
  onVerificationRequired: (email: string) => void;
  initialAccountType?: 'standard' | 'wealth' | 'business';
}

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
}) => {
  const defaultType: AccountCategory =
    initialAccountType === 'wealth'
      ? 'Wealth'
      : initialAccountType === 'business'
        ? 'Business'
        : 'Checking';

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOcrLoading, setIsOcrLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showSuccessView, setShowSuccessView] = useState(false);
  const [createdProfile, setCreatedProfile] = useState<UserProfile | null>(null);
  const [createdAccounts, setCreatedAccounts] = useState<Account[]>([]);

  const [formData, setFormData] = useState({
    accountType: defaultType as AccountCategory,
    businessName: '',
    ein: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dob: '',
    citizenship: 'United States',
    citizenshipCountryCode: 'US',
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
    password: '',
    confirmPassword: '',
    pin: '',
    consentAccepted: false,
  });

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

  const validateStep = (targetStep: 1 | 2 | 3): boolean => {
    if (targetStep === 1) {
      if (!formData.firstName.trim() || !formData.lastName.trim()) {
        setError('Please enter your first and last legal name.');
        return false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
        setError('Please enter a valid email address.');
        return false;
      }
      if (formData.dob && getAge(formData.dob) < 18) {
        setError('Applicants must be at least 18 years old.');
        return false;
      }
      const digits = formData.phone.replace(/\D/g, '');
      if (formData.phone.trim() && (digits.length < 7 || digits.length > 15)) {
        setError('Please enter a valid phone number (7–15 digits).');
        return false;
      }
      if (formData.accountType === 'Business' && !formData.businessName.trim()) {
        setError('Please enter your registered business or entity name.');
        return false;
      }
      return true;
    }

    if (targetStep === 2) {
      if (!formData.addressStreet.trim() || !formData.addressCity.trim()) {
        setError('Please provide your residential street address and city.');
        return false;
      }
      return true;
    }

    if (targetStep === 3) {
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
          'Please confirm the disclosure and verification hold notice to continue.'
        );
        return false;
      }
      return true;
    }
    return true;
  };

  const handleNextStep = () => {
    if (!validateStep(step)) return;
    setError(null);
    setStep((prev) => (prev < 3 ? ((prev + 1) as 1 | 2 | 3) : prev));
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    doc.text(`ABA Routing Number: ${primaryAcct?.routingNumber || '122000218'}`, 20, 146);
    doc.text(`SWIFT / BIC Code: ${primaryAcct?.swiftBic || 'FPBUS33'}`, 20, 154);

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
        : 'https://firstpaba.com';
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
    if (!validateStep(3)) return;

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
      }).catch(() => null);

      if (serverReg && !serverReg.success) {
        throw new Error(
          serverReg.message || 'Unable to register this account.'
        );
      }

      const pendingReason =
        serverReg?.user?.restrictionReason ||
        'Mandatory Customer Service & Compliance Verification Required Prior to Ledger Activation. Outbound transfers, wires, cards, and withdrawals remain restricted until authorized by First Pacific Bank Customer Service.';

      const pendingDisabledFeatures =
        serverReg?.user?.disabledFeatures &&
        serverReg.user.disabledFeatures.length > 0
          ? serverReg.user.disabledFeatures
          : [
              'transfers',
              'withdrawals',
              'wire',
              'cards',
              'loans',
              'crypto',
              'open_account',
            ];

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
        kycStatus: 'pending',
        accountStatus: 'pending_verification',
        isRestricted: true,
        restrictionReason: pendingReason,
        disabledFeatures: pendingDisabledFeatures,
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

      if (serverReg?.accounts && serverReg.accounts.length > 0) {
        await Promise.all(
          serverReg.accounts.map((acc) =>
            db.saveUserAccount(cleanEmail, acc).catch(() => {})
          )
        );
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
    const displayRouting = primaryAccount?.routingNumber || '122000218';
    const displaySwift = primaryAccount?.swiftBic || 'FPBUS33';
    const bankId = createdProfile.bankIdNumber || 'FPB-PENDING';

    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-6 py-6 sm:px-8 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  Pending Customer Service Verification
                </span>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight mt-0.5">
                  Application Received — First Pacific Bank
                </h1>
              </div>
            </div>
            <PremiumReservedBankLogo className="w-8 h-8 text-slate-900 dark:text-white shrink-0" />
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div className="rounded-xl border border-amber-200 dark:border-amber-500/25 bg-amber-50/70 dark:bg-amber-950/25 p-4 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                <p className="font-semibold text-slate-900 dark:text-white">
                  Temporary Verification Restriction Active
                </p>
                <p className="mt-1">
                  Your official First Pacific Bank coordinates are reserved below.
                  Outbound transfers, wires, card issuance, and withdrawals
                  remain restricted until Customer Service verifies and activates
                  your registration.
                </p>
              </div>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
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
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {item.label}
                      </p>
                      <p className="text-sm font-mono font-semibold text-slate-900 dark:text-white tabular-nums truncate mt-0.5">
                        {item.value}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.label, item.value)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
                      title={`Copy ${item.label}`}
                    >
                      {copiedField === item.label ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 p-4 flex items-start gap-3">
              <Mail className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                <span className="font-semibold text-slate-900 dark:text-white block">
                  Official Verification Notice Sent
                </span>
                Your reserved banking dossier and verification timeline have been
                sent to{' '}
                <span className="font-mono font-medium text-slate-900 dark:text-white">
                  {createdProfile.email}
                </span>
                . You will receive an approval confirmation email once your
                account is unrestricted.
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={handleDownloadDossier}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-white text-sm font-semibold transition-colors"
              >
                <Download className="w-4 h-4" />
                Download Official Dossier
              </button>
              <button
                type="button"
                onClick={() =>
                  onCreateAccountSuccess(createdProfile, createdAccounts)
                }
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold transition-colors"
              >
                <span>Open Client Portal</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="text-center">
              <button
                type="button"
                onClick={onBackToLogin}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
              >
                Return to Sign In
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 sm:px-8 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center">
              <PremiumReservedBankLogo className="w-5 h-5 text-slate-900 dark:text-white" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight">
                Open a First Pacific Bank Account
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Step {step} of 3 &middot;{' '}
                {step === 1
                  ? 'Account & Identity'
                  : step === 2
                    ? 'Address & Verification'
                    : 'Security & Authorization'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={
              step === 1
                ? onBackToLogin
                : () => {
                    setError(null);
                    setStep((prev) => (prev - 1) as 1 | 2 | 3);
                  }
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {step === 1 ? 'Sign In' : 'Back'}
          </button>
        </div>

        {/* Minimalist 3-segment step bar */}
        <div className="grid grid-cols-3 gap-1 px-6 sm:px-8 pt-4">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`h-1 rounded-full transition-colors ${
                idx <= step
                  ? 'bg-slate-900 dark:bg-sky-400'
                  : 'bg-slate-200 dark:bg-slate-800'
              }`}
            />
          ))}
        </div>

        <form onSubmit={handleSubmitApplication} className="p-6 sm:p-8 space-y-6">
          {error && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/30 px-4 py-3 text-xs sm:text-sm font-medium text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                  Account Type
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                          }))
                        }
                        className={`text-left p-4 rounded-xl border transition-all ${
                          selected
                            ? 'border-slate-900 dark:border-sky-400 bg-slate-50 dark:bg-slate-800/80 ring-1 ring-slate-900 dark:ring-sky-400'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white">
                            {opt.title}
                          </span>
                          <span className="text-[11px] font-mono font-medium text-slate-600 dark:text-sky-300 tabular-nums">
                            {opt.rate}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          {opt.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {formData.accountType === 'Business' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Registered Business Name *
                    </label>
                    <input
                      type="text"
                      name="businessName"
                      value={formData.businessName}
                      onChange={handleFieldChange}
                      placeholder="e.g., Pacific Holdings LLC"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-sky-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      EIN / Tax Registration (Optional)
                    </label>
                    <input
                      type="text"
                      name="ein"
                      value={formData.ein}
                      onChange={handleFieldChange}
                      placeholder="XX-XXXXXXX"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-sky-400"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    First Name *
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleFieldChange}
                    placeholder="Legal given name"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleFieldChange}
                    placeholder="Legal surname"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-sky-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleFieldChange}
                    placeholder="name@example.com"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleFieldChange}
                    placeholder="+1 415 555 0192"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-sky-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    name="dob"
                    value={formData.dob}
                    onChange={handleFieldChange}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Country of Citizenship
                  </label>
                  <CitizenshipSelector
                    selectedCountryCodeOrName={
                      formData.citizenshipCountryCode || formData.citizenship
                    }
                    onSelect={handleCitizenshipSelect}
                    id="fpb-citizenship-select"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleNextStep}
                className="w-full py-3 rounded-xl bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
              >
                <span>Continue to Address & Verification</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Residential Street Address *
                </label>
                <SmartyAddressInput
                  name="addressStreet"
                  value={formData.addressStreet}
                  onChange={handleFieldChange}
                  placeholder="Street address"
                  onAddressSelect={(details: AddressDetails) => {
                    setFormData((prev) => ({
                      ...prev,
                      addressStreet: details.street,
                      addressCity: details.city,
                      addressState: details.state,
                      addressZip: details.zip,
                    }));
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    City *
                  </label>
                  <input
                    type="text"
                    name="addressCity"
                    value={formData.addressCity}
                    onChange={handleFieldChange}
                    placeholder="City"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    State / Province
                  </label>
                  <input
                    type="text"
                    name="addressState"
                    value={formData.addressState}
                    onChange={handleFieldChange}
                    placeholder="CA / Region"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Postal / ZIP Code
                  </label>
                  <input
                    type="text"
                    name="addressZip"
                    value={formData.addressZip}
                    onChange={handleFieldChange}
                    placeholder="94111"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-sky-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Employment Status
                  </label>
                  <select
                    name="employmentStatus"
                    value={formData.employmentStatus}
                    onChange={handleFieldChange}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-sky-400"
                  >
                    <option value="Employed">Employed</option>
                    <option value="Self-Employed">Self-Employed</option>
                    <option value="Executive / Director">
                      Executive / Director
                    </option>
                    <option value="Retired">Retired</option>
                    <option value="Student">Student</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Primary Source of Funds
                  </label>
                  <select
                    name="sourceOfWealth"
                    value={formData.sourceOfWealth}
                    onChange={handleFieldChange}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-sky-400"
                  >
                    {SOURCES_OF_WEALTH.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Optional KYC pre-submission to accelerate Customer Service verification */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 p-4 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Landmark className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      Identity Verification Details (Optional — Accelerates Review)
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {activeCountry.code}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Government ID Type
                    </label>
                    <select
                      name="governmentIdType"
                      value={formData.governmentIdType}
                      onChange={handleFieldChange}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-white"
                    >
                      {activeCountry.acceptedGovernmentIds.map((doc) => (
                        <option key={doc.id} value={doc.name}>
                          {doc.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      ID / {activeCountry.taxIdentifier?.label || 'Tax ID'} Number
                    </label>
                    <input
                      type="text"
                      name="governmentIdNumber"
                      value={formData.governmentIdNumber}
                      onChange={handleFieldChange}
                      placeholder="Optional — may provide during review"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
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
                    className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 cursor-pointer hover:border-slate-400 dark:hover:border-slate-600 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <UploadCloud className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                      <span className="text-xs text-slate-700 dark:text-slate-300">
                        {isOcrLoading
                          ? 'Reading document details...'
                          : formData.governmentIdBase64
                            ? 'ID Document Attached'
                            : 'Attach Passport / Driver License (Optional)'}
                      </span>
                    </div>
                    {formData.governmentIdBase64 && (
                      <FileCheck2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                  </label>
                </div>
              </div>

              <button
                type="button"
                onClick={handleNextStep}
                className="w-full py-3 rounded-xl bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
              >
                <span>Continue to Security Setup</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Account Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={formData.password}
                      onChange={handleFieldChange}
                      placeholder="Min 8 chars, letter + number/symbol"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 pr-10 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-sky-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Confirm Password *
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleFieldChange}
                    placeholder="Re-enter password"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-sky-400"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px]">
                <span
                  className={
                    passwordChecks.lengthOk
                      ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                      : 'text-slate-500 dark:text-slate-400'
                  }
                >
                  {passwordChecks.lengthOk ? '✓' : '•'} 8+ characters
                </span>
                <span
                  className={
                    passwordChecks.hasLetter
                      ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                      : 'text-slate-500 dark:text-slate-400'
                  }
                >
                  {passwordChecks.hasLetter ? '✓' : '•'} Includes a letter
                </span>
                <span
                  className={
                    passwordChecks.hasDigitOrSymbol
                      ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                      : 'text-slate-500 dark:text-slate-400'
                  }
                >
                  {passwordChecks.hasDigitOrSymbol ? '✓' : '•'} Includes a number or symbol
                </span>
                <span
                  className={
                    passwordChecks.matches
                      ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                      : 'text-slate-500 dark:text-slate-400'
                  }
                >
                  {passwordChecks.matches ? '✓' : '•'} Passwords match
                </span>
              </div>

              <div className="max-w-xs">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  4-Digit Security PIN *
                </label>
                <input
                  type="password"
                  name="pin"
                  inputMode="numeric"
                  maxLength={4}
                  value={formData.pin}
                  onChange={handleFieldChange}
                  placeholder="••••"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-center text-lg font-mono tracking-[0.6em] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-sky-400"
                />
              </div>

              {/* Application Summary + Official Pending Restriction Disclosure */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    Application Summary
                  </span>
                  <span className="font-mono text-slate-600 dark:text-sky-300">
                    {formData.accountType}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <div>
                    <span className="text-slate-400 block">Applicant</span>
                    <span className="font-medium text-slate-900 dark:text-white">
                      {formData.firstName} {formData.lastName}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Email</span>
                    <span className="font-medium text-slate-900 dark:text-white break-all">
                      {formData.email}
                    </span>
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                  <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    Upon registration, your First Pacific Bank account is
                    provisioned in{' '}
                    <strong className="text-slate-900 dark:text-white">
                      Pending Verification
                    </strong>{' '}
                    mode with outbound transfers restricted until Customer
                    Service review is complete. Official banking coordinates
                    will be sent immediately to your email.
                  </span>
                </div>
              </div>

              <label className="flex items-start gap-3 cursor-pointer p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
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
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-slate-900 dark:text-sky-400 focus:ring-slate-900"
                />
                <span className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  I agree to the First Pacific Bank Account Agreement, E-SIGN
                  electronic disclosures, and understand my account will open
                  under temporary Customer Service verification restrictions
                  until approved.
                </span>
              </label>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 rounded-xl bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 disabled:opacity-50 text-white dark:text-slate-900 text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {isSubmitting
                    ? 'Submitting Application...'
                    : 'Submit Official Application'}
                </span>
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default AccountCreationFlow;
