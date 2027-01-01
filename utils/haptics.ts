import { Haptics as CapHaptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

/**
 * Universal Haptics Engine combining Capacitor 8 Native Haptics Plugin with Web Vibration Fallbacks.
 * Delivers precise tactile feedback for banking transactions, security alerts, PIN authorization, and micro-interactions.
 */
export const Haptics = {
  // Subtle tactile button press
  tap: async () => {
    try {
      await CapHaptics.impact({ style: ImpactStyle.Light });
    } catch (_) {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(10);
      }
    }
  },

  // Medium action feedback
  medium: async () => {
    try {
      await CapHaptics.impact({ style: ImpactStyle.Medium });
    } catch (_) {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(25);
      }
    }
  },

  // Alias for generalized impactOccurred standard
  impactOccurred: async (style: 'light' | 'medium' | 'heavy' = 'medium') => {
    try {
      const capStyle = style === 'light' ? ImpactStyle.Light 
                     : style === 'heavy' ? ImpactStyle.Heavy 
                     : ImpactStyle.Medium;
      await CapHaptics.impact({ style: capStyle });
    } catch (_) {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(style === 'light' ? 10 : style === 'heavy' ? 50 : 25);
      }
    }
  },

  // Heavy impact for large transfers & authorizations
  heavy: async () => {
    try {
      await CapHaptics.impact({ style: ImpactStyle.Heavy });
    } catch (_) {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(50);
      }
    }
  },

  // Success feedback (double haptic confirmation pulse)
  success: async () => {
    try {
      await CapHaptics.notification({ type: NotificationType.Success });
    } catch (_) {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([15, 80, 20]);
      }
    }
  },

  // Warning feedback for limits / compliance holds
  warning: async () => {
    try {
      await CapHaptics.notification({ type: NotificationType.Warning });
    } catch (_) {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([40, 60, 40]);
      }
    }
  },

  // Error/Security alert pulse
  error: async () => {
    try {
      await CapHaptics.notification({ type: NotificationType.Error });
    } catch (_) {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([50, 100, 50, 100, 50]);
      }
    }
  },

  // Selection change feedback for tabs and list pickers
  selection: async () => {
    try {
      await CapHaptics.selectionChanged();
    } catch (_) {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(5);
      }
    }
  },

  // Biometric / FaceID scan sensory sequence
  auth: async () => {
    try {
      await CapHaptics.impact({ style: ImpactStyle.Medium });
      setTimeout(() => {
        CapHaptics.notification({ type: NotificationType.Success }).catch(() => {});
      }, 120);
    } catch (_) {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([20, 50, 10, 50, 30]);
      }
    }
  },

  // Refined institutional haptic pattern for 'Safety Guard' threshold breach
  safetyGuard: async (intensity: number = 80) => {
    try {
      // 1. Initial warning alert notification pulse
      await CapHaptics.notification({ type: NotificationType.Warning });
      
      // 2. Secondary heavy impact pulse after brief cadence
      setTimeout(async () => {
        try {
          await CapHaptics.impact({ style: ImpactStyle.Heavy });
        } catch (_) {}
      }, 140);

      // 3. Final firm settling impact for urgent tactile awareness
      setTimeout(async () => {
        try {
          await CapHaptics.impact({ style: ImpactStyle.Medium });
        } catch (_) {}
      }, 280);
    } catch (_) {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([60, 80, 100, 60, 40]);
      }
    }
  }
};

export const triggerSafetyGuardHaptic = async (intensity: number = 80) => {
  await Haptics.safetyGuard(intensity);
};

export const triggerHaptic = async (pattern: number | number[] = 10, intensity: number = 80) => {
  try {
    if (typeof pattern === 'number') {
      if (pattern >= 40) {
        await CapHaptics.impact({ style: ImpactStyle.Heavy });
      } else if (pattern >= 20) {
        await CapHaptics.impact({ style: ImpactStyle.Medium });
      } else {
        await CapHaptics.impact({ style: ImpactStyle.Light });
      }
    } else {
      await CapHaptics.vibrate({ duration: 300 });
    }
  } catch (_) {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(pattern);
    }
  }
};

