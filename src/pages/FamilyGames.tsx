import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Play } from 'lucide-react';
import { Member } from '../types';
import { fetchMembersOnce, readMembersCache } from '../utils/membersCache';
import { defaultFamilyMembers } from '../data/defaultMembers';
import { RelationQuizGame } from '../components/games/RelationQuizGame';
import { FamilyTreePuzzleGame } from '../components/games/FamilyTreePuzzleGame';
import { PhotoGuessGame } from '../components/games/PhotoGuessGame';
import { FamilyRunnerGame } from '../components/games/runner/FamilyRunnerGame';
import { FamilyLudoGame } from '../components/games/ludo/FamilyLudoGame';

type ActiveGame = 'menu' | 'quiz' | 'puzzle' | 'photo' | 'runner' | 'ludo';
type GameId = Exclude<ActiveGame, 'menu'>;

interface GameMeta {
  id: GameId;
  title: string;
  description: string;
  meta: string;
  featured?: boolean;
}

const GAMES: GameMeta[] = [
  {
    id: 'runner',
    title: 'ফ্যামিলি রানার',
    description: 'চার প্রজন্মের রিলে দৌড়ে বাধা এড়িয়ে সিন্দুকের চাবি সংগ্রহ করুন।',
    meta: '৩ডি / ২ডি · ৪ যুগ · অবতার',
    featured: true,
  },
  {
    id: 'ludo',
    title: 'ফ্যামিলি লুডু ও সাপ লুডু',
    description: 'ক্লাসিক ৪ ঘুঁটির লুডু অথবা ১০০ ঘরের সাপ ও মই খেলুন পরিবার বা AI-এর সাথে।',
    meta: '২–৬ জন · স্মার্ট AI',
    featured: true,
  },
  {
    id: 'quiz',
    title: 'কে কার কী?',
    description: 'নিজের নাম বেছে নিয়ে ১৫ সেকেন্ডে সঠিক পারিবারিক সম্পর্ক চিনে পয়েন্ট জিতুন।',
    meta: '১০ প্রশ্ন · ১৫ সেকেন্ড',
  },
  {
    id: 'photo',
    title: 'ছবি দেখে বলুন',
    description: 'পরিবারের সদস্যদের ছবি দেখে নাম চিনুন। চাইলে ঝাপসা চ্যালেঞ্জ চালু করুন।',
    meta: '৫ রাউন্ড · ফোকাস মোড',
  },
  {
    id: 'puzzle',
    title: 'বংশলতা পাজল',
    description: '২ থেকে ৪ প্রজন্মের বংশলতার ফাঁকা ঘরে সঠিক সদস্যকে ট্যাপ বা ড্র্যাগ করে বসান।',
    meta: '২–৪ প্রজন্ম · হিন্ট সহ',
  },
];

