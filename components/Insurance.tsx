import React, { useState, useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import {
  ShieldCheck,
  Globe,
  Lock,
  Smartphone,
  FileText,
  PhoneCall,
  CheckCircle2,
  Clock,
  BellRing,
  Download,
  Printer,
  Calendar,
  Search,
  Upload,
  Send,
  ArrowRight,
  ChevronRight,
  AlertCircle,
  X,
  Eye,
  SlidersHorizontal,
} from 'lucide-react';
import { SHARED_INSURANCE_STORAGE_KEY, SHARED_CLAIMS_STORAGE_KEY } from './DashboardInsuranceWidget';
import { NotificationType } from '../types';
import { PremiumReservedBankLogo } from './Icons';

const SHARED_RENEWAL_STORAGE_KEY = 'fpb_insurance_renewals_v1';

// --- Domain Types ---

interface PolicyBenefitRow {
  benefit: string;
  limit: string;
  deductible: string;
  notes: string;
}

interface EnrichedPolicy {
  id: string;
  title: string;
  subtitle: string;
  category: 'Personal' | 'Business';
  certificateNumber: string;
  underwriterCode: string;
  coverageAmount: string;
  coverageNumeric: number;
  deductible: string;
  monthlyPremium: number;
  status: 'Active' | 'Eligible';
  image: string;
  features: string[];
  partner: string;
  schedule: PolicyBenefitRow[];
  exclusions: string[];
}

export type ClaimStage =
  | 'Submitted'
  | 'Document Review'
  | 'Adjuster Assessment'
  | 'Settlement Approved'
  | 'Disbursed';

const CLAIM_STAGES: ClaimStage[] = [
  'Submitted',
  'Document Review',
  'Adjuster Assessment',
  'Settlement Approved',
  'Disbursed',
];

interface ClaimDocumentItem {
  id: string;
  name: string;
  uploadedAt: string;
  verified: boolean;
}

interface ClaimTimelineEvent {
  stage: string;
  timestamp: string;
  note: string;
  completed: boolean;
}

interface InsuranceClaim {
  id: string;
  policyId: string;
  policyTitle: string;
  type: string;
  date: string;
  amountNum: number;
  status: ClaimStage;
  stageIndex: number;
  adjusterName: string;
  adjusterTitle: string;
  estimatedResolution: string;
  incidentDescription: string;
  documents: ClaimDocumentItem[];
  timeline: ClaimTimelineEvent[];
}

interface PolicyRenewalSetting {
  policyId: string;
  autoRenew: boolean;
  renewalDate: string; // YYYY-MM-DD
  reminderLeadDays: 7 | 14 | 30;
  channels: {
    inApp: boolean;
    email: boolean;
    sms: boolean;
  };
  lastReminderSentAt?: string;
}

const getFutureIsoDate = (daysAhead: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().split('T')[0];
};

const getDaysUntil = (isoDate: string): number => {
  const target = new Date(`${isoDate}T00:00:00`);
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.ceil((target.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24)));
};

const formatDisplayDate = (isoOrDisplay: string): string => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrDisplay)) {
    const parsed = new Date(`${isoOrDisplay}T00:00:00`);
    return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  return isoOrDisplay;
};

