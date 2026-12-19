import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, MicOff, CheckCircle2, AlertCircle, X, Loader2 } from 'lucide-react';

interface VoiceConfirmationModalProps {
  isOpen: boolean;
  onApproved: () => void;
  onCancel: () => void;
  transferDetails: {
    recipientName: string;
    amount: number;
    currency: string;
  };
  sensitivity?: 'low' | 'balanced' | 'strict';
  sensitivityValue?: number;
}

// Global declaration for SpeechRecognition
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export const VoiceConfirmationModal: React.FC<VoiceConfirmationModalProps> = ({
  isOpen,
  onApproved,
  onCancel,
  transferDetails,
  sensitivity = 'balanced',
  sensitivityValue
}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [status, setStatus] = useState<'idle' | 'listening' | 'processing' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  
  const recognitionRef = useRef<any>(null);

  // Define expected phrase
  const expectedPhrase = `I authorize the transfer of ${transferDetails.amount} ${transferDetails.currency} to ${transferDetails.recipientName}`;
  const keywords = ['authorize', 'transfer', transferDetails.amount.toString(), transferDetails.recipientName.split(' ')[0].toLowerCase()];

  useEffect(() => {
    if (!isOpen) return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onstart = () => {
        setIsListening(true);
        setStatus('listening');
        setTranscript('');
        setErrorMsg('');
      };

      recognitionRef.current.onresult = (event: any) => {
        let currentTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          currentTranscript += event.results[i][0].transcript;
        }
        setTranscript(currentTranscript);
        
        // Check if final transcript meets requirements
        if (event.results[event.results.length - 1].isFinal) {
          processTranscript(currentTranscript);
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        setIsListening(false);
        setStatus('error');
        setErrorMsg(event.error === 'not-allowed' ? 'Microphone access denied' : 'Could not hear clearly. Please try again.');
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
        // If we were listening and didn't process success/error yet, we process what we have
        if (status === 'listening') {
           processTranscript(transcript);
        }
      };
    } else {
      setStatus('error');
      setErrorMsg('Voice recognition is not supported in this browser.');
    }

    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch(e) {}
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const processTranscript = (finalText: string) => {
    setStatus('processing');
    const lowerText = finalText.toLowerCase();
    
    // Keyword matching with calibrated sensitivity
    let matchedCount = 0;
    keywords.forEach(word => {
      if (lowerText.includes(word.toLowerCase())) {
        matchedCount++;
      }
    });

    const hasAmount = lowerText.includes(transferDetails.amount.toString());

    let isPassed = false;
    if (sensitivity === 'low') {
      // Relaxed sensitivity: matches at least 2 keywords or has amount
      isPassed = matchedCount >= 2 || hasAmount;
    } else if (sensitivity === 'strict') {
      // Strict sensitivity: requires matching almost all keywords AND amount
      isPassed = (matchedCount >= 3 && hasAmount) || matchedCount >= 4;
    } else {
      // Balanced (default standard): matchedCount >= 3 or (>=2 with amount)
      isPassed = matchedCount >= 3 || (matchedCount >= 2 && hasAmount);
    }

    if (isPassed) {
      setStatus('success');
      setTimeout(() => {
        onApproved();
      }, 1500);
    } else {
      setStatus('error');
      setErrorMsg(`Voice didn't meet the ${sensitivity.toUpperCase()} calibration threshold. Please repeat clearly.`);
    }
  };

  const startListening = () => {
    if (recognitionRef.current && status !== 'success') {
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.error(e);
      }
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-slate-900 border border-slate-800 rounded-[2rem] w-full max-w-md p-8 text-white relative overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)]"
        >
          {/* Animated Background Rings */}
          {isListening && (
            <>
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-emerald-500/10 rounded-full animate-ping" />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-emerald-500/20 rounded-full animate-ping" style={{ animationDelay: '300ms' }} />
            </>
          )}

          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-6 border border-slate-700 shadow-inner">
              {status === 'success' ? (
                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
              ) : status === 'error' ? (
                <AlertCircle className="w-8 h-8 text-red-500" />
              ) : (
                <Mic className={`w-8 h-8 ${isListening ? 'text-emerald-400 animate-pulse' : 'text-slate-400'}`} />
              )}
            </div>

            <h3 className="text-xl font-black uppercase tracking-widest mb-2">Voice Verification</h3>
            <div className="flex items-center gap-2 mb-6">
              <span className="text-xs text-slate-400 font-mono">High-Value Transfer Protocol</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-slate-800 border border-slate-700 text-cyan-400">
                {sensitivity} ({sensitivityValue ?? (sensitivity === 'strict' ? 90 : sensitivity === 'low' ? 50 : 75)}%)
              </span>
            </div>

            {status === 'success' ? (
              <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 p-4 rounded-xl text-sm font-bold w-full">
                Identity verified. Transfer authorized.
              </div>
            ) : (
              <>
                <p className="text-sm text-slate-300 mb-4">Please read the following phrase aloud to authorize this transaction:</p>
                <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl w-full mb-6 relative">
                   <div className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-1 h-8 bg-emerald-500 rounded-r-full" />
                   <p className="text-sm font-bold text-white leading-relaxed italic">
                     "{expectedPhrase}"
                   </p>
                </div>

                <div className="min-h-[60px] w-full bg-black/40 rounded-xl p-3 border border-white/5 flex items-center justify-center mb-6">
                  {transcript ? (
                     <p className="text-xs text-emerald-200 font-mono italic text-center">"{transcript}"</p>
                  ) : (
                     <p className="text-xs text-slate-500 font-mono">Waiting for voice input...</p>
                  )}
                </div>

                {status === 'error' && (
                  <p className="text-xs text-red-400 font-bold mb-4">{errorMsg}</p>
                )}

                <div className="flex gap-4 w-full">
                  <button
                    onClick={onCancel}
                    className="flex-1 py-3.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onMouseDown={startListening}
                    onMouseUp={stopListening}
                    onMouseLeave={stopListening}
                    onTouchStart={startListening}
                    onTouchEnd={stopListening}
                    className={`flex-[2] py-3.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                      isListening 
                        ? 'bg-emerald-600 shadow-[0_0_20px_rgba(5,150,105,0.5)]' 
                        : 'bg-slate-100 text-slate-900 hover:bg-white'
                    }`}
                  >
                    {isListening ? 'Listening...' : 'Hold to Speak'}
                  </button>
                </div>
              </>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