export const triggerSuccessHaptic = async (intensity: number = 80) => {
  try {
    await CapHaptics.notification({ type: NotificationType.Success });
  } catch (_) {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([15, 80, 20]);
    }
  }
};

/**
 * Tactile multi-pulse haptic cadence + subtle acoustic confirmation chord
 * when a fund transfer completes and settles cleanly on the ledger.
 */
export const triggerTransferSuccessHaptic = async (intensity: number = 85) => {
  if (intensity <= 0) return;

  const scale = Math.max(0.35, Math.min(1.2, intensity / 85));

  try {
    await CapHaptics.notification({ type: NotificationType.Success });
    setTimeout(() => {
      CapHaptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
    }, 105);
    setTimeout(() => {
      CapHaptics.impact({
        style: intensity >= 55 ? ImpactStyle.Heavy : ImpactStyle.Medium,
      }).catch(() => {});
    }, 225);
    setTimeout(() => {
      CapHaptics.impact({ style: ImpactStyle.Light }).catch(() => {});
    }, 345);
  } catch (_) {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([
        Math.round(22 * scale),
        50,
        Math.round(34 * scale),
        60,
        Math.round(72 * scale),
        45,
        Math.round(18 * scale),
      ]);
    }
  }

  // Subtle non-blocking harmonic confirmation chime
  try {
    if (typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        const now = ctx.currentTime;
        const notes = [587.33, 739.99, 880.0]; // Warm D5 -> F#5 -> A5 major triad
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const startAt = now + idx * 0.065;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, startAt);
          gain.gain.setValueAtTime(0.0001, startAt);
          gain.gain.linearRampToValueAtTime(0.028 * scale, startAt + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.34);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(startAt);
          osc.stop(startAt + 0.36);
        });
      }
    }
  } catch (_) {
    // Non-blocking acoustic confirmation
  }
};

export const triggerFailureHaptic = async (intensity: number = 80) => {
  try {
    await CapHaptics.notification({ type: NotificationType.Error });
  } catch (_) {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([50, 100, 50, 100, 50]);
    }
  }
};

export const triggerWarningHaptic = async (intensity: number = 80) => {
  try {
    await CapHaptics.notification({ type: NotificationType.Warning });
  } catch (_) {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([40, 60, 40]);
    }
  }
};

export const triggerSecurityAlertHaptic = async () => {
  try {
    await CapHaptics.notification({ type: NotificationType.Error });
    await CapHaptics.vibrate({ duration: 400 });
  } catch (_) {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([100, 50, 100, 50, 200]);
    }
  }
};

export const triggerButtonPressHaptic = async () => {
  try {
    await CapHaptics.impact({ style: ImpactStyle.Light });
  } catch (_) {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(8);
    }
  }
};

/**
 * Institutional Haptic Feedback for Account Creation Success across Joint Humanitarian,
 * Priority Wealth, and Corporate Entity flows. Delivers multi-tier sensory tactile feedback
 * via Capacitor native bridge, browser vibration array, and acoustic luxury confirmation cue.
 */
export const triggerAccountCreationSuccessHaptic = async () => {
  try {
    await CapHaptics.notification({ type: NotificationType.Success });
    setTimeout(async () => {
      try {
        await CapHaptics.impact({ style: ImpactStyle.Heavy });
      } catch (_) {}
    }, 90);
  } catch (_) {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([30, 60, 45, 60, 60]);
    }
  }

  // Web Audio subtle sensory chime / acoustic haptic cue
  try {
    if (typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        const now = ctx.currentTime;
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();

        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(523.25, now);
        osc1.frequency.exponentialRampToValueAtTime(659.25, now + 0.12);

        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(659.25, now);
        osc2.frequency.exponentialRampToValueAtTime(1046.50, now + 0.16);

        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.28);
        osc2.stop(now + 0.28);
      }
    }
  } catch (_) {
    // Non-blocking acoustic cue
  }
};


