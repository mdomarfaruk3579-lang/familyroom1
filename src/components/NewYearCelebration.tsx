import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { X } from 'lucide-react';
import { useLanguage } from '../LanguageContext';

const POPUP_DURATION_SECONDS = 5;
const POPUP_DURATION_MS = POPUP_DURATION_SECONDS * 1000;

// Module-level flag so the popup opens once per fresh app entry/reload
// without re-opening on internal route navigation.
let hasShownPopupThisLoad = false;

declare global {
  interface Window {
    __frNewYearOpen?: boolean;
  }
}

const bnDigits = (value: number | string) =>
  String(value).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)] || d);

const getCelebrationYear = (): number => {
  const now = new Date();
  return now.getMonth() >= 10 ? now.getFullYear() + 1 : now.getFullYear();
};

interface SparkleMote {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  phaseSpeed: number;
  baseAlpha: number;
  kind: 'dot' | 'star';
  color: string;
}

const SPARKLE_COLORS = ['#F5D692', '#FFE9B8', '#E8C99B', '#8DE6DF', '#FFFFFF'];
const FIREWORK_COLORS = ['#F5D692', '#E8A85A', '#5EEAD4', '#FFFFFF', '#FDE68A'];

const launchFireworksBurst = () => {
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  try {
    confetti({
      particleCount: 48,
      spread: 74,
      startVelocity: 34,
      origin: { x: 0.5, y: 0.34 },
      colors: FIREWORK_COLORS,
      ticks: 165,
      scalar: 0.92,
      zIndex: 10200,
    });

    window.setTimeout(() => {
      try {
        confetti({
          particleCount: 34,
          angle: 62,
          spread: 54,
          startVelocity: 38,
          origin: { x: 0.08, y: 0.68 },
          colors: FIREWORK_COLORS,
          ticks: 155,
          scalar: 0.88,
          zIndex: 10200,
        });
        confetti({
          particleCount: 34,
          angle: 118,
          spread: 54,
          startVelocity: 38,
          origin: { x: 0.92, y: 0.68 },
          colors: FIREWORK_COLORS,
          ticks: 155,
          scalar: 0.88,
          zIndex: 10200,
        });
      } catch {}
    }, 280);
  } catch {}
};

