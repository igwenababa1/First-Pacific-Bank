import { triggerFailureHaptic } from './haptics';

export interface BiometricAuthPlugin {
  isAvailable(): Promise<{ has: boolean; status?: { error: number; description: string } }>;
  verify(options: { reason: string }): Promise<{ verified: boolean; status?: { error: number; description: string } }>;
}

export const BiometricAuthNative: BiometricAuthPlugin = {
  async isAvailable() {
    return {
      has: false,
      status: {
        error: 403,
        description: 'Face ID / Passkey authentication is disabled by Zero-Trust policy.'
      }
    };
  },
  async verify() {
    return {
      verified: false,
      status: {
        error: 403,
        description: 'Face ID / Passkey sign-in is disabled. Use your verified password or security PIN.'
      }
    };
  }
};

export interface BiometricCheckResult {
  isAvailable: boolean;
  biometricType: 'FaceID' | 'TouchID' | 'Fingerprint' | 'BiometricPrompt';
  reason?: string;
}

export interface BiometricAuthResult {
  success: boolean;
  error?: string;
  methodUsed: string;
  timestamp: string;
}

export const checkBiometricHardwareAvailability = async (): Promise<BiometricCheckResult> => {
  return {
    isAvailable: false,
    biometricType: 'Fingerprint',
    reason: 'Face ID / Passkey sign-in disabled by institutional security policy.'
  };
};

export const authenticateWithBiometrics = async (
  _reasonMessage: string = 'Authentication',
  intensity: number = 80
): Promise<BiometricAuthResult> => {
  await triggerFailureHaptic(intensity);
  return {
    success: false,
    error: 'Face ID / Passkey authentication is disabled. Please enter your verified password or security PIN.',
    methodUsed: 'Disabled (Zero-Trust Password/PIN Enforcement)',
    timestamp: new Date().toISOString()
  };
};
