import React from 'react';

export type OfficialPaymentMethodId =
  | 'apple_pay'
  | 'google_pay'
  | 'visa'
  | 'mastercard'
  | 'paypal'
  | 'alipay'
  | 'wechat_pay';

export interface OfficialPaymentMethodMeta {
  id: OfficialPaymentMethodId;
  name: string;
  shortDesc: string;
  sdkLabel: string;
  accentHex: string;
  officialUrl: string;
}

export const OFFICIAL_PAYMENT_METHODS: OfficialPaymentMethodMeta[] = [
  {
    id: 'apple_pay',
    name: 'Apple Pay',
    shortDesc: 'ApplePaySession & Express Sheet',
    sdkLabel: 'Apple Pay Web SDK',
    accentHex: '#111827',
    officialUrl: 'https://www.apple.com/apple-pay/',
  },
  {
    id: 'google_pay',
    name: 'Google Pay',
    shortDesc: 'Google PaymentsClient SDK',
    sdkLabel: 'pay.google.com/js',
    accentHex: '#4285F4',
    officialUrl: 'https://pay.google.com/',
  },
  {
    id: 'visa',
    name: 'Visa',
    shortDesc: 'Stripe.js Elements · Visa Secure',
    sdkLabel: 'Stripe Card SDK',
    accentHex: '#1A1F71',
    officialUrl: 'https://usa.visa.com/',
  },
  {
    id: 'mastercard',
    name: 'Mastercard',
    shortDesc: 'Stripe.js Elements · ID Check',
    sdkLabel: 'Stripe Card SDK',
    accentHex: '#EB001B',
    officialUrl: 'https://www.mastercard.us/',
  },
  {
    id: 'paypal',
    name: 'PayPal',
    shortDesc: 'PayPal Smart Checkout SDK',
    sdkLabel: '@paypal/paypal-js',
    accentHex: '#003087',
    officialUrl: 'https://www.paypal.com/',
  },
  {
    id: 'alipay',
    name: 'Alipay',
    shortDesc: 'Alipay QR & Redirect Rail',
    sdkLabel: 'Stripe Alipay SDK',
    accentHex: '#1677FF',
    officialUrl: 'https://global.alipay.com/',
  },
  {
    id: 'wechat_pay',
    name: 'WeChat Pay',
    shortDesc: 'WeChat Pay QR Authorization',
    sdkLabel: 'Stripe WeChat SDK',
    accentHex: '#07C160',
    officialUrl: 'https://pay.weixin.qq.com/',
  },
];

export const ApplePayBrandMark: React.FC<{ className?: string; dark?: boolean }> = ({
  className = 'h-6 w-auto',
  dark,
}) => {
  const fillClass =
    dark === true
      ? 'fill-white'
      : dark === false
        ? 'fill-black'
        : 'fill-black dark:fill-white';

  return (
    <svg viewBox="0 0 88 32" className={className} aria-label="Apple Pay" xmlns="http://www.w3.org/2000/svg">
      <path
        className={fillClass}
        d="M17.8 11.4c-.9 1.1-2.3 1.9-3.7 1.8-.2-1.5.5-3.1 1.4-4 .9-1.1 2.4-1.8 3.6-1.9.2 1.5-.4 3.1-1.3 4.1zm1.3 2.1c-2.1-.1-3.8 1.2-4.8 1.2-1 0-2.5-1.1-4.1-1.1-2.1 0-4.1 1.2-5.1 3.1-2.2 3.8-.6 9.5 1.5 12.6 1 1.5 2.3 3.2 3.9 3.1 1.5-.1 2.1-1 4-1 1.8 0 2.4 1 4 1 1.7 0 2.7-1.5 3.7-3 1.2-1.7 1.6-3.4 1.7-3.5-.1-.1-3.3-1.3-3.3-5 0-3.1 2.5-4.6 2.7-4.8-1.5-2.2-3.8-2.5-4.2-2.6z"
      />
      <text
        x="27"
        y="24"
        className={fillClass}
        fontSize="19"
        fontWeight="600"
        fontFamily="-apple-system, BlinkMacSystemFont, 'SF Pro Display', system-ui, sans-serif"
        letterSpacing="-0.4"
      >
        Pay
      </text>
    </svg>
  );
};

