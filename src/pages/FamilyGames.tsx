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
import { MemoryPairsGame } from '../components/games/MemoryPairsGame';
import { WordScrambleGame } from '../components/games/WordScrambleGame';
import { ProbashiMapGame } from '../components/games/ProbashiMapGame';
import { HeritageTriviaGame } from '../components/games/HeritageTriviaGame';
import { ReactionTapGame } from '../components/games/ReactionTapGame';

type ActiveGame =
  | 'menu'
  | 'runner'
  | 'ludo'
  | 'puzzle'
  | 'memory'
  | 'scramble'
  | 'geo'
  | 'trivia'
  | 'salami'
  | 'quiz'
  | 'photo';

type GameId = Exclude<ActiveGame, 'menu'>;

interface GameMeta {
  id: GameId;
  title: string;
  description: string;
  meta: string;
  tag: string;
  accent: string;
  tagBg: string;
}

const GAMES: GameMeta[] = [
  {
    id: 'runner',
    title: 'ফ্যামিলি রানার',
    description: 'চার প্রজন্মের রিলে দৌড়ে বাধা এড়িয়ে সিন্দুকের চাবি সংগ্রহ করুন।',
    meta: '৩ডি / ২ডি · ৪ যুগ',
    tag: 'অ্যাকশন',
    accent: 'hover:border-[#0E7C86]/70',
    tagBg: 'bg-teal-50 text-teal-700 border-teal-200/70',
  },
  {
    id: 'ludo',
    title: 'ফ্যামিলি লুডু ও সাপ লুডু',
    description: 'ক্লাসিক ৪ ঘুঁটির লুডু অথবা ১০০ ঘরের সাপ ও মই খেলুন সবার সাথে।',
    meta: '২–৬ জন · স্মার্ট AI',
    tag: 'বোর্ড',
    accent: 'hover:border-amber-500/70',
    tagBg: 'bg-amber-50 text-amber-800 border-amber-200/70',
  },
  {
    id: 'puzzle',
    title: 'বংশলতা পাজল',
    description: 'দাদার হারানো চিঠি, সম্পর্কের সেতু ও প্রজন্মের ক্রম — প্রতিবার নতুন অধ্যায়!',
    meta: '৫ অধ্যায় · নতুন সূত্র',
    tag: 'নতুন গল্প',
    accent: 'hover:border-indigo-500/70',
    tagBg: 'bg-indigo-50 text-indigo-700 border-indigo-200/70',
  },
  {
    id: 'memory',
    title: 'স্মৃতির কার্ড',
    description: 'পরিবারের সদস্যদের ছবি ও নামের জোড়া মিলিয়ে স্মৃতিশক্তি পরীক্ষা করুন।',
    meta: '৬ / ৮ জোড়া · কম্বো',
    tag: 'স্মৃতি',
    accent: 'hover:border-violet-500/70',
    tagBg: 'bg-violet-50 text-violet-700 border-violet-200/70',
  },
  {
    id: 'scramble',
    title: 'নাম ও শব্দ জট',
    description: 'এলোমেলো বাংলা বর্ণ ও যুক্তাক্ষর সাজিয়ে পরিবারের নাম ও শব্দ বানান।',
    meta: 'বাংলা · হিন্ট সহ',
    tag: 'নতুন',
    accent: 'hover:border-emerald-500/70',
    tagBg: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  },
  {
    id: 'geo',
    title: 'দেশ-বিদেশ চ্যালেঞ্জ',
    description: 'প্রবাসী সদস্যদের দেশ ও বিশ্ব পতাকা চিনে ভূগোলের দক্ষতা দেখান।',
    meta: 'পতাকা · প্রবাসী',
    tag: 'ভ্রমণ',
    accent: 'hover:border-sky-500/70',
    tagBg: 'bg-sky-50 text-sky-700 border-sky-200/70',
  },
  {
    id: 'trivia',
    title: 'পারিবারিক আড্ডা কুইজ',
    description: 'ইসলামিক, বাংলাদেশ, সাহিত্য ও মজার ধাঁধার জমজমাট প্রশ্নোত্তর।',
    meta: '৪ বিভাগ · ৫০:৫০',
    tag: 'নতুন',
    accent: 'hover:border-cyan-500/70',
    tagBg: 'bg-cyan-50 text-cyan-800 border-cyan-200/70',
  },
  {
    id: 'salami',
    title: 'ঈদ সালামি ক্যাচ',
    description: '৩০ সেকেন্ডে দ্রুত ট্যাপ করে সালামি ও মিষ্টি ধরুন, কাঁটা এড়িয়ে চলুন!',
    meta: '৩০ সেকেন্ড · কম্বো',
    tag: 'দ্রুতগতি',
    accent: 'hover:border-rose-500/70',
    tagBg: 'bg-rose-50 text-rose-700 border-rose-200/70',
  },
  {
    id: 'quiz',
    title: 'কে কার কী?',
    description: 'নিজের নাম বেছে ১৫ সেকেন্ডে সঠিক পারিবারিক সম্পর্ক চিনে পয়েন্ট জিতুন।',
    meta: '১০ প্রশ্ন · ১৫ সেকেন্ড',
    tag: 'সম্পর্ক',
    accent: 'hover:border-[#0E7C86]/70',
    tagBg: 'bg-slate-100 text-slate-700 border-slate-200/80',
  },
  {
    id: 'photo',
    title: 'ছবি দেখে বলুন',
    description: 'সদস্যদের ছবি দেখে নাম চিনুন — চাইলে ঝাপসা ফোকাস চ্যালেঞ্জ নিন।',
    meta: '৫ রাউন্ড · ফোকাস মোড',
    tag: 'ছবি',
    accent: 'hover:border-orange-500/70',
    tagBg: 'bg-orange-50 text-orange-700 border-orange-200/70',
  },
];

