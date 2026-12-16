'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useFinance } from '@/lib/finance-context';

const SPLASH_SESSION_KEY = 'finmate_splash_shown';
const MIN_DISPLAY_MS = 1000;
const MAX_WAIT_MS = 2200;
const EXIT_DURATION_MS = 380;

export function SplashScreen() {
  const { isLoading } = useFinance();
  const [isVisible, setIsVisible] = useState(true);
  const [isExiting, setIsExiting] = useState(false);
  const [minElapsed, setMinElapsed] = useState(false);
  const [maxElapsed, setMaxElapsed] = useState(false);
  const exitStartedRef = useRef(false);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SPLASH_SESSION_KEY) === '1') {
        setIsVisible(false);
        return;
      }
      sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch (_) {
      // Abaikan jika sessionStorage tidak tersedia
    }

    const minTimer = setTimeout(() => setMinElapsed(true), MIN_DISPLAY_MS);
    const maxTimer = setTimeout(() => setMaxElapsed(true), MAX_WAIT_MS);

    return () => {
      clearTimeout(minTimer);
      clearTimeout(maxTimer);
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
      }
    };
  }, []);

  const triggerExit = () => {
    if (exitStartedRef.current) return;
    exitStartedRef.current = true;
    setIsExiting(true);
    hideTimerRef.current = setTimeout(() => {
      setIsVisible(false);
    }, EXIT_DURATION_MS);
  };

  useEffect(() => {
    if (!isVisible || exitStartedRef.current) return;
    if ((minElapsed && !isLoading) || maxElapsed) {
      triggerExit();
    }
  }, [isVisible, minElapsed, isLoading, maxElapsed]);

  if (!isVisible) return null;

  return (
    <div
      onClick={triggerExit}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[var(--bg-app)] cursor-pointer select-none transition-[opacity,transform] duration-[380ms] ease-out ${
        isExiting ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      aria-label="FREEKS FinMate"
    >
      {/* Cahaya ambient oranye lembut mengikuti karakter brand */}
      <div className="animate-splash-glow absolute w-64 h-64 sm:w-72 sm:h-72 rounded-full bg-orange-500/18 dark:bg-orange-500/20 blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center text-center px-6 space-y-5">
        {/* Logo Utama */}
        <div className="animate-splash-logo relative">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-[28px] neu-floating p-2 flex items-center justify-center relative overflow-hidden ring-1 ring-orange-500/30 shadow-2xl shadow-orange-500/20">
            <Image
              src="/brand/freeks-app-icon.png"
              alt="FREEKS FinMate"
              width={112}
              height={112}
              className="w-full h-full object-contain rounded-2xl"
              priority
            />
            {/* Efek kilau diagonal halus melintasi squircle logo */}
            <div className="animate-splash-sheen pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
          </div>
          <div className="absolute -inset-1 rounded-[32px] bg-gradient-to-tr from-orange-500/20 to-amber-400/15 -z-10 blur-sm" />
        </div>

        {/* Nama Aplikasi */}
        <h1 className="animate-splash-title text-2xl sm:text-[26px] font-black tracking-tight text-neutral-900 dark:text-neutral-100">
          FREEKS <span className="text-orange-500">FinMate</span>
        </h1>
      </div>
    </div>
  );
}