export const GooglePayBrandMark: React.FC<{ className?: string; dark?: boolean }> = ({
  className = 'h-6 w-auto',
  dark,
}) => {
  const payTextClass =
    dark === true
      ? 'fill-slate-200'
      : dark === false
        ? 'fill-[#5F6368]'
        : 'fill-[#5F6368] dark:fill-slate-200';

  return (
    <svg viewBox="0 0 92 32" className={className} aria-label="Google Pay" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M20.4 16.2c0-.7-.1-1.4-.2-2h-9v3.9h5.2c-.2 1.2-.9 2.3-2 3v2.5h3.2c1.9-1.7 2.8-4.3 2.8-7.4z"
        fill="#4285F4"
      />
      <path
        d="M11.2 25.5c2.6 0 4.8-.9 6.4-2.3l-3.2-2.5c-.9.6-2 1-3.2 1-2.5 0-4.6-1.7-5.3-3.9H2.6v2.5c1.6 3.2 4.9 5.2 8.6 5.2z"
        fill="#34A853"
      />
      <path
        d="M5.9 17.8c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8v-2.5H2.6C1.9 13 1.5 14.5 1.5 16s.4 3 1.1 4.3l3.3-2.5z"
        fill="#FBBC04"
      />
      <path
        d="M11.2 10.3c1.4 0 2.7.5 3.7 1.4l2.7-2.7C16 7.5 13.8 6.5 11.2 6.5c-3.7 0-7 2-8.6 5.2l3.3 2.5c.7-2.2 2.8-3.9 5.3-3.9z"
        fill="#EA4335"
      />
      <text
        x="26"
        y="22.5"
        className={payTextClass}
        fontSize="18"
        fontWeight="500"
        fontFamily="'Product Sans', 'Roboto', system-ui, sans-serif"
        letterSpacing="-0.2"
      >
        Pay
      </text>
    </svg>
  );
};

export const VisaBrandMark: React.FC<{ className?: string; dark?: boolean }> = ({
  className = 'h-5 w-auto',
  dark,
}) => {
  const wordClass =
    dark === true
      ? 'fill-white'
      : dark === false
        ? 'fill-[#1A1F71]'
        : 'fill-[#1A1F71] dark:fill-white';

  return (
    <svg viewBox="0 0 60 20" className={className} aria-label="VISA" xmlns="http://www.w3.org/2000/svg">
      <path className={wordClass} d="M23.1 2.2L19.4 17.8H15.8L19.5 2.2H23.1Z" />
      <path
        className={wordClass}
        d="M39.9 2.6C39.2 2.3 38 2 36.6 2C33 2 30.5 3.9 30.5 6.6C30.5 8.6 32.3 9.7 33.7 10.4C35.1 11.1 35.6 11.5 35.6 12.1C35.6 13.1 34.4 13.5 33.3 13.5C31.8 13.5 31 13.3 29.7 12.7L29.2 12.5L28.7 15.8C29.6 16.2 31.3 16.6 33 16.6C36.8 16.6 39.3 14.7 39.3 11.8C39.3 10.2 38.4 9 36.3 8C35.1 7.4 34.3 7 34.3 6.3C34.3 5.8 34.9 5.2 36.3 5.2C37.5 5.2 38.4 5.4 39 5.7L39.4 5.9L39.9 2.6Z"
      />
      <path
        className={wordClass}
        d="M49.1 2.2H46.3C45.4 2.2 44.8 2.5 44.4 3.4L39 16.3H42.8L43.5 14.2H48.1L48.5 16.3H51.9L49.1 2.2ZM44.6 11.4C44.9 10.6 46 7.5 46 7.5C46 7.5 46.3 6.7 46.5 6.2L46.7 7.4C46.7 7.4 47.4 10.6 47.5 11.4H44.6Z"
      />
      <path className={wordClass} d="M12.9 2.2L9.4 12.8L9 10.9C8.3 8.6 6.2 6.1 3.8 4.9L7.1 17.8H10.9L16.6 2.2H12.9Z" />
      <path d="M6.1 2.2H0.3L0.2 2.5C4.7 3.7 7.7 6.5 8.9 9.8L7.6 3.5C7.4 2.6 6.8 2.2 6.1 2.2Z" fill="#FAA61A" />
    </svg>
  );
};