const VALID_GAMES = new Set<GameId>([
  'runner',
  'ludo',
  'puzzle',
  'memory',
  'scramble',
  'geo',
  'trivia',
  'salami',
  'quiz',
  'photo',
]);

function MinimalArtwork({ kind }: { kind: GameId }) {
  const frameClass = 'relative h-24 sm:h-32 w-full overflow-hidden border-b border-slate-200/70';

  if (kind === 'runner') {
    return (
      <div className={`${frameClass} bg-gradient-to-br from-[#EEF6F7] to-[#E2EDF2]`}>
        <svg viewBox="0 0 360 128" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <path d="M0 84 Q100 66 196 80 T360 72 L360 128 L0 128 Z" fill="#D4E3E8" />
          <polygon points="160,68 200,68 308,128 52,128" fill="#0F223A" />
          <line x1="180" y1="68" x2="180" y2="128" stroke="#FFFFFF" strokeWidth="2.4" strokeDasharray="7 7" strokeOpacity="0.85" />
          <line x1="168" y1="68" x2="108" y2="128" stroke="#0E7C86" strokeWidth="1.6" strokeOpacity="0.6" />
          <line x1="192" y1="68" x2="252" y2="128" stroke="#0E7C86" strokeWidth="1.6" strokeOpacity="0.6" />
          <circle cx="268" cy="38" r="16" fill="#0E7C86" fillOpacity="0.16" />
          <circle cx="268" cy="38" r="7" fill="#0E7C86" />
          <g transform="translate(180, 86)">
            <circle cx="0" cy="0" r="7.5" fill="none" stroke="#F8FAFC" strokeWidth="2.2" />
            <line x1="0" y1="7.5" x2="0" y2="21" stroke="#F8FAFC" strokeWidth="2.2" />
            <line x1="0" y1="16" x2="6" y2="16" stroke="#F8FAFC" strokeWidth="2.2" />
          </g>
        </svg>
      </div>
    );
  }

  if (kind === 'ludo') {
    return (
      <div className={`${frameClass} bg-gradient-to-br from-[#FFF8EB] to-[#F3EDE0]`}>
        <svg viewBox="0 0 360 128" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <g transform="translate(148, 16)">
            <rect x="0" y="0" width="96" height="96" rx="11" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
            <rect x="9" y="9" width="32" height="32" rx="5" fill="#BE123C" fillOpacity="0.9" />
            <rect x="55" y="9" width="32" height="32" rx="5" fill="#047857" fillOpacity="0.9" />
            <rect x="9" y="55" width="32" height="32" rx="5" fill="#1D4ED8" fillOpacity="0.9" />
            <rect x="55" y="55" width="32" height="32" rx="5" fill="#D97706" fillOpacity="0.9" />
            <rect x="17" y="17" width="16" height="16" rx="3" fill="#FFFFFF" />
            <rect x="63" y="17" width="16" height="16" rx="3" fill="#FFFFFF" />
            <rect x="17" y="63" width="16" height="16" rx="3" fill="#FFFFFF" />
            <rect x="63" y="63" width="16" height="16" rx="3" fill="#FFFFFF" />
            <polygon points="41,41 55,41 48,48" fill="#047857" />
            <polygon points="55,41 55,55 48,48" fill="#D97706" />
            <polygon points="41,55 55,55 48,48" fill="#1D4ED8" />
            <polygon points="41,41 41,55 48,48" fill="#BE123C" />
          </g>
          <g transform="translate(94, 52) rotate(-11)">
            <rect x="0" y="0" width="36" height="36" rx="7" fill="#FFFFFF" stroke="#0F223A" strokeWidth="1.5" />
            <circle cx="10.5" cy="10.5" r="2.5" fill="#0F223A" />
            <circle cx="25.5" cy="10.5" r="2.5" fill="#0F223A" />
            <circle cx="18" cy="18" r="2.5" fill="#D97706" />
            <circle cx="10.5" cy="25.5" r="2.5" fill="#0F223A" />
            <circle cx="25.5" cy="25.5" r="2.5" fill="#0F223A" />
          </g>
        </svg>
      </div>
    );
  }

  if (kind === 'puzzle') {
    return (
      <div className={`${frameClass} bg-gradient-to-br from-[#EEF2FF] to-[#E0E7FF]`}>
        <svg viewBox="0 0 360 128" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          {/* Open heirloom letter + lineage bridge */}
          <g transform="translate(112, 22)">
            <rect x="0" y="10" width="136" height="82" rx="10" fill="#FFFFFF" stroke="#818CF8" strokeWidth="1.6" />
            <path d="M4 16 L68 58 L132 16" fill="none" stroke="#6366F1" strokeWidth="1.6" strokeOpacity="0.6" />
            <circle cx="68" cy="58" r="11" fill="#4F46E5" />
            <circle cx="68" cy="55" r="3" fill="#FFFFFF" />
            <path d="M68 58 L65.5 64 L70.5 64 Z" fill="#FFFFFF" />
          </g>
          <circle cx="72" cy="40" r="9" fill="#0E7C86" fillOpacity="0.85" />
          <line x1="81" y1="40" x2="112" y2="54" stroke="#6366F1" strokeWidth="1.6" strokeDasharray="4 4" />
          <circle cx="288" cy="86" r="9" fill="#B45309" fillOpacity="0.85" />
          <line x1="248" y1="74" x2="279" y2="86" stroke="#6366F1" strokeWidth="1.6" strokeDasharray="4 4" />
        </svg>
      </div>
    );
  }

  if (kind === 'memory') {
    return (
      <div className={`${frameClass} bg-gradient-to-br from-[#F5F3FF] to-[#EDE9FE]`}>
        <svg viewBox="0 0 360 128" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <g transform="translate(112, 24) rotate(-8)">
            <rect x="0" y="0" width="56" height="72" rx="9" fill="#6D28D9" />
            <rect x="7" y="7" width="42" height="58" rx="6" fill="none" stroke="#DDD6FE" strokeWidth="1.4" strokeDasharray="3 3" />
            <circle cx="28" cy="36" r="9" fill="#C4B5FD" fillOpacity="0.45" />
          </g>
          <g transform="translate(194, 22) rotate(8)">
            <rect x="0" y="0" width="56" height="72" rx="9" fill="#FFFFFF" stroke="#7C3AED" strokeWidth="2" />
            <circle cx="28" cy="30" r="11" fill="#8B5CF6" fillOpacity="0.2" />
            <circle cx="28" cy="27" r="5" fill="#7C3AED" />
            <path d="M16 48 Q28 38 40 48" fill="#7C3AED" fillOpacity="0.85" />
          </g>
          <circle cx="180" cy="64" r="12" fill="#FFFFFF" stroke="#7C3AED" strokeWidth="1.6" />
          <path d="M174 64 L186 64 M180 58 L180 70" stroke="#7C3AED" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (kind === 'scramble') {
    return (
      <div className={`${frameClass} bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5]`}>
        <svg viewBox="0 0 360 128" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <g transform="translate(76, 42) rotate(-5)">
            <rect x="0" y="0" width="44" height="44" rx="10" fill="#FFFFFF" stroke="#10B981" strokeWidth="1.8" />
            <text x="22" y="29" textAnchor="middle" fill="#065F46" fontSize="22" fontWeight="700">ক</text>
          </g>
          <g transform="translate(132, 30) rotate(4)">
            <rect x="0" y="0" width="44" height="44" rx="10" fill="#059669" />
            <text x="22" y="29" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="700">খ</text>
          </g>
          <g transform="translate(186, 46) rotate(-4)">
            <rect x="0" y="0" width="44" height="44" rx="10" fill="#FFFFFF" stroke="#10B981" strokeWidth="1.8" />
            <text x="22" y="29" textAnchor="middle" fill="#065F46" fontSize="22" fontWeight="700">ম</text>
          </g>
          <g transform="translate(240, 34) rotate(6)">
            <rect x="0" y="0" width="44" height="44" rx="10" fill="#0F223A" />
            <text x="22" y="29" textAnchor="middle" fill="#6EE7B7" fontSize="22" fontWeight="700">ন</text>
          </g>
        </svg>
      </div>
    );
  }

  if (kind === 'geo') {
    return (
      <div className={`${frameClass} bg-gradient-to-br from-[#F0F9FF] to-[#E0F2FE]`}>
        <svg viewBox="0 0 360 128" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <circle cx="180" cy="64" r="44" fill="#FFFFFF" stroke="#38BDF8" strokeWidth="1.6" />
          <ellipse cx="180" cy="64" rx="20" ry="44" fill="none" stroke="#0284C7" strokeWidth="1.3" strokeOpacity="0.6" />
          <line x1="136" y1="64" x2="224" y2="64" stroke="#0284C7" strokeWidth="1.3" strokeOpacity="0.6" />
          <line x1="142" y1="44" x2="218" y2="44" stroke="#0284C7" strokeWidth="1.1" strokeOpacity="0.45" />
          <line x1="142" y1="84" x2="218" y2="84" stroke="#0284C7" strokeWidth="1.1" strokeOpacity="0.45" />
          <path d="M98 78 Q180 8 262 54" fill="none" stroke="#0F223A" strokeWidth="1.6" strokeDasharray="4 4" strokeOpacity="0.5" />
          <circle cx="98" cy="78" r="6" fill="#0E7C86" />
          <circle cx="262" cy="54" r="6" fill="#E11D48" />
        </svg>
      </div>
    );
  }

  if (kind === 'trivia') {
    return (
      <div className={`${frameClass} bg-gradient-to-br from-[#ECFEFF] to-[#CFFAFE]`}>
        <svg viewBox="0 0 360 128" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect x="116" y="24" width="128" height="80" rx="14" fill="#FFFFFF" stroke="#06B6D4" strokeWidth="1.8" />
          <circle cx="150" cy="64" r="18" fill="#0891B2" fillOpacity="0.14" />
          <text x="150" y="72" textAnchor="middle" fill="#0E7490" fontSize="24" fontWeight="800">?</text>
          <rect x="178" y="46" width="48" height="6" rx="3" fill="#0E7490" fillOpacity="0.7" />
          <rect x="178" y="60" width="38" height="6" rx="3" fill="#94A3B8" fillOpacity="0.6" />
          <rect x="178" y="74" width="44" height="6" rx="3" fill="#06B6D4" fillOpacity="0.5" />
          <path d="M254 30 L258 40 L268 44 L258 48 L254 58 L250 48 L240 44 L250 40 Z" fill="#F59E0B" />
        </svg>
      </div>
    );
  }

  if (kind === 'salami') {
    return (
      <div className={`${frameClass} bg-gradient-to-br from-[#FFF1F2] to-[#FFE4E6]`}>
        <svg viewBox="0 0 360 128" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <g transform="translate(148, 22) rotate(-5)">
            <rect x="0" y="0" width="64" height="84" rx="10" fill="#E11D48" stroke="#9F1239" strokeWidth="1.5" />
            <path d="M0 24 Q32 46 64 24" fill="#BE123C" />
            <circle cx="32" cy="36" r="12" fill="#FBBF24" />
            <circle cx="32" cy="36" r="7.5" fill="none" stroke="#92400E" strokeWidth="1.4" />
            <line x1="20" y1="62" x2="44" y2="62" stroke="#FDA4AF" strokeWidth="2.5" strokeLinecap="round" />
          </g>
          <circle cx="96" cy="44" r="7" fill="#F59E0B" />
          <circle cx="264" cy="38" r="5" fill="#F43F5E" fillOpacity="0.7" />
          <circle cx="272" cy="84" r="8" fill="#FBBF24" fillOpacity="0.85" />
        </svg>
      </div>
    );
  }

  if (kind === 'quiz') {
    return (
      <div className={`${frameClass} bg-gradient-to-br from-[#F8FAFC] to-[#E2E8F0]`}>
        <svg viewBox="0 0 360 128" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <circle cx="180" cy="64" r="42" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <circle cx="180" cy="64" r="30" fill="none" stroke="#0E7C86" strokeWidth="2.4" strokeDasharray="130 62" strokeLinecap="round" />
          <text x="180" y="71" textAnchor="middle" fill="#0F223A" fontSize="19" fontWeight="700" fontFamily="monospace">
            15
          </text>
          <line x1="60" y1="64" x2="124" y2="64" stroke="#CBD5E1" strokeWidth="1.6" />
          <line x1="236" y1="64" x2="300" y2="64" stroke="#CBD5E1" strokeWidth="1.6" />
          <circle cx="60" cy="64" r="6" fill="#0E7C86" />
          <circle cx="300" cy="64" r="6" fill="#0F223A" />
        </svg>
      </div>
    );
  }

  // photo
  return (
    <div className={`${frameClass} bg-gradient-to-br from-[#FFF7ED] to-[#FFEDD5]`}>
      <svg viewBox="0 0 360 128" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g transform="translate(126, 22) rotate(-7)">
          <rect x="0" y="0" width="60" height="76" rx="6" fill="#FFFFFF" stroke="#FDBA74" strokeWidth="1.5" />
          <rect x="6" y="6" width="48" height="48" rx="3" fill="#FED7AA" />
        </g>
        <g transform="translate(168, 18) rotate(5)">
          <rect x="0" y="0" width="62" height="80" rx="6" fill="#FFFFFF" stroke="#EA580C" strokeWidth="1.6" />
          <rect x="6" y="6" width="50" height="50" rx="3" fill="#0F223A" />
          <circle cx="31" cy="25" r="9" fill="#FB923C" />
          <path d="M14 50 Q31 35 48 50" fill="#E2E8F0" />
        </g>
      </svg>
    </div>
  );
}

const bnDigits = (n: number | string) =>
  String(n).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)] || d);

