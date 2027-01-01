import React, { Component, ErrorInfo, ReactNode } from 'react';
import { RefreshCw, ShieldCheck, Home } from 'lucide-react';
import { PremiumReservedBankLogo } from './Icons';
import { captureSentryError } from '../services/sentryClient';

interface ErrorBoundaryProps {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

const isChunkLoadError = (error?: Error): boolean => {
  const msg = String(error?.message || error || '');
  return (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('Loading chunk') ||
    error?.name === 'ChunkLoadError'
  );
};

export class ErrorBoundary extends Component<ErrorBoundaryProps, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
    captureSentryError(error, {
      componentStack: errorInfo.componentStack || undefined,
      source: 'react_boundary',
    });

    if (typeof window !== 'undefined' && isChunkLoadError(error)) {
      try {
        const key = 'fpb_eb_chunk_reload_ts';
        const lastReload = Number(window.sessionStorage.getItem(key) || '0');
        if (Date.now() - lastReload > 15000) {
          window.sessionStorage.setItem(key, String(Date.now()));
          this.handleHardReload();
        }
      } catch {
        // Ignore sessionStorage errors
      }
    }
  }

  private handleHardReload = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        for (const registration of registrations) {
          await registration.unregister();
        }
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        for (const key of keys) {
          await caches.delete(key);
        }
      }
    } catch (err) {
      console.error("Failed to clear service worker cache:", err);
    } finally {
      window.location.reload();
    }
  };

  private handleReturnHome = () => {
    if (typeof window !== 'undefined') {
      window.location.hash = '#/dashboard';
      window.location.reload();
    }
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white flex flex-col items-center justify-center p-6">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-8 shadow-sm text-center space-y-5">
            <div className="inline-flex items-center justify-center p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-white/10 mx-auto">
              <PremiumReservedBankLogo />
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold tracking-wide border border-emerald-200/70 dark:border-emerald-500/20">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Scheduled Maintenance</span>
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-semibold text-slate-900 dark:text-white tracking-tight">
                Under Maintenance
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                We are performing a brief system update to enhance your banking experience. Your accounts, balances, and personal information remain completely safe and protected.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={this.handleHardReload}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white rounded-xl transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Try Again</span>
              </button>
              <button
                type="button"
                onClick={this.handleReturnHome}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Return Home</span>
              </button>
            </div>

            <p className="text-[11px] text-slate-400 dark:text-slate-500 pt-1">
              First Pacific Bank · Thank you for your patience.
            </p>
          </div>
        </div>
      );
    }

    return (this as any).props.children;
  }
}
