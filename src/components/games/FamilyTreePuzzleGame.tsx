import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, RotateCcw, Heart, Flame, Sparkles, BookOpen,
  Check, X, ChevronRight, Volume2, VolumeX, Compass, Link2, Layers
} from 'lucide-react';
import { Member } from '../../types';
import { getCountryDisplay, isProbashi } from '../../data/countries';
import { gameAudio } from './gameAudio';

interface FamilyTreePuzzleGameProps {
  members: Member[];
  onBackToHub: () => void;
}

interface StoryChapter {
  id: string;
  title: string;
  subtitle: string;
  accent: string;
}

const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'letter',
    title: 'দাদার হারানো চিঠির সূত্র',
    subtitle: 'পুরোনো তোরঙ্গে পাওয়া একটি চিঠির নামগুলো মুছে গেছে — সূত্র দেখে সদস্যদের চিহ্নিত করুন।',
    accent: '#0E7C86',
  },
  {
    id: 'eid',
    title: 'ঈদের রাতের আসন-বিন্যাস',
    subtitle: 'সব প্রজন্ম একসাথে বসবে — সঠিক সম্পর্কের সেতু মিলিয়ে টেবিলের ক্রম ঠিক করুন।',
    accent: '#B45309',
  },
  {
    id: 'album',
    title: 'প্রবাস থেকে আসা অ্যালবাম',
    subtitle: 'সাদা-কালো ও রঙিন ছবির পেছনে লেখা অসম্পূর্ণ সূত্র থেকে পরিবারের ইতিহাস জোড়া দিন।',
    accent: '#1D4ED8',
  },
  {
    id: 'register',
    title: 'সিন্দুকের ৪টি গোপন তালা',
    subtitle: 'প্রতিটি তালা খুলবে সঠিক বংশ-পরিচয় ও প্রজন্মের ক্রম মিলিয়ে দিলে!',
    accent: '#7C3AED',
  },
  {
    id: 'rooftop',
    title: 'ছাদের আড্ডার গল্প-সূত্র',
    subtitle: 'নতুন প্রজন্ম জানতে চায় কে কার কী — সঠিক সূত্র মিলিয়ে গল্প সম্পূর্ণ করুন।',
    accent: '#BE123C',
  },
];

const GENERATION_RANK: Record<string, number> = {
  head: 1,
  grandpa: 1,
  grandma: 1,
  son: 2,
  daughter: 2,
  spouse: 2,
  grandchild: 3,
  'great-grandchild': 4,
  'great-great-grandchild': 5,
};

const GENERATION_LABEL: Record<number, string> = {
  1: '১ম প্রজন্ম (দাদা-দাদি)',
  2: '২য় প্রজন্ম (ছেলে-মেয়ে ও সঙ্গী)',
  3: '৩য় প্রজন্ম (নাতি-নাতনি)',
  4: '৪র্থ প্রজন্ম (পুতি)',
  5: '৫ম প্রজন্ম',
};

const shuffle = <T,>(arr: T[]): T[] => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const bnDigits = (n: number | string) =>
  String(n).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)] || d);

type ClueRound = {
  kind: 'clue';
  prompt: string;
  clues: string[];
  answer: Member;
  options: Member[];
};

type BridgeRound = {
  kind: 'bridge';
  prompt: string;
  leftLabel: string;
  leftSub: string;
  rightLabel: string;
  rightSub: string;
  relationNote: string;
  answer: Member;
  options: Member[];
};

type TimelineRound = {
  kind: 'timeline';
  prompt: string;
  members: Member[]; // Shuffled 4 members with distinct generation order
  expectedOrder: string[]; // IDs sorted oldest -> youngest
};

type PuzzleRound = ClueRound | BridgeRound | TimelineRound;

const TOTAL_ROUNDS = 5;

function getFirstLetter(name: string): string {
  const trimmed = name.trim();
  return trimmed.slice(0, 1) || '?';
}

function getGenRank(m: Member): number {
  return GENERATION_RANK[m.type] || 3;
}

