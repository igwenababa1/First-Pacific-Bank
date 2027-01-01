import React, { useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  FileCheck2,
  Home,
  KeyRound,
  Link as LinkIcon,
  Loader2,
  Mail,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  User,
  Wand2,
  AlertCircle,
} from 'lucide-react';
import { SmartyAddressInput, AddressDetails } from './SmartyAddressInput';
import { lookupPostalCode, isLikelyCompletePostalCode } from '../utils/addressLookup';
import { CitizenshipSelector } from './CitizenshipSelector';
import { GlobalBankingCountry, getGlobalBankingCountry } from '../services/globalBankingKycData';

export type OnboardingAccountTier = 'checking' | 'savings' | 'wealth' | 'business';

export interface FastTrackOnboardingFormState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  sex: string;
  citizenship: string;
  ssn: string;
  profilePictureUrl: string;
  governmentIdType: string;
  governmentIdNumber: string;
  governmentIdExpiry: string;
  idDocumentUrl: string;
  // Home / Residential Address
  addressStreet: string;
  addressUnit: string;
  addressCity: string;
  addressState: string;
  addressZip: string;
  addressCountry: string;
  // Office / Work Address & Employment
  sameAsHomeAddress: boolean;
  employmentStatus: string;
  companyName: string;
  position: string;
  workPhone: string;
  sourceOfWealth: string;
  officeAddressStreet: string;
  officeAddressUnit: string;
  officeAddressCity: string;
  officeAddressState: string;
  officeAddressZip: string;
  officeAddressCountry: string;
  // Account & Security
  accountType: OnboardingAccountTier;
  businessName: string;
  ein: string;
  initialBalance: string;
  password: string;
  pin: string;
}

export const INITIAL_ONBOARDING_FORM_STATE: FastTrackOnboardingFormState = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  dateOfBirth: '',
  sex: 'Prefer Not to Say',
  citizenship: 'United States',
  ssn: '',
  profilePictureUrl: '',
  governmentIdType: 'Passport',
  governmentIdNumber: '',
  governmentIdExpiry: '',
  idDocumentUrl: '',
  addressStreet: '',
  addressUnit: '',
  addressCity: '',
  addressState: '',
  addressZip: '',
  addressCountry: 'United States',
  sameAsHomeAddress: false,
  employmentStatus: 'Employed Full-Time',
  companyName: '',
  position: '',
  workPhone: '',
  sourceOfWealth: 'Employment Income',
  officeAddressStreet: '',
  officeAddressUnit: '',
  officeAddressCity: '',
  officeAddressState: '',
  officeAddressZip: '',
  officeAddressCountry: 'United States',
  accountType: 'checking',
  businessName: '',
  ein: '',
  initialBalance: '0',
  password: '',
  pin: '',
};

export type OnboardStage =
  | 'idle'
  | 'verifying_id'
  | 'provisioning_ledger'
  | 'allocating_liquidity'
  | 'compiling_credentials'
  | 'dispatching_notifications'
  | 'complete';

interface FastTrackOnboardingPanelProps {
  form: FastTrackOnboardingFormState;
  setForm: React.Dispatch<React.SetStateAction<FastTrackOnboardingFormState>>;
  existingEmails: string[];
  isProcessing: boolean;
  onboardStage: OnboardStage;
  onboardProgress: number;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
  onPreviewEmail: () => void;
}

const EMAIL_DOMAINS = ['gmail.com', 'outlook.com', 'icloud.com', 'yahoo.com', 'firstpacificbank.com', 'lawrenceconsultantsorg.org'];

const JOB_TITLE_SUGGESTIONS = [
  'Chief Executive Officer',
  'Managing Director',
  'Private Office Director',
  'Chief Financial Officer',
  'Senior Software Engineer',
  'Investment Portfolio Manager',
  'Corporate Legal Counsel',
  'Principal Consultant',
  'Physician / Medical Director',
  'Founder & Managing Partner',
  'Treasury Operations Director',
  'Real Estate Asset Manager',
];

const US_STATE_SUGGESTIONS = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY', 'DC',
];

const COUNTRY_SUGGESTIONS = [
  'United States',
  'United Kingdom',
  'Canada',
  'Switzerland',
  'Singapore',
  'Germany',
  'France',
  'United Arab Emirates',
  'Australia',
  'Japan',
];

const MAJOR_CITY_SUGGESTIONS = [
  'New York',
  'San Francisco',
  'Los Angeles',
  'Chicago',
  'Miami',
  'Austin',
  'Seattle',
  'Boston',
  'Aspen',
  'Beverly Hills',
  'Houston',
  'Atlanta',
  'Washington',
  'London',
  'Zurich',
  'Singapore',
  'Toronto',
];

function isValidImageUrl(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed) return true; // optional unless explicitly entered
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return true;
  if (trimmed.startsWith('/')) return true;
  try {
    const u = new URL(trimmed);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function formatPhoneInput(raw: string, countryName: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('+') && !trimmed.startsWith('+1')) {
    return '+' + trimmed.slice(1).replace(/[^\d\s()-]/g, '').slice(0, 18);
  }
  const digits = trimmed.replace(/\D/g, '');
  const isNorthAmerica =
    !countryName ||
    countryName.toLowerCase().includes('united states') ||
    countryName.toLowerCase().includes('canada');
  if (isNorthAmerica) {
    const clean10 = digits.startsWith('1') && digits.length > 10 ? digits.slice(1, 11) : digits.slice(0, 10);
    if (!clean10) return '';
    if (clean10.length <= 3) return `+1 (${clean10}`;
    if (clean10.length <= 6) return `+1 (${clean10.slice(0, 3)}) ${clean10.slice(3)}`;
    return `+1 (${clean10.slice(0, 3)}) ${clean10.slice(3, 6)}-${clean10.slice(6, 10)}`;
  }
  return digits ? `+${digits.slice(0, 15)}` : '';
}

function formatSsnOrTin(raw: string, countryName: string): string {
  const isUS = !countryName || countryName.toLowerCase().includes('united states');
  if (isUS) {
    const digits = raw.replace(/\D/g, '').slice(0, 9);
    if (digits.length <= 3) return digits;
    if (digits.length <= 5) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
    return `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5, 9)}`;
  }
  return raw.replace(/[^A-Za-z0-9-]/g, '').toUpperCase().slice(0, 20);
}

function formatEinInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 9);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}-${digits.slice(2)}`;
}

function calculateAge(dob: string): number | null {
  if (!dob) return null;
  const parsed = new Date(dob);
  if (Number.isNaN(parsed.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - parsed.getFullYear();
  const m = today.getMonth() - parsed.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < parsed.getDate())) {
    age--;
  }
  return age;
}

async function compressImageFile(file: File, maxDimension = 320, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable for image compression.'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function buildGeneratedAvatarDataUrl(firstName: string, lastName: string): string {
  const initials = `${(firstName || 'A')[0] || 'A'}${(lastName || 'P')[0] || 'P'}`.toUpperCase();
  const palettes = [
    ['#0f172a', '#10b981'],
    ['#1e1b4b', '#6366f1'],
    ['#0c4a6e', '#06b6d4'],
    ['#3b0764', '#ec4899'],
    ['#14532d', '#22c55e'],
  ];
  const idx = (initials.charCodeAt(0) + initials.charCodeAt(1)) % palettes.length;
  const [bg1, bg2] = palettes[idx];

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, bg1);
  grad.addColorStop(1, bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 96px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initials, 128, 134);
  return canvas.toDataURL('image/jpeg', 0.88);
}

export const FastTrackOnboardingPanel: React.FC<FastTrackOnboardingPanelProps> = ({
  form,
  setForm,
  existingEmails,
  isProcessing,
  onboardStage,
  onboardProgress,
  onSubmit,
  onCancel,
  onPreviewEmail,
}) => {
  const avatarFileInputRef = useRef<HTMLInputElement>(null);
  const idFileInputRef = useRef<HTMLInputElement>(null);

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [showSubmitValidation, setShowSubmitValidation] = useState(false);
  const [showPassword, setShowPassword] = useState(true);
  const [avatarUploadError, setAvatarUploadError] = useState<string | null>(null);
  const [idUploadError, setIdUploadError] = useState<string | null>(null);
  const [showAvatarUrlBox, setShowAvatarUrlBox] = useState(false);
  const [showIdUrlBox, setShowIdUrlBox] = useState(false);

  const normalizedExistingEmails = useMemo(
    () => new Set(existingEmails.map((e) => e.toLowerCase().trim())),
    [existingEmails],
  );

  const markTouched = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const updateField = <K extends keyof FastTrackOnboardingFormState>(
    field: K,
    value: FastTrackOnboardingFormState[K],
  ) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (
        prev.sameAsHomeAddress &&
        (field === 'addressStreet' ||
          field === 'addressUnit' ||
          field === 'addressCity' ||
          field === 'addressState' ||
          field === 'addressZip' ||
          field === 'addressCountry')
      ) {
        next.officeAddressStreet = field === 'addressStreet' ? String(value) : next.addressStreet;
        next.officeAddressUnit = field === 'addressUnit' ? String(value) : next.addressUnit;
        next.officeAddressCity = field === 'addressCity' ? String(value) : next.addressCity;
        next.officeAddressState = field === 'addressState' ? String(value) : next.addressState;
        next.officeAddressZip = field === 'addressZip' ? String(value) : next.addressZip;
        next.officeAddressCountry = field === 'addressCountry' ? String(value) : next.addressCountry;
      }
      return next;
    });
  };

  const handleToggleSameAsHome = (checked: boolean) => {
    setForm((prev) => ({
      ...prev,
      sameAsHomeAddress: checked,
      ...(checked
        ? {
            officeAddressStreet: prev.addressStreet,
            officeAddressUnit: prev.addressUnit,
            officeAddressCity: prev.addressCity,
            officeAddressState: prev.addressState,
            officeAddressZip: prev.addressZip,
            officeAddressCountry: prev.addressCountry,
          }
        : {}),
    }));
  };

  const [homeZipVerifiedError, setHomeZipVerifiedError] = useState<string | null>(null);
  const [homeZipVerifying, setHomeZipVerifying] = useState(false);

  const resolveZipIntoAddress = async (target: 'home' | 'office', rawZip: string, countryName?: string): Promise<boolean> => {
    const countryRef = countryName || (target === 'home' ? form.addressCountry : form.officeAddressCountry) || 'United States';
    if (!isLikelyCompletePostalCode(rawZip, countryRef)) {
      if (target === 'home') {
        setHomeZipVerifiedError('Please enter a real, complete ZIP or postal code.');
      }
      return false;
    }
    if (target === 'home') {
      setHomeZipVerifying(true);
      setHomeZipVerifiedError(null);
    }
    try {
      const resolved = await lookupPostalCode(rawZip, countryRef);
      if (!resolved || !resolved.city) {
        if (target === 'home') {
          setHomeZipVerifiedError('ZIP/postal code could not be verified. Enter a real postal code for your home address.');
        }
        return false;
      }
      setForm((prev) => {
        if (target === 'home') {
          const updated = {
            ...prev,
            addressCity: resolved.city || prev.addressCity,
            addressState: resolved.stateCode || resolved.state || prev.addressState,
            addressCountry: resolved.countryName || prev.addressCountry,
          };
          if (prev.sameAsHomeAddress) {
            updated.officeAddressCity = updated.addressCity;
            updated.officeAddressState = updated.addressState;
            updated.officeAddressCountry = updated.addressCountry;
          }
          return updated;
        }
        return {
          ...prev,
          officeAddressCity: resolved.city || prev.officeAddressCity,
          officeAddressState: resolved.stateCode || resolved.state || prev.officeAddressState,
          officeAddressCountry: resolved.countryName || prev.officeAddressCountry,
        };
      });
      if (target === 'home') {
        setHomeZipVerifiedError(null);
        markTouched('addressCity');
        markTouched('addressState');
        markTouched('addressCountry');
      }
      return true;
    } finally {
      if (target === 'home') setHomeZipVerifying(false);
    }
  };

  // Email domain autocomplete suggestions
  const emailDomainSuggestions = useMemo(() => {
    const val = form.email.trim();
    if (!val) return [];
    const atIndex = val.indexOf('@');
    if (atIndex === -1) {
      if (val.length >= 2 && /^[A-Za-z0-9._+-]+$/.test(val)) {
        return EMAIL_DOMAINS.slice(0, 4).map((d) => `${val}@${d}`);
      }
      return [];
    }
    const local = val.slice(0, atIndex);
    const typedDomain = val.slice(atIndex + 1).toLowerCase();
    if (!local) return [];
    return EMAIL_DOMAINS.filter((d) => d.startsWith(typedDomain) && d !== typedDomain)
      .slice(0, 4)
      .map((d) => `${local}@${d}`);
  }, [form.email]);

  // Comprehensive per-field validation
  const validationErrors = useMemo(() => {
    const errs: Record<string, string> = {};

    if (!form.firstName.trim()) {
      errs.firstName = 'First name is required.';
    } else if (!/^[A-Za-z\s'-]{2,50}$/.test(form.firstName.trim())) {
      errs.firstName = 'Use 2–50 alphabetic characters.';
    }

    if (!form.lastName.trim()) {
      errs.lastName = 'Last name is required.';
    } else if (!/^[A-Za-z\s'-]{2,50}$/.test(form.lastName.trim())) {
      errs.lastName = 'Use 2–50 alphabetic characters.';
    }

    const emailTrim = form.email.trim().toLowerCase();
    if (!emailTrim) {
      errs.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailTrim)) {
      errs.email = 'Enter a valid email (e.g., name@domain.com).';
    } else if (normalizedExistingEmails.has(emailTrim)) {
      errs.email = 'An account with this email already exists.';
    }

    const phoneDigits = form.phone.replace(/\D/g, '');
    if (form.phone.trim() && (phoneDigits.length < 7 || phoneDigits.length > 15)) {
      errs.phone = 'Enter a valid phone number (7–15 digits).';
    }

    if (form.dateOfBirth) {
      const age = calculateAge(form.dateOfBirth);
      if (age === null || age < 18 || age > 120) {
        errs.dateOfBirth = 'Account holder must be at least 18 years old.';
      }
    }

    if (!form.ssn.trim()) {
      errs.ssn = 'SSN / Tax ID is required.';
    } else if (form.ssn.replace(/[^A-Za-z0-9]/g, '').length < 4) {
      errs.ssn = 'Enter at least 4 characters (or 9 digits for US SSN).';
    }

    if (form.profilePictureUrl.trim() && !isValidImageUrl(form.profilePictureUrl)) {
      errs.profilePictureUrl = 'Enter a valid http(s) URL or upload an image file.';
    }

    if (form.idDocumentUrl.trim() && !isValidImageUrl(form.idDocumentUrl)) {
      errs.idDocumentUrl = 'Enter a valid http(s) URL or upload a document image.';
    }

    if (form.governmentIdExpiry) {
      const exp = new Date(form.governmentIdExpiry);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (Number.isNaN(exp.getTime()) || exp < today) {
        errs.governmentIdExpiry = 'ID document cannot be expired.';
      }
    }

    if (!form.addressStreet.trim()) {
      errs.addressStreet = 'Home street address is required.';
    }
    if (!form.addressCity.trim()) {
      errs.addressCity = 'Home city is required.';
    }
    if (!form.addressState.trim()) {
      errs.addressState = 'State / region is required.';
    }
    if (!form.addressZip.trim()) {
      errs.addressZip = 'Postal / ZIP code is required.';
    } else if (!/^[A-Za-z0-9\s-]{3,12}$/.test(form.addressZip.trim())) {
      errs.addressZip = 'Invalid postal code format.';
    }
    if (!form.addressCountry.trim()) {
      errs.addressCountry = 'Home country is required.';
    }

    if (form.workPhone.trim()) {
      const wpDigits = form.workPhone.replace(/\D/g, '');
      if (wpDigits.length < 7 || wpDigits.length > 15) {
        errs.workPhone = 'Enter a valid office phone (7–15 digits).';
      }
    }

    if (form.officeAddressZip.trim() && !/^[A-Za-z0-9\s-]{3,12}$/.test(form.officeAddressZip.trim())) {
      errs.officeAddressZip = 'Invalid office postal code.';
    }

    if (form.accountType === 'business' && !form.businessName.trim()) {
      errs.businessName = 'Registered business name is required for Business accounts.';
    }
    if (form.accountType === 'business' && form.ein.trim() && form.ein.replace(/\D/g, '').length !== 9) {
      errs.ein = 'US EIN must be 9 digits (XX-XXXXXXX).';
    }

    const balNum = Number(form.initialBalance);
    if (form.initialBalance.trim() === '' || Number.isNaN(balNum) || !Number.isFinite(balNum) || balNum < 0) {
      errs.initialBalance = 'Initial balance must be a valid non-negative USD amount.';
    }

    if (!form.password) {
      errs.password = 'Password is required.';
    } else if (
      form.password.length < 8 ||
      !/[A-Za-z]/.test(form.password) ||
      !/[0-9!@#$%^&*(),.?":{}|<>]/.test(form.password)
    ) {
      errs.password = 'Min 8 characters with letters plus a number or symbol.';
    }

    if (!/^\d{4}$/.test(form.pin)) {
      errs.pin = 'Security PIN must be exactly 4 digits.';
    }

    return errs;
  }, [form, normalizedExistingEmails]);

  const errorKeys = Object.keys(validationErrors);
  const isFormValid = errorKeys.length === 0;

  // Completion readiness meter
  const readinessStats = useMemo(() => {
    const checkpoints = [
      !validationErrors.firstName && !!form.firstName.trim(),
      !validationErrors.lastName && !!form.lastName.trim(),
      !validationErrors.email && !!form.email.trim(),
      !validationErrors.ssn && !!form.ssn.trim(),
      !validationErrors.addressStreet && !!form.addressStreet.trim(),
      !validationErrors.addressCity && !!form.addressCity.trim(),
      !validationErrors.addressState && !!form.addressState.trim(),
      !validationErrors.addressZip && !!form.addressZip.trim(),
      !validationErrors.password && !!form.password,
      !validationErrors.pin && !!form.pin,
      !!form.profilePictureUrl.trim(),
      !!form.officeAddressStreet.trim() || !!form.companyName.trim(),
    ];
    const completed = checkpoints.filter(Boolean).length;
    return {
      completed,
      total: checkpoints.length,
      percent: Math.round((completed / checkpoints.length) * 100),
    };
  }, [form, validationErrors]);

  const passwordChecks = useMemo(
    () => ({
      len: form.password.length >= 8,
      letter: /[A-Za-z]/.test(form.password),
      numSym: /[0-9!@#$%^&*(),.?":{}|<>]/.test(form.password),
      upper: /[A-Z]/.test(form.password),
    }),
    [form.password],
  );

  const shouldShowError = (field: string) => (touched[field] || showSubmitValidation) && !!validationErrors[field];
  const isFieldVerified = (field: string, value: string) =>
    !!value.trim() && !validationErrors[field];

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setAvatarUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setAvatarUploadError('Please upload a PNG, JPG, or WebP image file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setAvatarUploadError('Image exceeds 10 MB limit.');
      return;
    }
    try {
      const compressed = await compressImageFile(file, 320, 0.82);
      updateField('profilePictureUrl', compressed);
      markTouched('profilePictureUrl');
    } catch (err: any) {
      setAvatarUploadError(err?.message || 'Failed to process profile picture.');
    } finally {
      e.target.value = '';
    }
  };

  const handleIdFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setIdUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setIdUploadError('Please upload a PNG, JPG, or WebP image of the ID document.');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setIdUploadError('ID scan exceeds 12 MB limit.');
      return;
    }
    try {
      const compressed = await compressImageFile(file, 960, 0.78);
      updateField('idDocumentUrl', compressed);
      markTouched('idDocumentUrl');
    } catch (err: any) {
      setIdUploadError(err?.message || 'Failed to process ID document.');
    } finally {
      e.target.value = '';
    }
  };

  const handleGeneratePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%';
    let pass = 'Fp#';
    for (let i = 0; i < 9; i++) {
      pass += chars[Math.floor(Math.random() * chars.length)];
    }
    pass += '7A!';
    updateField('password', pass);
    markTouched('password');
  };

  const handleGeneratePin = () => {
    const pin = String(Math.floor(1000 + Math.random() * 9000));
    updateField('pin', pin);
    markTouched('pin');
  };

  const handleAutoFillDemo = () => {
    const rand = Math.floor(100 + Math.random() * 899);
    const first = 'Claire';
    const last = 'Vance';
    const generatedAvatar = buildGeneratedAvatarDataUrl(first, last);
    setForm({
      firstName: first,
      lastName: last,
      email: `claire.vance.${rand}@gmail.com`,
      phone: '+1 (415) 890-4412',
      dateOfBirth: '1989-05-14',
      sex: 'Female',
      citizenship: 'United States',
      ssn: `482-71-${1000 + rand}`,
      profilePictureUrl: generatedAvatar,
      governmentIdType: 'Passport',
      governmentIdNumber: `US5928${rand}`,
      governmentIdExpiry: '2030-11-30',
      idDocumentUrl: '',
      addressStreet: '450 Sutter Street',
      addressUnit: 'Apt 14B',
      addressCity: 'San Francisco',
      addressState: 'CA',
      addressZip: '94108',
      addressCountry: 'United States',
      sameAsHomeAddress: false,
      employmentStatus: 'Executive / Director',
      companyName: 'Pacific Meridian Capital LLC',
      position: 'Managing Director',
      workPhone: '+1 (415) 702-9910',
      sourceOfWealth: 'Employment Income',
      officeAddressStreet: '555 California Street',
      officeAddressUnit: 'Suite 4200',
      officeAddressCity: 'San Francisco',
      officeAddressState: 'CA',
      officeAddressZip: '94104',
      officeAddressCountry: 'United States',
      accountType: 'checking',
      businessName: '',
      ein: '',
      initialBalance: '25000',
      password: `ApexBank#${rand}Z!`,
      pin: String(Math.floor(1000 + Math.random() * 9000)),
    });
    setShowSubmitValidation(false);
    setAvatarUploadError(null);
    setIdUploadError(null);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowSubmitValidation(true);
    if (!isFormValid) {
      return;
    }
    const zipOk = await resolveZipIntoAddress('home', form.addressZip, form.addressCountry);
    if (!zipOk) {
      markTouched('addressZip');
      return;
    }
    onSubmit(e);
  };

  const age = calculateAge(form.dateOfBirth);

  return (
    <form onSubmit={handleFormSubmit} noValidate className="space-y-6">
      {/* Top Progress & Utility Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              Profile & KYC Completion Readiness
            </span>
            <span className="text-xs font-mono font-bold text-slate-900 dark:text-white">
              {readinessStats.completed}/{readinessStats.total} ({readinessStats.percent}%)
            </span>
          </div>
          <div className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                readinessStats.percent === 100
                  ? 'bg-emerald-500'
                  : readinessStats.percent >= 65
                  ? 'bg-sky-500'
                  : 'bg-amber-500'
              }`}
              style={{ width: `${readinessStats.percent}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={handleAutoFillDemo}
            className="px-3.5 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Auto-Fill Demo Profile
          </button>
          <button
            type="button"
            onClick={() => {
              setForm(INITIAL_ONBOARDING_FORM_STATE);
              setTouched({});
              setShowSubmitValidation(false);
              setAvatarUploadError(null);
              setIdUploadError(null);
            }}
            className="px-3.5 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Live Provisioning Progress Banner */}
      {isProcessing && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-500" />
              {onboardStage === 'verifying_id' && 'Stage 1/5: Verifying Identity, Photo & KYC Registry...'}
              {onboardStage === 'provisioning_ledger' && 'Stage 2/5: Provisioning Core Vault Ledgers & Backend JWT Auth...'}
              {onboardStage === 'allocating_liquidity' && 'Stage 3/5: Initializing Liquidity Allocation & Opening Ledger...'}
              {onboardStage === 'compiling_credentials' && 'Stage 4/5: Compiling Certified Welcome Kit PDF...'}
              {onboardStage === 'dispatching_notifications' && 'Stage 5/5: Dispatching Onboarding Notification & Email...'}
              {onboardStage === 'complete' && 'Finalizing Real-Time Ledger Synchronization...'}
              {onboardStage === 'idle' && 'Connecting Core Banking Clearance...'}
            </span>
            <span className="text-xs font-mono font-black text-slate-900 dark:text-white">
              {onboardProgress}%
            </span>
          </div>
          <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className="bg-emerald-500 h-full transition-all duration-300 ease-out"
              style={{ width: `${onboardProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Validation Summary Banner (when submit attempted with errors) */}
      {showSubmitValidation && !isFormValid && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs space-y-1.5">
          <div className="font-bold uppercase tracking-wider flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            Please fix {errorKeys.length} validation issue{errorKeys.length > 1 ? 's' : ''} before provisioning:
          </div>
          <ul className="list-disc pl-6 space-y-0.5 font-medium">
            {errorKeys.slice(0, 6).map((k) => (
              <li key={k}>{validationErrors[k]}</li>
            ))}
          </ul>
        </div>
      )}

      {/* SECTION 1: PROFILE PICTURE & GOVERNMENT ID MEDIA */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Passport Photo Card */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                <Camera className="w-4 h-4 text-emerald-500" />
                Client Profile Picture (Passport Photo)
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Upload an image file, paste a photo URL, or auto-generate an avatar.
              </p>
            </div>
            {form.profilePictureUrl && (
              <button
                type="button"
                onClick={() => updateField('profilePictureUrl', '')}
                className="text-xs text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="relative w-24 h-24 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center shrink-0 shadow-inner">
              {form.profilePictureUrl && isValidImageUrl(form.profilePictureUrl) ? (
                <img
                  src={form.profilePictureUrl}
                  alt="Client profile preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-9 h-9 text-slate-400" />
              )}
              {form.profilePictureUrl && isValidImageUrl(form.profilePictureUrl) && (
                <span className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow">
                  <Check className="w-3 h-3" />
                </span>
              )}
            </div>

            <div className="flex-1 w-full space-y-2.5">
              <input
                ref={avatarFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleAvatarFileChange}
                className="hidden"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => avatarFileInputRef.current?.click()}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload Photo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const dataUrl = buildGeneratedAvatarDataUrl(form.firstName, form.lastName);
                    if (dataUrl) {
                      updateField('profilePictureUrl', dataUrl);
                      markTouched('profilePictureUrl');
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  Generate Monogram
                </button>
                <button
                  type="button"
                  onClick={() => setShowAvatarUrlBox((prev) => !prev)}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <LinkIcon className="w-3.5 h-3.5" />
                  {showAvatarUrlBox ? 'Hide URL' : 'Paste URL'}
                </button>
              </div>

              {showAvatarUrlBox && (
                <input
                  type="url"
                  value={form.profilePictureUrl.startsWith('data:') ? '' : form.profilePictureUrl}
                  onChange={(e) => updateField('profilePictureUrl', e.target.value)}
                  onBlur={() => markTouched('profilePictureUrl')}
                  placeholder="https://example.com/client-photo.jpg"
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              )}
              {(avatarUploadError || shouldShowError('profilePictureUrl')) && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                  {avatarUploadError || validationErrors.profilePictureUrl}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Government ID Verification Card */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-sky-500" />
                Government ID Document & Verification
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Upload passport / driver&apos;s license scan or record ID details.
              </p>
            </div>
            {form.idDocumentUrl && (
              <button
                type="button"
                onClick={() => updateField('idDocumentUrl', '')}
                className="text-xs text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                ID Type
              </label>
              <select
                value={form.governmentIdType}
                onChange={(e) => updateField('governmentIdType', e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              >
                <option value="Passport">Passport</option>
                <option value="Driver's License">Driver&apos;s License</option>
                <option value="National ID Card">National ID Card</option>
                <option value="State ID">State ID</option>
                <option value="Permanent Resident Card">Permanent Resident Card</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Document Number
              </label>
              <input
                type="text"
                value={form.governmentIdNumber}
                onChange={(e) => updateField('governmentIdNumber', e.target.value.toUpperCase())}
                placeholder="ID / Passport #"
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Expiry Date
              </label>
              <input
                type="date"
                value={form.governmentIdExpiry}
                onChange={(e) => updateField('governmentIdExpiry', e.target.value)}
                onBlur={() => markTouched('governmentIdExpiry')}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
              {shouldShowError('governmentIdExpiry') && (
                <p className="text-[10px] text-rose-600 dark:text-rose-400 mt-1">
                  {validationErrors.governmentIdExpiry}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <input
              ref={idFileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleIdFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => idFileInputRef.current?.click()}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-sky-500/15 hover:bg-sky-500/25 text-sky-700 dark:text-sky-300 border border-sky-500/25 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload ID Scan
            </button>
            <button
              type="button"
              onClick={() => setShowIdUrlBox((prev) => !prev)}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LinkIcon className="w-3.5 h-3.5" />
              {showIdUrlBox ? 'Hide URL' : 'Paste ID URL'}
            </button>
            {form.idDocumentUrl && isValidImageUrl(form.idDocumentUrl) && (
              <div className="flex items-center gap-2 ml-auto">
                <img
                  src={form.idDocumentUrl}
                  alt="ID document preview"
                  className="w-12 h-8 object-cover rounded-lg border border-slate-300 dark:border-slate-700"
                />
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Attached
                </span>
              </div>
            )}
          </div>

          {showIdUrlBox && (
            <input
              type="url"
              value={form.idDocumentUrl.startsWith('data:') ? '' : form.idDocumentUrl}
              onChange={(e) => updateField('idDocumentUrl', e.target.value)}
              onBlur={() => markTouched('idDocumentUrl')}
              placeholder="https://example.com/passport-scan.jpg"
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          )}
          {(idUploadError || shouldShowError('idDocumentUrl')) && (
            <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
              {idUploadError || validationErrors.idDocumentUrl}
            </p>
          )}
        </div>
      </div>

      {/* SECTION 2: CORE PERSONAL IDENTITY */}
      <div className="p-5 md:p-6 rounded-2xl bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
            <User className="w-4 h-4 text-emerald-500" />
            1. Core Identity & Regulatory Details
          </h4>
          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
            Fields marked * are required
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* First Name */}
          <div>
            <label className="flex items-center justify-between text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              <span>First Name *</span>
              {isFieldVerified('firstName', form.firstName) && (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              )}
            </label>
            <input
              type="text"
              required
              autoComplete="given-name"
              value={form.firstName}
              onChange={(e) => updateField('firstName', e.target.value)}
              onBlur={() => markTouched('firstName')}
              className={`w-full bg-slate-50 dark:bg-slate-900 border rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all ${
                shouldShowError('firstName')
                  ? 'border-rose-500 focus:ring-rose-500/30'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-500/30'
              }`}
              placeholder="e.g., Claire"
            />
            {shouldShowError('firstName') && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 pl-1">
                {validationErrors.firstName}
              </p>
            )}
          </div>

          {/* Last Name */}
          <div>
            <label className="flex items-center justify-between text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              <span>Last Name (Surname) *</span>
              {isFieldVerified('lastName', form.lastName) && (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              )}
            </label>
            <input
              type="text"
              required
              autoComplete="family-name"
              value={form.lastName}
              onChange={(e) => updateField('lastName', e.target.value)}
              onBlur={() => markTouched('lastName')}
              className={`w-full bg-slate-50 dark:bg-slate-900 border rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all ${
                shouldShowError('lastName')
                  ? 'border-rose-500 focus:ring-rose-500/30'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-500/30'
              }`}
              placeholder="e.g., Vance"
            />
            {shouldShowError('lastName') && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 pl-1">
                {validationErrors.lastName}
              </p>
            )}
          </div>

          {/* Email with domain autocomplete pills & duplicate check */}
          <div>
            <label className="flex items-center justify-between text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              <span>Email Address *</span>
              {isFieldVerified('email', form.email) && (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              )}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
              <input
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value.trim())}
                onBlur={() => markTouched('email')}
                className={`w-full bg-slate-50 dark:bg-slate-900 border rounded-xl pl-10 pr-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all ${
                  shouldShowError('email') || (form.email && validationErrors.email === 'An account with this email already exists.')
                    ? 'border-rose-500 focus:ring-rose-500/30'
                    : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-500/30'
                }`}
                placeholder="client@domain.com"
              />
            </div>
            {emailDomainSuggestions.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {emailDomainSuggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      updateField('email', suggestion);
                      markTouched('email');
                    }}
                    className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-slate-100 dark:bg-slate-800 hover:bg-emerald-500/15 text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-300 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
            {(shouldShowError('email') || (form.email && validationErrors.email === 'An account with this email already exists.')) && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 pl-1">
                {validationErrors.email}
              </p>
            )}
          </div>

          {/* Phone */}
          <div>
            <label className="flex items-center justify-between text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              <span>Mobile Phone</span>
              {isFieldVerified('phone', form.phone) && (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              )}
            </label>
            <input
              type="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={(e) => updateField('phone', formatPhoneInput(e.target.value, form.citizenship))}
              onBlur={() => markTouched('phone')}
              className={`w-full bg-slate-50 dark:bg-slate-900 border rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 font-mono ${
                shouldShowError('phone')
                  ? 'border-rose-500 focus:ring-rose-500/30'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-500/30'
              }`}
              placeholder="+1 (555) 234-5678"
            />
            {shouldShowError('phone') && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 pl-1">
                {validationErrors.phone}
              </p>
            )}
          </div>

          {/* Date of Birth */}
          <div>
            <label className="flex items-center justify-between text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              <span>Date of Birth {age !== null && age >= 0 ? `(${age} yrs)` : ''}</span>
              {isFieldVerified('dateOfBirth', form.dateOfBirth) && (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              )}
            </label>
            <input
              type="date"
              autoComplete="bday"
              value={form.dateOfBirth}
              onChange={(e) => updateField('dateOfBirth', e.target.value)}
              onBlur={() => markTouched('dateOfBirth')}
              className={`w-full bg-slate-50 dark:bg-slate-900 border rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                shouldShowError('dateOfBirth')
                  ? 'border-rose-500 focus:ring-rose-500/30'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-500/30'
              }`}
            />
            {shouldShowError('dateOfBirth') && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 pl-1">
                {validationErrors.dateOfBirth}
              </p>
            )}
          </div>

          {/* Sex / Gender */}
          <div>
            <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              Gender / Sex
            </label>
            <select
              value={form.sex}
              onChange={(e) => updateField('sex', e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Non-Binary">Non-Binary</option>
              <option value="Prefer Not to Say">Prefer Not to Say</option>
            </select>
          </div>

          {/* Citizenship Selector */}
          <div>
            <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              Citizenship / Nationality
            </label>
            <CitizenshipSelector
              value={form.citizenship}
              onSelect={(country: GlobalBankingCountry) => {
                updateField('citizenship', country.name);
                if (!form.addressCountry) {
                  updateField('addressCountry', country.name);
                }
              }}
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white px-4 py-2.5 rounded-xl focus:ring-2 focus:ring-emerald-500/30 outline-none transition-all flex items-center justify-between text-left text-sm cursor-pointer"
            />
          </div>

          {/* SSN / Tax ID */}
          <div>
            <label className="flex items-center justify-between text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              <span>{getGlobalBankingCountry(form.citizenship).code === 'US' ? 'SSN / ITIN *' : 'Tax ID / National ID *'}</span>
              {isFieldVerified('ssn', form.ssn) && (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              )}
            </label>
            <input
              type="text"
              required
              value={form.ssn}
              onChange={(e) => updateField('ssn', formatSsnOrTin(e.target.value, form.citizenship))}
              onBlur={() => markTouched('ssn')}
              className={`w-full bg-slate-50 dark:bg-slate-900 border rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 font-mono tracking-wider ${
                shouldShowError('ssn')
                  ? 'border-rose-500 focus:ring-rose-500/30'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-500/30'
              }`}
              placeholder={getGlobalBankingCountry(form.citizenship).code === 'US' ? 'XXX-XX-XXXX' : 'National Tax ID'}
            />
            {shouldShowError('ssn') && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 pl-1">
                {validationErrors.ssn}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 3: HOME / RESIDENTIAL ADDRESS */}
      <div className="p-5 md:p-6 rounded-2xl bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
            <Home className="w-4 h-4 text-emerald-500" />
            2. Home / Residential Address *
          </h4>
          <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5" /> Address Autocomplete Active
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          <div className="md:col-span-4">
            <SmartyAddressInput
              value={form.addressStreet}
              countryIso3={form.addressCountry || 'United States'}
              onChange={(e) => updateField('addressStreet', e.target.value)}
              onBlur={() => markTouched('addressStreet')}
              label="Street Address *"
              name="homeStreetAddress"
              autoComplete="street-address"
              placeholder="Type street address for autocomplete (e.g., 450 Sutter St)"
              valid={isFieldVerified('addressStreet', form.addressStreet)}
              error={shouldShowError('addressStreet') ? validationErrors.addressStreet : undefined}
              onAddressSelect={(details: AddressDetails) => {
                setForm((prev) => {
                  const updated = {
                    ...prev,
                    addressStreet: details.street,
                    addressCity: details.city || prev.addressCity,
                    addressState: details.state || prev.addressState,
                    addressZip: details.zip || prev.addressZip,
                    addressCountry:
                      details.countryIso3 === 'USA'
                        ? 'United States'
                        : details.countryIso3 || prev.addressCountry || 'United States',
                  };
                  if (prev.sameAsHomeAddress) {
                    updated.officeAddressStreet = updated.addressStreet;
                    updated.officeAddressCity = updated.addressCity;
                    updated.officeAddressState = updated.addressState;
                    updated.officeAddressZip = updated.addressZip;
                    updated.officeAddressCountry = updated.addressCountry;
                  }
                  return updated;
                });
                markTouched('addressStreet');
                markTouched('addressCity');
                markTouched('addressState');
                markTouched('addressZip');
              }}
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              Apt / Unit / Suite
            </label>
            <input
              type="text"
              autoComplete="address-line2"
              value={form.addressUnit}
              onChange={(e) => updateField('addressUnit', e.target.value)}
              placeholder="Apt 14B (Optional)"
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          <div className="md:col-span-2">
            <label className="flex items-center justify-between text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              <span>City *</span>
              {isFieldVerified('addressCity', form.addressCity) && (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              )}
            </label>
            <input
              type="text"
              required
              list="fpb-city-suggestions"
              autoComplete="address-level2"
              value={form.addressCity}
              onChange={(e) => updateField('addressCity', e.target.value)}
              onBlur={() => markTouched('addressCity')}
              placeholder="San Francisco"
              className={`w-full bg-slate-50 dark:bg-slate-900 border rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                shouldShowError('addressCity')
                  ? 'border-rose-500 focus:ring-rose-500/30'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-500/30'
              }`}
            />
            {shouldShowError('addressCity') && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 pl-1">
                {validationErrors.addressCity}
              </p>
            )}
          </div>

          <div className="md:col-span-1">
            <label className="flex items-center justify-between text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              <span>State *</span>
              {isFieldVerified('addressState', form.addressState) && (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              )}
            </label>
            <input
              type="text"
              required
              list="fpb-state-suggestions"
              autoComplete="address-level1"
              value={form.addressState}
              onChange={(e) => updateField('addressState', e.target.value)}
              onBlur={() => markTouched('addressState')}
              placeholder="CA"
              className={`w-full bg-slate-50 dark:bg-slate-900 border rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                shouldShowError('addressState')
                  ? 'border-rose-500 focus:ring-rose-500/30'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-500/30'
              }`}
            />
            {shouldShowError('addressState') && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 pl-1">
                {validationErrors.addressState}
              </p>
            )}
          </div>

          <div className="md:col-span-1">
            <label className="flex items-center justify-between text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              <span>ZIP / Postal *</span>
              {isFieldVerified('addressZip', form.addressZip) && (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              )}
            </label>
            <input
              type="text"
              required
              autoComplete="postal-code"
              value={form.addressZip}
              onChange={(e) => {
                const nextZip = e.target.value.toUpperCase();
                updateField('addressZip', nextZip);
                if (isLikelyCompletePostalCode(nextZip, form.addressCountry || 'United States')) {
                  void resolveZipIntoAddress('home', nextZip, form.addressCountry);
                }
              }}
              onBlur={() => {
                markTouched('addressZip');
                void resolveZipIntoAddress('home', form.addressZip, form.addressCountry);
              }}
              placeholder="94108"
              className={`w-full bg-slate-50 dark:bg-slate-900 border rounded-xl px-4 py-3 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                shouldShowError('addressZip')
                  ? 'border-rose-500 focus:ring-rose-500/30'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-500/30'
              }`}
            />
            {homeZipVerifying && (
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 pl-1">
                Verifying real ZIP code...
              </p>
            )}
            {!homeZipVerifying && (shouldShowError('addressZip') || homeZipVerifiedError) && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 pl-1">
                {validationErrors.addressZip || homeZipVerifiedError}
              </p>
            )}
          </div>

          <div className="md:col-span-2">
            <label className="flex items-center justify-between text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              <span>Country *</span>
              {isFieldVerified('addressCountry', form.addressCountry) && (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              )}
            </label>
            <input
              type="text"
              required
              list="fpb-country-suggestions"
              autoComplete="country-name"
              value={form.addressCountry}
              onChange={(e) => updateField('addressCountry', e.target.value)}
              onBlur={() => markTouched('addressCountry')}
              placeholder="United States"
              className={`w-full bg-slate-50 dark:bg-slate-900 border rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                shouldShowError('addressCountry')
                  ? 'border-rose-500 focus:ring-rose-500/30'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-500/30'
              }`}
            />
            {shouldShowError('addressCountry') && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 pl-1">
                {validationErrors.addressCountry}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 4: OFFICE / WORK ADDRESS & EMPLOYMENT */}
      <div className="p-5 md:p-6 rounded-2xl bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-4 h-4 text-sky-500" />
            3. Office / Work Address & Occupation
          </h4>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
            <input
              type="checkbox"
              checked={form.sameAsHomeAddress}
              onChange={(e) => handleToggleSameAsHome(e.target.checked)}
              className="rounded border-slate-300 text-emerald-500 focus:ring-emerald-500"
            />
            Office Address Same as Home
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              Employment Status
            </label>
            <select
              value={form.employmentStatus}
              onChange={(e) => updateField('employmentStatus', e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              <option value="Employed Full-Time">Employed Full-Time</option>
              <option value="Executive / Director">Executive / Director</option>
              <option value="Self-Employed / Founder">Self-Employed / Founder</option>
              <option value="Independent Consultant">Independent Consultant</option>
              <option value="Private Investor">Private Investor</option>
              <option value="Retired">Retired</option>
              <option value="Student">Student</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              Company / Organization
            </label>
            <input
              type="text"
              autoComplete="organization"
              value={form.companyName}
              onChange={(e) => updateField('companyName', e.target.value)}
              placeholder="e.g., Pacific Meridian Capital"
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              Job Title / Position
            </label>
            <div className="relative">
              <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
              <input
                type="text"
                list="fpb-job-title-suggestions"
                autoComplete="organization-title"
                value={form.position}
                onChange={(e) => updateField('position', e.target.value)}
                placeholder="Managing Director"
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              Work / Office Phone
            </label>
            <input
              type="tel"
              value={form.workPhone}
              onChange={(e) => updateField('workPhone', formatPhoneInput(e.target.value, form.officeAddressCountry || form.citizenship))}
              onBlur={() => markTouched('workPhone')}
              placeholder="+1 (415) 702-9910"
              className={`w-full bg-slate-50 dark:bg-slate-900 border rounded-xl px-4 py-3 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                shouldShowError('workPhone')
                  ? 'border-rose-500 focus:ring-rose-500/30'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-500/30'
              }`}
            />
            {shouldShowError('workPhone') && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 pl-1">
                {validationErrors.workPhone}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          <div className="md:col-span-4">
            <SmartyAddressInput
              value={form.officeAddressStreet}
              countryIso3={form.officeAddressCountry || form.addressCountry || 'United States'}
              disabled={form.sameAsHomeAddress}
              onChange={(e) => updateField('officeAddressStreet', e.target.value)}
              label="Office Street Address"
              name="officeStreetAddress"
              placeholder="Type office street for autocomplete (e.g., 555 California St)"
              valid={!!form.officeAddressStreet.trim()}
              onAddressSelect={(details: AddressDetails) => {
                setForm((prev) => ({
                  ...prev,
                  officeAddressStreet: details.street,
                  officeAddressCity: details.city || prev.officeAddressCity,
                  officeAddressState: details.state || prev.officeAddressState,
                  officeAddressZip: details.zip || prev.officeAddressZip,
                  officeAddressCountry:
                    details.countryIso3 === 'USA'
                      ? 'United States'
                      : details.countryIso3 || prev.officeAddressCountry || 'United States',
                }));
              }}
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              Office Suite / Floor
            </label>
            <input
              type="text"
              disabled={form.sameAsHomeAddress}
              value={form.officeAddressUnit}
              onChange={(e) => updateField('officeAddressUnit', e.target.value)}
              placeholder="Suite 4200"
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 disabled:opacity-60"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              Office City
            </label>
            <input
              type="text"
              list="fpb-city-suggestions"
              disabled={form.sameAsHomeAddress}
              value={form.officeAddressCity}
              onChange={(e) => updateField('officeAddressCity', e.target.value)}
              placeholder="San Francisco"
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 disabled:opacity-60"
            />
          </div>

          <div className="md:col-span-1">
            <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              Office State
            </label>
            <input
              type="text"
              list="fpb-state-suggestions"
              disabled={form.sameAsHomeAddress}
              value={form.officeAddressState}
              onChange={(e) => updateField('officeAddressState', e.target.value)}
              placeholder="CA"
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 disabled:opacity-60"
            />
          </div>

          <div className="md:col-span-1">
            <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              Office ZIP
            </label>
            <input
              type="text"
              disabled={form.sameAsHomeAddress}
              value={form.officeAddressZip}
              onChange={(e) => {
                const nextZip = e.target.value.toUpperCase();
                updateField('officeAddressZip', nextZip);
                if (isLikelyCompletePostalCode(nextZip, form.officeAddressCountry || form.addressCountry || 'United States')) {
                  void resolveZipIntoAddress('office', nextZip, form.officeAddressCountry || form.addressCountry);
                }
              }}
              onBlur={() => {
                markTouched('officeAddressZip');
                void resolveZipIntoAddress('office', form.officeAddressZip, form.officeAddressCountry || form.addressCountry);
              }}
              placeholder="94104"
              className={`w-full bg-slate-50 dark:bg-slate-900 border rounded-xl px-4 py-3 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:opacity-60 ${
                shouldShowError('officeAddressZip')
                  ? 'border-rose-500 focus:ring-rose-500/30'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-500/30'
              }`}
            />
            {shouldShowError('officeAddressZip') && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 pl-1">
                {validationErrors.officeAddressZip}
              </p>
            )}
          </div>

          <div className="md:col-span-2">
            <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              Source of Funds / Wealth
            </label>
            <select
              value={form.sourceOfWealth}
              onChange={(e) => updateField('sourceOfWealth', e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              <option value="Employment Income">Employment Income</option>
              <option value="Business Ownership">Business Ownership</option>
              <option value="Investment Returns">Investment Returns</option>
              <option value="Real Estate">Real Estate</option>
              <option value="Inheritance / Trust">Inheritance / Trust</option>
              <option value="Consulting Revenue">Consulting Revenue</option>
            </select>
          </div>
        </div>
      </div>

      {/* SECTION 5: LEDGER TIER, OPENING LIQUIDITY & CREDENTIALS */}
      <div className="p-5 md:p-6 rounded-2xl bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-emerald-500" />
            4. Primary Ledger Tier, Liquidity & Credentials
          </h4>
        </div>

        {/* Account Tier Picker */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {(
            [
              { id: 'checking', label: 'Sovereign Checking', sub: 'Daily Operations' },
              { id: 'savings', label: 'High-Yield Savings', sub: '4.85% APY Reserve' },
              { id: 'wealth', label: 'Private Wealth', sub: '5.25% APY Concierge' },
              { id: 'business', label: 'Corporate Business', sub: 'Treasury Operating' },
            ] as const
          ).map((tier) => {
            const active = form.accountType === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => updateField('accountType', tier.id)}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-500/15 border-emerald-500 text-slate-900 dark:text-white shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider">{tier.label}</span>
                  {active && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                  {tier.sub}
                </span>
              </button>
            );
          })}
        </div>

        {/* Conditional Business Registration Details */}
        {form.accountType === 'business' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-amber-500/5 border border-amber-500/20">
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
                Legal Business / Entity Name *
              </label>
              <input
                type="text"
                required
                value={form.businessName}
                onChange={(e) => updateField('businessName', e.target.value)}
                onBlur={() => markTouched('businessName')}
                placeholder="Apex Global Holdings LLC"
                className={`w-full bg-white dark:bg-slate-900 border rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  shouldShowError('businessName')
                    ? 'border-rose-500 focus:ring-rose-500/30'
                    : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-500/30'
                }`}
              />
              {shouldShowError('businessName') && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 pl-1">
                  {validationErrors.businessName}
                </p>
              )}
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
                Federal EIN (Optional)
              </label>
              <input
                type="text"
                value={form.ein}
                onChange={(e) => updateField('ein', formatEinInput(e.target.value))}
                onBlur={() => markTouched('ein')}
                placeholder="XX-XXXXXXX"
                className={`w-full bg-white dark:bg-slate-900 border rounded-xl px-4 py-3 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  shouldShowError('ein')
                    ? 'border-rose-500 focus:ring-rose-500/30'
                    : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-500/30'
                }`}
              />
              {shouldShowError('ein') && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 pl-1">
                  {validationErrors.ein}
                </p>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Initial Opening Balance */}
          <div>
            <label className="flex items-center justify-between text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              <span>Opening Balance (USD) *</span>
              {isFieldVerified('initialBalance', form.initialBalance) && (
                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                  ${Number(form.initialBalance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              )}
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.initialBalance}
              onChange={(e) => updateField('initialBalance', e.target.value)}
              onBlur={() => markTouched('initialBalance')}
              className={`w-full bg-slate-50 dark:bg-slate-900 border rounded-xl px-4 py-3 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                shouldShowError('initialBalance')
                  ? 'border-rose-500 focus:ring-rose-500/30'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-500/30'
              }`}
              placeholder="5000.00"
            />
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {['0', '2500', '10000', '50000', '100000'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updateField('initialBalance', preset)}
                  className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-slate-100 dark:bg-slate-800 hover:bg-emerald-500/15 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  ${Number(preset).toLocaleString()}
                </button>
              ))}
            </div>
            {shouldShowError('initialBalance') && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 pl-1">
                {validationErrors.initialBalance}
              </p>
            )}
          </div>

          {/* Password with strength validation & generator */}
          <div>
            <label className="flex items-center justify-between text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              <span>Assigned Password *</span>
              <button
                type="button"
                onClick={handleGeneratePassword}
                className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <KeyRound className="w-3 h-3" /> Generate
              </button>
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => updateField('password', e.target.value)}
                onBlur={() => markTouched('password')}
                className={`w-full bg-slate-50 dark:bg-slate-900 border rounded-xl pl-4 pr-10 py-3 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  shouldShowError('password')
                    ? 'border-rose-500 focus:ring-rose-500/30'
                    : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-500/30'
                }`}
                placeholder="Min 8 chars + number/symbol"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-3.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="flex items-center gap-2 mt-1.5 text-[10px] flex-wrap">
              <span className={passwordChecks.len ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-400'}>
                {passwordChecks.len ? '✓' : '○'} 8+ chars
              </span>
              <span className={passwordChecks.letter ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-400'}>
                {passwordChecks.letter ? '✓' : '○'} Letter
              </span>
              <span className={passwordChecks.numSym ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-400'}>
                {passwordChecks.numSym ? '✓' : '○'} Number/Symbol
              </span>
            </div>
            {shouldShowError('password') && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 pl-1">
                {validationErrors.password}
              </p>
            )}
          </div>

          {/* 4-Digit Security PIN */}
          <div>
            <label className="flex items-center justify-between text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-widest mb-1.5 pl-1">
              <span>4-Digit Security PIN *</span>
              <button
                type="button"
                onClick={handleGeneratePin}
                className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" /> Random PIN
              </button>
            </label>
            <input
              type="text"
              inputMode="numeric"
              required
              maxLength={4}
              value={form.pin}
              onChange={(e) => updateField('pin', e.target.value.replace(/\D/g, '').slice(0, 4))}
              onBlur={() => markTouched('pin')}
              className={`w-full bg-slate-50 dark:bg-slate-900 border rounded-xl px-4 py-3 text-sm font-mono tracking-[0.35em] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                shouldShowError('pin')
                  ? 'border-rose-500 focus:ring-rose-500/30'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-500/30'
              }`}
              placeholder="0000"
            />
            {shouldShowError('pin') && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 pl-1">
                {validationErrors.pin}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Shared HTML5 Datalists for Native Instant Autocomplete */}
      <datalist id="fpb-job-title-suggestions">
        {JOB_TITLE_SUGGESTIONS.map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
      <datalist id="fpb-state-suggestions">
        {US_STATE_SUGGESTIONS.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      <datalist id="fpb-country-suggestions">
        {COUNTRY_SUGGESTIONS.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <datalist id="fpb-city-suggestions">
        {MAJOR_CITY_SUGGESTIONS.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>

      {/* Action Buttons Footer */}
      <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800 flex-wrap">
        <div className="text-xs text-slate-600 dark:text-slate-400">
          {isFormValid ? (
            <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              All required inputs verified & ready for instant ledger provisioning.
            </span>
          ) : (
            <span>Complete required fields (*) to enable instant core provisioning.</span>
          )}
        </div>

        <div className="flex justify-end gap-3 flex-wrap">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest text-slate-800 dark:text-white bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onPreviewEmail}
            className="px-5 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest text-white bg-indigo-600 hover:bg-indigo-500 transition-colors flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            Preview Welcome Email
          </button>
          <button
            type="submit"
            disabled={isProcessing}
            className="px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest text-slate-950 bg-emerald-500 hover:bg-emerald-400 transition-colors disabled:opacity-60 cursor-pointer shadow-md flex items-center gap-2"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Provisioning In Real-Time...
              </>
            ) : (
              'Provision Entity Instantly'
            )}
          </button>
        </div>
      </div>
    </form>
  );
};
