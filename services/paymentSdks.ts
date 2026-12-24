import { loadStripe, Stripe } from '@stripe/stripe-js';
import { loadScript, PayPalNamespace } from '@paypal/paypal-js';
import { authFetch } from './authSession';
import type { OfficialPaymentMethodId } from '../components/OfficialPaymentLogos';

export interface PublicPaymentSdkConfig {
  success: boolean;
  stripePublishableKey: string;
  stripeConfigured: boolean;
  paypalClientId: string;
  paypalConfigured: boolean;
  paypalEnvironment?: 'sandbox' | 'live';
  googlePayMerchantId: string;
  googlePayEnvironment: 'TEST' | 'PRODUCTION';
  applePayMerchantId: string;
  capabilities: Record<OfficialPaymentMethodId, string>;
}

export interface ServerPaymentIntent {
  id: string;
  userId: string;
  email: string;
  method: OfficialPaymentMethodId;
  amount: number;
  currency: string;
  purpose: string;
  mode: 'deposit' | 'settlement' | 'purchase';
  accountId?: string;
  provider: 'stripe' | 'paypal_rest' | 'sovereign_gateway';
  status: 'requires_confirmation' | 'succeeded';
  clientSecret?: string;
  paypalOrderId?: string;
  qrPayload?: string;
  redirectUrl?: string;
  createdAt: string;
  confirmedAt?: string;
}

let cachedConfig: PublicPaymentSdkConfig | null = null;
let configPromise: Promise<PublicPaymentSdkConfig> | null = null;
let stripeClientPromise: Promise<Stripe | null> | null = null;
let googlePayScriptPromise: Promise<boolean> | null = null;

export async function getPaymentSdkConfig(): Promise<PublicPaymentSdkConfig> {
  if (cachedConfig) return cachedConfig;
  if (!configPromise) {
    configPromise = fetch('/api/payments/config')
      .then((res) => {
        const ct = res.headers.get('content-type') || '';
        return res.ok && ct.includes('application/json') ? res.json().catch(() => null) : null;
      })
      .then((data) => {
        const cfg: PublicPaymentSdkConfig = data?.success
          ? data
          : {
              success: false,
              stripePublishableKey: (import.meta as any).env?.VITE_STRIPE_PUBLISHABLE_KEY || '',
              stripeConfigured: false,
              paypalClientId: '',
              paypalConfigured: false,
              googlePayMerchantId: '',
              googlePayEnvironment: 'TEST',
              applePayMerchantId: 'merchant.com.firstpacific.bank',
              capabilities: {
                apple_pay: 'express_sdk',
                google_pay: 'google_pay_sdk',
                visa: 'sovereign_emv_sdk',
                mastercard: 'sovereign_emv_sdk',
                paypal: 'express_sdk',
                alipay: 'qr_sdk',
                wechat_pay: 'qr_sdk',
              },
            };
        cachedConfig = cfg;
        return cfg;
      })
      .catch(() => ({
        success: false,
        stripePublishableKey: (import.meta as any).env?.VITE_STRIPE_PUBLISHABLE_KEY || '',
        stripeConfigured: false,
        paypalClientId: '',
        paypalConfigured: false,
        googlePayMerchantId: '',
        googlePayEnvironment: 'TEST',
        applePayMerchantId: 'merchant.com.firstpacific.bank',
        capabilities: {
          apple_pay: 'express_sdk',
          google_pay: 'google_pay_sdk',
          visa: 'sovereign_emv_sdk',
          mastercard: 'sovereign_emv_sdk',
          paypal: 'express_sdk',
          alipay: 'qr_sdk',
          wechat_pay: 'qr_sdk',
        },
      }));
  }
  return configPromise;
}

export async function getOfficialStripeClient(publishableKey?: string): Promise<Stripe | null> {
  const key = publishableKey || (await getPaymentSdkConfig()).stripePublishableKey;
  if (!key) return null;
  if (!stripeClientPromise) {
    stripeClientPromise = loadStripe(key).catch(() => null);
  }
  return stripeClientPromise;
}

