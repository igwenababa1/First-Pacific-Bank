import React, { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ArrowUpRight, Shield, Clock, AlertCircle } from 'lucide-react';
import { UserProfile } from '../types';

export type VerificationState = 'verified' | 'pending' | 'unverified';

export interface VerifiedSealSvgProps {
  state?: VerificationState;
  sizeClass?: string;
  className?: string;
  title?: string;
}

/**
 * Precision 12-lobe scalloped verification rosette SVG.
 * Renders crisply at any DPR on both light and dark surfaces without JPEG artifacts.
 */
export const VerifiedSealSvg: React.FC<VerifiedSealSvgProps> = ({
  state = 'verified',
  sizeClass = 'w-5 h-5',
  className = '',
  title,
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const gradId = `fpb-seal-grad-${uid}`;
  const sheenId = `fpb-seal-sheen-${uid}`;

  const palette =
    state === 'verified'
      ? { top: '#2196F3', mid: '#0D74E7', bottom: '#0A58B8', stroke: '#094C9E' }
      : state === 'pending'
      ? { top: '#F59E0B', mid: '#D97706', bottom: '#B45309', stroke: '#92400E' }
      : { top: '#94A3B8', mid: '#64748B', bottom: '#475569', stroke: '#334155' };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      role="img"
      aria-label={
        title ||
        (state === 'verified'
          ? 'Verified Account'
          : state === 'pending'
          ? 'Verification Pending'
          : 'Unverified Account')
      }
      className={`shrink-0 select-none ${sizeClass} ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.top} />
          <stop offset="52%" stopColor={palette.mid} />
          <stop offset="100%" stopColor={palette.bottom} />
        </linearGradient>
        <radialGradient id={sheenId} cx="35%" cy="22%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Authentic 12-lobe scalloped verification rosette */}
      <path
        d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.2 1.91-2.2 3.34s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34z"
        fill={`url(#${gradId})`}
        stroke={palette.stroke}
        strokeOpacity="0.28"
        strokeWidth="0.4"
      />
      <path
        d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.2 1.91-2.2 3.34s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34z"
        fill={`url(#${sheenId})`}
      />

      {state === 'pending' ? (
        <path
          d="M12 7.75v4.5l2.75 1.65"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : state === 'unverified' ? (
        <path
          d="M12 7.8v5.1M12 16.25h.01"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M8.5 12.25l2.35 2.35 4.9-5.15"
          stroke="#FFFFFF"
          strokeWidth="2.15"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
};

export interface VerifiedSealProps {
  userProfile?: Partial<UserProfile> | null;
  sizeClass?: string;
  className?: string;
  align?: 'left' | 'right';
}

export const VerifiedSeal: React.FC<VerifiedSealProps> = ({
  userProfile,
  sizeClass = 'w-[18px] h-[18px] sm:w-5 sm:h-5',
  className = '',
  align = 'left',
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const rawKyc = String(userProfile?.kycStatus || 'verified').toLowerCase();
  const state: VerificationState =
    rawKyc === 'verified' || rawKyc === 'approved'
      ? 'verified'
      : rawKyc === 'pending' || rawKyc === 'under_review' || rawKyc === 'review'
      ? 'pending'
      : rawKyc === 'unverified' || rawKyc === 'rejected'
      ? 'unverified'
      : 'verified';

  const isEmailVerified = userProfile?.emailVerified !== false;
  const memberName = userProfile?.name || 'Account Holder';
  const memberEmail = userProfile?.email || '';

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const statusHeading =
    state === 'verified'
      ? 'Verified Account'
      : state === 'pending'
      ? 'Verification Pending'
      : 'Verification Needed';

  const statusSubtitle =
    state === 'verified'
      ? 'Identity confirmed and account active.'
      : state === 'pending'
      ? 'Your documents are being reviewed.'
      : 'Complete identity verification to unlock all limits.';

  return (
    <div ref={containerRef} className={`relative inline-flex items-center ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`${statusHeading} — click for verification details`}
        title={`${statusHeading} — view details`}
        className="inline-flex items-center justify-center rounded-full cursor-pointer transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/60 focus-visible:ring-offset-1 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0B0F19]"
      >
        <VerifiedSealSvg state={state} sizeClass={sizeClass} />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Account Verification Details"
          className={`absolute top-full mt-2.5 z-[120] w-72 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700/80 shadow-xl p-4 text-left ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="flex items-start gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
            <VerifiedSealSvg state={state} sizeClass="w-5 h-5 mt-0.5" />
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-slate-900 dark:text-white leading-tight">
                {statusHeading}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                {statusSubtitle}
              </p>
            </div>
          </div>

          <div className="py-3 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">Account Holder</span>
              <span className="font-medium text-slate-900 dark:text-slate-100 truncate max-w-[145px]">
                {memberName}
              </span>
            </div>

            {memberEmail && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">Email</span>
                <span className="inline-flex items-center gap-1 font-medium text-slate-900 dark:text-slate-100 truncate max-w-[155px]">
                  {isEmailVerified && (
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  )}
                  <span className="truncate">{memberEmail}</span>
                </span>
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">Identity (KYC)</span>
              <span
                className={`inline-flex items-center gap-1 font-medium ${
                  state === 'verified'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : state === 'pending'
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {state === 'verified' ? (
                  <>
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>Confirmed</span>
                  </>
                ) : state === 'pending' ? (
                  <>
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>In Review</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>Required</span>
                  </>
                )}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">Deposit Coverage</span>
              <span className="inline-flex items-center gap-1 font-medium text-slate-900 dark:text-slate-100">
                <Shield className="w-3 h-3 text-slate-500 dark:text-slate-400 shrink-0" />
                <span>FDIC · $250K</span>
              </span>
            </div>
          </div>

          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              First Pacific Bank
            </span>
            <Link
              to="/verification"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 transition-colors whitespace-nowrap"
            >
              <span>View Details</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default VerifiedSeal;