const formatUsd = (amount: number): string =>
  `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const getPolicyIcon = (id: string, className = 'w-5 h-5') => {
  if (id === 'pol_travel') return <Globe className={className} />;
  if (id === 'pol_cyber') return <Lock className={className} />;
  if (id === 'pol_device') return <Smartphone className={className} />;
  return <ShieldCheck className={className} />;
};

const INITIAL_POLICIES: EnrichedPolicy[] = [
  {
    id: 'pol_travel',
    title: 'Sovereign Travel Shield',
    subtitle: 'Global Medical & Evacuation',
    category: 'Personal',
    certificateNumber: 'FPB-TRV-884102',
    underwriterCode: 'AXA-NAIC-33022',
    coverageAmount: '$5,000,000',
    coverageNumeric: 5000000,
    deductible: '$0.00',
    monthlyPremium: 85.0,
    status: 'Active',
    image: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?q=80&w=2000&auto=format&fit=crop',
    features: ['Private Jet Evacuation', 'Trip Cancellation (Any Reason)', 'Lost Luggage Concierge'],
    partner: 'AXA Global',
    schedule: [
      { benefit: 'Emergency Medical & Hospitalization', limit: '$5,000,000', deductible: '$0.00', notes: 'Primary worldwide coverage' },
      { benefit: 'Medical Evacuation & Repatriation', limit: '$1,500,000', deductible: '$0.00', notes: 'Dedicated air ambulance dispatch' },
      { benefit: 'Trip Cancellation / Interruption', limit: '$100,000 / trip', deductible: '$0.00', notes: 'Covers 100% non-refundable fares' },
      { benefit: 'Baggage & Personal Valuables Delay', limit: '$15,000', deductible: '$0.00', notes: 'Instant $500 card credit at 4h delay' },
    ],
    exclusions: [
      'Elective non-emergency medical procedures initiated abroad without prior pre-authorization.',
      'Losses arising in sanctioned jurisdictions listed under OFAC comprehensive embargoes.',
      'Pre-existing commercial aviation crew exclusions while operating non-scheduled cargo craft.',
    ],
  },
  {
    id: 'pol_cyber',
    title: 'Cyber-Vault Assurance',
    subtitle: 'Wire Fraud & Identity Theft',
    category: 'Business',
    certificateNumber: 'FPB-CYB-419055',
    underwriterCode: 'CHB-NAIC-20281',
    coverageAmount: '$1,000,000',
    coverageNumeric: 1000000,
    deductible: '$500.00',
    monthlyPremium: 120.0,
    status: 'Active',
    image: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?q=80&w=2000&auto=format&fit=crop',
    features: ['Unauthorized Wire Reversal', 'Legal Defense Costs', 'Dark Web Monitoring'],
    partner: 'Chubb Cyber',
    schedule: [
      { benefit: 'Unauthorized Wire & ACH Fraud', limit: '$1,000,000', deductible: '$500.00', notes: 'Covers social-engineering & credential compromise' },
      { benefit: 'Identity Restoration & Legal Counsel', limit: '$250,000', deductible: '$0.00', notes: 'Dedicated forensic & legal team' },
      { benefit: 'Digital Wallet & Sim-Swap Liability', limit: '$350,000', deductible: '$250.00', notes: 'Applies to linked primary bank rails' },
      { benefit: 'Dark Web & Credential Telemetry', limit: 'Continuous', deductible: '$0.00', notes: '24/7 automated alert escalation' },
    ],
    exclusions: [
      'Voluntary transfers authorized after verified out-of-band biometric confirmation where no coercion occurred.',
      'Unreported unauthorized transactions notified more than 60 calendar days after statement issuance.',
    ],
  },
  {
    id: 'pol_device',
    title: 'Purchase Protection Elite',
    subtitle: 'Luxury Goods & Electronics',
    category: 'Personal',
    certificateNumber: 'FPB-PUR-772930',
    underwriterCode: 'ASR-NAIC-11904',
    coverageAmount: '$50,000 / claim',
    coverageNumeric: 50000,
    deductible: '$100.00',
    monthlyPremium: 45.0,
    status: 'Eligible',
    image: 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?q=80&w=2000&auto=format&fit=crop',
    features: ['120-Day Accident Protection', 'Extended Warranty (+2 Years)', 'Porch Piracy Cover'],
    partner: 'Asurion Black',
    schedule: [
      { benefit: 'Accidental Damage & Theft (120 Days)', limit: '$50,000 / claim', deductible: '$100.00', notes: 'Covers purchases settled via First Pacific cards' },
      { benefit: 'Extended Manufacturer Warranty', limit: '+24 Months', deductible: '$0.00', notes: 'Mirrors OEM terms up to $25,000/item' },
      { benefit: 'Transit & Porch Delivery Theft', limit: '$10,000 / year', deductible: '$50.00', notes: 'Requires carrier delivery confirmation' },
    ],
    exclusions: [
      'Consumables, motorized vehicles, watercraft, and real estate fixtures.',
      'Normal cosmetic wear that does not impair core hardware functionality.',
    ],
  },
];

const INITIAL_CLAIMS: InsuranceClaim[] = [
  {
    id: 'CLM-9948',
    policyId: 'pol_cyber',
    policyTitle: 'Cyber-Vault Assurance',
    type: 'Unauthorized ACH Recall',
    date: 'Nov 18, 2026',
    amountNum: 2450.0,
    status: 'Adjuster Assessment',
    stageIndex: 2,
    adjusterName: 'Sarah Jenkins',
    adjusterTitle: 'Senior Fraud Adjudicator',
    estimatedResolution: 'Within 24 Hours',
    incidentDescription:
      'Vendor invoice compromise flagged on outbound clearing rail; provisional recall hold initiated with receiving bank.',
    documents: [
      { id: 'doc_1', name: 'ACH_Trace_Statement_8842.pdf', uploadedAt: 'Nov 18, 2026', verified: true },
      { id: 'doc_2', name: 'Vendor_Email_Header_Audit.eml', uploadedAt: 'Nov 19, 2026', verified: true },
    ],
    timeline: [
      { stage: 'Submitted', timestamp: 'Nov 18, 2026 · 09:14 AM', note: 'Claim dossier opened via Sovereign Insurance Hub.', completed: true },
      { stage: 'Document Review', timestamp: 'Nov 18, 2026 · 11:02 AM', note: 'ACH trace and vendor correspondence verified.', completed: true },
      { stage: 'Adjuster Assessment', timestamp: 'Nov 19, 2026 · 02:30 PM', note: 'Assigned to Sarah Jenkins for Chubb Cyber provisional indemnity sign-off.', completed: true },
      { stage: 'Settlement Approved', timestamp: 'Pending', note: 'Final underwriting sign-off expected within 24 hours.', completed: false },
      { stage: 'Disbursed', timestamp: 'Pending', note: 'Direct credit to linked Global Checking account.', completed: false },
    ],
  },
  {
    id: 'CLM-9921',
    policyId: 'pol_travel',
    policyTitle: 'Sovereign Travel Shield',
    type: 'Travel Delay & Lounge',
    date: 'Oct 12, 2026',
    amountNum: 450.0,
    status: 'Disbursed',
    stageIndex: 4,
    adjusterName: 'Marcus Vance',
    adjusterTitle: 'Aviation Claims Specialist',
    estimatedResolution: 'Settled',
    incidentDescription:
      '6-hour mechanical delay on Zurich–New York leg; hotel day-suite and rebooking expenses reimbursed.',
    documents: [
      { id: 'doc_3', name: 'SWISS_Delay_Confirmation.pdf', uploadedAt: 'Oct 12, 2026', verified: true },
      { id: 'doc_4', name: 'Hotel_Folio_Receipt.jpg', uploadedAt: 'Oct 12, 2026', verified: true },
    ],
    timeline: [
      { stage: 'Submitted', timestamp: 'Oct 12, 2026 · 04:20 PM', note: 'Automatic flight-delay telemetry matched boarding pass.', completed: true },
      { stage: 'Document Review', timestamp: 'Oct 12, 2026 · 04:22 PM', note: 'Receipts verified under Instant Adjudication (<$5,000 SLA).', completed: true },
      { stage: 'Adjuster Assessment', timestamp: 'Oct 12, 2026 · 05:10 PM', note: 'Eligible under Primary Travel Delay rider ($0 deductible).', completed: true },
      { stage: 'Settlement Approved', timestamp: 'Oct 12, 2026 · 05:15 PM', note: 'Approved for $450.00 full reimbursement.', completed: true },
      { stage: 'Disbursed', timestamp: 'Oct 13, 2026 · 08:00 AM', note: 'Settled to checking account · Ref #TXN-44901.', completed: true },
    ],
  },
  {
    id: 'CLM-9842',
    policyId: 'pol_travel',
    policyTitle: 'Sovereign Travel Shield',
    type: 'Medical (Urgent Care)',
    date: 'Aug 24, 2026',
    amountNum: 1240.0,
    status: 'Settlement Approved',
    stageIndex: 3,
    adjusterName: 'Dr. Elena Rostova',
    adjusterTitle: 'Global Medical Desk',
    estimatedResolution: 'Clearing Today',
    incidentDescription: 'Outpatient urgent diagnostics and specialist consultation in Tokyo with direct AXA billing bridge.',
    documents: [
      { id: 'doc_5', name: 'St_Lukes_Tokyo_Invoice.pdf', uploadedAt: 'Aug 24, 2026', verified: true },
    ],
    timeline: [
      { stage: 'Submitted', timestamp: 'Aug 24, 2026 · 01:05 PM', note: 'Medical receipt submitted from international desk.', completed: true },
      { stage: 'Document Review', timestamp: 'Aug 24, 2026 · 03:40 PM', note: 'Translated clinical invoice validated.', completed: true },
      { stage: 'Adjuster Assessment', timestamp: 'Aug 25, 2026 · 10:15 AM', note: 'Medical necessity confirmed under $0 deductible.', completed: true },
      { stage: 'Settlement Approved', timestamp: 'Aug 25, 2026 · 11:30 AM', note: 'Approved $1,240.00 payout; awaiting clearing cycle.', completed: true },
      { stage: 'Disbursed', timestamp: 'Pending', note: 'Scheduled for same-day ACH release.', completed: false },
    ],
  },
];

const INITIAL_RENEWALS: PolicyRenewalSetting[] = [
  {
    policyId: 'pol_travel',
    autoRenew: true,
    renewalDate: getFutureIsoDate(12),
    reminderLeadDays: 14,
    channels: { inApp: true, email: true, sms: false },
  },
  {
    policyId: 'pol_cyber',
    autoRenew: true,
    renewalDate: getFutureIsoDate(27),
    reminderLeadDays: 30,
    channels: { inApp: true, email: true, sms: true },
  },
  {
    policyId: 'pol_device',
    autoRenew: false,
    renewalDate: getFutureIsoDate(45),
    reminderLeadDays: 14,
    channels: { inApp: true, email: false, sms: false },
  },
];

// --- MODALS ---

const EmergencySOSModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [status, setStatus] = useState<'connecting' | 'connected'>('connecting');

  useEffect(() => {
    const timer = setTimeout(() => setStatus('connected'), 2400);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="relative bg-white dark:bg-slate-900 border border-rose-500/40 w-full max-w-md rounded-3xl p-8 text-center shadow-2xl overflow-hidden">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
          aria-label="Close Emergency SOS"
        >
          <X className="w-5 h-5" />
        </button>

        {status === 'connecting' ? (
          <div className="py-4">
            <div className="w-24 h-24 mx-auto mb-6 relative flex items-center justify-center rounded-full bg-rose-600 text-white shadow-lg">
              <PhoneCall className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight mb-2">
              Priority Distress Line
            </h2>
            <p className="text-rose-600 dark:text-rose-400 font-mono text-xs tracking-widest uppercase">
              Routing to 24/7 Sovereign Medical &amp; Security Desk...
            </p>
          </div>
        ) : (
          <div>
            <div className="w-20 h-20 mx-auto mb-5 bg-emerald-500/15 border border-emerald-500/30 rounded-full flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight mb-2">
              Specialist Connected
            </h2>
            <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-5 rounded-2xl mb-6 text-left">
              <p className="text-slate-900 dark:text-white font-bold text-base">Agent: Michael S.</p>
              <p className="text-slate-600 dark:text-slate-300 text-xs mt-0.5">
                Clearance Level: Alpha-1 · Global Evac &amp; Fraud Response
              </p>
              <p className="mt-3 text-xs font-mono text-emerald-700 dark:text-emerald-400">
                VOICE_CHANNEL_ENCRYPTED · DIRECT DISPATCH READY
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs uppercase tracking-widest rounded-xl cursor-pointer transition-colors"
            >
              End Secure Call
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const PolicyDocumentPreviewModal: React.FC<{
  policy: EnrichedPolicy;
  renewal?: PolicyRenewalSetting;
  onClose: () => void;
  addNotification: (type: NotificationType, title: string, message: string) => void;
}> = ({ policy, renewal, onClose, addNotification }) => {
  const [docTab, setDocTab] = useState<'declarations' | 'terms'>('declarations');
  const [isDownloading, setIsDownloading] = useState(false);

  const effectiveDate = useMemo(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 1);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }, []);

  const renewalDateFormatted = renewal ? formatDisplayDate(renewal.renewalDate) : 'Jan 15, 2027';

  const handleDownloadPdf = () => {
    setIsDownloading(true);
    try {
      const doc = new jsPDF({ unit: 'pt', format: 'letter' });
      doc.setFillColor(15, 23, 42);
      doc.rect(0, 0, 612, 92, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.text('FIRST PACIFIC BANK · SOVEREIGN PROTECTION', 44, 40);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(`Official Policy Declarations & Coverage Certificate · Underwritten by ${policy.partner}`, 44, 62);

      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(15);
      doc.text(policy.title, 44, 130);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(
        `Certificate #: ${policy.certificateNumber}   |   NAIC Ref: ${policy.underwriterCode}   |   Status: ${policy.status.toUpperCase()}`,
        44,
        150
      );

      doc.setDrawColor(203, 213, 225);
      doc.line(44, 166, 568, 166);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(`Aggregate Limit: ${policy.coverageAmount}`, 44, 190);
      doc.text(`Deductible: ${policy.deductible}`, 240, 190);
      doc.text(`Monthly Premium: $${policy.monthlyPremium.toFixed(2)}/mo`, 410, 190);

      doc.setFont('helvetica', 'normal');
      doc.text(`Effective Date: ${effectiveDate}`, 44, 210);
      doc.text(`Next Renewal Date: ${renewalDateFormatted}`, 240, 210);
      doc.text(`Auto-Renew: ${renewal?.autoRenew ? 'Enabled' : 'Manual'}`, 410, 210);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('Schedule of Covered Benefits', 44, 250);

      let y = 274;
      policy.schedule.forEach((row) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.text(`${row.benefit} (${row.limit})`, 44, y);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.text(`Deductible: ${row.deductible} — ${row.notes}`, 56, y + 14);
        y += 38;
      });

      y += 14;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('Key Policy Exclusions & Claims Adjudication', 44, y);
      y += 20;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      policy.exclusions.forEach((ex) => {
        const lines = doc.splitTextToSize(`• ${ex}`, 520);
        doc.text(lines, 44, y);
        y += lines.length * 13 + 6;
      });

      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Verified Electronic Certificate · Issue Hash: FPB-${policy.certificateNumber}-AUTH · First Pacific Bank Private Custody`,
        44,
        742
      );

      doc.save(`${policy.certificateNumber}_Policy_Certificate.pdf`);
      addNotification(
        NotificationType.INSURANCE,
        'Policy Certificate Downloaded',
        `Saved ${policy.certificateNumber}_Policy_Certificate.pdf for ${policy.title}.`
      );
    } catch {
      addNotification(
        NotificationType.INSURANCE,
        'Certificate Ready',
        `Policy declarations for ${policy.title} (${policy.certificateNumber}) exported.`
      );
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-full max-w-4xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Toolbar */}
        <div className="px-6 py-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-800 dark:text-slate-100 shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Policy Document Preview · {policy.title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {policy.certificateNumber} · {policy.partner}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setDocTab('declarations')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                  docTab === 'declarations'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Declarations
              </button>
              <button
                type="button"
                onClick={() => setDocTab('terms')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                  docTab === 'terms'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Terms &amp; Exclusions
              </button>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>

            <button
              type="button"
              disabled={isDownloading}
              onClick={handleDownloadPdf}
              className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isDownloading ? 'Generating...' : 'Download PDF'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
              aria-label="Close policy preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Crisp Paper Certificate Body */}
        <div className="p-4 sm:p-8 overflow-y-auto bg-slate-200/70 dark:bg-slate-950/70">
          <div
            data-keep-light="true"
            className="bg-white text-slate-900 max-w-3xl mx-auto rounded-2xl border border-slate-300 shadow-xl overflow-hidden"
          >
            {/* Formal Institutional Masthead */}
            <div className="bg-slate-950 text-white px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <PremiumReservedBankLogo className="w-9 h-9 text-emerald-400 shrink-0" />
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-slate-300">
                    First Pacific Bank · Private Custody
                  </p>
                  <h4 className="text-lg font-bold tracking-tight text-white">
                    Policy Declarations &amp; Certificate
                  </h4>
                </div>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                  Policy Status
                </p>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-400 mt-0.5">
                  {policy.status === 'Active' ? 'IN FORCE — ACTIVE' : 'SPECIMEN QUOTE'}
                </p>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              {/* Metadata Header Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-6 border-b border-slate-200 text-xs">
                <div>
                  <p className="text-slate-500 font-medium">Certificate Number</p>
                  <p className="font-mono font-bold text-slate-900 mt-1 tabular-nums">{policy.certificateNumber}</p>
                </div>
                <div>
                  <p className="text-slate-500 font-medium">Underwriter</p>
                  <p className="font-semibold text-slate-900 mt-1">{policy.partner}</p>
                  <p className="text-[10px] font-mono text-slate-500">{policy.underwriterCode}</p>
                </div>
                <div>
                  <p className="text-slate-500 font-medium">Effective Period</p>
                  <p className="font-semibold text-slate-900 mt-1 tabular-nums">{effectiveDate}</p>
                  <p className="text-[10px] text-slate-500 tabular-nums">Renews {renewalDateFormatted}</p>
                </div>
                <div>
                  <p className="text-slate-500 font-medium">Aggregate Limit</p>
                  <p className="font-mono font-bold text-slate-900 mt-1 tabular-nums">{policy.coverageAmount}</p>
                  <p className="text-[10px] text-slate-500 tabular-nums">
                    Deductible {policy.deductible} · {formatUsd(policy.monthlyPremium)}/mo
                  </p>
                </div>
              </div>

              {docTab === 'declarations' ? (
                <>
                  <div>
                    <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                      Schedule of Covered Benefits — {policy.title}
                    </h5>
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <tr>
                            <th className="py-2.5 px-4 font-semibold">Covered Benefit</th>
                            <th className="py-2.5 px-4 font-semibold text-right">Limit</th>
                            <th className="py-2.5 px-4 font-semibold text-right">Deductible</th>
                            <th className="py-2.5 px-4 font-semibold hidden sm:table-cell">Provisions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {policy.schedule.map((row) => (
                            <tr key={row.benefit} className="hover:bg-slate-50/70">
                              <td className="py-3 px-4 font-semibold text-slate-900">{row.benefit}</td>
                              <td className="py-3 px-4 font-mono font-bold text-slate-900 text-right tabular-nums whitespace-nowrap">
                                {row.limit}
                              </td>
                              <td className="py-3 px-4 font-mono text-slate-700 text-right tabular-nums whitespace-nowrap">
                                {row.deductible}
                              </td>
                              <td className="py-3 px-4 text-slate-600 hidden sm:table-cell">{row.notes}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-xs">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <p className="font-bold text-slate-900 mb-1">Automatic Renewal Clause</p>
                      <p className="text-slate-600 leading-relaxed">
                        {renewal?.autoRenew
                          ? `Auto-renewal is ACTIVE. Policy renews automatically on ${renewalDateFormatted} via primary Global Checking with a ${renewal.reminderLeadDays}-day advance notice.`
                          : `Auto-renewal is currently PAUSED. Manual confirmation is required prior to ${renewalDateFormatted} to maintain continuous coverage.`}
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <p className="font-bold text-slate-900 mb-1">24/7 Concierge Claims SLA</p>
                      <p className="text-slate-600 leading-relaxed">
                        Verified claims under $5,000 qualify for accelerated digital adjudication within 24 hours. Direct settlement posts to your linked checking ledger.
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-5 text-xs">
                  <div>
                    <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Principal Policy Exclusions
                    </h5>
                    <ul className="space-y-2 text-slate-700 list-disc pl-5">
                      {policy.exclusions.map((ex, i) => (
                        <li key={i} className="leading-relaxed">
                          {ex}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <h5 className="font-bold text-slate-900">Notice of Claim &amp; Subrogation</h5>
                    <p className="text-slate-600 leading-relaxed">
                      Policyholders must submit digital notice of incident through the First Pacific Insurance Hub or 24/7 Concierge Desk within 60 calendar days of discovery. Supporting evidence (invoices, police abstracts, or wire trace headers) may be attached directly inside the Interactive Claim Tracker.
                    </p>
                  </div>
                </div>
              )}

              {/* Digital Seal Footer */}
              <div className="pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500 font-mono">
                <span>DIGITALLY COUNTERSIGNED · {policy.partner.toUpperCase()}</span>
                <span className="tabular-nums">HASH: SHA256-FPB-{policy.certificateNumber}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const FileClaimModal: React.FC<{
  policies: EnrichedPolicy[];
  onClose: () => void;
  onAddClaim: (claim: InsuranceClaim) => void;
}> = ({ policies, onClose, onAddClaim }) => {
  const activePolicies = policies.filter((p) => p.status === 'Active');
  const defaultPolicy = activePolicies[0] || policies[0];

  const [step, setStep] = useState<'form' | 'upload' | 'success'>('form');
  const [policyId, setPolicyId] = useState(defaultPolicy.id);
  const [type, setType] = useState('Medical');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [claimId, setClaimId] = useState('');

  const handleSubmit = () => {
    const newId = `CLM-${Math.floor(1000 + Math.random() * 9000)}`;
    setClaimId(newId);
    const chosenPolicy = policies.find((p) => p.id === policyId) || defaultPolicy;
    const numericAmount = Math.max(0, parseFloat(amount) || 0);
    const displayDate = formatDisplayDate(date || new Date().toISOString().split('T')[0]);
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newClaim: InsuranceClaim = {
      id: newId,
      policyId: chosenPolicy.id,
      policyTitle: chosenPolicy.title,
      type,
      date: displayDate,
      amountNum: numericAmount,
      status: 'Submitted',
      stageIndex: 0,
      adjusterName: 'Sarah Jenkins',
      adjusterTitle: 'Senior Claims Adjudicator',
      estimatedResolution: numericAmount > 0 && numericAmount < 5000 ? 'Within 24 Hours' : '2–3 Business Days',
      incidentDescription:
        description.trim() || `${type} incident filed against ${chosenPolicy.title} (${chosenPolicy.certificateNumber}).`,
      documents: uploadedFileName
        ? [{ id: `doc_${Date.now()}`, name: uploadedFileName, uploadedAt: displayDate, verified: false }]
        : [],
      timeline: [
        {
          stage: 'Submitted',
          timestamp: `${displayDate} · ${nowTime}`,
          note: `Claim submitted for ${formatUsd(numericAmount)} under ${chosenPolicy.title}.`,
          completed: true,
        },
        { stage: 'Document Review', timestamp: 'Pending', note: 'Awaiting document verification.', completed: false },
        { stage: 'Adjuster Assessment', timestamp: 'Pending', note: 'Adjuster assignment queued.', completed: false },
        { stage: 'Settlement Approved', timestamp: 'Pending', note: 'Pending underwriting approval.', completed: false },
        { stage: 'Disbursed', timestamp: 'Pending', note: 'Direct credit to checking.', completed: false },
      ],
    };

    onAddClaim(newClaim);
    setStep('success');
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            New Claim Dossier
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 overflow-y-auto">
          {step === 'form' && (
            <div className="space-y-5">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5 block">
                  Covered Policy
                </label>
                <select
                  value={policyId}
                  onChange={(e) => setPolicyId(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-3 text-slate-900 dark:text-white text-sm focus:border-emerald-500 outline-none"
                >
                  {policies.map((pol) => (
                    <option key={pol.id} value={pol.id}>
                      {pol.title} ({pol.certificateNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2 block">
                  Incident Category
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {['Medical', 'Travel Delay', 'Cyber / Wire Fraud', 'Purchase Damage'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setType(t)}
                      className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        type === t
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900 dark:border-white'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5 block">
                    Incident Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-3 text-slate-900 dark:text-white text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5 block">
                    Estimated Claim ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="450.00"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-3 text-slate-900 dark:text-white text-sm font-mono tabular-nums outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5 block">
                  Incident Summary
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-white text-sm outline-none"
                  placeholder="Describe the incident and reference any receipts or carrier confirmations..."
                />
              </div>

              <button
                type="button"
                onClick={() => setStep('upload')}
                className="w-full py-3.5 bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Continue to Supporting Evidence
              </button>
            </div>
          )}

          {step === 'upload' && (
            <div className="space-y-6 text-center py-4">
              <label className="block border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-emerald-500 transition-colors">
                <Upload className="w-8 h-8 text-slate-500 dark:text-slate-400 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {uploadedFileName ? uploadedFileName : 'Attach Receipt, Invoice, or Report'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  PDF, PNG, or JPG accepted (optional during initial intake)
                </p>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setUploadedFileName(file.name);
                  }}
                />
              </label>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep('form')}
                  className="flex-1 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs uppercase tracking-wider cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="flex-[2] py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md cursor-pointer transition-colors"
                >
                  Submit Claim Dossier
                </button>
              </div>
            </div>
          )}

          {step === 'success' && (
            <div className="text-center py-6">
              <div className="w-16 h-16 bg-emerald-500/15 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto mb-4 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">Claim Initiated</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 mb-5">
                Tracking ID: <span className="font-mono font-bold text-slate-900 dark:text-white">{claimId}</span>
              </p>
              <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl text-left border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Dedicated claims adjudicator <span className="font-semibold text-slate-900 dark:text-white">Sarah Jenkins</span> has been assigned. Track real-time milestones below in the Interactive Claim Tracker.
              </div>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 w-full py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                Open Claim Tracker
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const PolicyDetailsModal: React.FC<{
  policy: EnrichedPolicy;
  renewal: PolicyRenewalSetting;
  onUpdateRenewal: (policyId: string, patch: Partial<PolicyRenewalSetting>) => void;
  onOpenPreview: () => void;
  onClose: () => void;
  addNotification: (type: NotificationType, title: string, message: string) => void;
}> = ({ policy, renewal, onUpdateRenewal, onOpenPreview, onClose, addNotification }) => {
  const [coverageMultiplier, setCoverageMultiplier] = useState(1);

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div
          data-keep-dark="true"
          className="relative h-44 bg-cover bg-center"
          style={{ backgroundImage: `url('${policy.image}')` }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-slate-950/30" />
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 bg-slate-900/80 hover:bg-slate-800 text-white rounded-full cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="absolute bottom-5 left-6 right-6 flex items-end gap-4">
            <div className="p-3.5 bg-slate-900/90 border border-white/15 rounded-2xl text-white">
              {getPolicyIcon(policy.id, 'w-6 h-6')}
            </div>
            <div>
              <p className="text-[11px] font-semibold text-emerald-300 uppercase tracking-widest">
                {policy.subtitle} · {policy.certificateNumber}
              </p>
              <h3 className="text-2xl font-bold text-white leading-tight">{policy.title}</h3>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
          {/* Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Status</p>
              <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">{policy.status}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Premium</p>
              <p className="text-sm font-bold font-mono text-slate-900 dark:text-white mt-0.5 tabular-nums">
                {formatUsd(policy.monthlyPremium)}/mo
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Deductible</p>
              <p className="text-sm font-bold font-mono text-slate-900 dark:text-white mt-0.5 tabular-nums">
                {policy.deductible}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Underwriter</p>
              <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{policy.partner}</p>
            </div>
          </div>

          {/* Coverage Adjustment */}
          <div className="p-5 bg-slate-50 dark:bg-slate-800/70 rounded-2xl border border-slate-200 dark:border-slate-700">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">Adjust Coverage Limit</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">Modify your aggregate policy ceiling dynamically.</p>
              </div>
              <div className="text-right">
                <p className="text-xl font-bold font-mono text-slate-900 dark:text-white tabular-nums">
                  ${(policy.coverageNumeric * coverageMultiplier).toLocaleString('en-US')}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Target Limit</p>
              </div>
            </div>
            <input
              type="range"
              min="0.5"
              max="2"
              step="0.5"
              value={coverageMultiplier}
              onChange={(e) => setCoverageMultiplier(parseFloat(e.target.value))}
              className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer accent-emerald-600"
            />
            {coverageMultiplier !== 1 && (
              <button
                type="button"
                onClick={() => {
                  addNotification(
                    NotificationType.INSURANCE,
                    'Coverage Updated',
                    `${policy.title} limit adjusted to $${(policy.coverageNumeric * coverageMultiplier).toLocaleString('en-US')}.`
                  );
                  onClose();
                }}
                className="w-full mt-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl cursor-pointer transition-colors"
              >
                Apply New Limit ({formatUsd(policy.monthlyPremium * coverageMultiplier)}/mo)
              </button>
            )}
          </div>

          {/* Synced Auto-Renewal & Reminder Toggle */}
          <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/70 rounded-2xl border border-slate-200 dark:border-slate-700">
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Auto-Renew &amp; {renewal.reminderLeadDays}-Day Reminder
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Next renewal: {formatDisplayDate(renewal.renewalDate)} ({getDaysUntil(renewal.renewalDate)} days)
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const nextAuto = !renewal.autoRenew;
                onUpdateRenewal(policy.id, { autoRenew: nextAuto });
                addNotification(
                  NotificationType.INSURANCE,
                  nextAuto ? 'Auto-Renewal Enabled' : 'Auto-Renewal Paused',
                  `${policy.title} automatic renewal is now ${nextAuto ? 'active' : 'paused'}.`
                );
              }}
              className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                renewal.autoRenew ? 'bg-emerald-600' : 'bg-slate-400 dark:bg-slate-600'
              }`}
              aria-label="Toggle auto-renewal"
            >
              <span
                className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${
                  renewal.autoRenew ? 'left-7' : 'left-1'
                }`}
              />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPreview();
              }}
              className="py-3 px-4 bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>Preview Policy Document</span>
            </button>
            <button
              type="button"
              onClick={() =>
                addNotification(
                  NotificationType.INSURANCE,
                  'Beneficiary Registry',
                  `Verified primary estate beneficiary on ${policy.certificateNumber}.`
                )
              }
              className="py-3 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-bold text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Verify Beneficiaries</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const PolicyActivationModal: React.FC<{
  policy: EnrichedPolicy;
  onClose: () => void;
  onConfirm: () => void;
}> = ({ policy, onClose, onConfirm }) => {
  const [step, setStep] = useState<'review' | 'underwriting' | 'success'>('review');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (step === 'underwriting') {
      const interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            setStep('success');
            return 100;
          }
          return Math.min(100, prev + 22);
        });
      }, 220);
      return () => clearInterval(interval);
    }
  }, [step]);

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden">
        <div
          data-keep-dark="true"
          className="h-32 relative overflow-hidden flex items-center justify-center bg-slate-950"
        >
          <div
            className="absolute inset-0 opacity-35 bg-cover bg-center"
            style={{ backgroundImage: `url('${policy.image}')` }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 to-slate-950/40" />
          <div className="relative z-10 flex flex-col items-center text-white">
            <div className="p-2.5 bg-slate-900/80 rounded-xl border border-white/15 mb-1.5">
              {getPolicyIcon(policy.id, 'w-5 h-5')}
            </div>
            <h3 className="font-bold text-lg tracking-tight">{policy.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 bg-slate-900/80 text-white rounded-full cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {step === 'review' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4 text-center">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Monthly Premium</p>
                  <p className="text-lg font-bold font-mono text-slate-900 dark:text-white mt-0.5 tabular-nums">
                    {formatUsd(policy.monthlyPremium)}/mo
                  </p>
                </div>
                <div className="p-3.5 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Coverage Limit</p>
                  <p className="text-lg font-bold font-mono text-slate-900 dark:text-white mt-0.5 tabular-nums">
                    {policy.coverageAmount}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {policy.features.map((f) => (
                  <div key={f} className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>{f}</span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setStep('underwriting')}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl cursor-pointer transition-colors"
              >
                Confirm &amp; Bind Coverage
              </button>
            </div>
          )}

          {step === 'underwriting' && (
            <div className="py-8 text-center space-y-4">
              <p className="text-3xl font-bold font-mono text-slate-900 dark:text-white tabular-nums">{progress}%</p>
              <div className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 transition-all duration-200" style={{ width: `${progress}%` }} />
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Binding certificate with {policy.partner}...
              </p>
            </div>
          )}

          {step === 'success' && (
            <div className="py-6 text-center space-y-4">
              <div className="w-16 h-16 bg-emerald-500/15 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">Coverage Active</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Certificate <span className="font-mono font-bold">{policy.certificateNumber}</span> is now bound.
              </p>
              <button
                type="button"
                onClick={() => {
                  onConfirm();
                  onClose();
                }}
                className="w-full py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl cursor-pointer"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// --- POLICY CARD ---

const PolicyCard: React.FC<{
  policy: EnrichedPolicy;
  renewal?: PolicyRenewalSetting;
  onActivate: () => void;
  onViewDetails: () => void;
  onPreviewDoc: () => void;
}> = ({ policy, renewal, onActivate, onViewDetails, onPreviewDoc }) => {
  const daysLeft = renewal ? getDaysUntil(renewal.renewalDate) : null;

  return (
    <div
      data-keep-dark="true"
      className="group relative h-[410px] w-full rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-lg flex flex-col justify-between bg-slate-950"
    >
      <div
        className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105 opacity-45"
        style={{ backgroundImage: `url('${policy.image}')` }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/75 to-slate-950/35" />

      <div className="relative z-10 p-7 flex flex-col justify-between h-full text-white">
        <div className="flex justify-between items-start gap-3">
          <div className="p-3 bg-slate-900/80 border border-white/15 rounded-2xl text-white">
            {getPolicyIcon(policy.id, 'w-5 h-5')}
          </div>
          <div className="text-right">
            <span
              className={`text-xs font-bold uppercase tracking-wider ${
                policy.status === 'Active' ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {policy.status === 'Active' ? 'Active Policy' : 'Eligible Upgrade'}
            </span>
            {daysLeft !== null && (
              <p className="text-[11px] text-slate-300 font-mono tabular-nums mt-0.5">
                {renewal?.autoRenew ? `Auto-renews in ${daysLeft}d` : `Renews in ${daysLeft}d`}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <p className="text-[11px] font-semibold text-emerald-300 uppercase tracking-widest">
              {policy.subtitle} · {policy.partner}
            </p>
            <h3 className="text-2xl font-bold text-white leading-tight mt-1">{policy.title}</h3>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-white/15 pt-3.5">
            <div>
              <p className="text-[11px] text-slate-300">Aggregate Limit</p>
              <p className="text-sm font-mono font-bold text-white tabular-nums">{policy.coverageAmount}</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-slate-300">Deductible · Cost</p>
              <p className="text-sm font-mono font-bold text-white tabular-nums">
                {policy.deductible} · {formatUsd(policy.monthlyPremium)}/mo
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            {policy.features.slice(0, 2).map((feat) => (
              <div key={feat} className="flex items-center gap-2 text-xs text-slate-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate">{feat}</span>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            {policy.status === 'Active' ? (
              <button
                type="button"
                onClick={onViewDetails}
                className="flex-1 py-2.5 px-3 bg-white text-slate-950 hover:bg-slate-200 rounded-xl font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap"
              >
                Manage Policy
              </button>
            ) : (
              <button
                type="button"
                onClick={onActivate}
                className="flex-1 py-2.5 px-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap"
              >
                Activate Coverage
              </button>
            )}
            <button
              type="button"
              onClick={onPreviewDoc}
              className="py-2.5 px-3.5 bg-slate-900/90 hover:bg-slate-800 border border-white/20 text-white rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Preview Policy Document"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Preview</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- MAIN COMPONENT ---

export const Insurance: React.FC<{
  addNotification: (type: NotificationType, title: string, message: string) => void;
}> = ({ addNotification }) => {
  const location = useLocation();

  const [policies, setPolicies] = useState<EnrichedPolicy[]>(() => {
    try {
      const saved = localStorage.getItem(SHARED_INSURANCE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return INITIAL_POLICIES.map((pol) => {
            const match = parsed.find((item: any) => item.id === pol.id);
            return match && match.status === 'Active' ? { ...pol, status: 'Active' } : pol;
          });
        }
      }
    } catch {
      // Fallback
    }
    return INITIAL_POLICIES;
  });

  const [claims, setClaims] = useState<InsuranceClaim[]>(() => {
    try {
      const saved = localStorage.getItem(SHARED_CLAIMS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].timeline) {
          return parsed;
        }
      }
    } catch {
      // Fallback
    }
    return INITIAL_CLAIMS;
  });

  const [renewals, setRenewals] = useState<PolicyRenewalSetting[]>(() => {
    try {
      const saved = localStorage.getItem(SHARED_RENEWAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return INITIAL_RENEWALS.map((def) => {
            const match = parsed.find((r: any) => r.policyId === def.policyId);
            return match ? { ...def, ...match, channels: { ...def.channels, ...match.channels } } : def;
          });
        }
      }
    } catch {
      // Fallback
    }
    return INITIAL_RENEWALS;
  });

  const [portfolioFilter, setPortfolioFilter] = useState<'All' | 'Personal' | 'Business'>('All');
  const [claimFilter, setClaimFilter] = useState<'all' | 'active' | 'settled'>('all');
  const [claimQuery, setClaimQuery] = useState('');
  const [selectedClaimId, setSelectedClaimId] = useState<string>(() => INITIAL_CLAIMS[0].id);
  const [newCaseNote, setNewCaseNote] = useState('');

  const [activationPolicy, setActivationPolicy] = useState<EnrichedPolicy | null>(null);
  const [selectedPolicy, setSelectedPolicy] = useState<EnrichedPolicy | null>(null);
  const [previewPolicy, setPreviewPolicy] = useState<EnrichedPolicy | null>(null);
  const [isFileClaimOpen, setIsFileClaimOpen] = useState(() => {
    const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
    return params.get('action') === 'claim';
  });
  const [isSOSOpen, setIsSOSOpen] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('action') === 'claim') {
      setIsFileClaimOpen(true);
    }
  }, [location.search]);

  useEffect(() => {
    try {
      localStorage.setItem(SHARED_CLAIMS_STORAGE_KEY, JSON.stringify(claims));
    } catch {
      // Ignore storage error
    }
  }, [claims]);

  useEffect(() => {
    try {
      localStorage.setItem(SHARED_RENEWAL_STORAGE_KEY, JSON.stringify(renewals));
    } catch {
      // Ignore storage error
    }
  }, [renewals]);

  const handlePolicyActivate = () => {
    if (!activationPolicy) return;
    setPolicies((prev) => {
      const next = prev.map((p) => (p.id === activationPolicy.id ? { ...p, status: 'Active' as const } : p));
      try {
        localStorage.setItem(
          SHARED_INSURANCE_STORAGE_KEY,
          JSON.stringify(next.map((p) => ({ id: p.id, status: p.status })))
        );
        window.dispatchEvent(new CustomEvent('fpb_insurance_updated'));
      } catch {
        // Ignore storage error
      }
      return next;
    });

    addNotification(
      NotificationType.INSURANCE,
      'Coverage Bound',
      `${activationPolicy.title} (${activationPolicy.certificateNumber}) is now active.`
    );
    setActivationPolicy(null);
  };

  const handleAddClaim = (claim: InsuranceClaim) => {
    setClaims((prev) => [claim, ...prev]);
    setSelectedClaimId(claim.id);
    setClaimFilter('all');
    addNotification(
      NotificationType.INSURANCE,
      'Claim Initiated',
      `Claim ${claim.id} (${formatUsd(claim.amountNum)}) submitted for tracking.`
    );
  };

  const handleAdvanceClaimStage = (claimId: string) => {
    const nowStamp = `${new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })} · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    setClaims((prev) =>
      prev.map((c) => {
        if (c.id !== claimId || c.stageIndex >= CLAIM_STAGES.length - 1) return c;
        const nextIdx = c.stageIndex + 1;
        const nextStage = CLAIM_STAGES[nextIdx];
        const nextTimeline = c.timeline.map((step, idx) =>
          idx <= nextIdx
            ? {
                ...step,
                completed: true,
                timestamp: idx === nextIdx ? nowStamp : step.timestamp,
                note:
                  idx === nextIdx
                    ? nextStage === 'Disbursed'
                      ? `Direct settlement of ${formatUsd(c.amountNum)} posted to Global Checking.`
                      : `Progressed to ${nextStage} by Concierge Adjudication Desk.`
                    : step.note,
              }
            : step
        );
        addNotification(
          NotificationType.INSURANCE,
          `Claim ${c.id}: ${nextStage}`,
          `${c.policyTitle} claim moved to ${nextStage}.`
        );
        return {
          ...c,
          stageIndex: nextIdx,
          status: nextStage,
          estimatedResolution: nextStage === 'Disbursed' ? 'Settled' : c.estimatedResolution,
          timeline: nextTimeline,
        };
      })
    );
  };

  const handleAttachClaimDoc = (claimId: string, fileName: string) => {
    const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    setClaims((prev) =>
      prev.map((c) => {
        if (c.id !== claimId) return c;
        const newDoc: ClaimDocumentItem = {
          id: `doc_${Date.now()}`,
          name: fileName,
          uploadedAt: today,
          verified: false,
        };
        const updatedTimeline = [...c.timeline];
        updatedTimeline[c.stageIndex] = {
          ...updatedTimeline[c.stageIndex],
          note: `${updatedTimeline[c.stageIndex].note} Added attachment: ${fileName}.`,
        };
        return {
          ...c,
          documents: [...c.documents, newDoc],
          timeline: updatedTimeline,
        };
      })
    );
    addNotification(NotificationType.INSURANCE, 'Document Attached', `Uploaded ${fileName} to claim ${claimId}.`);
  };

  const handleSendCaseNote = (e: React.FormEvent, claimId: string) => {
    e.preventDefault();
    if (!newCaseNote.trim()) return;
    const noteText = newCaseNote.trim();
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setClaims((prev) =>
      prev.map((c) => {
        if (c.id !== claimId) return c;
        return {
          ...c,
          timeline: [
            ...c.timeline.slice(0, c.stageIndex + 1),
            {
              stage: 'Client Message',
              timestamp: `Today · ${nowTime}`,
              note: `Client note to ${c.adjusterName}: "${noteText}"`,
              completed: true,
            },
            ...c.timeline.slice(c.stageIndex + 1),
          ],
        };
      })
    );
    setNewCaseNote('');
    addNotification(
      NotificationType.INSURANCE,
      'Note Sent to Adjuster',
      `Your message was logged on claim ${claimId}.`
    );
  };

  const handleUpdateRenewal = (policyId: string, patch: Partial<PolicyRenewalSetting>) => {
    setRenewals((prev) =>
      prev.map((r) => (r.policyId === policyId ? { ...r, ...patch } : r))
    );
  };

  const handleTriggerRenewalReminder = (pol: EnrichedPolicy, ren: PolicyRenewalSetting) => {
    const daysLeft = getDaysUntil(ren.renewalDate);
    const activeChannels = [
      ren.channels.inApp && 'In-App',
      ren.channels.email && 'Email',
      ren.channels.sms && 'SMS',
    ]
      .filter(Boolean)
      .join(', ');
    const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    handleUpdateRenewal(pol.id, { lastReminderSentAt: `Sent today at ${stamp}` });
    addNotification(
      NotificationType.INSURANCE,
      `Renewal Notice: ${pol.title}`,
      `Renews in ${daysLeft} days (${formatDisplayDate(ren.renewalDate)}) for ${formatUsd(pol.monthlyPremium)}/mo · Channels: ${activeChannels || 'In-App'}.`
    );
  };

  const filteredPolicies = useMemo(() => {
    if (portfolioFilter === 'All') return policies;
    return policies.filter((p) => p.category === portfolioFilter);
  }, [policies, portfolioFilter]);

  const filteredClaims = useMemo(() => {
    return claims.filter((c) => {
      if (claimFilter === 'active' && c.stageIndex >= 4) return false;
      if (claimFilter === 'settled' && c.stageIndex < 3) return false;
      if (claimQuery.trim()) {
        const q = claimQuery.toLowerCase();
        return (
          c.id.toLowerCase().includes(q) ||
          c.type.toLowerCase().includes(q) ||
          c.policyTitle.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [claims, claimFilter, claimQuery]);

  const activeClaim = useMemo(
    () => filteredClaims.find((c) => c.id === selectedClaimId) || filteredClaims[0] || claims[0] || null,
    [filteredClaims, selectedClaimId, claims]
  );

  // Check active policies due within configured reminder lead window
  const upcomingDueReminders = useMemo(() => {
    return policies
      .filter((p) => p.status === 'Active')
      .map((p) => {
        const ren = renewals.find((r) => r.policyId === p.id);
        if (!ren) return null;
        const days = getDaysUntil(ren.renewalDate);
        return days <= ren.reminderLeadDays ? { policy: p, renewal: ren, days } : null;
      })
      .filter(Boolean) as Array<{ policy: EnrichedPolicy; renewal: PolicyRenewalSetting; days: number }>;
  }, [policies, renewals]);

  return (
    <div className="space-y-10 pb-20">
      {/* Modals */}
      {isSOSOpen && <EmergencySOSModal onClose={() => setIsSOSOpen(false)} />}
      {isFileClaimOpen && (
        <FileClaimModal
          policies={policies}
          onClose={() => setIsFileClaimOpen(false)}
          onAddClaim={handleAddClaim}
        />
      )}
      {activationPolicy && (
        <PolicyActivationModal
          policy={activationPolicy}
          onClose={() => setActivationPolicy(null)}
          onConfirm={handlePolicyActivate}
        />
      )}
      {selectedPolicy && (
        <PolicyDetailsModal
          policy={selectedPolicy}
          renewal={renewals.find((r) => r.policyId === selectedPolicy.id) || INITIAL_RENEWALS[0]}
          onUpdateRenewal={handleUpdateRenewal}
          onOpenPreview={() => setPreviewPolicy(selectedPolicy)}
          onClose={() => setSelectedPolicy(null)}
          addNotification={addNotification}
        />
      )}
      {previewPolicy && (
        <PolicyDocumentPreviewModal
          policy={previewPolicy}
          renewal={renewals.find((r) => r.policyId === previewPolicy.id)}
          onClose={() => setPreviewPolicy(null)}
          addNotification={addNotification}
        />
      )}

      {/* Hero Header */}
      <div
        data-keep-dark="true"
        className="relative rounded-3xl overflow-hidden bg-slate-950 p-8 sm:p-12 border border-slate-800 shadow-xl text-white"
      >
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=2400&auto=format&fit=crop')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-slate-950/50" />

        <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-emerald-400 uppercase tracking-widest mb-2 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" />
              <span>Wealth Preservation Protocol</span>
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight leading-tight">
              Sovereign Asset Protection
            </h1>
            <p className="text-sm sm:text-base text-slate-300 mt-3 leading-relaxed">
              Global medical, wire fraud indemnity, and luxury purchase protection with live claims tracking, policy certificates, and automated renewal notices.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsSOSOpen(true)}
              className="px-5 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Emergency SOS</span>
            </button>
            <button
              type="button"
              onClick={() => setIsFileClaimOpen(true)}
              className="px-5 py-3 bg-white text-slate-950 hover:bg-slate-200 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              <span>File New Claim</span>
            </button>
          </div>
        </div>
      </div>

      {/* Automatic Renewal Alert Strip (shown when active policies are inside lead window) */}
      {upcomingDueReminders.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300/70 dark:border-amber-500/30 rounded-2xl p-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
              <BellRing className="w-4 h-4" />
            </div>
            <div className="text-xs sm:text-sm">
              <p className="font-bold text-slate-900 dark:text-white">
                Upcoming Renewal Reminder · {upcomingDueReminders[0].policy.title}
              </p>
              <p className="text-slate-600 dark:text-slate-300 mt-0.5 tabular-nums">
                Renews in <span className="font-semibold">{upcomingDueReminders[0].days} days</span> ({formatDisplayDate(upcomingDueReminders[0].renewal.renewalDate)}) ·{' '}
                {upcomingDueReminders[0].renewal.autoRenew ? 'Auto-renew active' : 'Manual approval required'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setPreviewPolicy(upcomingDueReminders[0].policy)}
              className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              Preview Policy
            </button>
            <button
              type="button"
              onClick={() =>
                handleTriggerRenewalReminder(upcomingDueReminders[0].policy, upcomingDueReminders[0].renewal)
              }
              className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              Send Reminder
            </button>
          </div>
        </div>
      )}

      {/* Coverage Portfolio */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Coverage Portfolio
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Select Preview on any policy to inspect full Declarations, Schedule of Benefits, or export PDF.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 self-start sm:self-auto">
            {(['All', 'Personal', 'Business'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setPortfolioFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                  portfolioFilter === tab
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPolicies.map((policy) => (
            <PolicyCard
              key={policy.id}
              policy={policy}
              renewal={renewals.find((r) => r.policyId === policy.id)}
              onActivate={() => setActivationPolicy(policy)}
              onViewDetails={() => setSelectedPolicy(policy)}
              onPreviewDoc={() => setPreviewPolicy(policy)}
            />
          ))}
        </div>
      </section>

      {/* Interactive Claim Tracking Workbench */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>Interactive Claim Tracking</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Select a claim to inspect adjudication milestones, attach evidence, or message your assigned adjuster.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={claimQuery}
                onChange={(e) => setClaimQuery(e.target.value)}
                placeholder="Search ID or type..."
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white outline-none w-44"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'active', label: 'In Progress' },
                  { id: 'settled', label: 'Approved / Paid' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setClaimFilter(t.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                    claimFilter === t.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsFileClaimOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              + File Claim
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Claims Selector List */}
          <div className="lg:col-span-5 divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden self-start">
            {filteredClaims.map((claim) => {
              const isSelected = activeClaim?.id === claim.id;
              return (
                <button
                  key={claim.id}
                  type="button"
                  onClick={() => setSelectedClaimId(claim.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-slate-100 dark:bg-slate-800'
                      : 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                      <span className="font-bold text-slate-900 dark:text-white">{claim.id}</span>
                      <span>·</span>
                      <span>{claim.date}</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5 truncate">
                      {claim.type}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {claim.policyTitle}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-sm font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatUsd(claim.amountNum)}
                    </p>
                    <p
                      className={`text-[11px] font-semibold mt-0.5 ${
                        claim.status === 'Disbursed' || claim.status === 'Settlement Approved'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {claim.status}
                    </p>
                  </div>
                </button>
              );
            })}

            {filteredClaims.length === 0 && (
              <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No claims match your current filter.
              </div>
            )}
          </div>

          {/* Live Claim Milestone Inspector */}
          {activeClaim && (
            <div className="lg:col-span-7 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-6 bg-slate-50/70 dark:bg-slate-950/40">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                    <span className="font-bold text-slate-900 dark:text-white">{activeClaim.id}</span>
                    <span>·</span>
                    <span>{activeClaim.policyTitle}</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                    {activeClaim.type}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    {activeClaim.incidentDescription}
                  </p>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <p className="text-xl font-bold font-mono text-slate-900 dark:text-white tabular-nums">
                    {formatUsd(activeClaim.amountNum)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Est. Payout: <span className="font-semibold text-slate-800 dark:text-slate-200">{activeClaim.estimatedResolution}</span>
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Adjuster: {activeClaim.adjusterName}
                  </p>
                </div>
              </div>

              {/* 5-Stage Progress Bar */}
              <div>
                <div className="grid grid-cols-5 gap-2 mb-3">
                  {CLAIM_STAGES.map((stage, idx) => {
                    const isDone = idx <= activeClaim.stageIndex;
                    const isCurrent = idx === activeClaim.stageIndex;
                    return (
                      <div key={stage} className="space-y-1.5">
                        <div
                          className={`h-1.5 rounded-full transition-colors ${
                            isDone ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700'
                          }`}
                        />
                        <p
                          className={`text-[10px] font-semibold leading-tight ${
                            isCurrent
                              ? 'text-emerald-700 dark:text-emerald-400 font-bold'
                              : isDone
                              ? 'text-slate-800 dark:text-slate-200'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {stage}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {activeClaim.stageIndex < CLAIM_STAGES.length - 1 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Next milestone: <strong className="text-slate-800 dark:text-slate-200">{CLAIM_STAGES[activeClaim.stageIndex + 1]}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAdvanceClaimStage(activeClaim.id)}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                    >
                      <span>Advance Adjudication Step</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Timeline Feed */}
              <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Case Activity Timeline
                </p>
                <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                  {activeClaim.timeline.map((ev, idx) => (
                    <div key={`${ev.stage}-${idx}`} className="flex items-start gap-3 text-xs">
                      <div
                        className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                          ev.completed ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white">{ev.stage}</span>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {ev.timestamp}
                          </span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-300 mt-0.5">{ev.note}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Evidence Attachments & Adjuster Note */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Supporting Documents ({activeClaim.documents.length})
                    </span>
                    <label className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer flex items-center gap-1">
                      <Upload className="w-3 h-3" />
                      <span>Attach File</span>
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleAttachClaimDoc(activeClaim.id, file.name);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                  <div className="space-y-1.5">
                    {activeClaim.documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between text-xs px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                      >
                        <span className="truncate text-slate-800 dark:text-slate-200 font-mono text-[11px]">
                          {doc.name}
                        </span>
                        <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0 ml-2">
                          {doc.verified ? 'Verified' : 'Queued'}
                        </span>
                      </div>
                    ))}
                    {activeClaim.documents.length === 0 && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">No documents attached yet.</p>
                    )}
                  </div>
                </div>

                <form onSubmit={(e) => handleSendCaseNote(e, activeClaim.id)} className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 block">
                    Message {activeClaim.adjusterName}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newCaseNote}
                      onChange={(e) => setNewCaseNote(e.target.value)}
                      placeholder="Add update or question..."
                      className="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-none"
                    />
                    <button
                      type="submit"
                      className="px-3 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Automatic Renewal & Reminder Schedule */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>Automatic Renewal &amp; Reminder Schedule</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Configure automatic policy continuation, advance alert timing, and delivery channels.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {renewals.filter((r) => r.autoRenew).length} of {renewals.length} policies on Auto-Renew
          </span>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {policies.map((pol) => {
            const ren = renewals.find((r) => r.policyId === pol.id) || INITIAL_RENEWALS[0];
            const daysLeft = getDaysUntil(ren.renewalDate);
            const withinWindow = daysLeft <= ren.reminderLeadDays;

            return (
              <div
                key={pol.id}
                className="py-4 first:pt-2 last:pb-0 flex flex-col xl:flex-row xl:items-center justify-between gap-4"
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-800 dark:text-slate-200 shrink-0">
                    {getPolicyIcon(pol.id, 'w-4 h-4')}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{pol.title}</p>
                      <span className="text-slate-300 dark:text-slate-600">·</span>
                      <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatUsd(pol.monthlyPremium)}/mo
                      </span>
                      {withinWindow && (
                        <>
                          <span className="text-slate-300 dark:text-slate-600">·</span>
                          <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                            Due in {daysLeft} days
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      Renewal Date: {formatDisplayDate(ren.renewalDate)} ({daysLeft}d remaining)
                      {ren.lastReminderSentAt ? ` · ${ren.lastReminderSentAt}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 sm:gap-4 shrink-0">
                  {/* Lead Days Selector */}
                  <div className="flex items-center gap-1.5">
                    <label className="text-xs text-slate-500 dark:text-slate-400">Remind:</label>
                    <select
                      value={ren.reminderLeadDays}
                      onChange={(e) =>
                        handleUpdateRenewal(pol.id, {
                          reminderLeadDays: Number(e.target.value) as 7 | 14 | 30,
                        })
                      }
                      className="text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white outline-none cursor-pointer"
                    >
                      <option value={7}>7 days prior</option>
                      <option value={14}>14 days prior</option>
                      <option value={30}>30 days prior</option>
                    </select>
                  </div>

                  {/* Notification Channel Checkboxes */}
                  <div className="flex items-center gap-2 text-xs">
                    {(
                      [
                        { key: 'inApp', label: 'In-App' },
                        { key: 'email', label: 'Email' },
                        { key: 'sms', label: 'SMS' },
                      ] as const
                    ).map((ch) => (
                      <button
                        key={ch.key}
                        type="button"
                        onClick={() =>
                          handleUpdateRenewal(pol.id, {
                            channels: {
                              ...ren.channels,
                              [ch.key]: !ren.channels[ch.key],
                            },
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                          ren.channels[ch.key]
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {ch.label}
                      </button>
                    ))}
                  </div>

                  {/* Auto-Renew Toggle */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Auto-Renew</span>
                    <button
                      type="button"
                      onClick={() => {
                        const nextAuto = !ren.autoRenew;
                        handleUpdateRenewal(pol.id, { autoRenew: nextAuto });
                        addNotification(
                          NotificationType.INSURANCE,
                          nextAuto ? 'Auto-Renewal Active' : 'Auto-Renewal Paused',
                          `${pol.title} renewal mode updated.`
                        );
                      }}
                      className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                        ren.autoRenew ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                      aria-label={`Toggle Auto-Renew for ${pol.title}`}
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded-full bg-white absolute top-[3px] transition-transform ${
                          ren.autoRenew ? 'left-[22px]' : 'left-[3px]'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Trigger Reminder Now */}
                  <button
                    type="button"
                    onClick={() => handleTriggerRenewalReminder(pol, ren)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer whitespace-nowrap"
                  >
                    Send Reminder
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
