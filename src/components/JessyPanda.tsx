import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

interface JessySvgProps {
  isShy: boolean;
  isBlinking: boolean;
  eyeOffset: { x: number; y: number };
  className?: string;
}

/**
 * Custom illustrated panda mascot "Jessy".
 * Features blinking eyes, subtle pupil tracking, teal/gold scarf, and shy blush + paw-covering reaction.
 * Always rendered at 100% solid opacity — enters/exits purely by physical sliding!
 */
function JessySvg({
  isShy,
  isBlinking,
  eyeOffset,
  className = 'w-20 h-20',
}: JessySvgProps) {
  return (
    <svg
      viewBox="0 0 140 140"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="jessyFur" cx="45%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="72%" stopColor="#F5F3EE" />
          <stop offset="100%" stopColor="#DDD9D0" />
        </radialGradient>
        <radialGradient id="jessyEar" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#2C394A" />
          <stop offset="100%" stopColor="#121922" />
        </radialGradient>
        <linearGradient id="jessyScarf" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0C4F59" />
          <stop offset="55%" stopColor="#0E7C86" />
          <stop offset="100%" stopColor="#0B3D47" />
        </linearGradient>
        <radialGradient id="jessyBlush" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F47294" stopOpacity={isShy ? 0.95 : 0.48} />
          <stop offset="100%" stopColor="#F47294" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Body / Torso */}
      <g>
        <ellipse cx="70" cy="108" rx="30" ry="20" fill="url(#jessyEar)" />
        <ellipse cx="70" cy="108" rx="19" ry="15" fill="url(#jessyFur)" />
        {!isShy && (
          <>
            <ellipse cx="45" cy="114" rx="10" ry="7.5" fill="url(#jessyEar)" />
            <ellipse cx="95" cy="114" rx="10" ry="7.5" fill="url(#jessyEar)" />
          </>
        )}
      </g>

      {/* Cozy Teal & Gold Scarf */}
      <g>
        <path
          d="M42 89 Q70 100 98 89 Q96 99 70 104 Q44 99 42 89 Z"
          fill="url(#jessyScarf)"
          stroke="#0A323A"
          strokeWidth="1"
        />
        <path
          d="M56 98 L53 114 Q58 117 64 114 L65 101 Z"
          fill="url(#jessyScarf)"
          stroke="#0A323A"
          strokeWidth="0.8"
        />
        <line x1="54.5" y1="108.5" x2="64.2" y2="108.5" stroke="#E8C99B" strokeWidth="2.2" />
        <circle cx="70" cy="98.5" r="5.5" fill="#E8C99B" stroke="#0B1D36" strokeWidth="1" />
        <text
          x="70"
          y="101.2"
          textAnchor="middle"
          fill="#0B1D36"
          fontSize="6.8"
          fontWeight="800"
          fontFamily="Georgia, serif"
        >
          J
        </text>
      </g>

      {/* Ears */}
      <g>
        <circle cx="38" cy="34" r="14" fill="url(#jessyEar)" />
        <circle cx="38" cy="34" r="6.5" fill="#465264" fillOpacity="0.55" />
        <circle cx="102" cy="34" r="14" fill="url(#jessyEar)" />
        <circle cx="102" cy="34" r="6.5" fill="#465264" fillOpacity="0.55" />
      </g>

      {/* Round Head */}
      <ellipse cx="70" cy="64" rx="41" ry="35" fill="url(#jessyFur)" stroke="#D5D0C7" strokeWidth="1.2" />

      {/* Cute Hair Tuft */}
      <path d="M64 31 Q69 24 72 30 Q76 25 78 31" stroke="#263140" strokeWidth="2.2" strokeLinecap="round" fill="none" />

      {/* Dark Eye Patches */}
      <ellipse cx="52" cy="63" rx="13.5" ry="11.2" transform="rotate(-14 52 63)" fill="url(#jessyEar)" />
      <ellipse cx="88" cy="63" rx="13.5" ry="11.2" transform="rotate(14 88 63)" fill="url(#jessyEar)" />

      {/* Eyes */}
      {isShy ? (
        <>
          <path d="M46 64 Q52 57 58 64" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <path d="M82 64 Q88 57 94 64" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </>
      ) : isBlinking ? (
        <>
          <path d="M46 63 Q52 67 58 63" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M82 63 Q88 67 94 63" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <g transform={`translate(${eyeOffset.x}, ${eyeOffset.y})`}>
            <circle cx="52" cy="62" r="5.2" fill="#FFFFFF" />
            <circle cx="52.6" cy="62.2" r="3.4" fill="#101824" />
            <circle cx="50.8" cy="60.4" r="1.45" fill="#FFFFFF" />
          </g>
          <g transform={`translate(${eyeOffset.x}, ${eyeOffset.y})`}>
            <circle cx="88" cy="62" r="5.2" fill="#FFFFFF" />
            <circle cx="87.4" cy="62.2" r="3.4" fill="#101824" />
            <circle cx="85.8" cy="60.4" r="1.45" fill="#FFFFFF" />
          </g>
        </>
      )}

      {/* Rosy Cheeks */}
      <ellipse cx="38" cy="74" rx={isShy ? 10 : 7.5} ry={isShy ? 6 : 4.5} fill="url(#jessyBlush)" />
      <ellipse cx="102" cy="74" rx={isShy ? 10 : 7.5} ry={isShy ? 6 : 4.5} fill="url(#jessyBlush)" />

      {/* Button Nose */}
      <ellipse cx="70" cy="72" rx="5.2" ry="3.8" fill="#1C2532" />
      <ellipse cx="68.5" cy="70.8" rx="1.6" ry="0.9" fill="#FFFFFF" fillOpacity="0.45" />

      {/* Mouth */}
      {isShy ? (
        <path d="M64 81 Q67 78 70 81 Q73 78 76 81" stroke="#334155" strokeWidth="2" strokeLinecap="round" fill="none" />
      ) : (
        <path d="M63 79 Q67 84 70 79 Q73 84 77 79" stroke="#293548" strokeWidth="2" strokeLinecap="round" fill="none" />
      )}

      {/* Shy Paws Covering Face */}
      {isShy && (
        <g>
          <ellipse cx="47" cy="73" rx="11" ry="9" transform="rotate(-22 47 73)" fill="url(#jessyEar)" stroke="#0F172A" strokeWidth="1" />
          <ellipse cx="93" cy="73" rx="11" ry="9" transform="rotate(22 93 73)" fill="url(#jessyEar)" stroke="#0F172A" strokeWidth="1" />
          <path d="M114 48 L119 42 M118 55 L125 53" stroke="#F47294" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

const SHY_MESSAGES = [
  'আরেহ! লজ্জা পেলাম 🙈',
  'উফফ! পালাই এখন!',
  'ট্যাপ করলে আমি লজ্জা পাই!',
  'একটু পরে আবার উঁকি দেবো…',
];

const PEEK_JOKES = [
  'টুকি! আমি কিন্তু সব দেখছি 👀',
  'এই যে! চুপচাপ উঁকি দিলাম 🤭',
  'একটু মজা করতে এলাম 😄',
  'ধরতে পারবেন নাকি? আমি খুব ফাস্ট!',
  'বাঁশপাতা থাকলে একটু দিতেন 🎋',
];

const PAGE_INFO_TIPS: { match: (path: string) => boolean; tips: string[] }[] = [
  {
    match: (p) => p === '/',
    tips: [
      'ছেলে বা মেয়ের নামে ট্যাপ করলে নাতি-নাতনি দেখা যায়!',
      'উপরের সার্চ বারে নাম লিখলেই সবাইকে দ্রুত পাবেন!',
      'জন্মদিন ও বিবাহবার্ষিকী পোস্টার উপরের বাটনে আছে!',
      'আমি ডান কোণার খাদের ভেতরই থাকি—যেকোনো অপশনে ঢুকলে উঁকি দেবো!',
    ],
  },
  {
    match: (p) => p.startsWith('/gallery'),
    tips: [
      'এখানে পরিবারের পুরোনো ও নতুন সব ছবি সাজানো আছে!',
      'যেকোনো ছবিতে ট্যাপ করলে বড় করে দেখা যায়!',
      'বাহ! দারুণ সব স্মৃতি জমে আছে এখানে 📸',
    ],
  },
  {
    match: (p) => p.startsWith('/statistics'),
    tips: [
      'এখানে পরিবারের মোট সদস্য ও ১৭টি বিন্যাস দেখা যায়!',
      'অবিবাহিত সংঘে ঢুকে পদ অনুযায়ী তালিকা দেখে নিন!',
      'কোন দেশে কে থাকেন, সব হিসাব এখানেই আছে!',
    ],
  },
  {
    match: (p) => p.startsWith('/about'),
    tips: [
      'এই ওয়েবসাইটটি তৈরি করেছেন মোঃ ওমর ফারুক!',
      'ফোন বা ইমেইলে ট্যাপ করলেই কপি হয়ে যাবে!',
      'অ্যাডমিন মোডে এখানকার সব তথ্য এডিট করা যায়!',
    ],
  },
  {
    match: (p) => p.startsWith('/islamic'),
    tips: [
      'এখানে নামাজের সময়, দোয়া ও ইসলামিক তথ্য আছে!',
      'চমৎকার ইসলামিক রিসোর্স ও জিকির কর্নার 🌙',
      'রোজার ও দোয়ার স্মৃতিগুলো এখানেই সংরক্ষিত!',
    ],
  },
  {
    match: (p) => p.startsWith('/games'),
    tips: [
      'পরিবারের সবার জন্য এখানে ৫টি মজার গেম আছে!',
      'লুডুতে রোবট এখন নিজেই ছক্কা ও চাল দেয় 🎲',
      'আমিও একটু খেলবো নাকি? 😄',
    ],
  },
  {
    match: (p) => p.startsWith('/invitations') || p.startsWith('/invite/'),
    tips: [
      'এখানে সুন্দর আমন্ত্রণ কার্ড ও ডিজিটাল ইনভাইট তৈরি করা যাবে!',
      'বাংলা ও ইংরেজি প্রিমিয়াম ফন্টে দারুণ ডিজাইন ✨',
      'জন্মদিন, বিয়ে বা অনুষ্ঠানের কার্ড—সব এক জায়গায়!',
    ],
  },
  {
    match: (p) => p.startsWith('/member/'),
    tips: [
      'এই পেজে সদস্যের পুরো পরিচয় ও জন্মতারিখ আছে!',
      'এখান থেকে সরাসরি তার জন্মদিনের কার্ডও দেখতে পাবেন!',
      'টাইমলাইনে জীবনের সুন্দর স্মৃতিগুলো সাজানো আছে!',
    ],
  },
  {
    match: (p) => p.startsWith('/login') || p.startsWith('/admin'),
    tips: [
      'এটা অ্যাডমিন প্যানেল—তথ্য আপডেটের জায়গা!',
      'আমি চুপচাপ পাহারা দিচ্ছি… 🐼',
    ],
  },
];

function getRandomTip(pathname: string, prevTip?: string | null): string {
  const entry = PAGE_INFO_TIPS.find((item) => item.match(pathname)) || PAGE_INFO_TIPS[0];
  const pool = entry.tips.length > 1 ? entry.tips.filter((t) => t !== prevTip) : entry.tips;
  return pool[Math.floor(Math.random() * pool.length)];
}

function getPeekMessage(pathname: string, prevTip?: string | null): string {
  if (Math.random() < 0.38) {
    const jokes = PEEK_JOKES.filter((j) => j !== prevTip);
    return jokes[Math.floor(Math.random() * jokes.length)];
  }
  return getRandomTip(pathname, prevTip);
}

function useBlink() {
  const [isBlinking, setIsBlinking] = useState(false);
  useEffect(() => {
    let blinkTimer: number;
    let resetTimer: number;
    const schedule = () => {
      blinkTimer = window.setTimeout(() => {
        setIsBlinking(true);
        resetTimer = window.setTimeout(() => {
          setIsBlinking(false);
          schedule();
        }, 160);
      }, 2500 + Math.random() * 2900);
    };
    schedule();
    return () => {
      window.clearTimeout(blinkTimer);
      window.clearTimeout(resetTimer);
    };
  }, []);
  return isBlinking;
}

type BurrowState = 'out' | 'in' | 'shy';
type PeekSpot = 'right' | 'left' | 'bottom-left' | 'bottom-center' | 'top-right';

const PEEK_SPOTS: PeekSpot[] = ['right', 'left', 'bottom-left', 'bottom-center', 'top-right'];

/**
 * JessyFooterBurrow:
 * - HOME PAGE (`/`): Quietly lives inside her dark recessed burrow ("খাদ") at the far-right corner of the Footer.
 *   Does NOT hop or jump onto Home options! Only blinks, gently bobs, tracks eyes, and shares calm tips.
 * - WHEN ENTERING ANY OPTION OR SUB-PAGE (e.g., opening Birthday modal, using Search, clicking PDF, or visiting
 *   /games, /gallery, /statistics, /about, /islamic, /invitations, /member/:id, etc.):
 *   Jessy sneakily peeks ("উঁকি") out from a random edge of the screen with playful jokes & helpful info!
 * - Zero fade-in/fade-out everywhere: 100% solid physical slide movement! Tapping makes her blush shyly and hide.
 */
export function JessyFooterBurrow() {
  const location = useLocation();
  const isHome = location.pathname === '/';
  const isBlinking = useBlink();
  const burrowRef = useRef<HTMLDivElement>(null);
  const timersRef = useRef<number[]>([]);
  const lastTipRef = useRef<string | null>(null);
  const lastSpotRef = useRef<PeekSpot | null>(null);

  // Home Burrow state (NO hopping!)
  const [state, setState] = useState<BurrowState>('out');
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });

  // Edge Peeking state (for sub-pages AND when opening Home options/modals)
  const [peekSpot, setPeekSpot] = useState<PeekSpot>('right');
  const [peekTopPct, setPeekTopPct] = useState<number>(42);
  const [peekVisible, setPeekVisible] = useState<boolean>(false);
  const [peekShy, setPeekShy] = useState<boolean>(false);
  const [optionPeekMsg, setOptionPeekMsg] = useState<string | null>(null);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => () => clearAllTimers(), [clearAllTimers]);

  // Throttled eye tracking on desktop when resting in burrow on Home (zero forced reflow per pixel)
  useEffect(() => {
    if (!isHome || state !== 'out') return;
    let rafId = 0;
    let lastClientX = 0;
    let lastClientY = 0;
    let lastX = 0;
    let lastY = 0;
    let cachedRect = burrowRef.current?.getBoundingClientRect() ?? null;

    const updateRect = () => {
      cachedRect = burrowRef.current?.getBoundingClientRect() ?? null;
    };

    const flush = () => {
      rafId = 0;
      if (!cachedRect) return;
      const cx = cachedRect.left + cachedRect.width / 2;
      const cy = cachedRect.top + cachedRect.height / 2;
      const nx = Math.max(-2.1, Math.min(2.1, ((lastClientX - cx) / 260) * 2.1));
      const ny = Math.max(-1.6, Math.min(1.6, ((lastClientY - cy) / 260) * 1.6));
      if (Math.abs(nx - lastX) < 0.25 && Math.abs(ny - lastY) < 0.25) return;
      lastX = nx;
      lastY = ny;
      setEyeOffset({ x: nx, y: ny });
    };

    const onMove = (e: MouseEvent) => {
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      if (!rafId) {
        rafId = requestAnimationFrame(flush);
      }
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('resize', updateRect, { passive: true });
    window.addEventListener('scroll', updateRect, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('resize', updateRect);
      window.removeEventListener('scroll', updateRect);
    };
  }, [isHome, state]);

  const startHomeCycleRef = useRef<() => void>(() => {});
  const startPeekCycleRef = useRef<() => void>(() => {});

  // Calm Home burrow cycle (NO jumping onto options)
  useEffect(() => {
    startHomeCycleRef.current = () => {
      if (location.pathname !== '/') return;
      setState('out');
      const tip = getRandomTip('/', lastTipRef.current);
      lastTipRef.current = tip;
      setBubbleText(tip);

      scheduleTimer(() => {
        setBubbleText((curr) => (curr === tip ? null : curr));
      }, 4200);

      scheduleTimer(() => {
        setState('in');
        scheduleTimer(() => {
          setState('out');
          scheduleTimer(() => startHomeCycleRef.current(), 6800);
        }, 2400);
      }, 8200);
    };
  }, [location.pathname, scheduleTimer]);

  // Trigger a sneaky one-shot peek when user opens an option on Home (modal, search, PDF, etc.)
  const triggerOptionPeek = useCallback((customMessage: string) => {
    const pool = PEEK_SPOTS.filter((s) => s !== lastSpotRef.current);
    const nextSpot = pool[Math.floor(Math.random() * pool.length)];
    lastSpotRef.current = nextSpot;

    setPeekSpot(nextSpot);
    setPeekTopPct(28 + Math.floor(Math.random() * 38));
    setPeekShy(false);
    setOptionPeekMsg(customMessage);
    setPeekVisible(true);

    scheduleTimer(() => {
      setPeekVisible(false);
      setOptionPeekMsg(null);
    }, 4500);
  }, [scheduleTimer]);

  // Listen for user entering Home interactive options (events modal, search, PDF) or custom `jessy:peek` events
  useEffect(() => {
    const handleCustomPeek = (ev: Event) => {
      const detail = (ev as CustomEvent<{ message?: string }>).detail;
      triggerOptionPeek(detail?.message || getPeekMessage(location.pathname, lastTipRef.current));
    };

    const handleOptionClick = (ev: MouseEvent) => {
      if (location.pathname !== '/') return;
      const target = ev.target as HTMLElement | null;
      if (!target) return;
      const el = target.closest<HTMLElement>('[data-tour="events"], [data-tour="pdf"], [data-tour="search"], [data-jessy-option]');
      if (!el) return;
      const tour = el.getAttribute('data-tour');
      if (tour === 'events') {
        triggerOptionPeek('জন্মদিন ও বিবাহবার্ষিকী! চাইলে "আমন্ত্রণ কার্ড"-এও যেতে পারেন 💌');
      } else if (tour === 'pdf') {
        triggerOptionPeek('পুরো বংশলতা এক ক্লিকেই PDF হচ্ছে! 📄');
      } else if (tour === 'search') {
        triggerOptionPeek('কাকে খুঁজছেন? নাম লিখলেই পেয়ে যাবেন! 🔍');
      } else {
        const msg = el.getAttribute('data-jessy-option');
        if (msg) triggerOptionPeek(msg);
      }
    };

    window.addEventListener('jessy:peek', handleCustomPeek);
    document.addEventListener('click', handleOptionClick, { passive: true });
    return () => {
      window.removeEventListener('jessy:peek', handleCustomPeek);
      document.removeEventListener('click', handleOptionClick);
    };
  }, [location.pathname, triggerOptionPeek]);

  // Random edge peeking cycle for ALL NON-HOME pages
  useEffect(() => {
    startPeekCycleRef.current = () => {
      if (location.pathname === '/') return;
      const pool = PEEK_SPOTS.filter((s) => s !== lastSpotRef.current);
      const nextSpot = pool[Math.floor(Math.random() * pool.length)];
      lastSpotRef.current = nextSpot;

      setPeekSpot(nextSpot);
      setPeekTopPct(26 + Math.floor(Math.random() * 40));
      setPeekShy(false);
      setPeekVisible(true);

      const msg = getPeekMessage(location.pathname, lastTipRef.current);
      lastTipRef.current = msg;
      setBubbleText(msg);

      scheduleTimer(() => {
        setBubbleText(null);
        setPeekVisible(false);
        scheduleTimer(() => startPeekCycleRef.current(), 3800 + Math.random() * 2000);
      }, 4800);
    };
  }, [location.pathname, scheduleTimer]);

  // React to route navigation
  useEffect(() => {
    clearAllTimers();
    setBubbleText(null);
    setOptionPeekMsg(null);
    setPeekShy(false);

    if (location.pathname === '/') {
      setPeekVisible(false);
      setState('in');
      scheduleTimer(() => {
        setState('out');
        const tip = getRandomTip('/', lastTipRef.current);
        lastTipRef.current = tip;
        setBubbleText(tip);

        scheduleTimer(() => {
          setBubbleText((curr) => (curr === tip ? null : curr));
        }, 4200);

        scheduleTimer(() => startHomeCycleRef.current(), 7200);
      }, 480);
    } else {
      setState('in');
      setPeekVisible(false);
      scheduleTimer(() => {
        startPeekCycleRef.current();
      }, 650);
    }

    return () => clearAllTimers();
  }, [location.pathname, clearAllTimers, scheduleTimer]);

  // Touch Jessy inside Home burrow
  const handleTouchHome = useCallback(() => {
    if (state === 'shy') return;
    if (state === 'in') {
      clearAllTimers();
      setState('out');
      const tip = getRandomTip('/', lastTipRef.current);
      lastTipRef.current = tip;
      setBubbleText(tip);
      scheduleTimer(() => setBubbleText((curr) => (curr === tip ? null : curr)), 3600);
      scheduleTimer(() => startHomeCycleRef.current(), 7600);
      return;
    }

    clearAllTimers();
    const shyMsg = SHY_MESSAGES[Math.floor(Math.random() * SHY_MESSAGES.length)];
    setBubbleText(shyMsg);
    setState('shy');

    scheduleTimer(() => {
      setState('in');
      setBubbleText(null);
    }, 780);
    scheduleTimer(() => {
      setState('out');
      setBubbleText('কেউ আছে নাকি? 👀');
      scheduleTimer(() => setBubbleText(null), 2400);
      scheduleTimer(() => startHomeCycleRef.current(), 7200);
    }, 4300);
  }, [state, clearAllTimers, scheduleTimer]);

  // Touch Jessy while peeking on other pages or inside an opened Home option
  const handleTouchPeek = useCallback(() => {
    if (peekShy) return;
    clearAllTimers();
    const shyMsg = SHY_MESSAGES[Math.floor(Math.random() * SHY_MESSAGES.length)];
    setPeekShy(true);
    if (isHome) {
      setOptionPeekMsg(shyMsg);
    } else {
      setBubbleText(shyMsg);
    }

    scheduleTimer(() => {
      setPeekVisible(false);
      setOptionPeekMsg(null);
      setBubbleText(null);
    }, 720);

    if (!isHome) {
      scheduleTimer(() => {
        startPeekCycleRef.current();
      }, 3600);
    }
  }, [peekShy, isHome, clearAllTimers, scheduleTimer]);

  // Edge peek position config
  const peekConfig = (() => {
    switch (peekSpot) {
      case 'left':
        return {
          wrapClass: 'fixed left-0 z-[10050]',
          wrapStyle: { top: `${peekTopPct}%`, transform: 'translateY(-50%)' },
          bodyRotate: 90,
          hidden: { x: -96, y: 0 },
          shown: { x: -24, y: 0 },
          bubbleClass: 'left-[72px] top-1/2 -translate-y-1/2',
          tailClass: '-left-[5px] top-1/2 -translate-y-1/2 border-l border-b',
        };
      case 'bottom-left':
        return {
          wrapClass: 'fixed bottom-0 left-5 sm:left-10 z-[10050]',
          wrapStyle: {},
          bodyRotate: 0,
          hidden: { x: 0, y: 98 },
          shown: { x: 0, y: 18 },
          bubbleClass: 'bottom-[78px] left-0',
          tailClass: '-bottom-[5px] left-7 border-r border-b',
        };
      case 'bottom-center':
        return {
          wrapClass: 'fixed bottom-0 left-1/2 -translate-x-1/2 z-[10050]',
          wrapStyle: {},
          bodyRotate: 0,
          hidden: { x: 0, y: 98 },
          shown: { x: 0, y: 18 },
          bubbleClass: 'bottom-[78px] left-1/2 -translate-x-1/2',
          tailClass: '-bottom-[5px] left-1/2 -translate-x-1/2 border-r border-b',
        };
      case 'top-right':
        return {
          wrapClass: 'fixed top-[52px] sm:top-[64px] right-4 sm:right-14 z-[10050]',
          wrapStyle: {},
          bodyRotate: 180,
          hidden: { x: 0, y: -96 },
          shown: { x: 0, y: -20 },
          bubbleClass: 'top-[76px] right-0',
          tailClass: '-top-[5px] right-7 border-l border-t',
        };
      case 'right':
      default:
        return {
          wrapClass: 'fixed right-0 z-[10050]',
          wrapStyle: { top: `${peekTopPct}%`, transform: 'translateY(-50%)' },
          bodyRotate: -90,
          hidden: { x: 96, y: 0 },
          shown: { x: 24, y: 0 },
          bubbleClass: 'right-[72px] top-1/2 -translate-y-1/2',
          tailClass: '-right-[5px] top-1/2 -translate-y-1/2 border-r border-t',
        };
    }
  })();

  const activePeekText = isHome ? optionPeekMsg : bubbleText;

  const peekPortal =
    typeof document !== 'undefined' &&
    createPortal(
      <div
        className={`${peekConfig.wrapClass} pointer-events-none select-none`}
        style={peekConfig.wrapStyle}
        aria-live="polite"
      >
        <AnimatePresence>
          {peekVisible && activePeekText && (
            <motion.div
              key={`${peekSpot}-${activePeekText}`}
              initial={{ scale: 0.72 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ duration: 0.16 }}
              className={`absolute ${peekConfig.bubbleClass} w-max max-w-[205px] sm:max-w-[245px] px-3 py-1.5 rounded-2xl text-[11px] font-semibold text-[#0F223A] bg-white border border-[#0E7C86]/45 shadow-lg text-center leading-snug pointer-events-none z-20`}
            >
              {activePeekText}
              <span
                className={`absolute w-2.5 h-2.5 bg-white border-[#0E7C86]/45 rotate-45 ${peekConfig.tailClass}`}
              />
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          animate={peekVisible ? peekConfig.shown : peekConfig.hidden}
          transition={{
            type: 'spring',
            stiffness: peekShy ? 360 : 280,
            damping: peekShy ? 28 : 20,
          }}
          style={{ opacity: 1 }}
        >
          <motion.button
            type="button"
            onClick={handleTouchPeek}
            onTouchStart={handleTouchPeek}
            aria-label="জেসি পান্ডা"
            animate={
              peekShy
                ? { rotate: [peekConfig.bodyRotate - 8, peekConfig.bodyRotate + 8, peekConfig.bodyRotate] }
                : { rotate: peekConfig.bodyRotate }
            }
            transition={{ duration: 0.34 }}
            className="pointer-events-auto cursor-pointer focus:outline-none block"
          >
            <JessySvg
              isShy={peekShy}
              isBlinking={isBlinking}
              eyeOffset={{ x: 0, y: 0 }}
              className="w-[72px] h-[72px] sm:w-[82px] sm:h-[82px]"
            />
          </motion.button>
        </motion.div>
      </div>,
      document.body
    );

  // HOME PAGE: Quiet right-corner burrow ("খাদ") — NO random jumping onto options!
  // Plus sneaky portal peek when user explicitly opens an option/modal on Home.
  if (isHome) {
    return (
      <>
        <div
          ref={burrowRef}
          data-tour="jessy"
          className="absolute -top-[10px] right-4 sm:right-8 md:right-12 z-40 flex flex-col items-center pointer-events-none select-none"
        >
          <AnimatePresence>
            {bubbleText && state !== 'in' && (
              <motion.div
                key={bubbleText}
                initial={{ scale: 0.72, y: 8 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0, y: 6 }}
                transition={{ duration: 0.16 }}
                className="absolute bottom-[74px] sm:bottom-[84px] right-[-6px] w-max max-w-[220px] sm:max-w-[260px] px-3 py-1.5 rounded-2xl text-[11px] font-semibold text-[#0F223A] bg-white border border-[#0E7C86]/45 shadow-lg text-center leading-snug pointer-events-none"
              >
                {bubbleText}
                <span className="absolute -bottom-[5px] right-8 sm:right-10 w-2.5 h-2.5 bg-white border-r border-b border-[#0E7C86]/45 rotate-45" />
              </motion.div>
            )}
          </AnimatePresence>

          <div
            className="relative w-[84px] h-[78px] sm:w-[96px] sm:h-[88px] overflow-hidden -mt-[68px] sm:-mt-[78px] flex items-end justify-center pointer-events-none"
            style={{ borderRadius: '0 0 42px 42px' }}
          >
            <motion.button
              type="button"
              onClick={handleTouchHome}
              onTouchStart={handleTouchHome}
              aria-label="জেসি পান্ডা"
              animate={
                state === 'in'
                  ? { y: 92, rotate: 0, scale: 0.94 }
                  : state === 'shy'
                  ? { y: 14, rotate: [-6, 6, -5, 5, 0], scale: 0.98 }
                  : { y: [8, 3, 8], rotate: 0, scale: 1 }
              }
              transition={
                state === 'in'
                  ? { duration: 0.34, ease: [0.55, 0.055, 0.675, 0.19] }
                  : state === 'shy'
                  ? { duration: 0.36 }
                  : { y: { duration: 2.3, repeat: Infinity, ease: 'easeInOut' }, duration: 0.3 }
              }
              className="pointer-events-auto cursor-pointer focus:outline-none block -mb-3"
              style={{ opacity: 1 }}
            >
              <JessySvg
                isShy={state === 'shy'}
                isBlinking={isBlinking}
                eyeOffset={eyeOffset}
                className="w-[74px] h-[74px] sm:w-[84px] sm:h-[84px]"
              />
            </motion.button>
          </div>

          <button
            type="button"
            onClick={handleTouchHome}
            aria-label="জেসির খাদ"
            className="relative -mt-[5px] w-[76px] sm:w-[88px] h-[16px] rounded-[50%] pointer-events-auto cursor-pointer focus:outline-none"
            style={{
              background: 'radial-gradient(ellipse at 50% 45%, #040B14 0%, #0A1B2C 68%, #15354A 100%)',
              boxShadow: 'inset 0 4px 7px rgba(0,0,0,0.85), 0 0 0 2px rgba(232,201,155,0.48), 0 2px 6px rgba(0,0,0,0.35)',
            }}
          />
        </div>

        {/* One-shot sneaky peek when opening an option on Home */}
        {peekVisible && peekPortal}
      </>
    );
  }

  // NON-HOME PAGES: Random edge peeking ("উঁকি") + jokes + page info
  return peekPortal || null;
}
