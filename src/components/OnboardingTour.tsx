import { useState, useEffect, useCallback, useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, X, ArrowDown, ArrowUp } from 'lucide-react';

interface TourStep {
  target: string;
  title: string;
  description: string;
  preferredSide?: 'top' | 'bottom';
}

const TOUR_STEPS: TourStep[] = [
  {
    target: '[data-tour="brand"]',
    title: 'পারিবারিক লোগো ও হোম',
    description: 'এই লোগোতে ট্যাপ করলে অ্যাডমিন লগইন পেজে যাওয়া যাবে, আর নামে ক্লিক করলে যেকোনো জায়গা থেকে হোমে ফিরবেন।',
    preferredSide: 'bottom',
  },
  {
    target: '[data-tour="events"]',
    title: 'জন্মদিন ও বিবাহবার্ষিকী',
    description: 'এখানে ক্লিক করে পরিবারের আসন্ন জন্মদিন ও বিবাহবার্ষিকীর সুন্দর শুভেচ্ছা পোস্টার তৈরি ও ডাউনলোড করতে পারবেন।',
    preferredSide: 'bottom',
  },
  {
    target: '[data-tour="games"]',
    title: 'ফ্যামিলি গেম জোন',
    description: 'পরিবারের সবার সাথে খেলার জন্য এখানে ১০টি মজার গেম আছে (লুডু, কুইজ ও আরও অনেক কিছু)।',
    preferredSide: 'bottom',
  },
  {
    target: '[data-tour="search"]',
    title: 'দ্রুত সদস্য খুঁজুন',
    description: 'বাংলা বা ইংরেজি নাম, সম্পর্ক বা জন্মসাল লিখে মুহূর্তেই যেকোনো সদস্যকে খুঁজে বের করুন।',
    preferredSide: 'bottom',
  },
  {
    target: '[data-tour="tree"]',
    title: 'ইন্টারেক্টিভ ফ্যামিলি ট্রি',
    description: 'যেকোনো ছেলে বা মেয়ের কার্ডে ট্যাপ করলেই তাদের স্বামী/স্ত্রী, নাতি-নাতনি ও পরবর্তী প্রজন্মের তালিকা খুলে যাবে।',
    preferredSide: 'bottom',
  },
  {
    target: '[data-tour="pdf"]',
    title: 'সম্পূর্ণ PDF ডাউনলোড',
    description: 'এক ক্লিকেই পুরো বংশলতিকা ও সদস্য বিন্যাসের সব ১৭টি বিভাগসহ ৩ পৃষ্ঠার PDF ডাউনলোড করে নিন।',
    preferredSide: 'bottom',
  },
  {
    target: '[data-tour="nav"]',
    title: 'গ্যালারি, ইসলামিক হাব ও About',
    description: 'এখান থেকে পারিবারিক ছবির গ্যালারি, ইসলামিক কর্নার এবং ডেভেলপার প্রোফাইল ঘুরে দেখতে পারবেন।',
    preferredSide: 'bottom',
  },
  {
    target: '[data-tour="jessy"]',
    title: 'জেসি (Jessy) — আমাদের পান্ডা বন্ধু',
    description: 'জেসি ফুটারের উপরের খাদের ভেতর থাকে, মাঝে মাঝে নামের ওপর লাফ দিয়ে ওঠে আর প্রতিটি পেজের তথ্য জানায়। তাকে ট্যাপ করলে সে লজ্জা পেয়ে খাদের ভেতর লুকিয়ে পড়ে!',
    preferredSide: 'top',
  },
];

const VISIT_COUNT_KEY = 'familyroom_onboarding_visits_v1';
const SESSION_SHOWN_KEY = 'familyroom_onboarding_session_shown_v1';
const MAX_VISITS = 2;

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

const bnDigit = (n: number) =>
  String(n).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)] || d);

