import React, { useState, useEffect, useRef } from 'react';
import {
    CountryInput,
    cleanPostalCode,
    isLikelyCompletePostalCode,
    lookupPostalCode,
    PostalLookupResult,
} from '../utils/addressLookup';

interface SmartInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    typeType?: 'text' | 'phone' | 'ssn' | 'zip' | 'amount' | 'name' | 'address';
    onValueChange?: (val: string) => void;
    onZipResolved?: (info: PostalLookupResult) => void;
    country?: CountryInput;
    error?: string;
}

export const SmartInput: React.FC<SmartInputProps> = ({
    label,
    typeType = 'text',
    onValueChange,
    onZipResolved,
    country = 'US',
    error,
    value,
    className,
    onChange,
    ...props
}) => {
    const [localValue, setLocalValue] = useState((value as string) || '');
    const [isValid, setIsValid] = useState<boolean | null>(null);
    const [suggestion, setSuggestion] = useState<string>('');
    const [isLookingUpZip, setIsLookingUpZip] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const lastLookedUpZipRef = useRef<string>('');
    const zipAbortRef = useRef<AbortController | null>(null);

    const runZipLookup = async (rawZip: string) => {
        const cleaned = rawZip.trim().toUpperCase();
        if (!isLikelyCompletePostalCode(cleaned, country)) {
            setSuggestion('');
            lastLookedUpZipRef.current = '';
            return;
        }
        const lookupKey = `${typeof country === 'string' ? country : country?.code || 'US'}:${cleaned}`;
        if (lastLookedUpZipRef.current === lookupKey) return;
        lastLookedUpZipRef.current = lookupKey;

        if (zipAbortRef.current) zipAbortRef.current.abort();
        const controller = new AbortController();
        zipAbortRef.current = controller;

        setIsLookingUpZip(true);
        try {
            const info = await lookupPostalCode(cleaned, country, controller.signal);
            if (controller.signal.aborted) return;
            if (info && info.city) {
                const labelText = [info.city, info.stateCode || info.state].filter(Boolean).join(', ');
                setSuggestion(labelText);
                setIsValid(true);
                if (onZipResolved) onZipResolved(info);
            } else {
                setSuggestion('');
            }
        } finally {
            if (!controller.signal.aborted) setIsLookingUpZip(false);
        }
    };

    useEffect(() => {
        return () => {
            if (zipAbortRef.current) zipAbortRef.current.abort();
        };
    }, []);

    // Provide real-time auto-formatting and validation
    useEffect(() => {
        let val = (value as string) || '';

        if (typeType === 'phone') {
            const numbers = val.replace(/\D/g, '');
            if (numbers.length > 0) {
                val = `(${numbers.slice(0, 3)}`;
                if (numbers.length > 3) val += `) ${numbers.slice(3, 6)}`;
                if (numbers.length > 6) val += `-${numbers.slice(6, 10)}`;
            }
            setIsValid(numbers.length >= 10);
        } else if (typeType === 'ssn') {
            const numbers = val.replace(/\D/g, '');
            if (numbers.length > 0) {
                val = numbers.slice(0, 3);
                if (numbers.length > 3) val += `-${numbers.slice(3, 5)}`;
                if (numbers.length > 5) val += `-${numbers.slice(5, 9)}`;
            }
            setIsValid(numbers.length === 9);
        } else if (typeType === 'zip') {
            val = cleanPostalCode(val, country);
            const complete = isLikelyCompletePostalCode(val, country);
            setIsValid(complete ? true : val.length > 0 ? false : null);
            if (complete) {
                runZipLookup(val);
            } else {
                setSuggestion('');
                lastLookedUpZipRef.current = '';
            }
        } else if (typeType === 'amount') {
            const match = val.replace(/[^\d.]/g, '').match(/^\d*\.?\d{0,2}/);
            val = match ? match[0] : '';
            if (val) {
                const parts = val.split('.');
                parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
                val = parts.join('.');
            }
            setIsValid(parseFloat(val.replace(/,/g, '')) > 0);
        } else if (typeType === 'name') {
            val = val.replace(/\b\w/g, l => l.toUpperCase());
            setIsValid(val.trim().includes(' '));
        } else {
            setIsValid(val.length > 0 ? true : null);
        }

        if (val !== localValue) {
            setLocalValue(val);
        }
    }, [value, typeType, country]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let val = e.target.value;
        if (typeType === 'zip') {
            val = cleanPostalCode(val, country);
        }
        setLocalValue(val);
        if (onValueChange) onValueChange(val);

        if (onChange) {
            e.target.value = val;
            onChange(e);
        }
    };

    return (
        <div className={`relative group w-full ${label ? 'mb-5' : 'mb-3'} ${className || ''}`}>
            {label && (
                <label className="block text-[10px] font-black text-[#0F172A] dark:text-slate-200 uppercase tracking-widest mb-1.5 transition-colors group-focus-within:text-emerald-600 dark:group-focus-within:text-emerald-400">
                    {label}
                </label>
            )}
            <div className="relative">
                {typeType === 'amount' && (
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#0F172A] dark:text-white font-bold">$</span>
                )}
                <input
                    ref={inputRef}
                    type={props.type || "text"}
                    value={localValue}
                    onChange={handleChange}
                    className={`w-full bg-slate-100 dark:bg-slate-900 border 
                        ${isValid === true ? 'border-emerald-500/60 focus:border-emerald-500' : isValid === false && localValue.length > 2 ? 'border-amber-500/60' : 'border-slate-200 dark:border-slate-700'} 
                        rounded-xl p-4 pr-11 text-sm font-bold text-[#0F172A] dark:text-white outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all font-sans
                        ${typeType === 'amount' ? 'pl-8' : ''}`}
                    {...props}
                />

                {/* Validation / lookup indicator */}
                <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2 pointer-events-none">
                    {isLookingUpZip ? (
                        <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                    ) : isValid === true ? (
                        <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center animate-fade-in">
                            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                    ) : null}
                </div>
            </div>

            {/* Realtime Suggestion / Subtext */}
            {suggestion && typeType === 'zip' && (
                <p className="mt-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 text-right animate-fade-in tracking-wider uppercase">
                    {suggestion}
                </p>
            )}
            {error && (
                <p className="mt-1 text-[10px] font-bold text-amber-600 dark:text-amber-400 text-left animate-fade-in tracking-wider uppercase">
                    {error}
                </p>
            )}
        </div>
    );
};
