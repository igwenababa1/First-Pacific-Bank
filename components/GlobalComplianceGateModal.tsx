import React, { useState, useEffect, useCallback } from 'react';
import { jsPDF } from 'jspdf';
import {
    FirstPacificLogo,
    ShieldCheckIcon,
    LockClosedIcon,
    BankIcon,
    GlobeAmericasIcon,
    DocumentTextIcon,
    DocumentCheckIcon,
    AlertTriangleIcon,
    CheckCircleIcon,
    XIcon,
    PhoneIcon,
    ServerIcon,
    CopyIcon,
} from './Icons';
import { BANK_IDENTITY } from '../config/bankIdentity';

export interface ComplianceConsentRecord {
    consentId: string;
    timestamp: string;
    status: 'ACCEPTED_FULL' | 'ACCEPTED_CUSTOM' | 'DECLINED_ISOLATED';
    jurisdictionsAccepted: string[];
    cookiePreferences: {
        essential: boolean;
        fraudBiometrics: boolean;
        regulatoryLedger: boolean;
        performanceAnalytics: boolean;
    };
    fraudPolicyAcknowledged: boolean;
    verificationHash: string;
}

export type ComplianceGateTab = 'fraud' | 'terms' | 'us' | 'eu' | 'apac' | 'mena_africa' | 'cookies';

const STORAGE_KEY = 'fpb_compliance_consent';

const TAB_ITEMS: Array<{
    id: ComplianceGateTab;
    index: string;
    label: string;
    subtitle: string;
}> = [
    { id: 'fraud', index: '01', label: 'Guardian Defense™', subtitle: 'Fraud & Impersonation Directive' },
    { id: 'terms', index: '02', label: 'Master Client Agreement', subtitle: 'Custody & Fiduciary Terms' },
    { id: 'us', index: '03', label: 'United States', subtitle: 'OCC, FDIC & Regulation E' },
    { id: 'eu', index: '04', label: 'Europe & United Kingdom', subtitle: 'GDPR, PSD2 & FCA Duty' },
    { id: 'apac', index: '05', label: 'Asia-Pacific', subtitle: 'MAS TRM & HKMA Guidelines' },
    { id: 'mena_africa', index: '06', label: 'Middle East & Africa', subtitle: 'CBUAE, SAMA, CBN & SARB' },
    { id: 'cookies', index: '07', label: 'Privacy & Session Controls', subtitle: 'Cryptography & Telemetry' },
];

