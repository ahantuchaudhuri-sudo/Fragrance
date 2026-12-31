import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { emitMapsQuotaExceeded } from '@/src/utils/googleMaps';

// Tier 1 global Google Maps quota/auth listener (before React renders)
(window as Window & { gm_authFailure?: () => void }).gm_authFailure = () => {
  emitMapsQuotaExceeded();
};
const origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  origConsoleError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
    emitMapsQuotaExceeded();
  }
};

createRoot(document.getElementById('root')!).render(<App />);
