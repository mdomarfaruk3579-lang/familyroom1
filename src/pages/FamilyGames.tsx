import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Play, Gamepad2, Timer, Users, Camera, GitBranch, Dices, Flame } from 'lucide-react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { Member } from '../types';
import { defaultFamilyMembers } from '../data/defaultMembers';
import { RelationQuizGame } from '../components/games/RelationQuizGame';
import { FamilyTreePuzzleGame } from '../components/games/FamilyTreePuzzleGame';
import { PhotoGuessGame } from '../components/games/PhotoGuessGame';
import { FamilyRunnerGame } from '../components/games/runner/FamilyRunnerGame';
import { FamilyLudoGame } from '../components/games/ludo/FamilyLudoGame';

type ActiveGame = 'menu' | 'quiz' | 'puzzle' | 'photo' | 'runner' | 'ludo';

interface GameCardArtworkProps {
  kind: Exclude<ActiveGame, 'menu'>;
}

function GameCardArtwork({ kind }: GameCardArtworkProps) {
  if (kind === 'runner') {
    return (
      <div className="relative h-36 sm:h-40 w-full overflow-hidden bg-gradient-to-br from-[#071A2B] via-[#0F354D] to-[#13606B]">
        {/* Perspective track grid */}
        <svg viewBox="0 0 400 160" className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="sunGlowRunner" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F5D399" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#C88A5B" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="roadRunner" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1B3B4D" />
              <stop offset="100%" stopColor="#07131E" />
            </linearGradient>
          </defs>
          <circle cx="290" cy="68" r="46" fill="url(#sunGlowRunner)" />
          <path d="M0 100 Q110 74 200 94 T400 84 L400 160 L0 160 Z" fill="#0B2436" opacity="0.7" />
          <polygon points="168,88 232,88 355,160 45,160" fill="url(#roadRunner)" />
          <line x1="200" y1="88" x2="200" y2="160" stroke="#F3DEC0" strokeWidth="2.5" strokeDasharray="8 9" opacity="0.75" />
          <line x1="184" y1="88" x2="120" y2="160" stroke="#E8C99B" strokeWidth="1" opacity="0.35" />
          <line x1="216" y1="88" x2="280" y2="160" stroke="#E8C99B" strokeWidth="1" opacity="0.35" />
          {/* Stylized golden key milestone */}
          <g transform="translate(200, 114)">
            <circle cx="0" cy="0" r="10" fill="none" stroke="#F5C97B" strokeWidth="2.5" />
            <line x1="0" y1="10" x2="0" y2="28" stroke="#F5C97B" strokeWidth="2.5" />
            <line x1="0" y1="22" x2="7" y2="22" stroke="#F5C97B" strokeWidth="2.5" />
          </g>
          {/* Floating coins */}
          <circle cx="145" cy="128" r="5" fill="#FBBF24" opacity="0.9" />
          <circle cx="256" cy="122" r="4.5" fill="#FBBF24" opacity="0.85" />
          <circle cx="272" cy="108" r="3.5" fill="#FDE68A" opacity="0.75" />
        </svg>
        <div className="absolute top-3 left-4 text-[10px] font-semibold tracking-[0.2em] uppercase text-[#F3DEC0]/90">
          3D Relay Adventure
        </div>
        <div className="absolute bottom-3 left-4 flex items-center gap-2 text-white/90 text-xs font-medium">
          <span className="w-2 h-2 rounded-full bg-amber-300 shadow-[0_0_8px_#fcd34d]" />
          <span>৪ প্রজন্ম • ৪টি ঐতিহাসিক যুগ</span>
        </div>
      </div>
    );
  }

  if (kind === 'ludo') {
    return (
      <div className="relative h-36 sm:h-40 w-full overflow-hidden bg-gradient-to-br from-[#0F2F28] via-[#134238] to-[#0B2220]">
        <svg viewBox="0 0 420 160" className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
          {/* Miniature realistic Ludo board tilted */}
          <g transform="translate(235, 18) rotate(8 65 65)">
            <rect x="0" y="0" width="124" height="124" rx="14" fill="#FAF6EE" stroke="#D4AF37" strokeWidth="2.5" />
            <rect x="8" y="8" width="42" height="42" rx="6" fill="#DC2626" />
            <rect x="74" y="8" width="42" height="42" rx="6" fill="#16A34A" />
            <rect x="8" y="74" width="42" height="42" rx="6" fill="#2563EB" />
            <rect x="74" y="74" width="42" height="42" rx="6" fill="#EAB308" />
            <rect x="16" y="16" width="26" height="26" rx="4" fill="#FFFFFF" opacity="0.92" />
            <rect x="82" y="16" width="26" height="26" rx="4" fill="#FFFFFF" opacity="0.92" />
            <rect x="16" y="82" width="26" height="26" rx="4" fill="#FFFFFF" opacity="0.92" />
            <rect x="82" y="82" width="26" height="26" rx="4" fill="#FFFFFF" opacity="0.92" />
            <polygon points="50,50 74,50 62,62" fill="#16A34A" />
            <polygon points="74,50 74,74 62,62" fill="#EAB308" />
            <polygon points="50,74 74,74 62,62" fill="#2563EB" />
            <polygon points="50,50 50,74 62,62" fill="#DC2626" />
            {/* Realistic glossy pawns */}
            <circle cx="24" cy="24" r="4.5" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1" />
            <circle cx="95" cy="29" r="4.5" fill="#16A34A" stroke="#14532D" strokeWidth="1" />
            <circle cx="99" cy="94" r="4.5" fill="#EAB308" stroke="#854D0E" strokeWidth="1" />
            <circle cx="30" cy="98" r="4.5" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1" />
          </g>
          {/* Subtle floating dice */}
          <g transform="translate(178, 86) rotate(-14)">
            <rect x="0" y="0" width="38" height="38" rx="9" fill="#FFFDF9" stroke="#D6BD98" strokeWidth="1.5" />
            <circle cx="11" cy="11" r="3" fill="#1C1917" />
            <circle cx="27" cy="11" r="3" fill="#1C1917" />
            <circle cx="19" cy="19" r="3" fill="#DC2626" />
            <circle cx="11" cy="27" r="3" fill="#1C1917" />
            <circle cx="27" cy="27" r="3" fill="#1C1917" />
          </g>
          {/* Subtle ladder motif */}
          <g transform="translate(46, 52) rotate(12)" opacity="0.28">
            <line x1="0" y1="0" x2="0" y2="96" stroke="#F3DEC0" strokeWidth="3" strokeLinecap="round" />
            <line x1="22" y1="0" x2="22" y2="96" stroke="#F3DEC0" strokeWidth="3" strokeLinecap="round" />
            <line x1="0" y1="18" x2="22" y2="18" stroke="#F3DEC0" strokeWidth="2.2" />
            <line x1="0" y1="38" x2="22" y2="38" stroke="#F3DEC0" strokeWidth="2.2" />
            <line x1="0" y1="58" x2="22" y2="58" stroke="#F3DEC0" strokeWidth="2.2" />
            <line x1="0" y1="78" x2="22" y2="78" stroke="#F3DEC0" strokeWidth="2.2" />
          </g>
        </svg>
        <div className="absolute top-3 left-4 text-[10px] font-semibold tracking-[0.2em] uppercase text-[#E8C99B]">
          Classic Board & Snakes
        </div>
        <div className="absolute bottom-3 left-4 flex items-center gap-2 text-white/90 text-xs font-medium">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
          <span>২–৬ জন • স্মার্ট রোবট (AI)</span>
        </div>
      </div>
    );
  }

  if (kind === 'quiz') {
    return (
      <div className="relative h-28 w-full overflow-hidden bg-gradient-to-br from-[#1A3636] via-[#274B4B] to-[#3B5E57]">
        <svg viewBox="0 0 360 112" className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
          <circle cx="300" cy="56" r="46" fill="none" stroke="#E8C99B" strokeWidth="1" opacity="0.22" />
          <circle cx="300" cy="56" r="32" fill="none" stroke="#E8C99B" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.4" />
          <path d="M210 56 C235 56, 240 28, 268 28" stroke="#D6BD98" strokeWidth="1.5" fill="none" opacity="0.45" />
          <path d="M210 56 C235 56, 240 84, 268 84" stroke="#D6BD98" strokeWidth="1.5" fill="none" opacity="0.45" />
          <circle cx="210" cy="56" r="10" fill="#E8C99B" opacity="0.85" />
          <circle cx="268" cy="28" r="7" fill="#FFFFFF" opacity="0.7" />
          <circle cx="268" cy="84" r="7" fill="#FFFFFF" opacity="0.7" />
        </svg>
        <div className="absolute top-3 left-4 flex items-center gap-1.5 text-[10px] tracking-[0.18em] uppercase text-[#E8C99B] font-semibold">
          <Timer className="w-3.5 h-3.5" />
          <span>15s Speed Quiz</span>
        </div>
      </div>
    );
  }

  if (kind === 'photo') {
    return (
      <div className="relative h-28 w-full overflow-hidden bg-gradient-to-br from-[#3C2A21] via-[#5C3D2E] to-[#8C6239]">
        <svg viewBox="0 0 360 112" className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g transform="translate(232, 14) rotate(7)">
            <rect x="0" y="0" width="66" height="82" rx="4" fill="#FAF6EE" opacity="0.92" />
            <rect x="6" y="6" width="54" height="54" rx="2" fill="#2A3A4A" opacity="0.82" />
            <circle cx="33" cy="27" r="10" fill="#E8C99B" opacity="0.9" />
            <path d="M16 54 Q33 38 50 54" fill="#E8C99B" opacity="0.72" />
          </g>
          <g transform="translate(268, 22) rotate(-8)">
            <rect x="0" y="0" width="56" height="70" rx="4" fill="#FFFDF9" opacity="0.7" />
            <rect x="5" y="5" width="46" height="45" rx="2" fill="#0E5D68" opacity="0.7" />
          </g>
        </svg>
        <div className="absolute top-3 left-4 flex items-center gap-1.5 text-[10px] tracking-[0.18em] uppercase text-[#F3DEC0] font-semibold">
          <Camera className="w-3.5 h-3.5" />
          <span>Portrait Challenge</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-28 w-full overflow-hidden bg-gradient-to-br from-[#0E3A47] via-[#135461] to-[#1D6D76]">
      <svg viewBox="0 0 360 112" className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
        <path d="M270 24 L270 46 M228 46 L312 46 M228 46 L228 70 M270 46 L270 70 M312 46 L312 70" stroke="#E8C99B" strokeWidth="2" opacity="0.65" />
        <circle cx="270" cy="24" r="11" fill="#F3DEC0" stroke="#0E3A47" strokeWidth="2" />
        <circle cx="228" cy="72" r="9" fill="#FFFFFF" opacity="0.88" />
        <circle cx="270" cy="72" r="9" fill="#FFFFFF" opacity="0.38" stroke="#F3DEC0" strokeDasharray="3 3" strokeWidth="1.5" />
        <circle cx="312" cy="72" r="9" fill="#FFFFFF" opacity="0.88" />
      </svg>
      <div className="absolute top-3 left-4 flex items-center gap-1.5 text-[10px] tracking-[0.18em] uppercase text-[#E8C99B] font-semibold">
        <GitBranch className="w-3.5 h-3.5" />
        <span>Lineage Puzzle</span>
      </div>
    </div>
  );
}

export default function FamilyGames() {
  const [searchParams, setSearchParams] = useSearchParams();
  const gameParam = searchParams.get('play') as ActiveGame | null;
  const activeGame: ActiveGame =
    gameParam === 'quiz' || gameParam === 'puzzle' || gameParam === 'photo' || gameParam === 'runner' || gameParam === 'ludo'
      ? gameParam
      : 'menu';

  const [members, setMembers] = useState<Member[]>(() => {
    try {
      const cached = localStorage.getItem('family_members_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return defaultFamilyMembers;
  });

  useEffect(() => {
    const q = query(collection(db, 'members'), orderBy('order', 'asc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (!snap.empty) {
          const data = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Member));
          setMembers(data);
          try {
            localStorage.setItem('family_members_cache', JSON.stringify(data));
          } catch {}
        }
      },
      () => {
        // fallback already loaded
      }
    );
    return () => unsub();
  }, []);

  const setGame = (game: ActiveGame) => {
    if (game === 'menu') {
      searchParams.delete('play');
      setSearchParams(searchParams);
    } else {
      setSearchParams({ play: game });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-transparent text-[#1F2A28] py-4 sm:py-8 px-3 sm:px-6 font-sans">
      <div className="max-w-5xl mx-auto">
        {activeGame === 'menu' && (
          <div className="flex items-center justify-between mb-7">
            <Link
              to="/"
              className="glass-chip inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#0F223A] hover:text-[#0E7C86] px-3.5 py-1.5 rounded-full transition"
            >
              <ArrowLeft className="w-4 h-4 text-[#0E7C86]" />
              <span>হোমে ফিরে যান</span>
            </Link>

            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3E5168]">
              <Gamepad2 className="w-4 h-4 text-[#0E7C86]" />
              <span>৫টি পারিবারিক গেম</span>
            </span>
          </div>
        )}

        {/* Main Games Menu Hub */}
        {activeGame === 'menu' && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="w-full"
          >
            {/* Editorial Header */}
            <div className="text-center mb-9 sm:mb-11">
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#0E7C86] mb-2">
                Family Room Arcade
              </p>
              <h1 className="text-3xl sm:text-5xl font-serif font-bold text-[#0F223A] tracking-tight mb-3">
                ফ্যামিলি গেমস
              </h1>
              <p className="text-sm sm:text-base text-[#3E5168] max-w-xl mx-auto leading-relaxed">
                পরিবারের গল্প, সম্পর্ক আর আনন্দঘন মুহূর্তগুলো নিয়ে সাজানো দ্রুত ও মসৃণ খেলাঘর
              </p>
              <div className="w-16 h-px bg-[#C88A5B] mx-auto mt-5" />
            </div>

            {/* Featured Flagship Games Row (2-col on desktop) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 mb-6">
              {/* Featured 1: Family Runner 3D */}
              <motion.article
                whileHover={{ y: -4 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                className="group rounded-3xl overflow-hidden bg-white/96 border border-[#0F223A]/10 shadow-[0_14px_40px_rgba(15,34,58,0.08)] flex flex-col"
              >
                <GameCardArtwork kind="runner" />
                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#0F223A] group-hover:text-[#0E7C86] transition-colors">
                        ফ্যামিলি রানার
                      </h2>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800">
                        <Flame className="w-3.5 h-3.5 text-amber-600" /> জনপ্রিয়
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#4A5A6B] leading-relaxed mb-5">
                      দাদার হারানো সিন্দুকের চাবি উদ্ধারে চার প্রজন্মের রোমাঞ্চকর ৩ডি রিলে রান। নিজের অবতার সাজিয়ে চারটি যুগে দৌড়ান।
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3.5 border-t border-[#0F223A]/8">
                    <span className="text-[11px] font-medium text-[#5A6A7B]">অবতার • কিবোর্ড ও সোয়াইপ</span>
                    <button
                      onClick={() => setGame('runner')}
                      className="inline-flex items-center gap-1.5 bg-[#0F223A] hover:bg-[#0E5D68] text-white font-semibold text-xs px-5 py-2.5 rounded-full transition cursor-pointer shadow-sm"
                    >
                      <span>খেলুন</span>
                      <Play className="w-3.5 h-3.5 fill-white" />
                    </button>
                  </div>
                </div>
              </motion.article>

              {/* Featured 2: Family Ludo & Snakes */}
              <motion.article
                whileHover={{ y: -4 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                className="group rounded-3xl overflow-hidden bg-white/96 border border-[#0F223A]/10 shadow-[0_14px_40px_rgba(15,34,58,0.08)] flex flex-col"
              >
                <GameCardArtwork kind="ludo" />
                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#0F223A] group-hover:text-[#0E7C86] transition-colors">
                        ফ্যামিলি লুডু ও সাপ লুডু
                      </h2>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800">
                        <Users className="w-3.5 h-3.5 text-emerald-600" /> ২–৬ জন
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#4A5A6B] leading-relaxed mb-5">
                      বাস্তব ৩ডি ছক্কা, মসৃণ ঘুঁটি চালনা ও স্মার্ট রোবটের সাথে ক্লাসিক লুডু এবং ১০০ ঘরের সাপ ও পারিবারিক মই খেলুন।
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3.5 border-t border-[#0F223A]/8">
                    <span className="text-[11px] font-medium text-[#5A6A7B] flex items-center gap-1">
                      <Dices className="w-3.5 h-3.5 text-emerald-700" /> ক্লাসিক ও সাপ লুডু
                    </span>
                    <button
                      onClick={() => setGame('ludo')}
                      className="inline-flex items-center gap-1.5 bg-[#0F223A] hover:bg-[#0E5D68] text-white font-semibold text-xs px-5 py-2.5 rounded-full transition cursor-pointer shadow-sm"
                    >
                      <span>খেলুন</span>
                      <Play className="w-3.5 h-3.5 fill-white" />
                    </button>
                  </div>
                </div>
              </motion.article>
            </div>

            {/* Family Mind & Memory Games Row (3-col on desktop) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {/* Relation Quiz */}
              <motion.article
                whileHover={{ y: -3 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                className="group rounded-3xl overflow-hidden bg-white/96 border border-[#0F223A]/10 shadow-[0_10px_30px_rgba(15,34,58,0.06)] flex flex-col"
              >
                <GameCardArtwork kind="quiz" />
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-serif font-bold text-[#0F223A] group-hover:text-[#0E7C86] transition-colors mb-1.5">
                      কে কার কী?
                    </h3>
                    <p className="text-xs text-[#4A5A6B] leading-relaxed mb-4">
                      নিজের নাম বেছে নিন এবং ১৫ সেকেন্ডে সঠিক রক্ত ও বৈবাহিক সম্পর্ক চিনে পয়েন্ট জিতুন।
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#0F223A]/8">
                    <span className="text-[11px] text-[#5A6A7B] font-medium">১০ প্রশ্ন • স্ট্রিক মোড</span>
                    <button
                      onClick={() => setGame('quiz')}
                      className="inline-flex items-center gap-1.5 bg-[#0F223A] hover:bg-[#0E5D68] text-white font-semibold text-xs px-4 py-2 rounded-full transition cursor-pointer"
                    >
                      <span>খেলুন</span>
                      <Play className="w-3 h-3 fill-white" />
                    </button>
                  </div>
                </div>
              </motion.article>

              {/* Photo Guess */}
              <motion.article
                whileHover={{ y: -3 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                className="group rounded-3xl overflow-hidden bg-white/96 border border-[#0F223A]/10 shadow-[0_10px_30px_rgba(15,34,58,0.06)] flex flex-col"
              >
                <GameCardArtwork kind="photo" />
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-serif font-bold text-[#0F223A] group-hover:text-[#0E7C86] transition-colors mb-1.5">
                      ছবি দেখে বলুন
                    </h3>
                    <p className="text-xs text-[#4A5A6B] leading-relaxed mb-4">
                      পোলারয়েড ফ্রেমে ভেসে ওঠা ৫ জন সদস্যের ছবি দেখে নাম চিনুন—চাইলে ঝাপসা চ্যালেঞ্জ মোড অন করুন।
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#0F223A]/8">
                    <span className="text-[11px] text-[#5A6A7B] font-medium">৫ ছবি • ফোকাস মোড</span>
                    <button
                      onClick={() => setGame('photo')}
                      className="inline-flex items-center gap-1.5 bg-[#0F223A] hover:bg-[#0E5D68] text-white font-semibold text-xs px-4 py-2 rounded-full transition cursor-pointer"
                    >
                      <span>খেলুন</span>
                      <Play className="w-3 h-3 fill-white" />
                    </button>
                  </div>
                </div>
              </motion.article>

              {/* Family Tree Puzzle */}
              <motion.article
                whileHover={{ y: -3 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                className="group rounded-3xl overflow-hidden bg-white/96 border border-[#0F223A]/10 shadow-[0_10px_30px_rgba(15,34,58,0.06)] flex flex-col sm:col-span-2 lg:col-span-1"
              >
                <GameCardArtwork kind="puzzle" />
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-serif font-bold text-[#0F223A] group-hover:text-[#0E7C86] transition-colors mb-1.5">
                      বংশলতা পাজল
                    </h3>
                    <p className="text-xs text-[#4A5A6B] leading-relaxed mb-4">
                      ২ থেকে ৪ প্রজন্মের বংশলতার শূন্যস্থান ড্র্যাগ বা ট্যাপ করে সঠিক শাখায় সাজিয়ে সম্পূর্ণ করুন।
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#0F223A]/8">
                    <span className="text-[11px] text-[#5A6A7B] font-medium">২–৪ প্রজন্ম • হিন্ট সহ</span>
                    <button
                      onClick={() => setGame('puzzle')}
                      className="inline-flex items-center gap-1.5 bg-[#0F223A] hover:bg-[#0E5D68] text-white font-semibold text-xs px-4 py-2 rounded-full transition cursor-pointer"
                    >
                      <span>খেলুন</span>
                      <Play className="w-3 h-3 fill-white" />
                    </button>
                  </div>
                </div>
              </motion.article>
            </div>
          </motion.div>
        )}

        {/* Active Games */}
        {activeGame === 'runner' && (
          <FamilyRunnerGame members={members} onBackToHub={() => setGame('menu')} />
        )}
        {activeGame === 'quiz' && (
          <RelationQuizGame members={members} onBackToHub={() => setGame('menu')} />
        )}
        {activeGame === 'photo' && (
          <PhotoGuessGame members={members} onBackToHub={() => setGame('menu')} />
        )}
        {activeGame === 'puzzle' && (
          <FamilyTreePuzzleGame members={members} onBackToHub={() => setGame('menu')} />
        )}
        {activeGame === 'ludo' && (
          <FamilyLudoGame members={members} onBackToHub={() => setGame('menu')} />
        )}
      </div>
    </div>
  );
}
