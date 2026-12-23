import { createRoot } from 'react-dom/client';
import { LanguageProvider } from './i18n';
import { EntityAuthProvider } from './contexts/EntityAuthContext';
import { TouristAuthProvider } from './contexts/TouristAuthContext';
import { AdminAuthProvider } from './contexts/AdminAuthContext';
import { GpsProvider } from './contexts/GpsContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import App from './App.tsx';
import './index.css';

// Case A: Client-side quota-exceeded detection for Google Maps Demo/GHP tier
(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};

const origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  origConsoleError.apply(console, args);
  const text = args.map((a) => String(a)).join(' ');
  if (
    text.includes('QuotaExceeded') ||
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OverQuotaMapError')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
};

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <LanguageProvider>
      <EntityAuthProvider>
        <TouristAuthProvider>
          <AdminAuthProvider>
            <GpsProvider>
              <App />
            </GpsProvider>
          </AdminAuthProvider>
        </TouristAuthProvider>
      </EntityAuthProvider>
    </LanguageProvider>
  </ErrorBoundary>
);
