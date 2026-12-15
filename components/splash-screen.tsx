'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';

const SPLASH_SESSION_KEY = 'finmate_splash_shown';

export function SplashScreen() {
  const [isVisible, setIsVisible] = useState(true);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const dismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SPLASH_SESSION_KEY) === '1') {
        setIsVisible(false);
        return;
      }
      sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch (_) {
      // Abaikan jika sessionStorage diblokir browser
    }

    const fadeTimer = setTimeout(() => {
      setIsFadingOut(true);
    }, 1150);

    const hideTimer = setTimeout(() => {
      setIsVisible(false);
    }, 1600);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
      if (dismissTimerRef.current) {
        clearTimeout(dismissTimerRef.current);
      }
    };
  }, []);

  if (!isVisible) return null;

  return (
    <div
      onClick={() => {
        setIsFadingOut(true);
        if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
        dismissTimerRef.current = setTimeout(() => setIsVisible(false), 300);
      }}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[var(--bg-app)] cursor-pointer select-none transition-opacity duration-500 ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-label="Splash Screen FREEKS FinMate"
    >
      {/* Ambient Radial Glow */}
      <div className="absolute w-72 h-72 rounded-full bg-orange-500/20 blur-3xl pointer-events-none animate-pulse" />

      <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-xs space-y-5 animate-in zoom-in-95 duration-500">
        {/* App Icon dengan Efek Neumorphic & Glow */}
        <div className="relative group">
          <div className="w-24 h-24 rounded-[28px] neu-floating p-2 flex items-center justify-center relative overflow-hidden ring-1 ring-orange-500/30 shadow-2xl shadow-orange-500/25">
            <Image
              src="/brand/freeks-app-icon.png"
              alt="FREEKS FinMate Logo"
              width={96}
              height={96}
              className="w-full h-full object-contain rounded-2xl"
              priority
            />
          </div>
          {/* Subtle ring accent */}
          <div className="absolute -inset-1 rounded-[32px] bg-gradient-to-tr from-orange-500/20 to-amber-400/20 -z-10 blur-sm" />
        </div>

        {/* Brand Name & Tagline */}
        <div className="space-y-1">
          <h1 className="text-2xl font-black tracking-tight text-neutral-900 dark:text-neutral-100">
            FREEKS <span className="text-orange-500">FinMate</span>
          </h1>
          <p className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 tracking-wide">
            Your Smart Financial Companion.
          </p>
        </div>
      </div>

      {/* Powered By Footer */}
      <div className="absolute bottom-8 text-center">
        <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Powered by FREEKS
        </span>
      </div>
    </div>
  );
}