function buildDynamicMission(members: Member[]): { chapter: StoryChapter; rounds: PuzzleRound[] } {
  const chapter = STORY_CHAPTERS[Math.floor(Math.random() * STORY_CHAPTERS.length)];
  const byId = new Map(members.map((m) => [m.id, m]));
  const usedIds = new Set<string>();
  const rounds: PuzzleRound[] = [];

  const findSpouse = (m: Member): Member | undefined =>
    members.find((o) => o.id !== m.id && (o.spouseId === m.id || (m.spouseId && o.id === m.spouseId)));

  const findChildren = (m: Member): Member[] => {
    const sp = findSpouse(m);
    return members.filter((o) => o.parentId === m.id || (sp && o.parentId === sp.id));
  };

  // Helper to create a Clue Deduction round
  const createClueRound = (): ClueRound | null => {
    const candidates = shuffle(members.filter((m) => !usedIds.has(m.id) && m.name.trim().length > 1));
    const target = candidates[0] || shuffle(members)[0];
    if (!target) return null;
    usedIds.add(target.id);

    const clues: string[] = [];
    const parent = target.parentId ? byId.get(target.parentId) : undefined;
    const spouse = findSpouse(target);
    const children = findChildren(target);
    const country = getCountryDisplay(target.currentlyLiveIn);
    const genLabel = GENERATION_LABEL[getGenRank(target)] || 'পরিবারের সদস্য';

    clues.push(`প্রজন্ম: ${genLabel}`);
    if (parent) clues.push(`পিতা/মাতা: ${parent.name}`);
    if (spouse) clues.push(`স্বামী/স্ত্রী: ${spouse.name}`);
    if (!parent && children.length > 0) clues.push(`সন্তানদের একজন: ${children[0].name}`);
    if (target.role) clues.push(`পরিচয়: ${target.role}`);
    if (isProbashi(target.currentlyLiveIn)) {
      clues.push(`বর্তমান অবস্থান: ${country.flag} ${country.name}`);
    } else {
      clues.push(`নামের প্রথম অক্ষর: “${getFirstLetter(target.name)}”`);
    }

    const distractors = shuffle(members.filter((m) => m.id !== target.id)).slice(0, 3);
    if (distractors.length < 3) return null;

    return {
      kind: 'clue',
      prompt: 'নিচের সূত্রগুলো পড়ে চিহ্নিত করুন — ইনি কে?',
      clues: shuffle(clues).slice(0, 3),
      answer: target,
      options: shuffle([target, ...distractors]),
    };
  };

  // Helper to create a Lineage Bridge round (A -> [ ? ] -> B)
  const createBridgeRound = (): BridgeRound | null => {
    // Try parent -> middle -> child chains first
    const chains: { left: Member; mid: Member; right: Member; note: string }[] = [];
    for (const m of members) {
      if (usedIds.has(m.id)) continue;
      const parent = m.parentId ? byId.get(m.parentId) : undefined;
      const kids = findChildren(m);
      if (parent && kids.length > 0) {
        chains.push({
          left: parent,
          mid: m,
          right: kids[Math.floor(Math.random() * kids.length)],
          note: `${parent.name}-এর সন্তান এবং ${kids[0].name}-এর অভিভাবক`,
        });
      }
    }

    if (chains.length > 0) {
      const picked = chains[Math.floor(Math.random() * chains.length)];
      usedIds.add(picked.mid.id);
      const distractors = shuffle(
        members.filter((m) => m.id !== picked.mid.id && m.id !== picked.left.id && m.id !== picked.right.id)
      ).slice(0, 3);
      return {
        kind: 'bridge',
        prompt: 'ভাঙা বংশ-সেতুর মাঝের সদস্য কে?',
        leftLabel: picked.left.name,
        leftSub: picked.left.role || 'অভিভাবক',
        rightLabel: picked.right.name,
        rightSub: picked.right.role || 'সন্তান',
        relationNote: picked.note,
        answer: picked.mid,
        options: shuffle([picked.mid, ...distractors]),
      };
    }

    // Fallback: spouse bridge
    for (const m of shuffle(members)) {
      const sp = findSpouse(m);
      const kids = findChildren(m);
      if (sp && kids.length > 0 && !usedIds.has(sp.id)) {
        usedIds.add(sp.id);
        const distractors = shuffle(members.filter((o) => o.id !== sp.id && o.id !== m.id)).slice(0, 3);
        return {
          kind: 'bridge',
          prompt: 'এই পরিবারকে যুক্ত করেছেন কে?',
          leftLabel: m.name,
          leftSub: 'জীবনসঙ্গী',
          rightLabel: kids[0].name,
          rightSub: 'সন্তান',
          relationNote: `${m.name}-এর জীবনসঙ্গী`,
          answer: sp,
          options: shuffle([sp, ...distractors]),
        };
      }
    }
    return null;
  };

  // Helper to create a Timeline Generation Sort round
  const createTimelineRound = (): TimelineRound | null => {
    const gen1 = shuffle(members.filter((m) => getGenRank(m) === 1));
    const gen2 = shuffle(members.filter((m) => getGenRank(m) === 2 && m.type !== 'spouse'));
    const gen3 = shuffle(members.filter((m) => getGenRank(m) === 3));
    const gen4 = shuffle(members.filter((m) => getGenRank(m) >= 4));

    const picked: Member[] = [];
    if (gen1[0]) picked.push(gen1[0]);
    if (gen2[0]) picked.push(gen2[0]);
    if (gen3[0]) picked.push(gen3[0]);
    if (gen4[0]) picked.push(gen4[0]);

    if (picked.length < 3) return null;
    const sorted = [...picked].sort((a, b) => getGenRank(a) - getGenRank(b));
    return {
      kind: 'timeline',
      prompt: 'বড় থেকে ছোট প্রজন্মের ক্রমে (১ম → শেষ) ট্যাপ করে সাজান',
      members: shuffle(picked),
      expectedOrder: sorted.map((m) => m.id),
    };
  };

  // Compose a varied 5-round mission every single time!
  const blueprint: ('clue' | 'bridge' | 'timeline')[] = shuffle([
    'clue',
    'bridge',
    'timeline',
    'clue',
    Math.random() < 0.5 ? 'bridge' : 'clue',
  ]);

  for (const type of blueprint) {
    if (rounds.length >= TOTAL_ROUNDS) break;
    let r: PuzzleRound | null = null;
    if (type === 'clue') r = createClueRound();
    else if (type === 'bridge') r = createBridgeRound();
    else r = createTimelineRound();
    if (!r) r = createClueRound();
    if (r) rounds.push(r);
  }

  return { chapter, rounds };
}

