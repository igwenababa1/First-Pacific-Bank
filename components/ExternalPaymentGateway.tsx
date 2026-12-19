import React, { useEffect, useState } from 'react';
import {
  CheckCircleIcon,
  ArrowLeftIcon,
  LockClosedIcon,
  PremiumReservedBankLogo,
  EnvelopeIcon,
} from './Icons';
import { sendTwilioSms } from '../services/smsService';
import { USER_PROFILE, CLEARANCE_CODE } from './constants';
import { OfficialPaymentHub, OfficialPaymentResult } from './OfficialPaymentHub';
import type { OfficialPaymentMethodId } from './OfficialPaymentLogos';

interface ExternalPaymentGatewayProps {
  amount: number;
  onPaymentSuccess: () => void;
  onBack: () => void;
  targetMethod?: 'paypal' | 'card' | OfficialPaymentMethodId;
}

type Status = 'gateway' | 'success';

export const ExternalPaymentGateway: React.FC<ExternalPaymentGatewayProps> = ({
  amount,
  onPaymentSuccess,
  onBack,
  targetMethod = 'apple_pay',
}) => {
  const [status, setStatus] = useState<Status>('gateway');
  const [refId, setRefId] = useState('');
  const [methodUsed, setMethodUsed] = useState('Official Payment Rail');
  const [clearanceCode, setClearanceCode] = useState(CLEARANCE_CODE);

  const initialMethod: OfficialPaymentMethodId =
    targetMethod === 'card'
      ? 'visa'
      : targetMethod === 'paypal'
        ? 'paypal'
        : targetMethod;

  useEffect(() => {
    const handleRealTimePayment = (e: CustomEvent) => {
      if (status !== 'success') {
        const data = e.detail;
        if (data?.status === 'COMPLETED_SECURE') {
          setRefId(data.txId || `FPB-${Math.floor(100000 + Math.random() * 900000)}`);
          if (data.code) setClearanceCode(data.code);
          setStatus('success');
          setTimeout(onPaymentSuccess, 3500);
        }
      }
    };
    window.addEventListener('REALTIME_PAYMENT_STATUS', handleRealTimePayment as EventListener);
    return () =>
      window.removeEventListener('REALTIME_PAYMENT_STATUS', handleRealTimePayment as EventListener);
  }, [status, onPaymentSuccess]);

  const handleHubSuccess = (result: OfficialPaymentResult) => {
    const reference = result.referenceNumber || `FPB-${Math.floor(100000 + Math.random() * 900000)}`;
    const code = result.clearanceCode || CLEARANCE_CODE;
    setRefId(reference);
    setMethodUsed(result.methodLabel);
    setClearanceCode(code);
    setStatus('success');

    const message = `First Pacific Bank Alert: ${result.methodLabel} settlement of $${amount.toLocaleString()} verified. Ref: ${reference}. Code: ${code}.`;
    sendTwilioSms(USER_PROFILE.phone || '3159150854', message).catch(() => {});

    setTimeout(onPaymentSuccess, 2800);
  };

  return (
    <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-[2rem] shadow-2xl w-full max-w-lg m-4 animate-fade-in-up relative overflow-hidden border border-slate-200 dark:border-white/10 flex flex-col max-h-[88vh]">
      <div className="p-5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80 flex-shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center space-x-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white uppercase tracking-wider transition-colors cursor-pointer"
        >
          <ArrowLeftIcon className="w-4 h-4" />
          <span>Cancel</span>
        </button>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
            Institutional Checkout
          </span>
          <PremiumReservedBankLogo className="w-7 h-7" />
        </div>
      </div>

      <div className="flex-grow flex flex-col p-6 overflow-y-auto custom-scrollbar">
        {status === 'gateway' && (
          <div className="space-y-5 animate-fade-in">
            <div className="text-center">
              <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                First Pacific Settlement Terminal
              </p>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight tabular-nums mt-1">
                ${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </h3>
            </div>

            <OfficialPaymentHub
              amount={amount}
              currency="USD"
              purpose="Institutional Settlement"
              mode="settlement"
              initialMethod={initialMethod}
              onSuccess={handleHubSuccess}
            />
          </div>
        )}

        {status === 'success' && (
          <div className="flex flex-col items-center justify-center my-auto py-8 animate-fade-in-up px-2 text-center">
            <div className="w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-5 shadow-xl shadow-emerald-500/25">
              <CheckCircleIcon className="w-10 h-10 text-white" />
            </div>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight mb-2">
              Funds Cleared
            </h3>

            <div className="bg-slate-50 dark:bg-slate-800/80 p-5 rounded-2xl border border-slate-200 dark:border-white/10 w-full text-left space-y-2.5 mt-3">
              <div className="flex items-center gap-2.5 border-b border-slate-200 dark:border-white/10 pb-2.5">
                <EnvelopeIcon className="w-4 h-4 text-emerald-500" />
                <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Settlement Confirmation
                </span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                Payment of <strong>${amount.toLocaleString()}</strong> cleared securely via <strong>{methodUsed}</strong>.
              </p>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                Reference ID: <span className="font-mono font-bold text-slate-900 dark:text-white">{refId}</span>
              </p>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                Clearance Code: <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{clearanceCode}</span>
              </p>
            </div>

            <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mt-6 animate-pulse">
              Returning to Dashboard...
            </p>
          </div>
        )}
      </div>

      {status === 'gateway' && (
        <div className="p-3.5 bg-slate-50 dark:bg-slate-800/80 text-center border-t border-slate-200 dark:border-white/10 flex-shrink-0">
          <p className="text-[9px] text-slate-600 dark:text-slate-300 font-semibold flex items-center justify-center gap-1.5 uppercase tracking-widest">
            <LockClosedIcon className="w-3 h-3" /> Encrypted Multi-Rail Checkout · TLS 1.3
          </p>
        </div>
      )}
    </div>
  );
};
