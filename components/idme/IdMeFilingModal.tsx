import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, FileText, Loader2, Printer, ShieldCheck, X } from 'lucide-react';
import { NotificationType } from '../../types';
import {
  IDME_COUNTRIES,
  IDME_LOCATIONS,
  IDME_PROGRAMS,
  IdMeFiling,
  IdMeProgramId,
  appendIdMeFiling,
  getIdMeProgram,
  getMatchingAgencies,
  loadIdMeFilings,
} from './IdMeCatalog';
import { IdMeCardArt } from './IdMeCardArt';

interface IdMeFilingModalProps {
  isOpen: boolean;
  initialProgram?: IdMeProgramId;
  initialTab?: 'file' | 'wallet';
  userName?: string;
  userEmail?: string;
  onClose: () => void;
  onFiled?: (filing: IdMeFiling) => void;
  addNotification?: (type: NotificationType, title: string, message: string) => void;
}

const escapeHtml = (value: string) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const IdMeFilingModal: React.FC<IdMeFilingModalProps> = ({
  isOpen,
  initialProgram = 'government',
  initialTab = 'file',
  userName = '',
  userEmail = '',
  onClose,
  onFiled,
  addNotification,
}) => {
  const [tab, setTab] = useState<'file' | 'wallet'>(initialTab);
  const [step, setStep] = useState<'configure' | 'verify' | 'review' | 'processing' | 'done'>('configure');
  const [programId, setProgramId] = useState<IdMeProgramId>(initialProgram);
  const [country, setCountry] = useState<string>('United States');
  const [stateRegion, setStateRegion] = useState<string>('Alabama');
  const [city, setCity] = useState<string>('Guntersville');
  const [useCustomAgency, setUseCustomAgency] = useState(false);
  const [selectedAgencyId, setSelectedAgencyId] = useState<string>('');
  const [customAgencyName, setCustomAgencyName] = useState('');
  const [purpose, setPurpose] = useState('');

  const [fullName, setFullName] = useState(userName);
  const [email, setEmail] = useState(userEmail);
  const [documentType, setDocumentType] = useState('');
  const [documentLast4, setDocumentLast4] = useState('');
  const [note, setNote] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);

  const [error, setError] = useState('');
  const [activeFiling, setActiveFiling] = useState<IdMeFiling | null>(null);
  const [filings, setFilings] = useState<IdMeFiling[]>([]);
  const [copiedRef, setCopiedRef] = useState<string | null>(null);

  const program = getIdMeProgram(programId);
  const statesForCountry = useMemo(
    () => Object.keys(IDME_LOCATIONS[country] || {}),
    [country]
  );
  const citiesForState = useMemo(
    () => IDME_LOCATIONS[country]?.[stateRegion] || [],
    [country, stateRegion]
  );
  const agencies = useMemo(
    () => getMatchingAgencies(programId, country, stateRegion, city),
    [programId, country, stateRegion, city]
  );

  // Initialize when opened
  useEffect(() => {
    if (!isOpen) return;
    setTab(initialTab);
    setProgramId(initialProgram);
    setStep('configure');
    setError('');
    setActiveFiling(null);
    setUseCustomAgency(false);
    setCustomAgencyName('');
    setDocumentLast4('');
    setNote('');
    setConsentChecked(false);
    setFullName(userName || '');
    setEmail(userEmail || '');
    const prog = getIdMeProgram(initialProgram);
    setPurpose(prog.purposes[0] || '');
    setDocumentType(prog.documentTypes[0] || '');
    setFilings(loadIdMeFilings());
  }, [isOpen, initialProgram, initialTab, userName, userEmail]);

  // Keep state/city valid when country changes
  useEffect(() => {
    if (!statesForCountry.includes(stateRegion)) {
      const nextState = statesForCountry[0] || '';
      setStateRegion(nextState);
      setCity(IDME_LOCATIONS[country]?.[nextState]?.[0] || '');
    }
  }, [country, statesForCountry, stateRegion]);

  useEffect(() => {
    if (!citiesForState.includes(city)) {
      setCity(citiesForState[0] || '');
    }
  }, [citiesForState, city]);

  useEffect(() => {
    if (agencies.length > 0 && !agencies.some((a) => a.id === selectedAgencyId)) {
      setSelectedAgencyId(agencies[0].id);
    }
  }, [agencies, selectedAgencyId]);

  useEffect(() => {
    if (!program.purposes.includes(purpose)) {
      setPurpose(program.purposes[0] || '');
    }
    if (!program.documentTypes.includes(documentType)) {
      setDocumentType(program.documentTypes[0] || '');
    }
  }, [program, purpose, documentType]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && step !== 'processing') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, step, onClose]);

  if (!isOpen) return null;

  const activeAgencyName = useCustomAgency
    ? customAgencyName.trim()
    : agencies.find((a) => a.id === selectedAgencyId)?.name || agencies[0]?.name || '';
  const selectedTurnaround = useCustomAgency
    ? '1–2 business days'
    : agencies.find((a) => a.id === selectedAgencyId)?.turnaround || 'Same day';
  const locationText = [city, stateRegion, country].filter(Boolean).join(', ');

  const handleNextFromConfigure = () => {
    setError('');
    if (!activeAgencyName) {
      setError('Select or enter an agency or office name.');
      return;
    }
    setStep('verify');
  };

  const handleNextFromVerify = () => {
    setError('');
    if (fullName.trim().length < 2) {
      setError('Enter your legal full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid contact email.');
      return;
    }
    const cleanLast4 = documentLast4.replace(/[^a-zA-Z0-9]/g, '');
    if (cleanLast4.length < 4) {
      setError('Enter the last 4 characters of your document or reference ID.');
      return;
    }
    if (!consentChecked) {
      setError('Confirm your filing packet authorization to continue.');
      return;
    }
    setStep('review');
  };

  const handleSubmitFiling = () => {
    setError('');
    setStep('processing');
    window.setTimeout(() => {
      const now = new Date();
      const reference = `IDM-${Date.now().toString().slice(-8)}`;
      const cleanLast4 = documentLast4.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase();
      const nextFiling: IdMeFiling = {
        id: `idme_${programId}_${Date.now()}`,
        reference,
        programId,
        programName: program.name,
        agencyName: activeAgencyName,
        purpose,
        country,
        state: stateRegion,
        city,
        fullName: fullName.trim(),
        email: email.trim(),
        documentType,
        documentLast4: cleanLast4,
        note: note.trim() || undefined,
        status: 'Filed & Verified',
        filedAt: now.toISOString(),
      };

      const updated = appendIdMeFiling(nextFiling);
      setFilings(updated);
      setActiveFiling(nextFiling);
      onFiled?.(nextFiling);
      addNotification?.(
        NotificationType.SECURITY,
        `ID.me packet filed · ${program.shortName}`,
        `${activeAgencyName} filing saved locally with confirmation reference ${reference}.`
      );
      setStep('done');
    }, 650);
  };

  const handleCopyRef = (ref: string) => {
    navigator.clipboard.writeText(ref);
    setCopiedRef(ref);
    window.setTimeout(() => setCopiedRef(null), 1800);
  };

  const handlePrintFiling = (filing: IdMeFiling) => {
    const frame = document.createElement('iframe');
    frame.style.position = 'fixed';
    frame.style.width = '0';
    frame.style.height = '0';
    frame.style.border = '0';
    document.body.appendChild(frame);
    const doc = frame.contentWindow?.document;
    if (!doc) return;
    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head><title>ID.me Filing Packet — ${escapeHtml(filing.reference)}</title></head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; max-width: 540px; margin: 40px auto; color: #0f172a; padding: 24px;">
          <p style="font-size: 12px; color: #64748b; margin: 0 0 6px;">First Pacific Bank · ID.me Identity &amp; Filing Record</p>
          <h1 style="font-size: 22px; margin: 0 0 18px;">${escapeHtml(filing.agencyName)}</h1>
          <div style="border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 14px 0; margin-bottom: 18px;">
            <p style="margin: 0 0 4px; font-size: 12px; color: #64748b;">Confirmation reference</p>
            <p style="margin: 0; font-family: monospace; font-size: 18px; font-weight: 700;">${escapeHtml(filing.reference)}</p>
          </div>
          <p style="font-size: 13px; margin: 6px 0;"><strong>Program:</strong> ${escapeHtml(filing.programName)}</p>
          <p style="font-size: 13px; margin: 6px 0;"><strong>Purpose:</strong> ${escapeHtml(filing.purpose)}</p>
          <p style="font-size: 13px; margin: 6px 0;"><strong>Jurisdiction:</strong> ${escapeHtml([filing.city, filing.state, filing.country].filter(Boolean).join(', '))}</p>
          <p style="font-size: 13px; margin: 6px 0;"><strong>Holder:</strong> ${escapeHtml(filing.fullName)}</p>
          <p style="font-size: 13px; margin: 6px 0;"><strong>Contact:</strong> ${escapeHtml(filing.email)}</p>
          <p style="font-size: 13px; margin: 6px 0;"><strong>Document:</strong> ${escapeHtml(filing.documentType)} (•••• ${escapeHtml(filing.documentLast4)})</p>
          ${filing.note ? `<p style="font-size: 13px; margin: 6px 0;"><strong>Note:</strong> ${escapeHtml(filing.note)}</p>` : ''}
          <p style="font-size: 13px; margin: 6px 0;"><strong>Status:</strong> ${escapeHtml(filing.status)}</p>
          <p style="font-size: 13px; margin: 6px 0;"><strong>Filed:</strong> ${escapeHtml(new Date(filing.filedAt).toLocaleString())}</p>
          <p style="font-size: 11px; color: #475569; margin-top: 22px;">Only the last 4 characters of your document reference are stored in this filing packet.</p>
        </body>
      </html>
    `);
    doc.close();
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    window.setTimeout(() => document.body.removeChild(frame), 1500);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center p-0 sm:p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={() => step !== 'processing' && onClose()}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
        />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-full max-w-[500px] max-h-[92vh] bg-white dark:bg-[#0f141d] border border-slate-200 dark:border-slate-800 rounded-t-2xl sm:rounded-2xl shadow-xl flex flex-col overflow-hidden text-slate-900 dark:text-slate-100"
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
                {tab === 'wallet'
                  ? 'ID.me Identity Wallet'
                  : step === 'review'
                    ? 'Review ID.me filing'
                    : step === 'done'
                      ? 'Filing packet saved'
                      : 'ID.me verification & filing'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Direct in-bank preparation · Masked reference storage
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800/80 p-0.5 text-[11px] font-medium">
                <button
                  type="button"
                  onClick={() => setTab('file')}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    tab === 'file'
                      ? 'bg-white dark:bg-[#0f141d] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  File
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilings(loadIdMeFilings());
                    setTab('wallet');
                  }}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    tab === 'wallet'
                      ? 'bg-white dark:bg-[#0f141d] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Wallet ({filings.length})
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={step === 'processing'}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-40 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="p-6 overflow-y-auto space-y-5 flex-1">
            {tab === 'wallet' ? (
              filings.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <div className="w-10 h-10 mx-auto rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    No ID.me filings saved yet
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                    Create a government, veteran, healthcare, responder, or identity wallet filing packet directly from this bank.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setTab('file');
                      setStep('configure');
                    }}
                    className="mt-2 h-9 px-4 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-medium cursor-pointer"
                  >
                    Start new filing
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filings.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {item.agencyName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {item.programName} · {[item.city, item.country].filter(Boolean).join(', ')}
                          </p>
                        </div>
                        <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                          {item.status}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                        <span className="font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                          {item.reference} · •••• {item.documentLast4}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopyRef(item.reference)}
                            className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                            aria-label="Copy reference"
                          >
                            {copiedRef === item.reference ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrintFiling(item)}
                            className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                            aria-label="Print filing packet"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <>
                {/* Live ID.me Credential Preview Card */}
                <div className="mx-auto w-full max-w-[344px] aspect-[1.68/1] shadow-md rounded-xl">
                  <IdMeCardArt
                    programId={programId}
                    agencyLabel={activeAgencyName || program.name}
                    locationLabel={locationText}
                    holderLabel={fullName.trim() || 'In-bank filing packet'}
                    statusLabel={
                      step === 'done'
                        ? 'Filed'
                        : documentLast4.trim().length >= 4
                          ? `Ref •••• ${documentLast4.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase()}`
                          : program.credentialLabel
                    }
                  />
                </div>

                {step === 'configure' && (
                  <div className="space-y-4">
                    {/* Program switcher */}
                    <div className="flex gap-1.5 overflow-x-auto pb-1">
                      {IDME_PROGRAMS.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setProgramId(item.id);
                            setError('');
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            programId === item.id
                              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                              : 'bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {item.shortName}
                        </button>
                      ))}
                    </div>

                    {/* Country / State / City */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          Country
                        </label>
                        <select
                          value={country}
                          onChange={(e) => setCountry(e.target.value)}
                          className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f141d] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                        >
                          {IDME_COUNTRIES.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          State / Region
                        </label>
                        <select
                          value={stateRegion}
                          onChange={(e) => setStateRegion(e.target.value)}
                          className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f141d] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                        >
                          {statesForCountry.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          City
                        </label>
                        <select
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f141d] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                        >
                          {citiesForState.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Agency selector or custom agency */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          Agency / Portal
                        </label>
                        <button
                          type="button"
                          onClick={() => setUseCustomAgency((prev) => !prev)}
                          className="text-[11px] font-medium text-slate-600 dark:text-slate-300 underline underline-offset-2 cursor-pointer"
                        >
                          {useCustomAgency ? 'Choose from list' : 'Other agency'}
                        </button>
                      </div>
                      {useCustomAgency ? (
                        <input
                          type="text"
                          value={customAgencyName}
                          onChange={(e) => setCustomAgencyName(e.target.value)}
                          placeholder="Enter any local, state, or federal agency"
                          className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                        />
                      ) : (
                        <select
                          value={selectedAgencyId}
                          onChange={(e) => setSelectedAgencyId(e.target.value)}
                          className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f141d] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                        >
                          {agencies.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name} · {a.city}, {a.state}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    {/* Filing Purpose */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Filing purpose
                      </label>
                      <select
                        value={purpose}
                        onChange={(e) => setPurpose(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f141d] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                      >
                        {program.purposes.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {step === 'verify' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          Legal full name
                        </label>
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => {
                            setFullName(e.target.value);
                            setError('');
                          }}
                          placeholder="As shown on ID"
                          className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          Contact email
                        </label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            setError('');
                          }}
                          placeholder="name@example.com"
                          className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2 space-y-1.5">
                        <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          Credential / Document type
                        </label>
                        <select
                          value={documentType}
                          onChange={(e) => setDocumentType(e.target.value)}
                          className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f141d] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                        >
                          {program.documentTypes.map((dt) => (
                            <option key={dt} value={dt}>{dt}</option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          Last 4 chars
                        </label>
                        <input
                          type="text"
                          maxLength={6}
                          value={documentLast4}
                          onChange={(e) => {
                            setDocumentLast4(e.target.value);
                            setError('');
                          }}
                          placeholder="e.g. 4821"
                          className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm font-mono uppercase text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Filing note (optional)
                      </label>
                      <input
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Tax year, case number, or department"
                        className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
                      />
                    </div>

                    <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none pt-1">
                      <input
                        type="checkbox"
                        checked={consentChecked}
                        onChange={(e) => {
                          setConsentChecked(e.target.checked);
                          setError('');
                        }}
                        className="mt-0.5 rounded border-slate-300 text-slate-900 focus:ring-slate-500"
                      />
                      <span>
                        I confirm these details are accurate. For privacy, only the last 4 characters of my document reference are saved in my in-bank ID.me wallet packet.
                      </span>
                    </label>
                  </div>
                )}

                {step === 'review' && (
                  <div className="space-y-4">
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 border-y border-slate-100 dark:border-slate-800 text-sm">
                      <div className="py-2.5 flex justify-between gap-4">
                        <span className="text-slate-500 dark:text-slate-400">Program</span>
                        <span className="font-medium text-right">{program.name}</span>
                      </div>
                      <div className="py-2.5 flex justify-between gap-4">
                        <span className="text-slate-500 dark:text-slate-400">Agency</span>
                        <span className="font-medium text-right">{activeAgencyName}</span>
                      </div>
                      <div className="py-2.5 flex justify-between gap-4">
                        <span className="text-slate-500 dark:text-slate-400">Jurisdiction</span>
                        <span className="font-medium text-right">{locationText}</span>
                      </div>
                      <div className="py-2.5 flex justify-between gap-4">
                        <span className="text-slate-500 dark:text-slate-400">Purpose</span>
                        <span className="font-medium text-right">{purpose}</span>
                      </div>
                      <div className="py-2.5 flex justify-between gap-4">
                        <span className="text-slate-500 dark:text-slate-400">Document</span>
                        <span className="font-medium text-right font-mono text-xs">
                          {documentType} · •••• {documentLast4.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase()}
                        </span>
                      </div>
                      <div className="py-2.5 flex justify-between gap-4">
                        <span className="text-slate-500 dark:text-slate-400">Estimated turnaround</span>
                        <span className="font-medium text-right">{selectedTurnaround}</span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      Your ID.me filing packet will be timestamped and saved in your in-bank Identity Wallet with a printable confirmation summary.
                    </p>
                  </div>
                )}

                {step === 'processing' && (
                  <div className="py-10 flex flex-col items-center justify-center gap-3 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-slate-500" />
                    <p className="text-sm font-medium">Filing ID.me packet...</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Recording reference for {activeAgencyName}.
                    </p>
                  </div>
                )}

                {step === 'done' && activeFiling && (
                  <div className="space-y-4">
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 border-y border-slate-100 dark:border-slate-800 text-sm">
                      <div className="py-2.5 flex justify-between items-center gap-3">
                        <span className="text-slate-500 dark:text-slate-400">Reference</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold tabular-nums">
                            {activeFiling.reference}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyRef(activeFiling.reference)}
                            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                            aria-label="Copy reference"
                          >
                            {copiedRef === activeFiling.reference ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                      <div className="py-2.5 flex justify-between gap-4">
                        <span className="text-slate-500 dark:text-slate-400">Status</span>
                        <span className="font-medium text-emerald-700 dark:text-emerald-400">
                          {activeFiling.status}
                        </span>
                      </div>
                      <div className="py-2.5 flex justify-between gap-4">
                        <span className="text-slate-500 dark:text-slate-400">Agency</span>
                        <span className="font-medium text-right">{activeFiling.agencyName}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handlePrintFiling(activeFiling)}
                        className="h-10 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium flex items-center justify-center gap-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Print packet
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('wallet')}
                        className="h-10 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium flex items-center justify-center gap-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Open wallet
                      </button>
                    </div>
                  </div>
                )}

                {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
              </>
            )}
          </div>

          {/* Footer */}
          {tab === 'file' && step !== 'processing' && (
            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3">
              {step === 'configure' && (
                <>
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-11 px-4 rounded-lg border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleNextFromConfigure}
                    className="flex-1 h-11 px-4 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    Continue to verification
                  </button>
                </>
              )}
              {step === 'verify' && (
                <>
                  <button
                    type="button"
                    onClick={() => setStep('configure')}
                    className="h-11 px-4 rounded-lg border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleNextFromVerify}
                    className="flex-1 h-11 px-4 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    Review filing
                  </button>
                </>
              )}
              {step === 'review' && (
                <>
                  <button
                    type="button"
                    onClick={() => setStep('verify')}
                    className="h-11 px-4 rounded-lg border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmitFiling}
                    className="flex-1 h-11 px-4 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    Submit ID.me filing
                  </button>
                </>
              )}
              {step === 'done' && (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full h-11 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
                >
                  Done
                </button>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
