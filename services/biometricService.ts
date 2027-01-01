/**
 * Hardened Security Policy: Passwordless Face ID / Passkey Sign-In Disabled.
 *
 * Client-side biometric and passkey shortcuts have been retired across all login
 * and authorization boundaries to eliminate credential-bypass vectors.
 * Authentication and privileged approvals require server-verified credentials.
 */

const CREDENTIAL_STORAGE_KEY = 'fpb_biometric_credential_id';

if (typeof window !== 'undefined') {
  try {
    localStorage.removeItem(CREDENTIAL_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export const isBiometricAvailable = async (): Promise<boolean> => {
  return false;
};

export const registerBiometric = async (_username: string): Promise<boolean> => {
  return false;
};

export const authenticateBiometric = async (): Promise<boolean> => {
  return false;
};

export const isEnrolled = (): boolean => {
  return false;
};