function readBestScores(): Partial<Record<GameId, string>> {
  const out: Partial<Record<GameId, string>> = {};
  try {
    const quizBest = localStorage.getItem('family_game_quiz_best');
    if (quizBest) out.quiz = `সেরা ${bnDigits(quizBest)}`;
    const photoBest = localStorage.getItem('family_game_photo_best');
    if (photoBest) out.photo = `সেরা ${bnDigits(photoBest)}`;
    const puzzleBest = localStorage.getItem('family_game_puzzle_best_score');
    if (puzzleBest) out.puzzle = `সেরা ${bnDigits(puzzleBest)}`;
    const runnerBest = localStorage.getItem('family_game_runner_best_coins');
    if (runnerBest) out.runner = `মুদ্রা ${bnDigits(runnerBest)}`;
    const memoryBest = localStorage.getItem('family_game_memory_best_moves');
    if (memoryBest) out.memory = `কম চাল ${bnDigits(memoryBest)}`;
    const scrambleBest = localStorage.getItem('family_game_scramble_best');
    if (scrambleBest) out.scramble = `সেরা ${bnDigits(scrambleBest)}`;
    const geoBest = localStorage.getItem('family_game_geo_best');
    if (geoBest) out.geo = `সেরা ${bnDigits(geoBest)}`;
    const triviaBest = localStorage.getItem('family_game_trivia_best');
    if (triviaBest) out.trivia = `সেরা ${bnDigits(triviaBest)}`;
    const salamiBest = localStorage.getItem('family_game_salami_best');
    if (salamiBest) out.salami = `সেরা ${bnDigits(salamiBest)}`;
  } catch {
    // Ignore storage read failures
  }
  return out;
}

