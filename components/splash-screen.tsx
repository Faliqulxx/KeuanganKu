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
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#151310] cursor-pointer select-none overflow-hidden transition-[opacity,transform] duration-[380ms] ease-out ${
        isExiting ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      aria-label="FREEKS FinMate"
    >
      <div className="relative w-full max-w-md h-full overflow-hidden">
        <Image
          src="/brand/splash-screen.jpg"
          alt="FREEKS FinMate"
          fill
          priority
          sizes="(max-width: 448px) 100vw, 448px"
          className="object-cover object-center animate-splash-logo"
        />
      </div>
    </div>
  );
}
