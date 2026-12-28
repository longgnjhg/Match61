import { Capacitor } from '@capacitor/core';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

/** Applies a new version from the title screen, so an update never discards a level in progress. */
function reloadWhenIdle(): void {
  const timer = window.setInterval(() => {
    if (document.body.dataset.state !== 'title' || document.querySelector('[role="dialog"]')) return;
    window.clearInterval(timer);
    window.location.reload();
  }, 1000);
}

if (import.meta.env.PROD && !Capacitor.isNativePlatform()) {
  registerSW({
    immediate: true,
    onNeedReload: reloadWhenIdle,
    onRegisterError() {
      // Ignore SW registration errors in restricted iframe or private-browsing contexts
    },
  });
} else if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((regs) => {
      regs.forEach((reg) => {
        void reg.unregister();
      });
    })
    .catch(() => {});
}

createRoot(document.getElementById('root')!).render(<App />);