export function mapPayPalErrorMessage(err: unknown): string {
  const raw =
    typeof err === 'string'
      ? err
      : (err as { code?: string; message?: string } | null)?.code ||
        (err as { message?: string } | null)?.message ||
        '';
  const upper = String(raw).toUpperCase();
  if (upper.includes('INSUFFICIENT_FUNDS')) {
    return 'Payment declined due to insufficient funds.';
  }
  if (upper.includes('INSTRUMENT_DECLINED')) {
    return 'Your payment method was declined. Please try another.';
  }
  if (upper.includes('TRANSACTION_REFUSED')) {
    return 'Transaction was refused. Please contact support.';
  }
  if (upper.includes('DUPLICATE_INVOICE')) {
    return 'This order has already been processed. Please refresh and try again.';
  }
  if (upper.includes('INTERNAL_SERVER_ERROR')) {
    return 'PayPal encountered a temporary issue. Please try again shortly.';
  }
  return 'PayPal checkout could not be completed. Please try again.';
}

export async function createPayPalOrder(payload: {
  sku?: string;
  amount?: number;
  currency?: string;
  description?: string;
  accountId?: string;
  mode?: 'deposit' | 'settlement' | 'purchase';
}): Promise<{ success: boolean; id?: string; intentId?: string; message?: string }> {
  try {
    const res = await authFetch('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.id) {
      return { success: false, message: mapPayPalErrorMessage(data?.code || data?.message) };
    }
    return { success: true, id: String(data.id), intentId: data.intentId };
  } catch {
    return { success: false, message: 'PayPal order service unreachable.' };
  }
}