export default function FamilyGames() {
  const [searchParams, setSearchParams] = useSearchParams();
  const gameParam = searchParams.get('play') as GameId | null;
  const activeGame: ActiveGame = gameParam && VALID_GAMES.has(gameParam) ? gameParam : 'menu';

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

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#F8FAFC] text-[#0F223A] py-4 sm:py-8 px-2.5 sm:px-6 font-sans">
      <div className="max-w-5xl mx-auto w-full min-w-0">
        {activeGame === 'menu' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="w-full min-w-0"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-2 mb-5 sm:mb-7">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#0F223A] hover:text-[#0E7C86] py-2 pr-2 transition shrink-0 whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>হোমে ফিরুন</span>
              </Link>
              <span className="text-[11px] sm:text-xs text-slate-600 font-semibold bg-white border border-slate-200 px-2.5 py-1 rounded-full whitespace-nowrap shrink-0">
                ১০টি গেম
              </span>
            </div>

            {/* Minimal Editorial Header */}
            <header className="mb-5 sm:mb-8 border-b border-slate-200 pb-4 sm:pb-6">
              <h1 className="text-2xl sm:text-4xl font-serif font-bold text-[#0F223A] tracking-tight break-words">
                ফ্যামিলি গেমস
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1.5 sm:mt-2 max-w-xl leading-relaxed break-words">
                পরিবারের সম্পর্ক, স্মৃতি, কুইজ ও আড্ডার জন্য সাজানো ১০টি পরিচ্ছন্ন ও দ্রুতগতির গেম।
              </p>
            </header>

            {/* Unified 2-per-row Grid */}
            <section className="grid grid-cols-2 gap-2.5 sm:gap-5">
              {GAMES.map((game) => (
                <article
                  key={game.id}
                  onClick={() => setGame(game.id)}
                  className={`group cursor-pointer rounded-2xl overflow-hidden bg-white border border-slate-200/90 ${game.accent} transition-all flex flex-col min-w-0 shadow-[0_1px_3px_rgba(15,34,58,0.05)] hover:shadow-[0_6px_18px_rgba(15,34,58,0.08)]`}
                >
                  <div className="relative">
                    <MinimalArtwork kind={game.id} />
                    <span
                      className={`absolute top-2 left-2 text-[9px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full border backdrop-blur-xs whitespace-nowrap ${game.tagBg}`}
                    >
                      {game.tag}
                    </span>
                  </div>

                  <div className="p-2.5 sm:p-5 flex-1 flex flex-col justify-between gap-2.5 sm:gap-4 min-w-0">
                    <div className="min-w-0">
                      <div className="flex items-start justify-between gap-1.5 mb-1">
                        <h2 className="text-[13px] min-[380px]:text-sm sm:text-lg font-serif font-bold text-[#0F223A] group-hover:text-[#0E7C86] transition-colors leading-snug break-words min-w-0">
                          {game.title}
                        </h2>
                        <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 group-hover:text-[#0E7C86] shrink-0 mt-0.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                      <p className="text-[11px] sm:text-sm text-slate-600 leading-relaxed line-clamp-2 break-words">
                        {game.description}
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2 sm:pt-3 border-t border-slate-100 min-w-0">
                      <span className="text-[10px] sm:text-xs text-slate-500 leading-tight truncate min-w-0">
                        {bestScores[game.id] ? `${game.meta} · ${bestScores[game.id]}` : game.meta}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setGame(game.id);
                        }}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-[#0F223A] hover:bg-[#0E7C86] text-white text-[11px] sm:text-xs font-semibold px-3 sm:px-4 min-h-[34px] sm:min-h-[38px] rounded-xl transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <Play className="w-3 h-3 fill-current shrink-0" />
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
        {activeGame === 'ludo' && (
          <FamilyLudoGame members={members} onBackToHub={() => setGame('menu')} />
        )}
        {activeGame === 'puzzle' && (
          <FamilyTreePuzzleGame members={members} onBackToHub={() => setGame('menu')} />
        )}
        {activeGame === 'memory' && (
          <MemoryPairsGame members={members} onBackToHub={() => setGame('menu')} />
        )}
        {activeGame === 'scramble' && (
          <WordScrambleGame members={members} onBackToHub={() => setGame('menu')} />
        )}
        {activeGame === 'geo' && (
          <ProbashiMapGame members={members} onBackToHub={() => setGame('menu')} />
        )}
        {activeGame === 'trivia' && (
          <HeritageTriviaGame onBackToHub={() => setGame('menu')} />
        )}
        {activeGame === 'salami' && (
          <ReactionTapGame onBackToHub={() => setGame('menu')} />
        )}
        {activeGame === 'quiz' && (
          <RelationQuizGame members={members} onBackToHub={() => setGame('menu')} />
        )}
        {activeGame === 'photo' && (
          <PhotoGuessGame members={members} onBackToHub={() => setGame('menu')} />
        )}
      </div>
    </div>
  );
}
