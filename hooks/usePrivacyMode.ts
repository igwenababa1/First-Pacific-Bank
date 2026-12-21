import { useState, useEffect, useCallback } from 'react';

export function usePrivacyMode() {
  const [isPrivacyMode, setIsPrivacyMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('fpb_privacy_mode') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const handleToggle = () => {
      try {
        setIsPrivacyMode(localStorage.getItem('fpb_privacy_mode') === 'true');
      } catch {}
    };

    window.addEventListener('fpb_privacy_mode_toggle', handleToggle);
    window.addEventListener('storage', handleToggle);
    return () => {
      window.removeEventListener('fpb_privacy_mode_toggle', handleToggle);
      window.removeEventListener('storage', handleToggle);
    };
  }, []);

  const togglePrivacyMode = useCallback(() => {
    setIsPrivacyMode(prev => {
      const next = !prev;
      try {
        localStorage.setItem('fpb_privacy_mode', String(next));
      } catch {}
      window.dispatchEvent(new Event('fpb_privacy_mode_toggle'));
      return next;
    });
  }, []);

  const formatAmount = useCallback((amount: number | string, currencySymbol = '$'): string => {
    if (isPrivacyMode) {
      return `${currencySymbol}••••••`;
    }
    if (typeof amount === 'number') {
      return `${currencySymbol}${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    return `${currencySymbol}${amount}`;
  }, [isPrivacyMode]);

  const formatCryptoAmount = useCallback((amount: number, symbol: string): string => {
    if (isPrivacyMode) {
      return `•••••• ${symbol}`;
    }
    return `${amount.toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 6 })} ${symbol}`;
  }, [isPrivacyMode]);

  const formatMaskedText = useCallback((text: string, visibleChars = 4): string => {
    if (!isPrivacyMode) return text;
    if (text.length <= visibleChars) return '••••';
    return `•••• ${text.slice(-visibleChars)}`;
  }, [isPrivacyMode]);

  return {
    isPrivacyMode,
    togglePrivacyMode,
    formatAmount,
    formatCryptoAmount,
    formatMaskedText
  };
}
