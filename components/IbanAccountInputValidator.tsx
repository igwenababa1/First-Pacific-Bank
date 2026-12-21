import React, { useState, useEffect, useId } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Building2,
  Globe2,
  Copy,
  ClipboardPaste,
  X,
  HelpCircle
} from 'lucide-react';
import {
  validateIbanOrAccount,
  IbanValidationResult,
  IBAN_COUNTRY_LENGTHS
} from '../utils/ibanValidator';

interface IbanAccountInputValidatorProps {
  value: string;
  onChange: (value: string, result: IbanValidationResult) => void;
  label?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  id?: string;
}

export const IbanAccountInputValidator: React.FC<IbanAccountInputValidatorProps> = ({
  value,
  onChange,
  label = 'IBAN or Domestic Account Number',
  placeholder = 'e.g. DE89 3704... or 1029384756',
  required = false,
  disabled = false,
  className = '',
  id: customId
}) => {
  const generatedId = useId();
  const inputId = customId || generatedId;

  const [validationResult, setValidationResult] = useState<IbanValidationResult>(() =>
    validateIbanOrAccount(value)
  );
  const [isFocused, setIsFocused] = useState(false);
  const [showExamples, setShowExamples] = useState(false);

  useEffect(() => {
    const res = validateIbanOrAccount(value);
    setValidationResult(res);
  }, [value]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    const res = validateIbanOrAccount(rawVal);
    setValidationResult(res);
    onChange(rawVal, res);
  };

  const handleClear = () => {
    const res = validateIbanOrAccount('');
    setValidationResult(res);
    onChange('', res);
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        const clean = text.trim();
        const res = validateIbanOrAccount(clean);
        setValidationResult(res);
        onChange(clean, res);
      }
    } catch (err) {
      console.warn('[IbanInput] Clipboard read error:', err);
    }
  };

  const handleSelectExample = (ex: string) => {
    const res = validateIbanOrAccount(ex);
    setValidationResult(res);
    onChange(ex, res);
    setShowExamples(false);
  };

  const isValid = validationResult.isValid;
  const hasValue = Boolean(value.trim());

  // Determine borders and background status styling
  let borderClass = 'border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20';
  let ringClass = 'focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-500';

  if (hasValue) {
    if (isValid) {
      borderClass = 'border-emerald-500/50 bg-emerald-50/20 dark:bg-emerald-950/20';
      ringClass = 'focus-within:ring-2 focus-within:ring-emerald-500/30 focus-within:border-emerald-500';
    } else if (validationResult.error) {
      borderClass = 'border-rose-500/50 bg-rose-50/20 dark:bg-rose-950/20';
      ringClass = 'focus-within:ring-2 focus-within:ring-rose-500/30 focus-within:border-rose-500';
    }
  }

  return (
    <div className={`space-y-1.5 ${className}`}>
      {/* Label and Quick Controls */}
      <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
        <label htmlFor={inputId} className="flex items-center gap-1.5">
          <span>{label}</span>
          {required && <span className="text-rose-500">*</span>}
          {validationResult.type === 'IBAN' && (
            <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
              ISO 13616
            </span>
          )}
        </label>

        <div className="flex items-center gap-2 text-[11px]">
          <button
            type="button"
            onClick={handlePasteClipboard}
            className="text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1 transition-colors cursor-pointer"
            title="Paste from clipboard"
          >
            <ClipboardPaste className="w-3 h-3" />
            Paste
          </button>

          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
            ·
          </span>

          <button
            type="button"
            onClick={() => setShowExamples((prev) => !prev)}
            className="text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-0.5 transition-colors cursor-pointer"
          >
            <HelpCircle className="w-3 h-3" />
            Examples
          </button>
        </div>
      </div>

      {/* Main Input Field Container */}
      <div
        className={`relative rounded-xl border bg-white dark:bg-slate-900 transition-all flex items-center shadow-xs ${borderClass} ${ringClass}`}
      >
        {/* Left Indicator (Flag / Node icon) */}
        <div className="pl-3.5 pr-2 flex items-center shrink-0">
          {validationResult.flag ? (
            <span className="text-lg leading-none" role="img" aria-label={validationResult.countryName}>
              {validationResult.flag}
            </span>
          ) : validationResult.type === 'INTERNAL_FPB' ? (
            <Building2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <Globe2 className="w-4 h-4 text-slate-400" />
          )}
        </div>

        {/* Input Text Element */}
        <input
          id={inputId}
          type="text"
          value={value}
          onChange={handleInputChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete="off"
          spellCheck="false"
          aria-invalid={!isValid && hasValue}
          className="w-full py-2.5 px-1 bg-transparent text-xs font-mono font-bold tracking-wider text-slate-900 dark:text-white placeholder:text-slate-400 placeholder:font-sans placeholder:font-medium placeholder:tracking-normal focus:outline-none uppercase"
        />

        {/* Right Status Actions */}
        <div className="pr-3 flex items-center gap-1.5 shrink-0">
          {hasValue && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
              title="Clear entry"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {hasValue && isValid && (
            <div className="flex items-center text-emerald-500">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          )}

          {hasValue && !isValid && validationResult.error && (
            <div className="flex items-center text-rose-500" title={validationResult.error}>
              <AlertCircle className="w-4 h-4" />
            </div>
          )}
        </div>
      </div>

      {/* Real-time Status / Verification Banner */}
      {hasValue && (
        <div className="flex items-center justify-between text-[11px] pt-0.5 px-1 font-mono transition-all">
          <div className="flex items-center gap-1.5 min-w-0">
            {isValid ? (
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold truncate flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                {validationResult.statusMessage || `Valid ${validationResult.type}`}
              </span>
            ) : validationResult.error ? (
              <span className="text-rose-600 dark:text-rose-400 font-medium truncate flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {validationResult.error}
              </span>
            ) : (
              <span className="text-slate-500 dark:text-slate-400 truncate">
                {validationResult.statusMessage || 'Enter complete coordinate sequence...'}
              </span>
            )}
          </div>

          {validationResult.expectedLength && (
            <span
              className={`shrink-0 text-[10px] ${
                validationResult.currentLength === validationResult.expectedLength
                  ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                  : 'text-slate-400'
              }`}
            >
              {validationResult.currentLength} / {validationResult.expectedLength} chars
            </span>
          )}
        </div>
      )}

      {/* Quick Verified Examples Popover */}
      {showExamples && (
        <div className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl space-y-2 text-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-300">
            <span>Verified Sample Formats:</span>
            <button
              type="button"
              onClick={() => setShowExamples(false)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              ✕
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => handleSelectExample('DE89 3704 0044 0532 0130 00')}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/5 text-left hover:border-emerald-500 transition-colors cursor-pointer"
            >
              <div className="text-[10px] text-slate-500 font-bold flex items-center gap-1">
                🇩🇪 Germany (DE)
              </div>
              <div className="font-mono text-[11px] text-slate-800 dark:text-slate-200 font-medium truncate">
                DE89 3704 0044 0532 0130 00
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleSelectExample('GB29 NWBK 6016 1331 9268 19')}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/5 text-left hover:border-emerald-500 transition-colors cursor-pointer"
            >
              <div className="text-[10px] text-slate-500 font-bold flex items-center gap-1">
                🇬🇧 UK Faster Payments (GB)
              </div>
              <div className="font-mono text-[11px] text-slate-800 dark:text-slate-200 font-medium truncate">
                GB29 NWBK 6016 1331 9268 19
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleSelectExample('FR14 2004 1010 0505 0001 3M02 606')}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/5 text-left hover:border-emerald-500 transition-colors cursor-pointer"
            >
              <div className="text-[10px] text-slate-500 font-bold flex items-center gap-1">
                🇫🇷 France (FR)
              </div>
              <div className="font-mono text-[11px] text-slate-800 dark:text-slate-200 font-medium truncate">
                FR14 2004 1010 0505 0001 3M02 606
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleSelectExample('1029384756')}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/5 text-left hover:border-emerald-500 transition-colors cursor-pointer"
            >
              <div className="text-[10px] text-slate-500 font-bold flex items-center gap-1">
                🇺🇸 US Fedwire Checking
              </div>
              <div className="font-mono text-[11px] text-slate-800 dark:text-slate-200 font-medium truncate">
                1029384756
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
