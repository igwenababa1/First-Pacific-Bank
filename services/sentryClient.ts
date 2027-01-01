import * as Sentry from '@sentry/react';

let sentryInitialized = false;
let globalHandlersBound = false;

export interface CapturedClientErrorPayload {
  message: string;
  stack?: string;
  componentStack?: string;
  source: 'react_boundary' | 'window_error' | 'unhandled_rejection' | 'manual';
  route?: string;
  timestamp: string;
}

function sendErrorToServer(payload: CapturedClientErrorPayload) {
  try {
    fetch('/api/log-error', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => {});
  } catch {
    // Non-fatal fallback
  }
}

export function initSentryClient(): boolean {
  if (typeof window === 'undefined') return false;

  const dsn = (import.meta as any).env?.VITE_SENTRY_DSN as string | undefined;

  if (!sentryInitialized && dsn && dsn.trim()) {
    try {
      Sentry.init({
        dsn: dsn.trim(),
        integrations: [Sentry.browserTracingIntegration()],
        tracesSampleRate: 0.25,
        environment: (import.meta as any).env?.MODE || 'production',
        beforeSend(event) {
          if (event.request?.headers) {
            delete event.request.headers['authorization'];
            delete event.request.headers['Authorization'];
            delete event.request.headers['cookie'];
          }
          return event;
        },
      });
      sentryInitialized = true;
    } catch (err) {
      console.warn('[SENTRY_CLIENT] Initialization skipped:', err);
    }
  }

  if (!globalHandlersBound) {
    globalHandlersBound = true;

    window.addEventListener('error', (event) => {
      const errObj = event.error instanceof Error ? event.error : new Error(event.message || 'Unhandled window error');
      if (sentryInitialized) {
        Sentry.captureException(errObj);
      }
      sendErrorToServer({
        message: errObj.message,
        stack: errObj.stack,
        source: 'window_error',
        route: window.location.hash || window.location.pathname,
        timestamp: new Date().toISOString(),
      });
    });

    window.addEventListener('unhandledrejection', (event) => {
      const reason = event.reason instanceof Error
        ? event.reason
        : new Error(typeof event.reason === 'string' ? event.reason : 'Unhandled promise rejection');
      if (sentryInitialized) {
        Sentry.captureException(reason);
      }
      sendErrorToServer({
        message: reason.message,
        stack: reason.stack,
        source: 'unhandled_rejection',
        route: window.location.hash || window.location.pathname,
        timestamp: new Date().toISOString(),
      });
    });
  }

  return sentryInitialized;
}

export function captureSentryError(
  error: Error | string,
  extra?: { componentStack?: string; source?: CapturedClientErrorPayload['source'] }
) {
  const errObj = error instanceof Error ? error : new Error(String(error));

  if (sentryInitialized) {
    try {
      Sentry.captureException(errObj, {
        extra: extra?.componentStack ? { componentStack: extra.componentStack } : undefined,
      });
    } catch {
      // Ignore SDK capture failures
    }
  }

  sendErrorToServer({
    message: errObj.message,
    stack: errObj.stack,
    componentStack: extra?.componentStack,
    source: extra?.source || 'manual',
    route: typeof window !== 'undefined' ? window.location.hash || window.location.pathname : undefined,
    timestamp: new Date().toISOString(),
  });
}

export function isSentryClientActive(): boolean {
  return sentryInitialized;
}