function MinimalArtwork({ kind }: { kind: GameId }) {
  if (kind === 'runner') {
    return (
      <div className="relative h-32 sm:h-36 w-full overflow-hidden bg-[#F1F5F9] border-b border-slate-200/80">
        <svg viewBox="0 0 400 144" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <path d="M0 92 Q120 74 220 88 T400 80 L400 144 L0 144 Z" fill="#E2E8F0" />
          <polygon points="178,76 222,76 340,144 60,144" fill="#0F223A" />
          <line x1="200" y1="76" x2="200" y2="144" stroke="#FFFFFF" strokeWidth="2.5" strokeDasharray="7 8" strokeOpacity="0.85" />
          <line x1="187" y1="76" x2="122" y2="144" stroke="#0E7C86" strokeWidth="1.5" strokeOpacity="0.55" />
          <line x1="213" y1="76" x2="278" y2="144" stroke="#0E7C86" strokeWidth="1.5" strokeOpacity="0.55" />
          <circle cx="294" cy="46" r="18" fill="#0E7C86" fillOpacity="0.14" />
          <circle cx="294" cy="46" r="8" fill="#0E7C86" />
          <g transform="translate(200, 96)">
            <circle cx="0" cy="0" r="8" fill="none" stroke="#F8FAFC" strokeWidth="2.2" />
            <line x1="0" y1="8" x2="0" y2="23" stroke="#F8FAFC" strokeWidth="2.2" />
            <line x1="0" y1="18" x2="6" y2="18" stroke="#F8FAFC" strokeWidth="2.2" />
          </g>
        </svg>
      </div>
    );
  }

  if (kind === 'ludo') {
    return (
      <div className="relative h-32 sm:h-36 w-full overflow-hidden bg-[#F1F5F9] border-b border-slate-200/80">
        <svg viewBox="0 0 400 144" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <g transform="translate(154, 18)">
            <rect x="0" y="0" width="108" height="108" rx="12" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
            <rect x="10" y="10" width="36" height="36" rx="6" fill="#BE123C" fillOpacity="0.88" />
            <rect x="62" y="10" width="36" height="36" rx="6" fill="#047857" fillOpacity="0.88" />
            <rect x="10" y="62" width="36" height="36" rx="6" fill="#1D4ED8" fillOpacity="0.88" />
            <rect x="62" y="62" width="36" height="36" rx="6" fill="#D97706" fillOpacity="0.88" />
            <rect x="19" y="19" width="18" height="18" rx="4" fill="#FFFFFF" />
            <rect x="71" y="19" width="18" height="18" rx="4" fill="#FFFFFF" />
            <rect x="19" y="71" width="18" height="18" rx="4" fill="#FFFFFF" />
            <rect x="71" y="71" width="18" height="18" rx="4" fill="#FFFFFF" />
            <polygon points="46,46 62,46 54,54" fill="#047857" />
            <polygon points="62,46 62,62 54,54" fill="#D97706" />
            <polygon points="46,62 62,62 54,54" fill="#1D4ED8" />
            <polygon points="46,46 46,62 54,54" fill="#BE123C" />
          </g>
          <g transform="translate(96, 62) rotate(-12)">
            <rect x="0" y="0" width="40" height="40" rx="8" fill="#FFFFFF" stroke="#0F223A" strokeWidth="1.5" />
            <circle cx="12" cy="12" r="2.8" fill="#0F223A" />
            <circle cx="28" cy="12" r="2.8" fill="#0F223A" />
            <circle cx="20" cy="20" r="2.8" fill="#0E7C86" />
            <circle cx="12" cy="28" r="2.8" fill="#0F223A" />
            <circle cx="28" cy="28" r="2.8" fill="#0F223A" />
          </g>
        </svg>
      </div>
    );
  }

  if (kind === 'quiz') {
    return (
      <div className="relative h-24 sm:h-28 w-full overflow-hidden bg-[#F8FAFC] border-b border-slate-200/80">
        <svg viewBox="0 0 360 112" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <circle cx="180" cy="56" r="40" fill="none" stroke="#CBD5E1" strokeWidth="1.5" />
          <circle cx="180" cy="56" r="28" fill="none" stroke="#0E7C86" strokeWidth="2" strokeDasharray="124 60" strokeLinecap="round" />
          <text x="180" y="62" textAnchor="middle" fill="#0F223A" fontSize="18" fontWeight="700" fontFamily="monospace">
            15
          </text>
          <line x1="60" y1="56" x2="124" y2="56" stroke="#CBD5E1" strokeWidth="1.5" />
          <line x1="236" y1="56" x2="300" y2="56" stroke="#CBD5E1" strokeWidth="1.5" />
          <circle cx="60" cy="56" r="5" fill="#0E7C86" />
          <circle cx="300" cy="56" r="5" fill="#0F223A" />
        </svg>
      </div>
    );
  }

  if (kind === 'photo') {
    return (
      <div className="relative h-24 sm:h-28 w-full overflow-hidden bg-[#F8FAFC] border-b border-slate-200/80">
        <svg viewBox="0 0 360 112" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <g transform="translate(132, 16) rotate(-6)">
            <rect x="0" y="0" width="58" height="72" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
            <rect x="6" y="6" width="46" height="46" rx="2" fill="#E2E8F0" />
          </g>
          <g transform="translate(170, 14) rotate(5)">
            <rect x="0" y="0" width="60" height="76" rx="4" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
            <rect x="6" y="6" width="48" height="48" rx="2" fill="#0F223A" />
            <circle cx="30" cy="24" r="9" fill="#0E7C86" />
            <path d="M14 48 Q30 34 46 48" fill="#E2E8F0" />
          </g>
        </svg>
      </div>
    );
  }

  return (
    <div className="relative h-24 sm:h-28 w-full overflow-hidden bg-[#F8FAFC] border-b border-slate-200/80">
      <svg viewBox="0 0 360 112" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M180 28 L180 54 M120 54 L240 54 M120 54 L120 78 M180 54 L180 78 M240 54 L240 78" stroke="#94A3B8" strokeWidth="1.8" />
        <circle cx="180" cy="28" r="11" fill="#0F223A" />
        <circle cx="120" cy="80" r="10" fill="#0E7C86" />
        <circle cx="180" cy="80" r="10" fill="#FFFFFF" stroke="#0E7C86" strokeWidth="2" strokeDasharray="3 2" />
        <circle cx="240" cy="80" r="10" fill="#0F223A" fillOpacity="0.82" />
      </svg>
    </div>
  );
}

function readBestScores(): Partial<Record<GameId, string>> {
  const out: Partial<Record<GameId, string>> = {};
  try {
    const quizBest = localStorage.getItem('family_game_quiz_best');
    if (quizBest) out.quiz = `সেরা ${quizBest}`;
    const photoBest = localStorage.getItem('family_game_photo_best');
    if (photoBest) out.photo = `সেরা ${photoBest}`;
    const puzzleBest = localStorage.getItem('family_game_puzzle_best_moves');
    if (puzzleBest) out.puzzle = `কম চাল ${puzzleBest}`;
    const runnerBest = localStorage.getItem('family_game_runner_best_coins');
    if (runnerBest) out.runner = `সেরা মুদ্রা ${runnerBest}`;
  } catch {
    // Ignore storage read failures
  }
  return out;
}