export const GlobalComplianceGateModal: React.FC = () => {
    const [isOpen, setIsOpen] = useState<boolean>(false);
    const [isMandatoryGate, setIsMandatoryGate] = useState<boolean>(false);
    const [activeTab, setActiveTab] = useState<ComplianceGateTab>('fraud');
    const [isDeclinedIsolated, setIsDeclinedIsolated] = useState<boolean>(false);
    const [isSaving, setIsSaving] = useState<boolean>(false);
    const [hasReadFraud, setHasReadFraud] = useState<boolean>(false);
    const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
    const [existingRecord, setExistingRecord] = useState<ComplianceConsentRecord | null>(null);
    const [copiedField, setCopiedField] = useState<string | null>(null);
    const [expandedArticleIds, setExpandedArticleIds] = useState<Record<string, boolean>>({
        mca_1: true,
        mca_2: true,
        mca_3: true,
        mca_4: true,
        mca_5: true,
    });

    const [cookiePrefs, setCookiePrefs] = useState({
        essential: true,
        fraudBiometrics: true,
        regulatoryLedger: true,
        performanceAnalytics: false,
    });

    useEffect(() => {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (!stored) {
                setIsOpen(true);
                setIsMandatoryGate(true);
                setIsDeclinedIsolated(false);
            } else {
                const parsed: ComplianceConsentRecord = JSON.parse(stored);
                setExistingRecord(parsed);
                if (parsed.status === 'DECLINED_ISOLATED') {
                    setIsOpen(true);
                    setIsMandatoryGate(true);
                    setIsDeclinedIsolated(true);
                } else {
                    if (parsed.cookiePreferences) {
                        setCookiePrefs(parsed.cookiePreferences);
                    }
                    if (parsed.fraudPolicyAcknowledged) {
                        setHasReadFraud(true);
                    }
                }
            }
        } catch {
            setIsOpen(true);
            setIsMandatoryGate(true);
        }

        const handleOpenEvent = (event: Event) => {
            const customEvent = event as CustomEvent<{ tab?: ComplianceGateTab }>;
            if (customEvent.detail?.tab) {
                setActiveTab(customEvent.detail.tab);
            }
            setIsMandatoryGate(false);
            setIsDeclinedIsolated(false);
            setIsOpen(true);
        };

        window.addEventListener('OPEN_COMPLIANCE_GATE', handleOpenEvent);
        return () => window.removeEventListener('OPEN_COMPLIANCE_GATE', handleOpenEvent);
    }, []);

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'auto';
        }
        return () => {
            document.body.style.overflow = 'auto';
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen || isMandatoryGate) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, isMandatoryGate]);

    const handleCopy = useCallback((value: string, key: string) => {
        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(value).catch(() => {});
        }
        setCopiedField(key);
        setTimeout(() => setCopiedField((prev) => (prev === key ? null : prev)), 2000);
    }, []);

    const toggleArticle = (id: string) => {
        setExpandedArticleIds((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    const generateVerificationHash = (status: string): string => {
        const payload = `${status}_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
        return (
            '0x' +
            Array.from(payload)
                .map((c) => c.charCodeAt(0).toString(16).padStart(2, '0'))
                .join('')
                .substring(0, 48)
        );
    };

    const recordConsentOnServer = async (record: ComplianceConsentRecord) => {
        try {
            await fetch('/api/compliance/record-consent', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...record,
                    userAgent: navigator.userAgent,
                }),
            });
        } catch {
            // Silently fall back to localStorage
        }
    };

    const handleAcceptAll = async () => {
        setIsSaving(true);
        const record: ComplianceConsentRecord = {
            consentId: `FPB-AUTH-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
            timestamp: new Date().toISOString(),
            status: 'ACCEPTED_FULL',
            jurisdictionsAccepted: [
                'GLOBAL',
                'US_OCC_FDIC',
                'EU_GDPR_PSD2',
                'APAC_MAS_HKMA',
                'MENA_CBUAE_SAMA',
                'AFRICA_CBN_SARB',
            ],
            cookiePreferences: {
                essential: true,
                fraudBiometrics: true,
                regulatoryLedger: true,
                performanceAnalytics: true,
            },
            fraudPolicyAcknowledged: true,
            verificationHash: generateVerificationHash('FULL_ACCEPT'),
        };

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
            setExistingRecord(record);
            setHasReadFraud(true);
            await recordConsentOnServer(record);
        } finally {
            setIsSaving(false);
            setIsOpen(false);
            setIsMandatoryGate(false);
            setIsDeclinedIsolated(false);
        }
    };

    const handleSaveCustomPreferences = async () => {
        setIsSaving(true);
        const record: ComplianceConsentRecord = {
            consentId: `FPB-CUST-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
            timestamp: new Date().toISOString(),
            status: 'ACCEPTED_CUSTOM',
            jurisdictionsAccepted: [
                'GLOBAL',
                'US_OCC_FDIC',
                'EU_GDPR_PSD2',
                'APAC_MAS_HKMA',
                'MENA_CBUAE_SAMA',
                'AFRICA_CBN_SARB',
            ],
            cookiePreferences: cookiePrefs,
            fraudPolicyAcknowledged: true,
            verificationHash: generateVerificationHash('CUSTOM_ACCEPT'),
        };

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
            setExistingRecord(record);
            setHasReadFraud(true);
            await recordConsentOnServer(record);
        } finally {
            setIsSaving(false);
            setIsOpen(false);
            setIsMandatoryGate(false);
            setIsDeclinedIsolated(false);
        }
    };

    const handleDecline = async () => {
        const record: ComplianceConsentRecord = {
            consentId: `FPB-DECL-${Date.now().toString(36).toUpperCase()}`,
            timestamp: new Date().toISOString(),
            status: 'DECLINED_ISOLATED',
            jurisdictionsAccepted: [],
            cookiePreferences: {
                essential: false,
                fraudBiometrics: false,
                regulatoryLedger: false,
                performanceAnalytics: false,
            },
            fraudPolicyAcknowledged: false,
            verificationHash: generateVerificationHash('DECLINED'),
        };

        localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
        setExistingRecord(record);
        await recordConsentOnServer(record);
        setIsDeclinedIsolated(true);
        setIsMandatoryGate(true);
    };

    const handleReconsider = () => {
        setIsDeclinedIsolated(false);
        setActiveTab('fraud');
    };

    const handleDownloadPdfCertificate = () => {
        setIsGeneratingPdf(true);
        try {
            const doc = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4',
            });

            const inkDark: [number, number, number] = [15, 23, 42];
            const inkMuted: [number, number, number] = [71, 85, 105];
            const borderHairline: [number, number, number] = [203, 213, 225];
            const surfaceTint: [number, number, number] = [248, 250, 252];
            const emeraldAccent: [number, number, number] = [4, 120, 87];
            const amberAccent: [number, number, number] = [180, 83, 9];

            // Clean architectural masthead
            doc.setFillColor(inkDark[0], inkDark[1], inkDark[2]);
            doc.rect(0, 0, 210, 32, 'F');

            doc.setFont('times', 'bold');
            doc.setFontSize(17);
            doc.setTextColor(255, 255, 255);
            doc.text('FIRST PACIFIC BANK, N.A.', 14, 14);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);
            doc.setTextColor(203, 213, 225);
            doc.text(`${BANK_IDENTITY.headquarters} · ${BANK_IDENTITY.charterNumber} · ${BANK_IDENTITY.fdicCertificate} · SWIFT: ${BANK_IDENTITY.swiftBic}`, 14, 21);
            doc.text('Master Client Agreement, Multi-Jurisdiction Statutory Policy & Guardian Defense™ Attestation', 14, 26.5);

            // Document Title & Metadata
            doc.setFont('times', 'bold');
            doc.setFontSize(14);
            doc.setTextColor(inkDark[0], inkDark[1], inkDark[2]);
            doc.text('Institutional Regulatory Compliance & Fraud Directive Attestation', 14, 44);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.5);
            doc.setTextColor(inkMuted[0], inkMuted[1], inkMuted[2]);
            const dateStr = new Date().toUTCString();
            const refId = existingRecord?.consentId || `FPB-CERT-${Date.now().toString(36).toUpperCase()}`;
            doc.text(`Issued: ${dateStr}   |   Reference ID: ${refId}`, 14, 50);

            // Attestation Ledger Strip
            doc.setFillColor(surfaceTint[0], surfaceTint[1], surfaceTint[2]);
            doc.setDrawColor(borderHairline[0], borderHairline[1], borderHairline[2]);
            doc.roundedRect(14, 55, 182, 16, 1.5, 1.5, 'FD');

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.5);
            doc.setTextColor(inkDark[0], inkDark[1], inkDark[2]);
            doc.text('RECORD VERIFICATION HASH', 18, 60.5);
            doc.text('CLEARANCE STATUS', 145, 60.5);

            doc.setFont('courier', 'normal');
            doc.setFontSize(7.5);
            doc.setTextColor(inkMuted[0], inkMuted[1], inkMuted[2]);
            const certHash = existingRecord?.verificationHash || generateVerificationHash('CERT_DOWNLOAD');
            doc.text(certHash.toUpperCase(), 18, 66.5);

            doc.setFont('helvetica', 'bold');
            doc.setTextColor(emeraldAccent[0], emeraldAccent[1], emeraldAccent[2]);
            doc.text(existingRecord?.status || 'STATUTORY NOTICE', 145, 66.5);

            let currentY = 80;

            // Section I: Guardian Defense™ Fraud Directive
            doc.setDrawColor(borderHairline[0], borderHairline[1], borderHairline[2]);
            doc.setFillColor(255, 251, 235);
            doc.roundedRect(14, currentY, 182, 37, 1.5, 1.5, 'FD');

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9.5);
            doc.setTextColor(amberAccent[0], amberAccent[1], amberAccent[2]);
            doc.text('I. GUARDIAN DEFENSE™ ANTI-IMPERSONATION & REG E DIRECTIVE', 18, currentY + 6.5);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7.5);
            doc.setTextColor(51, 65, 85);
            const fraudNoticeLines = [
                '1. Non-Solicitation Mandate: First Pacific Bank, FDIC, OCC, Federal Reserve, or law enforcement will never request',
                '   OTPs, passwords, card PINs, or direct transfers to a "safe holding account" by telephone, SMS, or email.',
                '2. Zero-Liability Protection: Verified unauthorized electronic transfers receive 100% reimbursement protection',
                '   under Federal Reserve Regulation E (12 CFR Part 1005) and PSD2 Strong Customer Authentication rules.',
                '3. Remote Software Ban: Bank staff will never ask you to install AnyDesk, TeamViewer, or screen-sharing tools.',
                `4. 24/7 Global Fraud Desk: ${BANK_IDENTITY.phone} (North America) | ${BANK_IDENTITY.email}`,
            ];
            fraudNoticeLines.forEach((line, idx) => {
                doc.text(line, 18, currentY + 12.5 + idx * 3.9);
            });

            currentY += 45;

            // Section II: Master Agreement & Multi-Jurisdictional Schedule
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9.5);
            doc.setTextColor(inkDark[0], inkDark[1], inkDark[2]);
            doc.text('II. MASTER CLIENT AGREEMENT & MULTI-JURISDICTION STATUTORY FRAMEWORK', 14, currentY);
            currentY += 5;

            const frameworks = [
                {
                    jurisdiction: 'UNITED STATES (OCC / FDIC / FINCEN)',
                    statute:
                        `${BANK_IDENTITY.charterNumber}; FDIC Act 12 CFR Part 330 ($250,000 standard insurance & up to $2,500,000 IntraFi ICS® sweep coverage); Regulation E (12 CFR Part 1005); BSA/AML (31 CFR Chapter X); GLBA Financial Privacy.`,
                },
                {
                    jurisdiction: 'EUROPEAN UNION & UNITED KINGDOM (GDPR / PSD2 / FCA)',
                    statute:
                        'Regulation (EU) 2016/679 (GDPR) Art. 6(1)(b) & (c); UK Data Protection Act 2018; PSD2 Strong Customer Authentication (Dynamic Linking); UK FCA Consumer Duty; DGS (€100,000) & FSCS (£85,000) equivalency covenants.',
                },
                {
                    jurisdiction: 'ASIA-PACIFIC (MAS / HKMA)',
                    statute:
                        'Monetary Authority of Singapore Notice 655 (Cyber Hygiene) & TRM Guidelines (HSM key custody); Hong Kong Monetary Authority SPM TM-E-1 Anti-Phishing Standards & immediate outbound transfer notifications.',
                },
                {
                    jurisdiction: 'MIDDLE EAST & AFRICA (CBUAE / SAMA / CBN / SARB)',
                    statute:
                        'CBUAE Consumer Protection & DIFC Data Protection Law No. 5; SAMA Cyber Security Framework; Central Bank of Nigeria Consumer Protection & NDPR; South African Reserve Bank NPS Act & POPIA.',
                },
            ];

            frameworks.forEach((f) => {
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(8);
                doc.setTextColor(inkDark[0], inkDark[1], inkDark[2]);
                doc.text(f.jurisdiction, 14, currentY);
                currentY += 3.6;

                doc.setFont('helvetica', 'normal');
                doc.setFontSize(7.3);
                doc.setTextColor(inkMuted[0], inkMuted[1], inkMuted[2]);
                const splitText = doc.splitTextToSize(f.statute, 180);
                doc.text(splitText, 14, currentY);
                currentY += splitText.length * 3.4 + 3.2;
            });

            currentY += 4;
            doc.setDrawColor(borderHairline[0], borderHairline[1], borderHairline[2]);
            doc.line(14, currentY, 196, currentY);
            currentY += 7;

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8);
            doc.setTextColor(inkDark[0], inkDark[1], inkDark[2]);
            doc.text('III. INSTITUTIONAL GOVERNANCE & ELECTRONIC EXECUTION', 14, currentY);
            currentY += 7;

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.5);
            doc.text('Office of the General Counsel', 14, currentY);
            doc.text('Chief BSA / AML Compliance Officer', 112, currentY);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7.2);
            doc.setTextColor(inkMuted[0], inkMuted[1], inkMuted[2]);
            doc.text('Eleanor Vance, General Counsel', 14, currentY + 4);
            doc.text('Execution: 15 U.S.C. § 7001 (ESIGN) & eIDAS', 14, currentY + 8);
            doc.text('Julian M. Thorne, CAMS', 112, currentY + 4);
            doc.text('Registry: OCC-FPB-2026-COMPLIANCE', 112, currentY + 8);

            doc.setFontSize(6.8);
            doc.setTextColor(148, 163, 184);
            doc.text(
                'First Pacific Bank, N.A. · Member FDIC · Equal Housing Lender · Confidential Regulatory Record · Page 1 of 1',
                14,
                286,
            );

            doc.save(`FPB_Regulatory_Compliance_Attestation_${Date.now()}.pdf`);
        } catch (err) {
            console.error('PDF Generation Error:', err);
        } finally {
            setIsGeneratingPdf(false);
        }
    };

    if (!isOpen) {
        return null;
    }

    const activeTabMeta = TAB_ITEMS.find((t) => t.id === activeTab) || TAB_ITEMS[0];

    return (
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-2.5 sm:p-5 bg-slate-950/75 backdrop-blur-sm animate-fade-in"
            role="dialog"
            aria-modal="true"
            aria-labelledby="compliance-gate-title"
            onClick={() => {
                if (!isMandatoryGate) setIsOpen(false);
            }}
        >
            <div
                className="bg-white dark:bg-[#0D1017] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-5xl h-[94vh] sm:h-[88vh] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Institutional Masthead */}
                <header className="px-5 sm:px-7 py-4 sm:py-5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1017] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-center shrink-0">
                            <FirstPacificLogo className="w-5 h-5 text-slate-900 dark:text-white" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                                <span className="font-serif text-lg sm:text-xl font-bold tracking-tight text-slate-950 dark:text-white">
                                    First Pacific Bank, N.A.
                                </span>
                                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700 hidden sm:inline">
                                    ·
                                </span>
                                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                                    {BANK_IDENTITY.charterNumber} · {BANK_IDENTITY.fdicCertificate}
                                </span>
                            </div>
                            <h2
                                id="compliance-gate-title"
                                className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium mt-0.5 leading-snug"
                            >
                                Master Client Agreement, Multi-Jurisdiction Statutory Policy &amp; Guardian Defense™ Fraud Directive
                            </h2>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        <button
                            type="button"
                            onClick={handleDownloadPdfCertificate}
                            disabled={isGeneratingPdf}
                            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                            title="Download signed regulatory attestation PDF"
                        >
                            <DocumentCheckIcon className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                            <span>{isGeneratingPdf ? 'Preparing PDF...' : 'Download Attestation (PDF)'}</span>
                        </button>

                        {!isMandatoryGate && (
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                                aria-label="Close regulatory notice"
                            >
                                <XIcon className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </header>

                {/* Statutory Isolation View (If Declined) */}
                {isDeclinedIsolated ? (
                    <div className="flex-1 overflow-y-auto px-6 sm:px-10 py-10 flex flex-col justify-center items-center">
                        <div className="w-full max-w-2xl space-y-8">
                            <div className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-6">
                                <div className="flex items-center gap-2.5 text-amber-700 dark:text-amber-400 text-xs font-semibold">
                                    <AlertTriangleIcon className="w-4 h-4 shrink-0" />
                                    <span>Statutory Compliance Gate · Access Restricted</span>
                                </div>
                                <h3 className="font-serif text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white tracking-tight">
                                    Client Authorization Required to Access Depository Ledgers
                                </h3>
                                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                    Under U.S. Federal Reserve Regulation E (12 CFR Part 1005), OCC National Banking Standards, European GDPR (Regulation EU 2016/679 Art. 6), and MAS Cyber Hygiene Directives, chartered banks are legally prohibited from providing ledger access or payment initiation without active cryptographic session protection and statutory fraud disclosures.
                                </p>
                            </div>

                            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-b border-slate-200 dark:border-slate-800">
                                <div className="py-3.5 flex items-start justify-between gap-4">
                                    <span className="text-xs font-semibold text-slate-900 dark:text-white w-44 shrink-0">
                                        Zero Unauthorized Liability
                                    </span>
                                    <span className="text-xs text-slate-600 dark:text-slate-300 flex-1 leading-relaxed">
                                        100% reimbursement protection for verified unauthorized transfers under Regulation E and PSD2 Strong Customer Authentication.
                                    </span>
                                </div>
                                <div className="py-3.5 flex items-start justify-between gap-4">
                                    <span className="text-xs font-semibold text-slate-900 dark:text-white w-44 shrink-0">
                                        Deposit Coverage
                                    </span>
                                    <span className="text-xs text-slate-600 dark:text-slate-300 flex-1 leading-relaxed">
                                        FDIC insurance up to $250,000 per depositor, extendable to $2,500,000 via the IntraFi Insured Cash Sweep (ICS®) network.
                                    </span>
                                </div>
                                <div className="py-3.5 flex items-start justify-between gap-4">
                                    <span className="text-xs font-semibold text-slate-900 dark:text-white w-44 shrink-0">
                                        Data Stewardship
                                    </span>
                                    <span className="text-xs text-slate-600 dark:text-slate-300 flex-1 leading-relaxed">
                                        Strict banking secrecy under 12 U.S.C. § 3401; client financial records are never shared or monetized with advertising networks.
                                    </span>
                                </div>
                            </div>

                            <div className="flex flex-col sm:flex-row items-center gap-3">
                                <button
                                    type="button"
                                    onClick={handleReconsider}
                                    className="w-full sm:w-auto px-5 py-2.5 min-h-[42px] rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 font-semibold text-xs hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
                                >
                                    <CheckCircleIcon className="w-4 h-4 text-emerald-500 dark:text-emerald-700" />
                                    <span>Review Terms &amp; Authorize Access</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={handleDownloadPdfCertificate}
                                    disabled={isGeneratingPdf}
                                    className="w-full sm:w-auto px-5 py-2.5 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-semibold text-xs transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
                                >
                                    <DocumentCheckIcon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                                    <span>Download Statutory Notice (PDF)</span>
                                </button>
                            </div>

                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Compliance Desk: <a href={`mailto:${BANK_IDENTITY.email}`} className="text-slate-900 dark:text-white font-medium hover:underline">{BANK_IDENTITY.email}</a> · {BANK_IDENTITY.headquarters}
                            </p>
                        </div>
                    </div>
                ) : (
                    /* Main Split Document Layout */
                    <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                        {/* Institutional Prospectus Navigation Rail */}
                        <aside className="w-full md:w-72 bg-slate-50/80 dark:bg-slate-950/60 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between shrink-0 overflow-hidden">
                            <nav
                                aria-label="Regulatory and legal sections"
                                className="flex md:flex-col overflow-x-auto md:overflow-y-auto p-2.5 sm:p-3 gap-1"
                            >
                                {TAB_ITEMS.map((item) => {
                                    const isActive = activeTab === item.id;
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => setActiveTab(item.id)}
                                            className={`group flex items-start gap-3 px-3.5 py-2.5 rounded-xl text-left transition-colors whitespace-nowrap md:whitespace-normal shrink-0 cursor-pointer border ${
                                                isActive
                                                    ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-950 dark:text-white shadow-sm'
                                                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-900/50'
                                            }`}
                                        >
                                            <span
                                                className={`text-[11px] font-mono tabular-nums mt-0.5 shrink-0 ${
                                                    isActive
                                                        ? item.id === 'fraud'
                                                            ? 'text-amber-700 dark:text-amber-400 font-bold'
                                                            : 'text-emerald-700 dark:text-emerald-400 font-bold'
                                                        : 'text-slate-400 dark:text-slate-500'
                                                }`}
                                            >
                                                {item.index}.
                                            </span>
                                            <div className="min-w-0">
                                                <div className="text-xs font-semibold leading-tight truncate">
                                                    {item.label}
                                                </div>
                                                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight hidden md:block">
                                                    {item.subtitle}
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })}
                            </nav>

                            {/* Real Consent Record Summary (Desktop Only) */}
                            <div className="hidden md:block p-4 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                    Client Attestation Status
                                </p>
                                {existingRecord && existingRecord.status !== 'DECLINED_ISOLATED' ? (
                                    <div className="space-y-0.5">
                                        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                                            <CheckCircleIcon className="w-3.5 h-3.5 shrink-0" />
                                            <span>
                                                {existingRecord.status === 'ACCEPTED_FULL' ? 'Authorized (Full)' : 'Authorized (Custom)'}
                                            </span>
                                        </p>
                                        <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate tabular-nums">
                                            {existingRecord.consentId}
                                        </p>
                                    </div>
                                ) : (
                                    <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                                        Pending Client Authorization
                                    </p>
                                )}
                            </div>
                        </aside>

                        {/* Main Editorial Content Pane */}
                        <main className="flex-1 overflow-y-auto px-5 sm:px-8 md:px-10 py-6 sm:py-8">
                            <div className="max-w-3xl mx-auto">
                                {/* Section Breadcrumb Kicker */}
                                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                                    <span className="font-mono tabular-nums">Section {activeTabMeta.index}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{activeTabMeta.subtitle}</span>
                                </div>

                                {/* =========================================================
                                    01. GUARDIAN DEFENSE™ FRAUD DIRECTIVE
                                   ========================================================= */}
                                {activeTab === 'fraud' && (
                                    <div className="space-y-7 animate-fade-in">
                                        <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
                                            <div className="flex items-start gap-3.5">
                                                <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 flex items-center justify-center text-amber-700 dark:text-amber-400 shrink-0 mt-0.5">
                                                    <AlertTriangleIcon className="w-4 h-4" />
                                                </div>
                                                <div className="space-y-1">
                                                    <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-950 dark:text-white tracking-tight">
                                                        Guardian Defense™ Security &amp; Anti-Impersonation Directive
                                                    </h3>
                                                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                                        Mandatory depositor advisory issued pursuant to Federal Reserve Regulation E (12 CFR Part 1005) and international payment security directives.
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Primary Non-Solicitation Covenant */}
                                        <div className="space-y-3">
                                            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                                                Strict Non-Solicitation &amp; Safe-Account Prohibition
                                            </h4>
                                            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                                                First Pacific Bank, the Office of the Comptroller of the Currency (OCC), the FDIC, the Federal Reserve, and law enforcement will{' '}
                                                <strong className="font-semibold text-slate-950 dark:text-white">
                                                    never contact you by phone, SMS, or email
                                                </strong>{' '}
                                                to request a One-Time Passcode (OTP), account password, card PIN, or instruct you to transfer funds into a &quot;safe holding account&quot; to protect your balance.
                                            </p>
                                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                                Any caller asking you to move funds out of your account to secure them is attempting Authorized Push Payment (APP) fraud. When an anomaly occurs, First Pacific Bank isolates ledgers internally without moving client funds.
                                            </p>
                                        </div>

                                        {/* Three-Column Depositor Safeguards (Unnested, Hairline Divided) */}
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-5 border-y border-slate-200 dark:border-slate-800">
                                            <div className="space-y-1.5">
                                                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                                                    <ShieldCheckIcon className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                                                    <span>Zero-Liability Guarantee</span>
                                                </div>
                                                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                                    100% reimbursement for verified unauthorized transfers under Regulation E and PSD2 dynamic linking rules.
                                                </p>
                                            </div>

                                            <div className="space-y-1.5">
                                                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                                                    <LockClosedIcon className="w-4 h-4 text-slate-700 dark:text-slate-300 shrink-0" />
                                                    <span>No Remote Utilities</span>
                                                </div>
                                                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                                    Never install AnyDesk, TeamViewer, or screen-sharing software at the request of an unsolicited caller.
                                                </p>
                                            </div>

                                            <div className="space-y-1.5">
                                                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                                                    <DocumentTextIcon className="w-4 h-4 text-slate-700 dark:text-slate-300 shrink-0" />
                                                    <span>Verified Domain Channels</span>
                                                </div>
                                                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                                    Official communications originate exclusively from <span className="font-mono">{BANK_IDENTITY.website.replace(/^https?:\/\//, '')}</span> with zero embedded credential links.
                                                </p>
                                            </div>
                                        </div>

                                        {/* 24/7 Global Fraud Operations Directory with Copy Action */}
                                        <div className="space-y-3">
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                                                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                                                    24/7 Global Fraud Operations Dispatch
                                                </h4>
                                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                                    Immediate ledger freeze &amp; incident verification
                                                </span>
                                            </div>

                                            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                                                {[
                                                    {
                                                        id: 'us_hotline',
                                                        region: 'North America Toll-Free',
                                                        value: BANK_IDENTITY.phone,
                                                        icon: PhoneIcon,
                                                    },
                                                    {
                                                        id: 'emea_hotline',
                                                        region: 'EMEA & International Desk',
                                                        value: '+44 20 7946 0921',
                                                        icon: GlobeAmericasIcon,
                                                    },
                                                    {
                                                        id: 'cyber_email',
                                                        region: 'Direct Cyber & Impersonation Desk',
                                                        value: BANK_IDENTITY.email,
                                                        icon: ServerIcon,
                                                    },
                                                ].map((channel) => {
                                                    const ChannelIcon = channel.icon;
                                                    const isCopied = copiedField === channel.id;
                                                    return (
                                                        <div
                                                            key={channel.id}
                                                            className="px-4 py-3 flex items-center justify-between gap-4 bg-white dark:bg-slate-900/40"
                                                        >
                                                            <div className="flex items-center gap-3 min-w-0">
                                                                <ChannelIcon className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                                                                <div className="min-w-0">
                                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                                        {channel.region}
                                                                    </p>
                                                                    <p className="text-xs sm:text-sm font-mono font-semibold text-slate-900 dark:text-white tabular-nums truncate">
                                                                        {channel.value}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleCopy(channel.value, channel.id)}
                                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                                                            >
                                                                <CopyIcon className="w-3.5 h-3.5" />
                                                                <span>{isCopied ? 'Copied' : 'Copy'}</span>
                                                            </button>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {/* Explicit Depositor Acknowledgment Toggle */}
                                        <label className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={hasReadFraud}
                                                onChange={(e) => setHasReadFraud(e.target.checked)}
                                                className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-emerald-700 focus:ring-emerald-600 cursor-pointer"
                                            />
                                            <span className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                                                I acknowledge the Guardian Defense™ Anti-Impersonation Directive and understand that First Pacific Bank will never ask for passcodes, remote device access, or protective asset transfers.
                                            </span>
                                        </label>
                                    </div>
                                )}

                                {/* =========================================================
                                    02. MASTER CLIENT AGREEMENT
                                   ========================================================= */}
                                {activeTab === 'terms' && (
                                    <div className="space-y-6 animate-fade-in">
                                        <div className="border-b border-slate-200 dark:border-slate-800 pb-5 space-y-1.5">
                                            <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-950 dark:text-white tracking-tight">
                                                Master Client Banking &amp; Custody Agreement
                                            </h3>
                                            <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                                                Document Ref. FPB-MCA-2026-R4 · Enforceable under 15 U.S.C. § 7001 (ESIGN) &amp; Regulation (EU) 910/2014 (eIDAS)
                                            </p>
                                        </div>

                                        {/* Key Fiduciary Terms Strip */}
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-b border-slate-200 dark:border-slate-800">
                                            <div>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400">Asset Custody</p>
                                                <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                                                    1:1 Segregated Vault
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400">Clearing Rails</p>
                                                <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                                                    Fedwire · SEPA · ISO 20022
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400">Privacy Statute</p>
                                                <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white mt-0.5 font-mono tabular-nums">
                                                    12 U.S.C. § 3401
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400">Dispute Window</p>
                                                <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white mt-0.5 font-mono tabular-nums">
                                                    60 Calendar Days
                                                </p>
                                            </div>
                                        </div>

                                        {/* Numbered Legal Articles */}
                                        <div className="divide-y divide-slate-200 dark:divide-slate-800">
                                            {[
                                                {
                                                    id: 'mca_1',
                                                    number: 'Article 1',
                                                    title: 'Fiduciary Undertaking & Segregated Asset Custody',
                                                    body: 'First Pacific Bank, N.A. ("the Bank") acknowledges its statutory duties as a nationally chartered depository institution. Client liquid reserves, sovereign treasury securities, foreign currency balances, and custodial assets are maintained under segregated dual-custody books and are never commingled with proprietary trading or leveraged bank-balance-sheet positions.',
                                                },
                                                {
                                                    id: 'mca_2',
                                                    number: 'Article 2',
                                                    title: 'Electronic Fund Transfers & Real-Time Gross Settlement',
                                                    body: 'Outgoing domestic Fedwire, FedNow, Automated Clearing House (ACH), CHAPS, SEPA Instant, and cross-border SWIFT MT103 / ISO 20022 payment orders initiated through this portal undergo cryptographic signature verification, OFAC/EBA/UN sanctions screening, and automated velocity risk controls prior to final settlement.',
                                                },
                                                {
                                                    id: 'mca_3',
                                                    number: 'Article 3',
                                                    title: 'Financial Privacy & Statutory Subpoena Governance',
                                                    body: 'Pursuant to the Right to Financial Privacy Act (12 U.S.C. § 3401) and applicable international banking confidentiality laws, the Bank prohibits disclosure of client balances, holdings, or transaction records to private third parties, except where strictly compelled by a verified judicial order or supervisory regulatory mandate.',
                                                },
                                                {
                                                    id: 'mca_4',
                                                    number: 'Article 4',
                                                    title: 'Electronic Statements, Tax Disclosures & Binding Assent',
                                                    body: 'By authenticating into this portal and authorizing this Agreement, you consent under the federal ESIGN Act and eIDAS to receive periodic account statements, fee schedules, tax reporting documents (IRS Forms 1099-INT and 1042-S), and statutory change-in-terms notices electronically.',
                                                },
                                                {
                                                    id: 'mca_5',
                                                    number: 'Article 5',
                                                    title: 'Error Resolution & Depositor Claim Timelines',
                                                    body: 'If you identify an unauthorized transfer or ledger discrepancy, notify the Bank within sixty (60) calendar days of statement availability. Provisional ledger credit is typically issued within ten (10) business days while formal investigation concludes under Regulation E guidelines.',
                                                },
                                            ].map((article) => {
                                                const isExpanded = !!expandedArticleIds[article.id];
                                                return (
                                                    <div key={article.id} className="py-4 first:pt-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => toggleArticle(article.id)}
                                                            className="w-full flex items-center justify-between gap-4 text-left cursor-pointer group"
                                                            aria-expanded={isExpanded}
                                                        >
                                                            <div className="flex items-baseline gap-3 min-w-0">
                                                                <span className="text-xs font-mono text-slate-400 dark:text-slate-500 shrink-0 tabular-nums">
                                                                    {article.number}
                                                                </span>
                                                                <h4 className="text-sm font-semibold text-slate-900 dark:text-white group-hover:underline">
                                                                    {article.title}
                                                                </h4>
                                                            </div>
                                                            <span className="text-xs font-mono text-slate-400 dark:text-slate-500 shrink-0">
                                                                {isExpanded ? '−' : '+'}
                                                            </span>
                                                        </button>
                                                        {isExpanded && (
                                                            <p className="mt-2.5 pl-0 sm:pl-[68px] text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                                                {article.body}
                                                            </p>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* =========================================================
                                    03. UNITED STATES (OCC / FDIC / REG E)
                                   ========================================================= */}
                                {activeTab === 'us' && (
                                    <div className="space-y-6 animate-fade-in">
                                        <div className="border-b border-slate-200 dark:border-slate-800 pb-5 space-y-1.5">
                                            <div className="flex items-center gap-2.5">
                                                <BankIcon className="w-5 h-5 text-slate-700 dark:text-slate-300 shrink-0" />
                                                <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-950 dark:text-white tracking-tight">
                                                    United States Statutory &amp; Depository Framework
                                                </h3>
                                            </div>
                                            <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                                                {BANK_IDENTITY.charterNumber} · {BANK_IDENTITY.fdicCertificate} · ABA Routing {BANK_IDENTITY.routingNumber}
                                            </p>
                                        </div>

                                        {/* Regulatory Schedule */}
                                        <dl className="divide-y divide-slate-200 dark:divide-slate-800 border-b border-slate-200 dark:border-slate-800 text-xs sm:text-sm">
                                            <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                                                <dt className="font-medium text-slate-500 dark:text-slate-400">Primary Prudential Regulator</dt>
                                                <dd className="sm:col-span-2 font-semibold text-slate-900 dark:text-white">
                                                    Office of the Comptroller of the Currency (OCC)
                                                </dd>
                                            </div>
                                            <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                                                <dt className="font-medium text-slate-500 dark:text-slate-400">Standard FDIC Coverage</dt>
                                                <dd className="sm:col-span-2 font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                                                    $250,000.00 per depositor, per ownership category (12 CFR Part 330)
                                                </dd>
                                            </div>
                                            <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                                                <dt className="font-medium text-slate-500 dark:text-slate-400">IntraFi ICS® Network Cap</dt>
                                                <dd className="sm:col-span-2 font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                                                    Up to $2,500,000.00 aggregate insured sweep liquidity
                                                </dd>
                                            </div>
                                        </dl>

                                        <div className="space-y-5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                            <div className="space-y-1.5">
                                                <h4 className="font-semibold text-slate-900 dark:text-white">
                                                    Federal Deposit Insurance Corporation (FDIC) &amp; ICS® Sweep Program
                                                </h4>
                                                <p>
                                                    Eligible cash balances held in First Pacific Bank checking, savings, and money market accounts are insured up to $250,000 under 12 CFR Part 330. For private-wealth and institutional accounts exceeding $250,000, our automated Insured Cash Sweep (ICS®) places excess funds across participating FDIC-insured network banks, extending combined deposit protection up to $2,500,000 under a single consolidated statement.
                                                </p>
                                            </div>

                                            <div className="space-y-1.5">
                                                <h4 className="font-semibold text-slate-900 dark:text-white">
                                                    Regulation E Electronic Fund Transfer Disclosures (12 CFR Part 1005)
                                                </h4>
                                                <p>
                                                    Clients receive immediate digital confirmation receipts and monthly periodic statements for every electronic transfer. Verified unauthorized transfers or compromised credentials reported within statutory windows are covered by our 100% Zero-Liability Protection guarantee.
                                                </p>
                                            </div>

                                            <div className="space-y-1.5">
                                                <h4 className="font-semibold text-slate-900 dark:text-white">
                                                    Bank Secrecy Act (BSA) &amp; USA PATRIOT Act (31 CFR Chapter X)
                                                </h4>
                                                <p>
                                                    To safeguard the U.S. financial system against illicit finance, Federal law mandates that all depository institutions obtain, verify, and record government-issued identity credentials and beneficial ownership records prior to account activation or high-value wire clearing.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* =========================================================
                                    04. EUROPE & UK (GDPR / PSD2 / FCA)
                                   ========================================================= */}
                                {activeTab === 'eu' && (
                                    <div className="space-y-6 animate-fade-in">
                                        <div className="border-b border-slate-200 dark:border-slate-800 pb-5 space-y-1.5">
                                            <div className="flex items-center gap-2.5">
                                                <GlobeAmericasIcon className="w-5 h-5 text-slate-700 dark:text-slate-300 shrink-0" />
                                                <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-950 dark:text-white tracking-tight">
                                                    European Union &amp; United Kingdom Regulatory Provisions
                                                </h3>
                                            </div>
                                            <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                                                Regulation (EU) 2016/679 (GDPR) · UK Data Protection Act 2018 · PSD2 / PSD3 RTS on SCA
                                            </p>
                                        </div>

                                        <dl className="divide-y divide-slate-200 dark:divide-slate-800 border-b border-slate-200 dark:border-slate-800 text-xs sm:text-sm">
                                            <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                                                <dt className="font-medium text-slate-500 dark:text-slate-400">EU Deposit Guarantee (DGS)</dt>
                                                <dd className="sm:col-span-2 font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                                                    €100,000.00 statutory equivalence standard
                                                </dd>
                                            </div>
                                            <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                                                <dt className="font-medium text-slate-500 dark:text-slate-400">UK FSCS Protection Reference</dt>
                                                <dd className="sm:col-span-2 font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                                                    £85,000.00 eligible depositor benchmark
                                                </dd>
                                            </div>
                                            <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                                                <dt className="font-medium text-slate-500 dark:text-slate-400">Authentication Standard</dt>
                                                <dd className="sm:col-span-2 font-semibold text-slate-900 dark:text-white">
                                                    PSD2 Strong Customer Authentication (Dynamic Linking)
                                                </dd>
                                            </div>
                                        </dl>

                                        <div className="space-y-5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                            <div className="space-y-1.5">
                                                <h4 className="font-semibold text-slate-900 dark:text-white">
                                                    GDPR Lawful Processing Basis &amp; Data Subject Rights
                                                </h4>
                                                <p>
                                                    Pursuant to Article 6(1)(b) (contractual performance) and Article 6(1)(c) (statutory compliance), First Pacific Bank processes client identity records solely for account administration and anti-money-laundering oversight. EEA and UK clients hold full rights of access, rectification, restriction, and machine-readable portability under GDPR Chapter III.
                                                </p>
                                            </div>

                                            <div className="space-y-1.5">
                                                <h4 className="font-semibold text-slate-900 dark:text-white">
                                                    Strong Customer Authentication (SCA) &amp; Dynamic Linking
                                                </h4>
                                                <p>
                                                    In accordance with Directive (EU) 2015/2366 (PSD2), every payment initiation requires two independent authentication factors across Knowledge (PIN/password), Possession (hardware or session key), and Inherence (biometric proof). Dynamic linking binds each one-time challenge directly to the exact transfer amount and payee IBAN.
                                                </p>
                                            </div>

                                            <div className="space-y-1.5">
                                                <h4 className="font-semibold text-slate-900 dark:text-white">
                                                    UK Financial Conduct Authority (FCA) Consumer Duty
                                                </h4>
                                                <p>
                                                    For UK-domiciled clients, the Bank adheres to the FCA Consumer Duty framework, ensuring transparent fee disclosures, friction-free customer support, and demonstrable good-faith alignment with client wealth preservation objectives.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* =========================================================
                                    05. ASIA-PACIFIC (MAS / HKMA)
                                   ========================================================= */}
                                {activeTab === 'apac' && (
                                    <div className="space-y-6 animate-fade-in">
                                        <div className="border-b border-slate-200 dark:border-slate-800 pb-5 space-y-1.5">
                                            <div className="flex items-center gap-2.5">
                                                <ServerIcon className="w-5 h-5 text-slate-700 dark:text-slate-300 shrink-0" />
                                                <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-950 dark:text-white tracking-tight">
                                                    Asia-Pacific Supervisory Framework (Singapore &amp; Hong Kong)
                                                </h3>
                                            </div>
                                            <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                                                MAS Notice 655 (Cyber Hygiene) · MAS TRM Guidelines · HKMA SPM TM-E-1
                                            </p>
                                        </div>

                                        <dl className="divide-y divide-slate-200 dark:divide-slate-800 border-b border-slate-200 dark:border-slate-800 text-xs sm:text-sm">
                                            <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                                                <dt className="font-medium text-slate-500 dark:text-slate-400">Singapore SDIC Benchmark</dt>
                                                <dd className="sm:col-span-2 font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                                                    S$100,000.00 per eligible depositor
                                                </dd>
                                            </div>
                                            <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                                                <dt className="font-medium text-slate-500 dark:text-slate-400">Hong Kong DPS Benchmark</dt>
                                                <dd className="sm:col-span-2 font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                                                    HK$800,000.00 statutory protection cap
                                                </dd>
                                            </div>
                                            <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                                                <dt className="font-medium text-slate-500 dark:text-slate-400">Cryptographic Custody</dt>
                                                <dd className="sm:col-span-2 font-semibold text-slate-900 dark:text-white">
                                                    FIPS 140-3 Hardware Security Modules (HSM)
                                                </dd>
                                            </div>
                                        </dl>

                                        <div className="space-y-5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                            <div className="space-y-1.5">
                                                <h4 className="font-semibold text-slate-900 dark:text-white">
                                                    Monetary Authority of Singapore (MAS) TRM &amp; Notice 655 Compliance
                                                </h4>
                                                <p>
                                                    Our APAC settlement nodes align with MAS Technology Risk Management (TRM) Guidelines and Cyber Hygiene Notice 655. Privileged treasury operations are enforced via Hardware Security Modules (HSM), multi-factor administrative quorums, and continuous anomaly detection.
                                                </p>
                                            </div>

                                            <div className="space-y-1.5">
                                                <h4 className="font-semibold text-slate-900 dark:text-white">
                                                    HKMA Electronic Banking &amp; Anti-Phishing Standards (TM-E-1)
                                                </h4>
                                                <p>
                                                    In strict adherence to Hong Kong Monetary Authority Supervisory Policy Manual TM-E-1, First Pacific Bank never embeds clickable login hyperlinks in SMS or transaction alerts. Outbound remittances exceeding HK$10,000 (or FX equivalent) generate real-time push and email notifications.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* =========================================================
                                    06. MIDDLE EAST & AFRICA (CBUAE / SAMA / CBN / SARB)
                                   ========================================================= */}
                                {activeTab === 'mena_africa' && (
                                    <div className="space-y-6 animate-fade-in">
                                        <div className="border-b border-slate-200 dark:border-slate-800 pb-5 space-y-1.5">
                                            <div className="flex items-center gap-2.5">
                                                <BuildingOfficeIconWrapper className="w-5 h-5 text-slate-700 dark:text-slate-300 shrink-0" />
                                                <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-950 dark:text-white tracking-tight">
                                                    Middle East &amp; Africa Regulatory Directives
                                                </h3>
                                            </div>
                                            <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                                                CBUAE &amp; DIFC Law No. 5 · SAMA Cyber Security · CBN Consumer Protection · SARB POPIA
                                            </p>
                                        </div>

                                        <div className="space-y-5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                            <div className="space-y-1.5">
                                                <h4 className="font-semibold text-slate-900 dark:text-white">
                                                    Central Bank of the UAE (CBUAE) &amp; DIFC Data Protection Law No. 5
                                                </h4>
                                                <p>
                                                    Cross-border treasury corridors serving UAE and DIFC private clients comply with CBUAE Consumer Protection Regulations and DIFC Data Protection Law No. 5 of 2020, maintaining segregated fiduciary accounts and bank-grade data residency encryption.
                                                </p>
                                            </div>

                                            <div className="space-y-1.5">
                                                <h4 className="font-semibold text-slate-900 dark:text-white">
                                                    Saudi Central Bank (SAMA) Cyber Security Framework
                                                </h4>
                                                <p>
                                                    Regional settlement linkages with GCC clearing hubs (BUNA and GCC-RTGS) adhere to SAMA cyber resilience standards, enforcing dual-custody sign-off and out-of-band verification for institutional disbursements.
                                                </p>
                                            </div>

                                            <div className="space-y-1.5">
                                                <h4 className="font-semibold text-slate-900 dark:text-white">
                                                    Central Bank of Nigeria (CBN) &amp; South African Reserve Bank (SARB)
                                                </h4>
                                                <p>
                                                    Operating in compliance with the CBN Consumer Protection Framework, Nigeria Data Protection Act (NDPA), SARB National Payment System Act 78, and South Africa&apos;s Protection of Personal Information Act (POPIA), client consent records and transaction ledgers undergo continuous audit for transparent fee disclosure and rapid dispute resolution.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* =========================================================
                                    07. PRIVACY & SESSION TELEMETRY CONTROLS
                                   ========================================================= */}
                                {activeTab === 'cookies' && (
                                    <div className="space-y-6 animate-fade-in">
                                        <div className="border-b border-slate-200 dark:border-slate-800 pb-5 space-y-1.5">
                                            <div className="flex items-center gap-2.5">
                                                <LockClosedIcon className="w-5 h-5 text-slate-700 dark:text-slate-300 shrink-0" />
                                                <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-950 dark:text-white tracking-tight">
                                                    Cryptographic Session &amp; Telemetry Preferences
                                                </h3>
                                            </div>
                                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                                                Manage how security tokens, fraud heuristics, and display preferences operate during your banking session.
                                            </p>
                                        </div>

                                        <div className="divide-y divide-slate-200 dark:divide-slate-800">
                                            {/* Control 1 */}
                                            <div className="py-5 first:pt-2 flex items-start justify-between gap-6">
                                                <div className="space-y-1 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                                            Essential Banking Cryptography &amp; Session Tokens
                                                        </span>
                                                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                                                        <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                                            Required (Always Active)
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                                        Mandated by banking security regulations for HSM session tokens, CSRF anti-forgery verification, and TLS 1.3 handshake integrity.
                                                    </p>
                                                </div>
                                                <div className="pt-0.5 shrink-0">
                                                    <div
                                                        aria-label="Essential Banking Cryptography is always enabled"
                                                        className="w-11 h-6 rounded-full bg-emerald-700 dark:bg-emerald-600 relative opacity-80 cursor-not-allowed"
                                                    >
                                                        <span className="absolute top-0.5 left-[22px] w-5 h-5 rounded-full bg-white shadow-sm" />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Control 2 */}
                                            <div className="py-5 flex items-start justify-between gap-6">
                                                <div className="space-y-1 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                                            Guardian Defense™ Anomaly &amp; Fraud Biometrics
                                                        </span>
                                                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                                                        <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                                                            Recommended
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                                        Evaluates device fingerprint integrity and anomalous IP velocity to detect credential takeover and block unauthorized wire initiation.
                                                    </p>
                                                </div>
                                                <label className="relative inline-flex items-center cursor-pointer pt-0.5 shrink-0">
                                                    <input
                                                        type="checkbox"
                                                        aria-label="Toggle Guardian Defense anomaly biometrics"
                                                        checked={cookiePrefs.fraudBiometrics}
                                                        onChange={(e) =>
                                                            setCookiePrefs((p) => ({ ...p, fraudBiometrics: e.target.checked }))
                                                        }
                                                        className="sr-only peer"
                                                    />
                                                    <div className="w-11 h-6 bg-slate-300 dark:bg-slate-700 peer-focus-visible:ring-2 peer-focus-visible:ring-slate-900 dark:peer-focus-visible:ring-white rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[4px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:shadow-sm after:transition-transform peer-checked:bg-slate-900 dark:peer-checked:bg-emerald-500" />
                                                </label>
                                            </div>

                                            {/* Control 3 */}
                                            <div className="py-5 flex items-start justify-between gap-6">
                                                <div className="space-y-1 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                                            Cross-Border Regulatory Ledger &amp; Audit Sync
                                                        </span>
                                                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                                                        <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                                                            Recommended
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                                        Synchronizes ISO 20022 clearing references, FATCA/CRS tax reporting flags, and immutable audit entries across clearing nodes.
                                                    </p>
                                                </div>
                                                <label className="relative inline-flex items-center cursor-pointer pt-0.5 shrink-0">
                                                    <input
                                                        type="checkbox"
                                                        aria-label="Toggle cross-border regulatory ledger sync"
                                                        checked={cookiePrefs.regulatoryLedger}
                                                        onChange={(e) =>
                                                            setCookiePrefs((p) => ({ ...p, regulatoryLedger: e.target.checked }))
                                                        }
                                                        className="sr-only peer"
                                                    />
                                                    <div className="w-11 h-6 bg-slate-300 dark:bg-slate-700 peer-focus-visible:ring-2 peer-focus-visible:ring-slate-900 dark:peer-focus-visible:ring-white rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[4px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:shadow-sm after:transition-transform peer-checked:bg-slate-900 dark:peer-checked:bg-emerald-500" />
                                                </label>
                                            </div>

                                            {/* Control 4 */}
                                            <div className="py-5 last:pb-2 flex items-start justify-between gap-6">
                                                <div className="space-y-1 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                                            Portfolio Display &amp; Currency Matrix Preferences
                                                        </span>
                                                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                                                        <span className="text-xs text-slate-500 dark:text-slate-400">
                                                            Optional
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                                        Retains preferred base reporting currency, display density, and portfolio yield formatting between sessions.
                                                    </p>
                                                </div>
                                                <label className="relative inline-flex items-center cursor-pointer pt-0.5 shrink-0">
                                                    <input
                                                        type="checkbox"
                                                        aria-label="Toggle portfolio display preferences"
                                                        checked={cookiePrefs.performanceAnalytics}
                                                        onChange={(e) =>
                                                            setCookiePrefs((p) => ({
                                                                ...p,
                                                                performanceAnalytics: e.target.checked,
                                                            }))
                                                        }
                                                        className="sr-only peer"
                                                    />
                                                    <div className="w-11 h-6 bg-slate-300 dark:bg-slate-700 peer-focus-visible:ring-2 peer-focus-visible:ring-slate-900 dark:peer-focus-visible:ring-white rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[4px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:shadow-sm after:transition-transform peer-checked:bg-slate-900 dark:peer-checked:bg-emerald-500" />
                                                </label>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </main>
                    </div>
                )}

                {/* Institutional Sign-Off Action Footer */}
                {!isDeclinedIsolated && (
                    <footer className="px-5 sm:px-7 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/70 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shrink-0">
                        <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                            <LockClosedIcon className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                            <span>
                                By continuing, you confirm receipt of the Master Client Agreement, FDIC/ICS disclosures, and Guardian Defense™ advisory.
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-2.5 shrink-0">
                            <button
                                type="button"
                                onClick={handleDecline}
                                className="px-4 py-2 min-h-[40px] rounded-xl border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-transparent text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                            >
                                Decline &amp; Restrict Access
                            </button>

                            {activeTab === 'cookies' ? (
                                <button
                                    type="button"
                                    onClick={handleSaveCustomPreferences}
                                    disabled={isSaving}
                                    className="px-4 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                                >
                                    {isSaving ? 'Saving...' : 'Save Preferences'}
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('cookies')}
                                    className="px-4 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                                >
                                    Privacy Controls
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={handleAcceptAll}
                                disabled={isSaving}
                                className="px-5 py-2 min-h-[40px] rounded-xl bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
                            >
                                <CheckCircleIcon className="w-4 h-4 text-emerald-400 dark:text-emerald-700 shrink-0" />
                                <span>{isSaving ? 'Authorizing...' : 'Accept & Authorize Access'}</span>
                            </button>
                        </div>
                    </footer>
                )}
            </div>
        </div>
    );
};

const BuildingOfficeIconWrapper: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
        />
    </svg>
);

export const openComplianceGate = (tab: ComplianceGateTab = 'fraud') => {
    window.dispatchEvent(new CustomEvent('OPEN_COMPLIANCE_GATE', { detail: { tab } }));
};