export const FamilyTreePuzzleGame: React.FC<FamilyTreePuzzleGameProps> = ({ members, onBackToHub }) => {
  const [missionVersion, setMissionVersion] = useState(0);
  const [roundIdx, setRoundIdx] = useState(0);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [roundStatus, setRoundStatus] = useState<'playing' | 'correct' | 'wrong'>('playing');
  const [timelineSelection, setTimelineSelection] = useState<string[]>([]);
  const [isMuted, setIsMuted] = useState(() => gameAudio.getIsMuted());
  const [finished, setFinished] = useState<'win' | 'lose' | null>(null);
  const [chaptersCleared, setChaptersCleared] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('family_game_puzzle_chapters') || '0', 10) || 0;
    } catch {
      return 0;
    }
  });

  const mission = useMemo(() => buildDynamicMission(members), [members, missionVersion]);
  const currentRound = mission.rounds[roundIdx];

  const startNewChapter = useCallback(() => {
    gameAudio.playSelect();
    setMissionVersion((v) => v + 1);
    setRoundIdx(0);
    setLives(3);
    setScore(0);
    setStreak(0);
    setSelectedOptionId(null);
    setRoundStatus('playing');
    setTimelineSelection([]);
    setFinished(null);
  }, []);

  useEffect(() => {
    if (!finished) return;
    try {
      const prevBest = parseInt(localStorage.getItem('family_game_puzzle_best_score') || '0', 10) || 0;
      if (score > prevBest) {
        localStorage.setItem('family_game_puzzle_best_score', String(score));
      }
      if (finished === 'win') {
        const nextCount = chaptersCleared + 1;
        setChaptersCleared(nextCount);
        localStorage.setItem('family_game_puzzle_chapters', String(nextCount));
      }
    } catch {}
  }, [finished]);

  const advanceRound = useCallback(() => {
    if (roundIdx + 1 >= mission.rounds.length) {
      gameAudio.playVictory();
      setFinished('win');
      return;
    }
    setRoundIdx((i) => i + 1);
    setSelectedOptionId(null);
    setRoundStatus('playing');
    setTimelineSelection([]);
  }, [roundIdx, mission.rounds.length]);

  const handleOptionPick = (member: Member) => {
    if (!currentRound || currentRound.kind === 'timeline' || roundStatus !== 'playing') return;
    setSelectedOptionId(member.id);

    if (member.id === currentRound.answer.id) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setScore((s) => s + 100 + Math.min(nextStreak - 1, 4) * 25);
      setRoundStatus('correct');
      gameAudio.playCorrect(nextStreak);
    } else {
      const nextLives = lives - 1;
      setLives(nextLives);
      setStreak(0);
      setRoundStatus('wrong');
      gameAudio.playWrong();
      if (nextLives <= 0) {
        window.setTimeout(() => setFinished('lose'), 900);
      }
    }
  };

  const handleTimelineTap = (member: Member) => {
    if (!currentRound || currentRound.kind !== 'timeline' || roundStatus !== 'playing') return;
    if (timelineSelection.includes(member.id)) {
      gameAudio.playSelect();
      setTimelineSelection((prev) => prev.filter((id) => id !== member.id));
      return;
    }
    const nextSel = [...timelineSelection, member.id];
    gameAudio.playSelect();
    setTimelineSelection(nextSel);

    if (nextSel.length === currentRound.expectedOrder.length) {
      // Check rank ordering (ties allowed if same generation rank)
      const isCorrect = nextSel.every((id, idx) => {
        if (idx === 0) return true;
        const prevM = currentRound.members.find((m) => m.id === nextSel[idx - 1]);
        const curM = currentRound.members.find((m) => m.id === id);
        return (prevM ? getGenRank(prevM) : 0) <= (curM ? getGenRank(curM) : 99);
      });

      if (isCorrect) {
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        setScore((s) => s + 140 + Math.min(nextStreak - 1, 4) * 25);
        setRoundStatus('correct');
        gameAudio.playCorrect(nextStreak);
      } else {
        const nextLives = lives - 1;
        setLives(nextLives);
        setStreak(0);
        setRoundStatus('wrong');
        gameAudio.playWrong();
        if (nextLives <= 0) {
          window.setTimeout(() => setFinished('lose'), 1000);
        }
      }
    }
  };

  const progressPct = mission.rounds.length > 0 ? Math.round(((roundIdx + (roundStatus === 'correct' ? 1 : 0)) / mission.rounds.length) * 100) : 0;

  return (
    <div className="w-full max-w-2xl mx-auto min-w-0">
      <div className="rounded-3xl bg-[#FBF7EE] border-2 border-[#D4C3A3] overflow-hidden shadow-[0_14px_40px_rgba(15,34,58,0.12)]">
        {/* Top Story Header */}
        <div
          className="px-4 sm:px-6 pt-4 pb-5 text-white relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, #09182D 0%, #123347 55%, ${mission.chapter.accent} 100%)`,
          }}
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <button
              type="button"
              onClick={onBackToHub}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#F5DEAA] hover:text-white transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>মেনু</span>
            </button>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-0.5" aria-label={`জীবন ${lives}`}>
                {[0, 1, 2].map((i) => (
                  <Heart
                    key={i}
                    className={`w-4 h-4 transition ${
                      i < lives ? 'fill-rose-400 text-rose-400' : 'text-white/25'
                    }`}
                  />
                ))}
              </div>
              <span className="px-2 py-0.5 rounded-full bg-white/15 text-[11px] font-bold tabular-nums">
                {bnDigits(score)} পয়েন্ট
              </span>
              <button
                type="button"
                onClick={() => setIsMuted(gameAudio.toggleMute())}
                className="w-7 h-7 rounded-full bg-white/12 hover:bg-white/22 flex items-center justify-center cursor-pointer"
                aria-label={isMuted ? 'শব্দ চালু' : 'শব্দ বন্ধ'}
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#E8C99B]/20 border border-[#E8C99B]/40 flex items-center justify-center shrink-0 mt-0.5">
              <BookOpen className="w-4 h-4 text-[#F5D692]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#F5D692]">
                  অধ্যায় #{bnDigits(chaptersCleared + 1)}
                </span>
                {streak > 1 && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-200">
                    <Flame className="w-3 h-3" /> {bnDigits(streak)}x স্ট্রিক
                  </span>
                )}
              </div>
              <h2 className="font-bn-display text-lg sm:text-xl font-bold text-white leading-snug">
                {mission.chapter.title}
              </h2>
              <p className="font-tiro text-xs text-[#DCEBF0] leading-relaxed mt-0.5">
                {mission.chapter.subtitle}
              </p>
            </div>
          </div>

          {/* Round progress strip */}
          <div className="mt-4 flex items-center justify-between text-[11px] text-[#E8C99B] mb-1">
            <span>ধাপ {bnDigits(roundIdx + 1)} / {bnDigits(mission.rounds.length)}</span>
            <span>{bnDigits(progressPct)}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-[#5EEAD4] to-[#F5D692]"
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.35 }}
            />
          </div>
        </div>

        {/* Game Body */}
        <div className="p-4 sm:p-6">
          <AnimatePresence mode="wait">
            {finished ? (
              <motion.div
                key="finished"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-6 space-y-4"
              >
                <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center bg-gradient-to-br from-[#0F223A] to-[#0E7C86] text-[#F5D692] shadow-lg">
                  <Sparkles className="w-8 h-8" />
                </div>
                <h3 className="font-bn-display text-2xl font-bold text-[#0F223A]">
                  {finished === 'win' ? 'স্মৃতির সিন্দুক খুলে গেছে!' : 'অধ্যায়টি অসম্পূর্ণ রয়ে গেল'}
                </h3>
                <p className="font-tiro text-sm text-slate-600 max-w-sm mx-auto">
                  {finished === 'win'
                    ? `আপনি "${mission.chapter.title}"-এর সব সূত্র নির্ভুলভাবে সমাধান করে ${bnDigits(score)} পয়েন্ট জিতেছেন।`
                    : `চিন্তা নেই! প্রতিটি নতুন অধ্যায়ে থাকবে সম্পূর্ণ নতুন গল্প, নতুন সদস্য ও নতুন সূত্র।`}
                </p>
                <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={startNewChapter}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0F223A] hover:bg-[#0E7C86] text-[#FCECC8] text-xs sm:text-sm font-bold transition cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>নতুন অধ্যায় খেলুন</span>
                  </button>
                  <button
                    type="button"
                    onClick={onBackToHub}
                    className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-[#0F223A] text-xs sm:text-sm font-semibold hover:bg-slate-50 cursor-pointer"
                  >
                    গেম মেনু
                  </button>
                </div>
              </motion.div>
            ) : currentRound ? (
              <motion.div
                key={`round-${missionVersion}-${roundIdx}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.24 }}
                className="space-y-4"
              >
                {/* Round Type Tag */}
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0F223A] text-[#F5D692] text-[11px] font-bold">
                    {currentRound.kind === 'clue' && <Compass className="w-3.5 h-3.5" />}
                    {currentRound.kind === 'bridge' && <Link2 className="w-3.5 h-3.5" />}
                    {currentRound.kind === 'timeline' && <Layers className="w-3.5 h-3.5" />}
                    <span>
                      {currentRound.kind === 'clue'
                        ? 'সূত্র বিশ্লেষণ'
                        : currentRound.kind === 'bridge'
                        ? 'সম্পর্কের সেতু'
                        : 'প্রজন্মের ক্রম'}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={startNewChapter}
                    className="text-[11px] font-semibold text-[#0E7C86] hover:underline cursor-pointer"
                  >
                    নতুন গল্প
                  </button>
                </div>

                <h3 className="font-bn-display text-lg sm:text-xl font-bold text-[#0F223A] leading-snug">
                  {currentRound.prompt}
                </h3>

                {/* MODE A: Clue Deduction */}
                {currentRound.kind === 'clue' && (
                  <>
                    <div className="space-y-2">
                      {currentRound.clues.map((clue, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-[#DFD2BA] shadow-xs"
                        >
                          <span className="w-5 h-5 rounded-full bg-[#0E7C86] text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {bnDigits(i + 1)}
                          </span>
                          <span className="font-tiro text-xs sm:text-sm text-[#1E3348] leading-snug break-words">
                            {clue}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      {currentRound.options.map((opt) => {
                        const isPicked = selectedOptionId === opt.id;
                        const isRight = opt.id === currentRound.answer.id;
                        let style = 'bg-white border-slate-200 hover:border-[#0E7C86]';
                        if (roundStatus !== 'playing') {
                          if (isRight) style = 'bg-emerald-50 border-emerald-600 text-emerald-900';
                          else if (isPicked) style = 'bg-rose-50 border-rose-500 text-rose-900';
                          else style = 'bg-white/60 border-slate-200 opacity-65';
                        }
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={roundStatus !== 'playing'}
                            onClick={() => handleOptionPick(opt)}
                            className={`p-3 rounded-2xl border-2 text-left transition cursor-pointer flex items-center gap-2.5 min-w-0 ${style}`}
                          >
                            <div className="w-9 h-9 rounded-full overflow-hidden bg-[#0F223A] text-[#F5D692] flex items-center justify-center shrink-0 text-xs font-bold">
                              {opt.photoUrl ? (
                                <img src={opt.photoUrl} alt={opt.name} className="w-full h-full object-cover" />
                              ) : (
                                getFirstLetter(opt.name)
                              )}
                            </div>
                            <span className="text-xs sm:text-sm font-bold text-[#0F223A] leading-snug break-words min-w-0">
                              {opt.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                {/* MODE B: Lineage Bridge */}
                {currentRound.kind === 'bridge' && (
                  <>
                    <div className="rounded-2xl bg-white border border-[#DFD2BA] p-4 flex items-center justify-between gap-2 text-center">
                      <div className="flex-1 min-w-0 p-2 rounded-xl bg-[#EEF6F7] border border-[#0E7C86]/25">
                        <div className="text-xs font-bold text-[#0F223A] leading-snug break-words">
                          {currentRound.leftLabel}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                          {currentRound.leftSub}
                        </div>
                      </div>

                      <span className="text-[#C88A5B] font-bold text-sm shrink-0">→</span>

                      <div
                        className={`flex-1 min-w-0 p-2 rounded-xl border-2 border-dashed ${
                          roundStatus === 'correct'
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                            : 'bg-amber-50 border-amber-400 text-amber-800'
                        }`}
                      >
                        <div className="text-xs font-bold leading-snug break-words">
                          {roundStatus === 'correct' ? currentRound.answer.name : '？'}
                        </div>
                        <div className="text-[10px] opacity-75 mt-0.5">
                          {roundStatus === 'correct' ? 'সঠিক সেতু' : 'খোঁজা হচ্ছে'}
                        </div>
                      </div>

                      <span className="text-[#C88A5B] font-bold text-sm shrink-0">→</span>

                      <div className="flex-1 min-w-0 p-2 rounded-xl bg-[#EEF6F7] border border-[#0E7C86]/25">
                        <div className="text-xs font-bold text-[#0F223A] leading-snug break-words">
                          {currentRound.rightLabel}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                          {currentRound.rightSub}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-center text-[#6B5335] font-tiro">
                      সূত্র: {currentRound.relationNote}
                    </p>

                    <div className="grid grid-cols-2 gap-2.5">
                      {currentRound.options.map((opt) => {
                        const isPicked = selectedOptionId === opt.id;
                        const isRight = opt.id === currentRound.answer.id;
                        let style = 'bg-white border-slate-200 hover:border-[#0E7C86]';
                        if (roundStatus !== 'playing') {
                          if (isRight) style = 'bg-emerald-50 border-emerald-600';
                          else if (isPicked) style = 'bg-rose-50 border-rose-500';
                          else style = 'bg-white/60 border-slate-200 opacity-65';
                        }
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={roundStatus !== 'playing'}
                            onClick={() => handleOptionPick(opt)}
                            className={`p-3 rounded-2xl border-2 text-left transition cursor-pointer flex items-center gap-2.5 min-w-0 ${style}`}
                          >
                            <div className="w-9 h-9 rounded-full overflow-hidden bg-[#0F223A] text-[#F5D692] flex items-center justify-center shrink-0 text-xs font-bold">
                              {opt.photoUrl ? (
                                <img src={opt.photoUrl} alt={opt.name} className="w-full h-full object-cover" />
                              ) : (
                                getFirstLetter(opt.name)
                              )}
                            </div>
                            <span className="text-xs sm:text-sm font-bold text-[#0F223A] leading-snug break-words min-w-0">
                              {opt.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                {/* MODE C: Generation Timeline Sort */}
                {currentRound.kind === 'timeline' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      {currentRound.members.map((m) => {
                        const orderIdx = timelineSelection.indexOf(m.id);
                        const selected = orderIdx >= 0;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            disabled={roundStatus !== 'playing'}
                            onClick={() => handleTimelineTap(m)}
                            className={`relative p-3 rounded-2xl border-2 text-left transition cursor-pointer flex items-center gap-2.5 min-w-0 ${
                              selected
                                ? 'bg-[#0E7C86]/10 border-[#0E7C86]'
                                : 'bg-white border-slate-200 hover:border-[#0E7C86]/60'
                            }`}
                          >
                            {selected && (
                              <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#0F223A] text-[#F5D692] text-xs font-bold flex items-center justify-center shadow">
                                {bnDigits(orderIdx + 1)}
                              </span>
                            )}
                            <div className="w-9 h-9 rounded-full overflow-hidden bg-[#0F223A] text-[#F5D692] flex items-center justify-center shrink-0 text-xs font-bold">
                              {m.photoUrl ? (
                                <img src={m.photoUrl} alt={m.name} className="w-full h-full object-cover" />
                              ) : (
                                getFirstLetter(m.name)
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-bold text-[#0F223A] leading-snug break-words">
                                {m.name}
                              </div>
                              <div className="text-[10px] text-slate-500">
                                {roundStatus !== 'playing'
                                  ? GENERATION_LABEL[getGenRank(m)]
                                  : selected
                                  ? `${bnDigits(orderIdx + 1)} নম্বর নির্বাচিত`
                                  : 'ট্যাপ করুন'}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Feedback Strip + Next Button */}
                {roundStatus !== 'playing' && lives > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 border ${
                      roundStatus === 'correct'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-rose-50 border-rose-300 text-rose-900'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
                      {roundStatus === 'correct' ? (
                        <Check className="w-4 h-4 text-emerald-700 shrink-0" />
                      ) : (
                        <X className="w-4 h-4 text-rose-700 shrink-0" />
                      )}
                      <span>
                        {roundStatus === 'correct'
                          ? 'দারুণ! সঠিক উত্তর দিয়েছেন!'
                          : currentRound.kind === 'timeline'
                          ? 'ক্রমটি সঠিক হয়নি — প্রজন্ম দেখে নিন!'
                          : `সঠিক উত্তর: ${currentRound.answer.name}`}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={advanceRound}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#0F223A] hover:bg-[#0E7C86] text-white text-xs font-bold cursor-pointer"
                    >
                      <span>{roundIdx + 1 >= mission.rounds.length ? 'ফলাফল' : 'পরবর্তী সূত্র'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </motion.div>
                )}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
