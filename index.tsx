import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { App } from './components/App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LanguageProvider } from './contexts/LanguageContext';
import { CurrencyProvider } from './contexts/CurrencyContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { BrandingProvider } from './contexts/BrandingContext';
import { RealTimeSyncProvider } from './components/RealTimeSyncProvider';
import { CelebrationProvider } from './contexts/CelebrationContext';
import { initSentryClient } from './services/sentryClient';

initSentryClient();

// Safety wrapper to catch mounting errors
try {
  const rootElement = document.getElementById('root');
  if (!rootElement) {
    throw new Error("FATAL: Could not find 'root' element in index.html");
  }

  // Clear existing content (e.g., error messages)
  rootElement.innerHTML = '';

  const root = createRoot(rootElement);

  root.render(
    <React.StrictMode>
      <ErrorBoundary>
        <HashRouter>
          <ThemeProvider>
            <LanguageProvider>
              <CurrencyProvider>
                <BrandingProvider>
                  <CelebrationProvider>
                    <RealTimeSyncProvider>
                      <App />
                    </RealTimeSyncProvider>
                  </CelebrationProvider>
                </BrandingProvider>
              </CurrencyProvider>
            </LanguageProvider>
          </ThemeProvider>
        </HashRouter>
      </ErrorBoundary>
    </React.StrictMode>
  );
  
  console.log("App mounted successfully.");

  // Prevent Service Worker caching conflicts
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then(registrations => {
      for (const reg of registrations) {
        reg.unregister().catch(() => {});
      }
    }).catch(() => {});
  }
} catch (e) {
  console.error("App failed to mount:", e);
  const root = document.getElementById('root') || document.body;
  root.innerHTML = `
    <div style="color:white; background:#7f1d1d; padding:20px; font-family:sans-serif; margin:20px; border-radius:8px;">
        <h3 style="margin-top:0">Failed to mount Application</h3>
        <pre>${e instanceof Error ? e.message : String(e)}</pre>
        <p>Check console for more details.</p>
    </div>
  `;
}