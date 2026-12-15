'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { Download, Smartphone, CheckCircle2, Share, PlusSquare, MoreVertical, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface PwaContextValue {
  isInstalled: boolean;
  isIos: boolean;
  canDirectPrompt: boolean;
  triggerInstall: () => Promise<void>;
  openGuide: () => void;
}

const PwaContext = createContext<PwaContextValue | null>(null);

const DISMISS_BANNER_KEY = 'finmate_pwa_banner_dismissed';

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);

  useEffect(() => {
    // 1. Register Service Worker untuk PWA & Offline support
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch((err) => {
        console.error('Service Worker registration failed:', err);
      });
    }

    // 2. Deteksi apakah sudah terpasang dalam mode standalone PWA
    const standaloneQuery = window.matchMedia('(display-mode: standalone)');
    const navStandalone = Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    setIsInstalled(standaloneQuery.matches || navStandalone);

    const onDisplayChange = (e: MediaQueryListEvent) => {
      if (e.matches) setIsInstalled(true);
    };
    standaloneQuery.addEventListener('change', onDisplayChange);

    // 3. Deteksi iOS (iPhone / iPad)
    const ua = window.navigator.userAgent.toLowerCase();
    const iosDevice = /iphone|ipad|ipod/.test(ua);
    setIsIos(iosDevice);

    // 4. Tangkap event native install prompt (Android Chrome / Edge / Samsung Internet)
    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowGuideModal(false);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      standaloneQuery.removeEventListener('change', onDisplayChange);
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  useEffect(() => {
    if (!showGuideModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuideModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuideModal]);

  const triggerInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      return;
    }
    setShowGuideModal(true);
  };

  return (
    <PwaContext.Provider
      value={{
        isInstalled,
        isIos,
        canDirectPrompt: Boolean(deferredPrompt),
        triggerInstall,
        openGuide: () => setShowGuideModal(true),
      }}
    >
      {children}

      {showGuideModal && (
        <div
          onClick={() => setShowGuideModal(false)}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex flex-col justify-end sm:justify-center p-0 sm:p-4 animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[var(--surface-app)] w-full sm:max-w-md mx-auto rounded-t-3xl sm:rounded-3xl neu-floating p-5 space-y-4 animate-in slide-in-from-bottom-6 duration-300"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--neu-border)]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl neu-button text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4 stroke-[2.2]" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-neutral-900 dark:text-neutral-100 tracking-tight">
                    Pasang FinMate di HP
                  </h3>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 font-semibold">
                    Akses penuh layar seperti aplikasi native
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-8 h-8 rounded-xl neu-button text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 flex items-center justify-center"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIos ? (
              <div className="space-y-3 text-xs">
                <p className="text-neutral-600 dark:text-neutral-300 font-medium">
                  Di iPhone / iPad (Safari), ikuti 2 langkah cepat berikut:
                </p>
                <div className="p-3.5 rounded-2xl neu-sunken flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl neu-button text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
                    <Share className="w-4 h-4" />
                  </div>
                  <p className="font-bold text-neutral-800 dark:text-neutral-200">
                    1. Ketuk ikon <span className="text-orange-600 dark:text-orange-400">Bagikan (Share)</span> di bar bawah Safari.
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl neu-sunken flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl neu-button text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
                    <PlusSquare className="w-4 h-4" />
                  </div>
                  <p className="font-bold text-neutral-800 dark:text-neutral-200">
                    2. Pilih <span className="text-orange-600 dark:text-orange-400">&quot;Tambah ke Layar Utama&quot;</span> (Add to Home Screen) lalu ketuk Tambah.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <p className="text-neutral-600 dark:text-neutral-300 font-medium">
                  Di Android (Chrome / Edge / Browser HP), ikuti langkah berikut:
                </p>
                <div className="p-3.5 rounded-2xl neu-sunken flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl neu-button text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
                    <MoreVertical className="w-4 h-4" />
                  </div>
                  <p className="font-bold text-neutral-800 dark:text-neutral-200">
                    1. Ketuk menu <span className="text-orange-600 dark:text-orange-400">titik tiga (⋮)</span> di pojok kanan atas browser.
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl neu-sunken flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl neu-button text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
                    <Download className="w-4 h-4" />
                  </div>
                  <p className="font-bold text-neutral-800 dark:text-neutral-200">
                    2. Pilih <span className="text-orange-600 dark:text-orange-400">&quot;Instal aplikasi&quot;</span> atau <span className="text-orange-600 dark:text-orange-400">&quot;Tambahkan ke layar utama&quot;</span>.
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full py-3 px-4 rounded-2xl neu-primary-btn text-xs font-extrabold"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </PwaContext.Provider>
  );
}

export function usePwa() {
  return useContext(PwaContext);
}

export function PwaInstallBanner() {
  const pwa = usePwa();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      setDismissed(sessionStorage.getItem(DISMISS_BANNER_KEY) === '1');
    } catch (_) {
      setDismissed(false);
    }
  }, []);

  if (!pwa || pwa.isInstalled || dismissed) return null;
  if (!pwa.canDirectPrompt && !pwa.isIos) return null;

  return (
    <div className="rounded-3xl p-3.5 neu-card border border-orange-500/25 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-9 h-9 rounded-2xl neu-sunken text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
          <Smartphone className="w-4 h-4 stroke-[2.2]" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-extrabold text-neutral-900 dark:text-neutral-100 truncate">
            Pasang Aplikasi FinMate
          </p>
          <p className="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400 truncate">
            Buka cepat dari layar utama HP tanpa browser
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => pwa.triggerInstall()}
          className="px-3 py-2 rounded-xl neu-primary-btn text-[11px] font-extrabold flex items-center gap-1"
        >
          <Download className="w-3.5 h-3.5 stroke-[2.4]" />
          <span>Install</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setDismissed(true);
            try {
              sessionStorage.setItem(DISMISS_BANNER_KEY, '1');
            } catch (_) {}
          }}
          className="w-7 h-7 rounded-xl neu-button text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 flex items-center justify-center"
          aria-label="Tutup banner install"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function PwaInstallSettingsCard() {
  const pwa = usePwa();
  if (!pwa) return null;

  return (
    <div className="rounded-3xl p-4.5 neu-card flex items-center justify-between gap-3">
      <div className="min-w-0">
        <h4 className="text-xs font-extrabold text-neutral-900 dark:text-neutral-100">
          Aplikasi di HP (PWA)
        </h4>
        <p className="text-[11px] text-neutral-400 dark:text-neutral-500 font-semibold truncate">
          {pwa.isInstalled
            ? 'Sudah terpasang di layar utama perangkat'
            : 'Unduh & pasang ke layar utama HP'}
        </p>
      </div>

      {pwa.isInstalled ? (
        <span className="px-3 py-1.5 rounded-xl neu-sunken text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Terpasang</span>
        </span>
      ) : (
        <button
          type="button"
          onClick={() => pwa.triggerInstall()}
          className="px-3.5 py-2 rounded-xl neu-primary-btn text-xs font-extrabold flex items-center gap-1.5 shrink-0"
        >
          <Download className="w-3.5 h-3.5 stroke-[2.4]" />
          <span>Install ke HP</span>
        </button>
      )}
    </div>
  );
}
