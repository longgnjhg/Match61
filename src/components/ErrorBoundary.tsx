import React from 'react';

const MODULE_RELOAD_KEY = 'royal-crush-module-reload-ts';
const MODULE_RELOAD_WINDOW_MS = 15_000;

function isModuleImportError(error: Error | null | undefined): boolean {
  const msg = String(error?.message || '').toLowerCase();
  return (
    msg.includes('importing a module script failed') ||
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('loading chunk')
  );
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    if (isModuleImportError(error) && typeof window !== 'undefined') {
      try {
        const last = Number(window.sessionStorage.getItem(MODULE_RELOAD_KEY) || '0');
        const now = Date.now();
        if (!Number.isFinite(last) || now - last > MODULE_RELOAD_WINDOW_MS) {
          window.sessionStorage.setItem(MODULE_RELOAD_KEY, String(now));
          window.location.reload();
          return;
        }
      } catch {
        // Ignore storage restrictions and fall through to the recovery UI.
      }
    }
    console.error('Royal Crush crashed while rendering:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex items-center justify-center bg-[#dff4ff] p-6">
          <div className="w-full max-w-md rounded-3xl border-2 border-amber-300 bg-white p-6 text-center shadow-xl">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Royal Crush paused unexpectedly
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Something interrupted the game session. Reload to jump right back in.
            </p>
            <button
              type="button"
              onClick={() => {
                try {
                  window.sessionStorage.removeItem(MODULE_RELOAD_KEY);
                } catch {
                  // Ignore storage restrictions.
                }
                window.location.reload();
              }}
              className="mt-5 inline-flex items-center justify-center rounded-2xl bg-rose-500 px-6 py-2.5 font-display text-base font-bold text-white shadow-md transition-transform hover:bg-rose-600 active:scale-95"
            >
              Reload Game
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