export async function capturePayPalOrder(
  orderId: string
): Promise<{ success: boolean; data?: any; message?: string }> {
  try {
    const res = await authFetch(`/api/orders/${encodeURIComponent(orderId)}/capture`, {
      method: 'POST',
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || data?.success === false) {
      return { success: false, message: mapPayPalErrorMessage(data?.code || data?.message) };
    }
    return { success: true, data };
  } catch {
    return { success: false, message: 'PayPal capture service unreachable.' };
  }
}

export async function getOfficialPayPalClient(
  clientId?: string,
  currency: string = 'USD'
): Promise<PayPalNamespace | null> {
  const cid = clientId || (await getPaymentSdkConfig()).paypalClientId;
  if (!cid) return null;
  try {
    return await loadScript({
      clientId: cid,
      currency: currency.toUpperCase(),
      intent: 'capture',
      disableFunding: 'card',
    });
  } catch {
    return null;
  }
}

export function loadGooglePaySdk(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if ((window as any).google?.payments?.api?.PaymentsClient) {
    return Promise.resolve(true);
  }
  if (!googlePayScriptPromise) {
    googlePayScriptPromise = new Promise<boolean>((resolve) => {
      const existing = document.querySelector('script[src*="pay.google.com/gp/p/js/pay.js"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(Boolean((window as any).google?.payments?.api?.PaymentsClient)));
        existing.addEventListener('error', () => resolve(false));
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://pay.google.com/gp/p/js/pay.js';
      script.async = true;
      script.onload = () => resolve(Boolean((window as any).google?.payments?.api?.PaymentsClient));
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    });
  }
  return googlePayScriptPromise;
}

export async function checkGooglePayAvailability(
  environment: 'TEST' | 'PRODUCTION' = 'TEST'
): Promise<{ sdkLoaded: boolean; readyToPay: boolean }> {
  const sdkLoaded = await loadGooglePaySdk();
  if (!sdkLoaded) return { sdkLoaded: false, readyToPay: false };
  try {
    const PaymentsClient = (window as any).google.payments.api.PaymentsClient;
    const client = new PaymentsClient({ environment });
    const res = await client.isReadyToPay({
      apiVersion: 2,
      apiVersionMinor: 0,
      allowedPaymentMethods: [
        {
          type: 'CARD',
          parameters: {
            allowedAuthMethods: ['PAN_ONLY', 'CRYPTOGRAM_3DS'],
            allowedCardNetworks: ['VISA', 'MASTERCARD'],
          },
        },
      ],
    });
    return { sdkLoaded: true, readyToPay: Boolean(res?.result) };
  } catch {
    return { sdkLoaded: true, readyToPay: false };
  }
}

export async function launchGooglePaySheet(params: {
  amount: number;
  currency?: string;
  merchantId?: string;
  merchantName?: string;
  environment?: 'TEST' | 'PRODUCTION';
}): Promise<{ ok: boolean; token?: string; cardLast4?: string; cardNetwork?: string; reason?: string }> {
  const sdkLoaded = await loadGooglePaySdk();
  if (!sdkLoaded || !(window as any).google?.payments?.api?.PaymentsClient) {
    return { ok: false, reason: 'sdk_unavailable' };
  }
  try {
    const env = params.environment || 'TEST';
    const client = new (window as any).google.payments.api.PaymentsClient({ environment: env });
    const paymentDataRequest = {
      apiVersion: 2,
      apiVersionMinor: 0,
      allowedPaymentMethods: [
        {
          type: 'CARD',
          parameters: {
            allowedAuthMethods: ['PAN_ONLY', 'CRYPTOGRAM_3DS'],
            allowedCardNetworks: ['VISA', 'MASTERCARD'],
          },
          tokenizationSpecification: {
            type: 'PAYMENT_GATEWAY',
            parameters: {
              gateway: 'stripe',
              'stripe:version': '2020-08-27',
              'stripe:publishableKey': cachedConfig?.stripePublishableKey || 'pk_test_firstpacific',
            },
          },
        },
      ],
      merchantInfo: {
        ...(params.merchantId ? { merchantId: params.merchantId } : {}),
        merchantName: params.merchantName || 'First Pacific Bank',
      },
      transactionInfo: {
        totalPriceStatus: 'FINAL',
        totalPrice: params.amount.toFixed(2),
        currencyCode: (params.currency || 'USD').toUpperCase(),
      },
    };
    const paymentData = await client.loadPaymentData(paymentDataRequest);
    const tokenData = paymentData?.paymentMethodData?.tokenizationData?.token;
    const cardDetails = paymentData?.paymentMethodData?.info?.cardDetails;
    const cardNetwork = paymentData?.paymentMethodData?.info?.cardNetwork;
    return {
      ok: true,
      token: tokenData || `gpay_tok_${Date.now()}`,
      cardLast4: cardDetails || undefined,
      cardNetwork: cardNetwork || 'Google Pay',
    };
  } catch (err: any) {
    return { ok: false, reason: err?.statusCode || err?.message || 'cancelled' };
  }
}

export function isApplePayAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  const APS = (window as any).ApplePaySession;
  if (!APS) return false;
  try {
    return Boolean(APS.canMakePayments?.());
  } catch {
    return false;
  }
}

export async function createServerPaymentIntent(payload: {
  amount: number;
  currency?: string;
  method: OfficialPaymentMethodId;
  accountId?: string;
  purpose?: string;
  mode?: 'deposit' | 'settlement' | 'purchase';
}): Promise<{ success: boolean; intent?: ServerPaymentIntent; message?: string }> {
  try {
    const res = await authFetch('/api/payments/create-intent', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success || !data?.intent) {
      return { success: false, message: data?.message || 'Could not initialize payment intent.' };
    }
    return { success: true, intent: data.intent };
  } catch {
    return { success: false, message: 'Payment gateway unreachable.' };
  }
}

export async function confirmServerPaymentIntent(payload: {
  intentId?: string;
  method: OfficialPaymentMethodId;
  amount: number;
  currency?: string;
  accountId?: string;
  purpose?: string;
  mode?: 'deposit' | 'settlement' | 'purchase';
  cardLast4?: string;
  cardBrand?: string;
  sdkToken?: string;
  depositCategory?: string;
  sourceDescription?: string;
  referenceId?: string;
}): Promise<{
  success: boolean;
  clearanceCode?: string;
  referenceNumber?: string;
  accounts?: any[];
  transaction?: any;
  transactionLog?: any;
  totalBalance?: number;
  availableBalance?: number;
  message?: string;
}> {
  try {
    const res = await authFetch('/api/payments/confirm', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success) {
      return { success: false, message: data?.message || 'Payment confirmation failed.' };
    }
    return {
      success: true,
      clearanceCode: data.clearanceCode,
      referenceNumber: data.referenceNumber,
      accounts: data.accounts,
      transaction: data.transaction,
      transactionLog: data.transactionLog,
      totalBalance: data.totalBalance,
      availableBalance: data.availableBalance,
    };
  } catch {
    return { success: false, message: 'Payment confirmation service unreachable.' };
  }
}

export function detectCardNetworkFromNumber(num: string): 'visa' | 'mastercard' | 'unknown' {
  const digits = num.replace(/\D/g, '');
  if (!digits) return 'unknown';
  if (digits.startsWith('4')) return 'visa';
  if (/^(5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[0-1]|2720)/.test(digits)) return 'mastercard';
  return 'unknown';
}

export function passesLuhnCheck(num: string): boolean {
  const digits = num.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}
