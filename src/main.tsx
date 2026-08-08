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
        
        // Force checking for sw.js updates on load, catching network hiccups silently
        registration.update().catch((err) => {
          console.warn('Service worker update check skipped (offline/network hiccup):', err.message || err);
        });

        // Listen for new service worker and trigger update reload
        registration.addEventListener('updatefound', () => {
          const installingWorker = registration.installing;
          if (installingWorker) {
            installingWorker.addEventListener('statechange', () => {
              if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
                console.log('New application update detected. Performing hot reload to apply updates...');
                window.location.reload();
              }
            });
          }
        });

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

  // Handle redundant reload loop prevention
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Only perform reload if we are already controlled by a service worker
    // (i.e. this is an actual service worker update, not the initial registration/claim)
    if (!refreshing && navigator.serviceWorker.controller) {
      refreshing = true;
      window.location.reload();
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