export default function OnboardingTour() {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [visitNumber, setVisitNumber] = useState<number>(1);
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);
  const [viewport, setViewport] = useState({
    w: typeof window !== 'undefined' ? window.innerWidth : 1200,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  // Trigger at most twice per device, and at most once per browser session
  useEffect(() => {
    if (location.pathname !== '/') return;
    try {
      const alreadyShownInSession = sessionStorage.getItem(SESSION_SHOWN_KEY);
      if (alreadyShownInSession === '1') return;

      const currentCount = parseInt(localStorage.getItem(VISIT_COUNT_KEY) || '0', 10) || 0;
      if (currentCount >= MAX_VISITS) return;

      let closedListener: (() => void) | null = null;
      let timer: number | null = null;

      const openTour = () => {
        try {
          const checkSession = sessionStorage.getItem(SESSION_SHOWN_KEY);
          if (checkSession === '1') return;
          const freshCount = parseInt(localStorage.getItem(VISIT_COUNT_KEY) || '0', 10) || 0;
          if (freshCount >= MAX_VISITS) return;

          const nextCount = freshCount + 1;
          sessionStorage.setItem(SESSION_SHOWN_KEY, '1');
          localStorage.setItem(VISIT_COUNT_KEY, String(nextCount));
          setVisitNumber(nextCount);
          setStepIndex(0);
          setIsOpen(true);
        } catch {
          // ignore storage failures
        }
      };

      const scheduleOpen = () => {
        if ((window as { __frNewYearOpen?: boolean }).__frNewYearOpen) {
          closedListener = () => {
            if (closedListener) {
              window.removeEventListener('fr-newyear-closed', closedListener);
              closedListener = null;
            }
            timer = window.setTimeout(openTour, 450);
          };
          window.addEventListener('fr-newyear-closed', closedListener);
          return;
        }
        openTour();
      };

      timer = window.setTimeout(scheduleOpen, 900);

      return () => {
        if (timer !== null) window.clearTimeout(timer);
        if (closedListener) window.removeEventListener('fr-newyear-closed', closedListener);
      };
    } catch {
      // ignore storage failures
    }
  }, [location.pathname]);

  // Close if user navigates away from home
  useEffect(() => {
    if (location.pathname !== '/' && isOpen) {
      setIsOpen(false);
    }
  }, [location.pathname, isOpen]);

  const measureCurrentTarget = useCallback(() => {
    if (!isOpen) return;
    const step = TOUR_STEPS[stepIndex];
    if (!step) return;
    const el = document.querySelector(step.target) as HTMLElement | null;
    if (!el) {
      setTargetRect(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    const pad = 8;
    setTargetRect({
      top: Math.max(4, rect.top - pad),
      left: Math.max(4, rect.left - pad),
      width: Math.min(window.innerWidth - 8, rect.width + pad * 2),
      height: Math.min(window.innerHeight - 8, rect.height + pad * 2),
    });
    setViewport({ w: window.innerWidth, h: window.innerHeight });
  }, [isOpen, stepIndex]);

  // Scroll target smoothly into view whenever step changes
  useEffect(() => {
    if (!isOpen) return;
    const step = TOUR_STEPS[stepIndex];
    if (!step) return;
    const el = document.querySelector(step.target) as HTMLElement | null;
    if (el) {
      const rect = el.getBoundingClientRect();
      const outOfView = rect.top < 72 || rect.bottom > window.innerHeight - 160;
      if (outOfView) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
    }
    const t1 = window.setTimeout(measureCurrentTarget, 80);
    const t2 = window.setTimeout(measureCurrentTarget, 380);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isOpen, stepIndex, measureCurrentTarget]);

  // Keep spotlight pinned during scroll or resize
  useLayoutEffect(() => {
    if (!isOpen) return;
    const onUpdate = () => measureCurrentTarget();
    window.addEventListener('resize', onUpdate);
    window.addEventListener('scroll', onUpdate, true);
    return () => {
      window.removeEventListener('resize', onUpdate);
      window.removeEventListener('scroll', onUpdate, true);
    };
  }, [isOpen, measureCurrentTarget]);

  const handleClose = useCallback(() => {
    setIsOpen(false);
  }, []);

  const handleNext = useCallback(() => {
    if (stepIndex < TOUR_STEPS.length - 1) {
      setStepIndex((i) => i + 1);
    } else {
      setIsOpen(false);
    }
  }, [stepIndex]);

  const handlePrev = useCallback(() => {
    if (stepIndex > 0) {
      setStepIndex((i) => i - 1);
    }
  }, [stepIndex]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
      else if (e.key === 'ArrowRight' || e.key === 'Enter') handleNext();
      else if (e.key === 'ArrowLeft') handlePrev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, handleClose, handleNext, handlePrev]);

  if (!isOpen) return null;

  const step = TOUR_STEPS[stepIndex];
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  // Smart tooltip card placement (always inside viewport!)
  const cardWidth = Math.min(340, viewport.w - 28);
  const estimatedCardHeight = 190;
  let cardTop = Math.max(20, (viewport.h - estimatedCardHeight) / 2);
  let cardLeft = Math.max(14, (viewport.w - cardWidth) / 2);
  let showBelow = true;

  if (targetRect) {
    const spaceBelow = viewport.h - (targetRect.top + targetRect.height);
    const spaceAbove = targetRect.top;

    if (step.preferredSide === 'top' && spaceAbove > estimatedCardHeight + 24) {
      showBelow = false;
    } else if (spaceBelow > estimatedCardHeight + 24) {
      showBelow = true;
    } else if (spaceAbove > estimatedCardHeight + 24) {
      showBelow = false;
    } else {
      showBelow = spaceBelow >= spaceAbove;
    }

    if (showBelow) {
      cardTop = Math.min(viewport.h - estimatedCardHeight - 16, targetRect.top + targetRect.height + 22);
    } else {
      cardTop = Math.max(16, targetRect.top - estimatedCardHeight - 22);
    }

    const idealLeft = targetRect.left + targetRect.width / 2 - cardWidth / 2;
    cardLeft = Math.max(14, Math.min(viewport.w - cardWidth - 14, idealLeft));
  }

  // Indicator arrow horizontal alignment pointing toward target center
  const pointerLeft = targetRect
    ? Math.max(24, Math.min(cardWidth - 24, targetRect.left + targetRect.width / 2 - cardLeft))
    : cardWidth / 2;

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[10050] pointer-events-auto"
        role="dialog"
        aria-modal="true"
        aria-label="ওয়েবসাইট গাইড"
      >
        {/* Spotlight SVG Mask Backdrop */}
        <svg
          className="fixed inset-0 w-full h-full pointer-events-auto"
          style={{ width: '100vw', height: '100vh' }}
          onClick={handleClose}
        >
          <defs>
            <mask id="tour-spotlight-mask">
              <rect x="0" y="0" width="100%" height="100%" fill="white" />
              {targetRect && (
                <rect
                  x={targetRect.left}
                  y={targetRect.top}
                  width={targetRect.width}
                  height={targetRect.height}
                  rx="16"
                  ry="16"
                  fill="black"
                />
              )}
            </mask>
          </defs>
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="rgba(7, 21, 38, 0.72)"
            mask="url(#tour-spotlight-mask)"
          />
        </svg>

        {/* Animated Spotlight Ring Around Active Target */}
        {targetRect && (
          <motion.div
            key={`ring-${stepIndex}`}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{
              opacity: 1,
              scale: 1,
              top: targetRect.top,
              left: targetRect.left,
              width: targetRect.width,
              height: targetRect.height,
            }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed rounded-[16px] pointer-events-none"
            style={{
              border: '2px solid #E8C99B',
              boxShadow: '0 0 0 4px rgba(14, 124, 134, 0.45), 0 0 28px rgba(232, 201, 155, 0.5)',
            }}
          />
        )}

        {/* Instruction Card with Directional Pointer Indicator */}
        <motion.div
          key={`card-${stepIndex}`}
          initial={{ opacity: 0, y: showBelow ? 10 : -10, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="fixed rounded-2xl p-4 sm:p-5 text-white shadow-[0_22px_60px_rgba(4,14,26,0.55)]"
          style={{
            top: cardTop,
            left: cardLeft,
            width: cardWidth,
            background: 'linear-gradient(155deg, rgba(11, 29, 54, 0.97) 0%, rgba(16, 54, 72, 0.97) 100%)',
            border: '1px solid rgba(232, 201, 155, 0.55)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Animated Pointer Arrow */}
          {targetRect && (
            <motion.div
              animate={{ y: showBelow ? [-2, 3, -2] : [2, -3, 2] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
              className={`absolute flex items-center justify-center w-6 h-6 rounded-full bg-[#E8C99B] text-[#09182D] shadow-md pointer-events-none ${
                showBelow ? '-top-3.5' : '-bottom-3.5'
              }`}
              style={{ left: pointerLeft - 12 }}
            >
              {showBelow ? <ArrowUp className="w-3.5 h-3.5 stroke-[2.5]" /> : <ArrowDown className="w-3.5 h-3.5 stroke-[2.5]" />}
            </motion.div>
          )}

          {/* Header */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <div className="text-[11px] font-medium text-[#9ADCE3]">
                গাইড {bnDigit(stepIndex + 1)} / {bnDigit(TOUR_STEPS.length)} · ভিজিট {bnDigit(visitNumber)}/{bnDigit(MAX_VISITS)}
              </div>
              <h3 className="text-base font-serif font-bold text-[#FCECC8] leading-snug mt-0.5">
                {step.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              aria-label="বন্ধ করুন"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Description */}
          <p className="text-[13px] text-[#E4EFF4] leading-relaxed mb-4">
            {step.description}
          </p>

          {/* Progress bar */}
          <div className="w-full h-1 bg-white/15 rounded-full overflow-hidden mb-3.5">
            <div
              className="h-full bg-gradient-to-r from-[#5EEAD4] to-[#E8C99B] transition-all duration-300"
              style={{ width: `${((stepIndex + 1) / TOUR_STEPS.length) * 100}%` }}
            />
          </div>

          {/* Footer Controls */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="text-xs font-medium text-[#C3DAE3] hover:text-white px-2 py-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              বাদ দিন
            </button>

            <div className="flex items-center gap-2">
              {stepIndex > 0 && (
                <button
                  type="button"
                  onClick={handlePrev}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/12 hover:bg-white/20 text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>পিছনে</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1 px-4 py-1.5 rounded-lg text-xs font-bold bg-[#E8C99B] hover:bg-[#F3DFB8] text-[#09182D] transition-colors shadow-sm cursor-pointer whitespace-nowrap"
              >
                <span>{isLast ? 'শুরু করুন' : 'পরবর্তী'}</span>
                {!isLast && <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