export default function NewYearCelebration() {
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const targetYear = useMemo(() => getCelebrationYear(), []);
  const yearEn = String(targetYear);
  const yearBn = bnDigits(targetYear);

  const [showPopup, setShowPopup] = useState<boolean>(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(POPUP_DURATION_SECONDS);
  const [progress, setProgress] = useState<number>(1);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);

  // StrictMode-safe once-per-load trigger
  useEffect(() => {
    if (hasShownPopupThisLoad) return;
    if (typeof window !== 'undefined') {
      window.__frNewYearOpen = true;
    }
    const openTimer = window.setTimeout(() => {
      hasShownPopupThisLoad = true;
      setShowPopup(true);
    }, 60);
    return () => window.clearTimeout(openTimer);
  }, []);

  const clearPopupTimers = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const closePopup = useCallback(() => {
    clearPopupTimers();
    setShowPopup(false);
    if (typeof window !== 'undefined') {
      window.__frNewYearOpen = false;
      window.dispatchEvent(new CustomEvent('fr-newyear-closed'));
    }
  }, [clearPopupTimers]);

  // Coordinate with OnboardingTour & drive smooth 5-second countdown
  useEffect(() => {
    if (!showPopup) return;
    if (typeof window !== 'undefined') {
      window.__frNewYearOpen = true;
    }

    startedAtRef.current = performance.now();
    setSecondsLeft(POPUP_DURATION_SECONDS);
    setProgress(1);

    const confettiTimer = window.setTimeout(() => {
      launchFireworksBurst();
    }, 140);

    const tick = (now: number) => {
      const elapsed = now - startedAtRef.current;
      const remainingMs = Math.max(0, POPUP_DURATION_MS - elapsed);
      const nextProgress = remainingMs / POPUP_DURATION_MS;
      const nextSeconds = Math.ceil(remainingMs / 1000);

      setProgress(nextProgress);
      setSecondsLeft((prev) => (prev !== nextSeconds ? nextSeconds : prev));

      if (remainingMs > 0) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    closeTimerRef.current = window.setTimeout(() => {
      closePopup();
    }, POPUP_DURATION_MS);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePopup();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(confettiTimer);
      window.removeEventListener('keydown', onKeyDown);
      clearPopupTimers();
    };
  }, [showPopup, closePopup, clearPopupTimers]);

  // Subtle ambient golden sparkle dust across the app (no top lights, no corner button)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let animId: number | null = null;
    let running = !document.hidden;

    const moteCount = width < 768 ? 14 : 22;

    const createMote = (randomY = true): SparkleMote => ({
      x: Math.random() * width,
      y: randomY ? Math.random() * height : height + 10,
      r: Math.random() * 1.7 + 0.9,
      vy: -(Math.random() * 0.24 + 0.12),
      vx: (Math.random() - 0.5) * 0.18,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: Math.random() * 0.032 + 0.014,
      baseAlpha: Math.random() * 0.30 + 0.18,
      kind: Math.random() < 0.32 ? 'star' : 'dot',
      color: SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)],
    });

    const motes: SparkleMote[] = Array.from({ length: moteCount }, () => createMote(true));

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const drawStar = (x: number, y: number, r: number, color: string, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.translate(x, y);
      ctx.beginPath();
      ctx.moveTo(0, -r * 2.1);
      ctx.quadraticCurveTo(0, 0, r * 2.1, 0);
      ctx.quadraticCurveTo(0, 0, 0, r * 2.1);
      ctx.quadraticCurveTo(0, 0, -r * 2.1, 0);
      ctx.quadraticCurveTo(0, 0, 0, -r * 2.1);
      ctx.fill();
      ctx.restore();
    };

    let lastTime = performance.now();

    const frame = (now: number) => {
      if (!running || document.hidden) {
        running = false;
        return;
      }
      const dt = Math.min((now - lastTime) / 16.67, 2.5);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.phase += m.phaseSpeed * dt;
        m.x += (m.vx + Math.sin(m.phase) * 0.12) * dt;
        m.y += m.vy * dt;

        if (m.y < -14) motes[i] = createMote(false);
        if (m.x < -12) m.x = width + 10;
        else if (m.x > width + 12) m.x = -10;

        const alpha = Math.max(0.06, Math.min(0.68, m.baseAlpha + Math.sin(m.phase * 1.4) * 0.2));
        if (m.kind === 'star') {
          drawStar(m.x, m.y, m.r, m.color, alpha);
        } else {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = m.color;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      animId = requestAnimationFrame(frame);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        running = false;
        if (animId !== null) {
          cancelAnimationFrame(animId);
          animId = null;
        }
      } else if (!running) {
        running = true;
        lastTime = performance.now();
        animId = requestAnimationFrame(frame);
      }
    };

    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    if (running) animId = requestAnimationFrame(frame);

    return () => {
      running = false;
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (animId !== null) cancelAnimationFrame(animId);
    };
  }, []);

  const ringRadius = 21;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progress);
  const displaySecond = isBn ? bnDigits(Math.max(1, secondsLeft)) : String(Math.max(1, secondsLeft));

  return (
    <>
      {/* Subtle Ambient New Year Atmosphere (no top lights, no floating 2027 button) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none select-none z-[1]"
        style={{
          backgroundImage: [
            'radial-gradient(40% 30% at 8% 4%, rgba(232, 198, 128, 0.14) 0%, transparent 72%)',
            'radial-gradient(40% 30% at 92% 4%, rgba(94, 234, 212, 0.12) 0%, transparent 72%)',
            'radial-gradient(48% 24% at 50% 100%, rgba(232, 201, 155, 0.11) 0%, transparent 75%)',
          ].join(', '),
        }}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none select-none z-[25]"
      />

      {/* Luxury Bilingual 5-Second Happy New Year Pop-Up */}
      <AnimatePresence>
        {showPopup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            onClick={closePopup}
            className="fixed inset-0 z-[10150] flex items-center justify-center p-4 sm:p-6 overflow-hidden"
            style={{
              background:
                'radial-gradient(68% 58% at 50% 42%, rgba(16, 56, 74, 0.84) 0%, rgba(6, 15, 30, 0.93) 70%, rgba(3, 8, 18, 0.97) 100%)',
              backdropFilter: 'blur(10px)',
            }}
            role="dialog"
            aria-modal="true"
            aria-label={`Happy New Year ${yearEn} — শুভ নববর্ষ ${yearBn}`}
          >
            {/* Ambient champagne halo */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-[360px] h-[360px] sm:w-[540px] sm:h-[540px] rounded-full opacity-45"
              style={{
                background:
                  'radial-gradient(circle, rgba(242, 209, 138, 0.36) 0%, rgba(94, 234, 212, 0.14) 42%, transparent 72%)',
              }}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.88, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: -12 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[440px] rounded-[28px] overflow-hidden text-center text-white shadow-[0_32px_90px_rgba(0,0,0,0.68)]"
              style={{
                background:
                  'linear-gradient(160deg, #08182E 0%, #0E2F47 48%, #091B30 100%)',
                border: '1px solid rgba(232, 201, 155, 0.58)',
              }}
            >
              {/* Double-hairline inner royal frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[10px] rounded-[20px] border border-[#E8C99B]/28"
              />

              {/* Delicate corner diamond flourishes */}
              <span aria-hidden="true" className="pointer-events-none absolute top-[18px] left-[18px] w-4 h-4 border-t border-l border-[#F5D692]/60" />
              <span aria-hidden="true" className="pointer-events-none absolute top-[18px] right-[18px] w-4 h-4 border-t border-r border-[#F5D692]/60" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-[22px] left-[18px] w-4 h-4 border-b border-l border-[#F5D692]/50" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-[22px] right-[18px] w-4 h-4 border-b border-r border-[#F5D692]/50" />

              {/* Subtle slow-rotating geometric mandala behind year */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-[72px] -translate-x-1/2 w-56 h-56 opacity-[0.13] ny-crest-spin"
              >
                <svg viewBox="0 0 200 200" className="w-full h-full">
                  <g fill="none" stroke="#F5D692" strokeWidth="0.9">
                    <rect x="44" y="44" width="112" height="112" rx="3" />
                    <rect x="44" y="44" width="112" height="112" rx="3" transform="rotate(45 100 100)" />
                    <circle cx="100" cy="100" r="82" strokeDasharray="3 5" />
                    <circle cx="100" cy="100" r="56" />
                  </g>
                </svg>
              </div>

              {/* Close button */}
              <button
                type="button"
                onClick={closePopup}
                className="absolute top-4 right-4 z-20 p-2 rounded-full bg-white/[0.08] hover:bg-white/20 text-[#F5D692] transition cursor-pointer"
                aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>

              <div className="relative z-10 px-7 pt-9 pb-7 sm:px-9 sm:pt-11 sm:pb-8">
                {/* English Luxury Eyebrow */}
                <motion.p
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="font-cinzel text-[11px] sm:text-xs font-semibold tracking-[0.3em] uppercase text-[#F1D59B]/90"
                >
                  Happy New Year
                </motion.p>

                {/* Hero Metallic Year (English Cormorant Garamond) */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.78 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.16, type: 'spring', stiffness: 200, damping: 18 }}
                  className="font-cormorant text-[76px] sm:text-[92px] font-bold leading-[0.95] tracking-[0.04em] mt-1 ny-gold-shimmer select-none"
                  style={{ fontVariantNumeric: 'lining-nums' }}
                >
                  {yearEn}
                </motion.div>

                {/* Subtle English Italic Blessing */}
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.24 }}
                  className="font-cormorant italic text-base sm:text-[18px] text-[#BFE6E4] tracking-wide mt-1"
                >
                  Peace, Grace &amp; Eternal Togetherness
                </motion.p>

                {/* Champagne Hairline Ornament */}
                <div className="my-4 flex items-center justify-center gap-3 text-[#E8C99B]">
                  <span className="h-px w-14 bg-gradient-to-r from-transparent to-[#E8C99B]/70" />
                  <span className="w-1.5 h-1.5 rotate-45 bg-[#F5D692]" />
                  <span className="h-px w-14 bg-gradient-to-l from-transparent to-[#E8C99B]/70" />
                </div>

                {/* Premium Bengali Serif Headline */}
                <motion.h2
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="font-bn-display text-[26px] sm:text-[31px] font-bold text-[#FFF6E5] leading-snug"
                >
                  শুভ নববর্ষ {yearBn}
                </motion.h2>

                {/* Warm Bengali Family Blessing in Tiro Bangla */}
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.36 }}
                  className="font-tiro text-[13.5px] sm:text-[15px] text-[#D8E9EF] leading-[1.82] mt-2.5 max-w-[330px] mx-auto"
                >
                  হাজী মোঃ সামছুজ্জোহা ও কুতুরের নেসা পরিবারের পক্ষ থেকে সবার জন্য রইল নতুন বছরের আন্তরিক শুভেচ্ছা, সুস্বাস্থ্য ও অনাবিল আনন্দ।
                </motion.p>

                {/* 5-Second Circular Countdown Ring + Enter Button */}
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.42 }}
                  className="mt-6 pt-5 border-t border-[#E8C99B]/18 flex items-center justify-center gap-4"
                >
                  <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
                    <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                      <circle
                        cx="24"
                        cy="24"
                        r={ringRadius}
                        fill="rgba(255,255,255,0.05)"
                        stroke="rgba(232,201,155,0.22)"
                        strokeWidth="2.5"
                      />
                      <circle
                        cx="24"
                        cy="24"
                        r={ringRadius}
                        fill="none"
                        stroke="#F5D692"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringOffset}
                      />
                    </svg>
                    <motion.span
                      key={displaySecond}
                      initial={{ scale: 1.28, opacity: 0.55 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.22 }}
                      className="absolute font-bn-display text-lg font-bold text-[#FFF6DC]"
                    >
                      {displaySecond}
                    </motion.span>
                  </div>

                  <div className="text-left">
                    <p className="font-anek text-[11px] font-medium text-[#A9D5DE] leading-snug">
                      {isBn
                        ? `${displaySecond} সেকেন্ড পর স্বয়ংক্রিয়ভাবে বন্ধ হবে`
                        : `Auto-closing in ${displaySecond}s`}
                    </p>
                    <button
                      type="button"
                      onClick={closePopup}
                      className="mt-1.5 inline-flex items-center justify-center px-5 py-1.5 rounded-full text-xs font-bold tracking-wide bg-gradient-to-r from-[#E8C478] to-[#F5DEAA] hover:from-[#F2D18A] hover:to-[#FFF0CA] text-[#09182D] transition cursor-pointer shadow-md"
                    >
                      {isBn ? 'প্রবেশ করুন' : 'Enter'}
                    </button>
                  </div>
                </motion.div>
              </div>

              {/* Smooth bottom progress bar */}
              <div className="h-[5px] w-full bg-white/[0.08]">
                <div
                  className="h-full"
                  style={{
                    width: `${Math.max(0, Math.min(100, progress * 100))}%`,
                    background: 'linear-gradient(90deg, #5EEAD4 0%, #F5D692 60%, #FFF6DC 100%)',
                  }}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