export default function FamilyGames() {
  const [searchParams, setSearchParams] = useSearchParams();
  const gameParam = searchParams.get('play') as ActiveGame | null;
  const activeGame: ActiveGame =
    gameParam === 'quiz' ||
    gameParam === 'puzzle' ||
    gameParam === 'photo' ||
    gameParam === 'runner' ||
    gameParam === 'ludo'
      ? gameParam
      : 'menu';

  const [members, setMembers] = useState<Member[]>(() => readMembersCache() || defaultFamilyMembers);

  const bestScores = useMemo(() => readBestScores(), [activeGame]);

  useEffect(() => {
    let active = true;
    fetchMembersOnce({ maxDocs: 250 }).then((data) => {
      if (active && data.length > 0) {
        setMembers(data);
      }
    });
    return () => {
      active = false;
    };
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

  const featuredGames = GAMES.filter((g) => g.featured);
  const classicGames = GAMES.filter((g) => !g.featured);

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#F8FAFC] text-[#0F223A] py-4 sm:py-8 px-3 sm:px-6 font-sans">
      <div className="max-w-5xl mx-auto w-full min-w-0">
        {activeGame === 'menu' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="w-full min-w-0"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-3 mb-6 sm:mb-8">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#0F223A] hover:text-[#0E7C86] py-2 pr-2 transition shrink-0 whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>হোমে ফিরুন</span>
              </Link>
              <span className="text-xs text-slate-500 font-medium whitespace-nowrap">
                ৫টি গেম
              </span>
            </div>

            {/* Minimal Editorial Header */}
            <header className="mb-8 sm:mb-10 border-b border-slate-200 pb-6">
              <h1 className="text-2xl sm:text-4xl font-serif font-bold text-[#0F223A] tracking-tight break-words">
                ফ্যামিলি গেমস
              </h1>
              <p className="text-sm text-slate-600 mt-2 max-w-xl leading-relaxed break-words">
                পরিবারের সম্পর্ক, স্মৃতি আর আড্ডার জন্য পরিচ্ছন্ন ও দ্রুতগতির ৫টি গেম।
              </p>
            </header>

            {/* Featured Games */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 mb-4 sm:mb-5">
              {featuredGames.map((game) => (
                <article
                  key={game.id}
                  onClick={() => setGame(game.id)}
                  className="group cursor-pointer rounded-2xl overflow-hidden bg-white border border-slate-200 hover:border-[#0E7C86]/60 transition-colors flex flex-col min-w-0 shadow-[0_1px_2px_rgba(15,34,58,0.04)]"
                >
                  <MinimalArtwork kind={game.id} />
                  <div className="p-4 sm:p-6 flex-1 flex flex-col justify-between gap-4 min-w-0">
                    <div className="min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <h2 className="text-lg sm:text-xl font-serif font-bold text-[#0F223A] group-hover:text-[#0E7C86] transition-colors break-words min-w-0">
                          {game.title}
                        </h2>
                        <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#0E7C86] shrink-0 mt-1 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed break-words">
                        {game.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-slate-100">
                      <span className="text-xs text-slate-500 break-words min-w-0">
                        {game.meta}
                        {bestScores[game.id] ? ` · ${bestScores[game.id]}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setGame(game.id);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 bg-[#0F223A] hover:bg-[#0E7C86] text-white text-xs font-semibold px-4 min-h-[40px] rounded-xl transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>খেলুন</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </section>

            {/* Mind & Memory Games */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {classicGames.map((game) => (
                <article
                  key={game.id}
                  onClick={() => setGame(game.id)}
                  className="group cursor-pointer rounded-2xl overflow-hidden bg-white border border-slate-200 hover:border-[#0E7C86]/60 transition-colors flex flex-col min-w-0 shadow-[0_1px_2px_rgba(15,34,58,0.04)]"
                >
                  <MinimalArtwork kind={game.id} />
                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4 min-w-0">
                    <div className="min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <h3 className="text-base sm:text-lg font-serif font-bold text-[#0F223A] group-hover:text-[#0E7C86] transition-colors break-words min-w-0">
                          {game.title}
                        </h3>
                        <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#0E7C86] shrink-0 mt-0.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed break-words">
                        {game.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                      <span className="text-xs text-slate-500 break-words min-w-0">
                        {game.meta}
                        {bestScores[game.id] ? ` · ${bestScores[game.id]}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setGame(game.id);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 bg-[#0F223A] hover:bg-[#0E7C86] text-white text-xs font-semibold px-3.5 min-h-[38px] rounded-xl transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>খেলুন</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </section>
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
