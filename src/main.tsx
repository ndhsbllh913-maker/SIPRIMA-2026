import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Register Service Worker for offline and background sync support
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((registration) => {
        console.log('Service Worker registered successfully with scope:', registration.scope);
        
        // Setup background sync if supported
        if ('sync' in registration) {
          // Listen to window online status changes to register sync tag
          window.addEventListener('online', () => {
            try {
              (registration as any).sync.register('sync-reports')
                .catch((err: any) => console.warn('Background sync disembunyikan/dicegah oleh browser:', err.message || err));
            } catch (e) {
              console.warn('Background sync tidak didukung di lingkungan ini.');
            }
          });
        }
      })
      .catch((error) => {
        console.error('Service Worker registration failed:', error);
      });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
