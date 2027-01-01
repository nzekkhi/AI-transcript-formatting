import { useEffect, useState } from 'react';
import { Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface AndroidInstallCardProps {
  variant?: 'card' | 'inline';
}

export function AndroidInstallCard({ variant = 'card' }: AndroidInstallCardProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (variant === 'inline') {
    if (!isInstallable) return null;
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-accent bg-accent-soft border border-accent/25 rounded-md hover:bg-accent/15 transition-colors cursor-pointer"
      >
        <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Install app on device</span>
      </button>
    );
  }

  return (
    <>
      <section className="bg-surface border border-rule rounded-md p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <h2 className="font-display text-sm font-semibold text-ink flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
            <span>Install on Android (works offline)</span>
          </h2>
          <p className="text-xs text-ink-secondary leading-relaxed max-w-xl">
            Add TranscriptPress to your Android home screen so it launches full-screen like a native
            app and formats <span className="font-mono text-ink">.docx</span> transcripts even without
            an internet connection.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isInstallable ? (
            <button
              type="button"
              onClick={() => void install()}
              className="min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-accent rounded-md hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Install on Android
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowGuide(true)}
              className="min-h-[44px] px-4 py-2 text-xs font-medium text-ink bg-surface border border-rule-strong rounded-md hover:bg-surface-muted transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              How to install
            </button>
          )}
        </div>
      </section>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Install TranscriptPress instructions"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full sm:max-w-md bg-surface rounded-t-2xl sm:rounded-lg border border-rule p-6 space-y-4 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-base font-semibold text-ink">
                {isIOS ? 'Add to iPhone / iPad Home Screen' : 'Install on Android'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close instructions"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-md text-ink-secondary hover:bg-surface-muted cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-sm text-ink-secondary space-y-2 list-decimal list-inside leading-relaxed">
                <li>Open this link in Safari.</li>
                <li>
                  Tap the <strong className="text-ink">Share</strong> button in the browser toolbar.
                </li>
                <li>
                  Scroll down and tap <strong className="text-ink">Add to Home Screen</strong>.
                </li>
              </ol>
            ) : (
              <ol className="text-sm text-ink-secondary space-y-2 list-decimal list-inside leading-relaxed">
                <li>Open this app URL directly in Chrome on your Android phone or tablet.</li>
                <li>
                  Tap the <strong className="text-ink">Menu (⋮)</strong> button in the top-right
                  corner of Chrome.
                </li>
                <li>
                  Tap <strong className="text-ink">Add to Home screen</strong> or{' '}
                  <strong className="text-ink">Install app</strong>.
                </li>
                <li>
                  Once installed, TranscriptPress runs full-screen and works completely offline.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] text-sm font-medium text-white bg-accent rounded-md hover:bg-accent-hover transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineNotice() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-xs font-medium text-amber-900"
    >
      Offline mode — Transcript formatting and .docx exports continue to work normally.
    </div>
  );
}