export const MastercardBrandMark: React.FC<{ className?: string; dark?: boolean }> = ({
  className = 'h-7 w-auto',
  dark,
}) => {
  const labelClass =
    dark === true
      ? 'fill-slate-200'
      : dark === false
        ? 'fill-[#111827]'
        : 'fill-[#111827] dark:fill-slate-200';

  return (
    <svg viewBox="0 0 64 42" className={className} aria-label="Mastercard" xmlns="http://www.w3.org/2000/svg">
      <circle cx="23" cy="17" r="13" fill="#EB001B" />
      <circle cx="41" cy="17" r="13" fill="#F79E1B" />
      <path
        d="M32 6.8A13 13 0 0 0 27 17A13 13 0 0 0 32 27.2A13 13 0 0 0 37 17A13 13 0 0 0 32 6.8Z"
        fill="#FF5F00"
      />
      <text
        x="32"
        y="38.5"
        textAnchor="middle"
        className={labelClass}
        fontSize="8.5"
        fontWeight="700"
        fontFamily="system-ui, sans-serif"
      >
        mastercard
      </text>
    </svg>
  );
};

export const PayPalBrandMark: React.FC<{ className?: string; dark?: boolean }> = ({
  className = 'h-6 w-auto',
  dark,
}) => {
  const payWordClass =
    dark === true
      ? 'fill-white'
      : dark === false
        ? 'fill-[#003087]'
        : 'fill-[#003087] dark:fill-white';
  const palWordClass =
    dark === true
      ? 'fill-sky-400'
      : dark === false
        ? 'fill-[#0079C1]'
        : 'fill-[#0079C1] dark:fill-sky-400';

  return (
    <svg viewBox="0 0 116 30" className={className} aria-label="PayPal" xmlns="http://www.w3.org/2000/svg">
      {/* Overlapping PayPal double-P emblem */}
      <path
        d="M8.8 5.2h6.6c3.2 0 5.1 1.6 4.7 4.6-.5 3.6-2.9 5.5-6.4 5.5H11.5l-1.1 6.7H6.2L8.8 5.2z"
        fill="#003087"
      />
      <path
        d="M12.2 9.4h6.1c2.8 0 4.5 1.4 4.1 4.1-.5 3.2-2.6 4.9-5.7 4.9h-2l-1 6.2H9.9l2.3-15.2z"
        fill="#0079C1"
        fillOpacity="0.9"
      />
      <text
        x="28"
        y="21.5"
        className={payWordClass}
        fontSize="18.5"
        fontWeight="800"
        fontStyle="italic"
        fontFamily="Verdana, system-ui, sans-serif"
        letterSpacing="-0.5"
      >
        Pay
      </text>
      <text
        x="63"
        y="21.5"
        className={palWordClass}
        fontSize="18.5"
        fontWeight="800"
        fontStyle="italic"
        fontFamily="Verdana, system-ui, sans-serif"
        letterSpacing="-0.5"
      >
        Pal
      </text>
    </svg>
  );
};

export const AlipayBrandMark: React.FC<{ className?: string; dark?: boolean }> = ({
  className = 'h-6 w-auto',
  dark,
}) => {
  const wordClass =
    dark === true
      ? 'fill-white'
      : dark === false
        ? 'fill-[#334155]'
        : 'fill-[#334155] dark:fill-white';

  return (
    <svg viewBox="0 0 108 30" className={className} aria-label="Alipay" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="3" width="24" height="24" rx="5.5" fill="#1677FF" />
      <path
        d="M9 11h10M14 7.5V11M8 14.5h12M18.2 14.5c-1.2 4.4-4 7.2-7.8 8.3-.7.2-1.5-.3-1.4-1 .1-.8.9-1.4 1.9-1.7 3.6-1 6.7 1.3 10.6 2.8"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="32"
        y="21.5"
        className={wordClass}
        fontSize="16.5"
        fontWeight="700"
        fontFamily="system-ui, sans-serif"
        letterSpacing="-0.2"
      >
        Alipay
      </text>
    </svg>
  );
};

export const WeChatPayBrandMark: React.FC<{ className?: string; dark?: boolean }> = ({
  className = 'h-6 w-auto',
  dark,
}) => {
  const wordClass =
    dark === true
      ? 'fill-slate-200'
      : dark === false
        ? 'fill-[#64748B]'
        : 'fill-[#64748B] dark:fill-slate-200';

  return (
    <svg viewBox="0 0 118 30" className={className} aria-label="WeChat Pay" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="12.5" cy="13.5" rx="9" ry="7.2" fill="#07C160" />
      <polygon points="8,19.5 6.5,23.5 11.5,20.5" fill="#07C160" />
      <circle cx="9.6" cy="12" r="1.15" fill="#FFFFFF" />
      <circle cx="15" cy="12" r="1.15" fill="#FFFFFF" />
      <ellipse cx="19.5" cy="18.2" rx="7.2" ry="5.8" fill="#07C160" stroke="#FFFFFF" strokeWidth="1.1" />
      <polygon points="22.5,23 24.5,26.2 20.5,23.6" fill="#07C160" />
      <circle cx="17.3" cy="17.2" r="0.95" fill="#FFFFFF" />
      <circle cx="21.5" cy="17.2" r="0.95" fill="#FFFFFF" />
      <text
        x="32"
        y="21"
        className={wordClass}
        fontSize="13.5"
        fontWeight="600"
        fontFamily="'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif"
      >
        微信支付
      </text>
    </svg>
  );
};

export const OfficialPaymentMark: React.FC<{
  methodId: OfficialPaymentMethodId;
  className?: string;
  dark?: boolean;
}> = ({ methodId, className, dark }) => {
  switch (methodId) {
    case 'apple_pay':
      return <ApplePayBrandMark className={className} dark={dark} />;
    case 'google_pay':
      return <GooglePayBrandMark className={className} dark={dark} />;
    case 'visa':
      return <VisaBrandMark className={className} dark={dark} />;
    case 'mastercard':
      return <MastercardBrandMark className={className} dark={dark} />;
    case 'paypal':
      return <PayPalBrandMark className={className} dark={dark} />;
    case 'alipay':
      return <AlipayBrandMark className={className} dark={dark} />;
    case 'wechat_pay':
      return <WeChatPayBrandMark className={className} dark={dark} />;
  }
};

export const OfficialPaymentStrip: React.FC<{
  selectedMethod?: OfficialPaymentMethodId;
  onSelectMethod?: (method: OfficialPaymentMethodId) => void;
  disabledMethods?: string[];
  className?: string;
  compact?: boolean;
}> = ({ selectedMethod, onSelectMethod, disabledMethods = [], className = '', compact = false }) => {
  return (
    <div
      className={`bg-white dark:bg-slate-900/95 border border-slate-200 dark:border-white/10 rounded-2xl shadow-sm ${
        compact ? 'px-3 py-2.5' : 'px-4 py-3.5 sm:px-6 sm:py-4'
      } ${className}`}
    >
      <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2 sm:gap-3">
        {OFFICIAL_PAYMENT_METHODS.map((m) => {
          const isDisabled = disabledMethods.includes(m.id);
          const isSelected = selectedMethod === m.id;
          return (
            <button
              key={m.id}
              type="button"
              disabled={isDisabled || !onSelectMethod}
              onClick={() => onSelectMethod?.(m.id)}
              title={`${m.name} — ${m.shortDesc}`}
              className={`group flex items-center justify-center rounded-xl transition-all ${
                compact ? 'px-2.5 py-1.5' : 'px-3 py-2'
              } ${
                isSelected
                  ? 'bg-slate-100 dark:bg-white/15 ring-2 ring-slate-900 dark:ring-white shadow-sm'
                  : onSelectMethod
                    ? 'hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer'
                    : 'cursor-default'
              } ${isDisabled ? 'opacity-35 cursor-not-allowed' : ''}`}
            >
              <OfficialPaymentMark
                methodId={m.id}
                className={compact ? 'h-4 sm:h-5 w-auto' : 'h-5 sm:h-6 w-auto'}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};
