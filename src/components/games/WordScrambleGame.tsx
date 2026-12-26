import React, { useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, RotateCcw, Lightbulb, Sparkles, Volume2, VolumeX, Delete, Check } from 'lucide-react';
import { Member } from '../../types';
import { gameAudio } from './gameAudio';

interface WordScrambleGameProps {
  members: Member[];
  onBackToHub: () => void;
}

interface ScrambleEntry {
  word: string;
  category: string;
  hint: string;
}

const STATIC_WORDS: ScrambleEntry[] = [
  { word: 'ভালোবাসা', category: 'পরিবার', hint: 'পরিবারকে বেঁধে রাখে যে অনুভূতি' },
  { word: 'বংশলতিকা', category: 'ঐতিহ্য', hint: 'পূর্বপুরুষ ও প্রজন্মের তালিকা' },
  { word: 'আনন্দ', category: 'উৎসব', hint: 'সবাই মিলে একসাথে থাকলে যা বাড়ে' },
  { word: 'আশীর্বাদ', category: 'সম্পর্ক', hint: 'বড়দের কাছ থেকে পাওয়া শুভকামনা' },
  { word: 'পহেলা বৈশাখ', category: 'উৎসব', hint: 'বাংলা নববর্ষের প্রথম দিন' },
  { word: 'দাদাবাড়ি', category: 'ঐতিহ্য', hint: 'শিকড় ও ছোটবেলার স্মৃতির ঠিকানা' },
  { word: 'সহযোগিতা', category: 'মূল্যবোধ', hint: 'একে অপরের পাশে দাঁড়ানো' },
  { word: 'ঈদ মোবারক', category: 'উৎসব', hint: 'খুশির দিনে সবার প্রিয় শুভেচ্ছা' },
  { word: 'মমতা', category: 'সম্পর্ক', hint: 'মায়ের হৃদয়ের চিরন্তন টান' },
  { word: 'সম্প্রীতি', category: 'পরিবার', hint: 'মিলেমিশে সুন্দরভাবে বসবাস' },
  { word: 'পুত্রবধূ', category: 'সম্পর্ক', hint: 'ছেলের স্ত্রীকে কী বলা হয়' },
  { word: 'নাতনি', category: 'সম্পর্ক', hint: 'সন্তানের কন্যা সন্তান' },
];

const bnDigits = (n: number | string) =>
  String(n).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)] || d);

// Grapheme-safe Bengali cluster splitter so কার-চিহ্ন and যুক্তাক্ষর never break apart!
function splitBengaliClusters(word: string): string[] {
  const clean = word.trim();
  const IntlAny = Intl as unknown as {
    Segmenter?: new (locale: string, opts: { granularity: 'grapheme' }) => {
      segment: (input: string) => Iterable<{ segment: string }>;
    };
  };
  if (typeof IntlAny.Segmenter === 'function') {
    const seg = new IntlAny.Segmenter('bn', { granularity: 'grapheme' });
    return Array.from(seg.segment(clean), (s) => s.segment).filter((ch) => ch.trim() !== '');
  }
  return Array.from(clean).filter((ch) => ch.trim() !== '');
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const WordScrambleGame: React.FC<WordScrambleGameProps> = ({ members, onBackToHub }) => {
  const [seed, setSeed] = useState(0);
  const [roundIdx, setRoundIdx] = useState(0);
  const [pickedIndices, setPickedIndices] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const [status, setStatus] = useState<'playing' | 'correct' | 'wrong'>('playing');
  const [showHint, setShowHint] = useState(false);
  const [isMuted, setIsMuted] = useState(() => gameAudio.getIsMuted());

  const deck = useMemo<ScrambleEntry[]>(() => {
    const memberEntries: ScrambleEntry[] = shuffle<Member>(
      members
        .filter((m) => m.name && !m.name.includes(' ') && m.name.trim().length >= 3 && m.name.trim().length <= 12)
        .slice(0, 6)
    ).map((m) => ({
      word: m.name.trim(),
      category: 'সদস্যের নাম',
      hint: m.role ? `পরিচয়: ${m.role}` : 'আমাদের পরিবারের একজন সদস্য',
    }));

    return shuffle<ScrambleEntry>([...STATIC_WORDS, ...memberEntries]).slice(0, 7);
  }, [members, seed]);

  const current = deck[roundIdx];
  const targetClusters = useMemo(() => (current ? splitBengaliClusters(current.word) : []), [current]);
  const scrambled = useMemo(() => {
    if (!current) return [];
    const base = targetClusters.map((ch, id) => ({ ch, id }));
    let mixed: { ch: string; id: number }[] = shuffle<{ ch: string; id: number }>(base);
    if (mixed.length > 1 && mixed.map((x) => x.ch).join('') === targetClusters.join('')) {
      mixed = [...mixed.slice(1), mixed[0]];
    }
    return mixed;
  }, [current, targetClusters]);

  const assembled = pickedIndices.map((idx) => scrambled[idx]?.ch || '').join('');
  const expected = targetClusters.join('');
  const finished = roundIdx >= deck.length;

  const resetRound = useCallback(() => {
    setPickedIndices([]);
    setStatus('playing');
    setShowHint(false);
  }, []);

  const handleRestart = () => {
    gameAudio.playSelect();
    setSeed((s) => s + 1);
    setRoundIdx(0);
    setScore(0);
    setSolvedCount(0);
    resetRound();
  };

  const handlePickTile = (tileIdx: number) => {
    if (status !== 'playing' || pickedIndices.includes(tileIdx)) return;
    gameAudio.playSelect();
    const next = [...pickedIndices, tileIdx];
    setPickedIndices(next);

    if (next.length === scrambled.length) {
      const wordTry = next.map((i) => scrambled[i]?.ch || '').join('');
      if (wordTry === expected) {
        setStatus('correct');
        const pts = showHint ? 60 : 100;
        setScore((s) => {
          const total = s + pts;
          try {
            const best = parseInt(localStorage.getItem('family_game_scramble_best') || '0', 10) || 0;
            if (total > best) localStorage.setItem('family_game_scramble_best', String(total));
          } catch {}
          return total;
        });
        setSolvedCount((c) => c + 1);
        gameAudio.playCorrect(solvedCount + 1);
      } else {
        setStatus('wrong');
        gameAudio.playWrong();
        window.setTimeout(() => {
          setPickedIndices([]);
          setStatus('playing');
        }, 700);
      }
    }
  };

  const nextRound = () => {
    if (roundIdx + 1 >= deck.length) {
      gameAudio.playVictory();
    }
    setRoundIdx((i) => i + 1);
    resetRound();
  };

  return (
    <div className="w-full max-w-2xl mx-auto min-w-0">
      <div className="rounded-3xl bg-white border border-slate-200 shadow-[0_12px_36px_rgba(15,34,58,0.08)] overflow-hidden">
        <div className="bg-gradient-to-r from-[#1E1B4B] via-[#312E81] to-[#0F223A] text-white px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <button
              type="button"
              onClick={onBackToHub}
              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-200 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>মেনু</span>
            </button>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold bg-white/15 px-2.5 py-1 rounded-full tabular-nums">
                {bnDigits(score)} পয়েন্ট
              </span>
              <button
                type="button"
                onClick={() => setIsMuted(gameAudio.toggleMute())}
                className="w-8 h-8 rounded-full bg-white/12 hover:bg-white/22 flex items-center justify-center cursor-pointer"
                aria-label="শব্দ টগল"
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
          <h2 className="font-bn-display text-lg sm:text-xl font-bold">নাম ও শব্দ জট</h2>
          <p className="text-xs text-indigo-200">
            এলোমেলো বাংলা অক্ষর সাজিয়ে সঠিক শব্দটি তৈরি করুন!
          </p>
        </div>

        <div className="p-5 sm:p-7">
          {finished ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-2xl mx-auto bg-gradient-to-br from-indigo-600 to-amber-500 text-white flex items-center justify-center shadow-lg">
                <Sparkles className="w-8 h-8" />
              </div>
              <h3 className="font-bn-display text-2xl font-bold text-[#0F223A]">শব্দজট শেষ!</h3>
              <p className="text-sm text-slate-600">
                {bnDigits(deck.length)}টির মধ্যে <strong>{bnDigits(solvedCount)}</strong>টি সমাধান · মোট <strong>{bnDigits(score)}</strong> পয়েন্ট
              </p>
              <div className="flex justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1E1B4B] hover:bg-[#312E81] text-white text-xs sm:text-sm font-bold cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>আবার খেলুন</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToHub}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-[#0F223A] text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  মেনু
                </button>
              </div>
            </div>
          ) : current ? (
            <div className="space-y-5 text-center">
              <div className="flex items-center justify-between text-xs">
                <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-800 font-bold border border-indigo-200">
                  {current.category}
                </span>
                <span className="text-slate-500 font-semibold tabular-nums">
                  {bnDigits(roundIdx + 1)} / {bnDigits(deck.length)}
                </span>
              </div>

              {/* Assembled Word Slot */}
              <div
                className={`min-h-[68px] rounded-2xl border-2 border-dashed flex items-center justify-center px-4 py-3 text-2xl sm:text-3xl font-bn-display font-bold transition ${
                  status === 'correct'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                    : status === 'wrong'
                    ? 'bg-rose-50 border-rose-500 text-rose-900'
                    : 'bg-slate-50 border-indigo-300 text-[#0F223A]'
                }`}
              >
                {assembled || <span className="text-sm font-sans font-medium text-slate-400">নিচের অক্ষরগুলোতে ট্যাপ করুন</span>}
              </div>

              {showHint && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs text-amber-900 font-tiro">
                  💡 হিন্ট: {current.hint}
                </div>
              )}

              {/* Scrambled Grapheme Tiles */}
              <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
                {scrambled.map((tile, idx) => {
                  const used = pickedIndices.includes(idx);
                  return (
                    <motion.button
                      key={`${tile.id}-${roundIdx}`}
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      disabled={used || status !== 'playing'}
                      onClick={() => handlePickTile(idx)}
                      className={`min-w-[48px] h-12 sm:h-14 px-3.5 rounded-2xl text-lg sm:text-xl font-bold font-bn-display border-2 transition cursor-pointer ${
                        used
                          ? 'bg-slate-100 border-slate-200 text-slate-300 cursor-default'
                          : 'bg-white border-indigo-200 hover:border-indigo-500 hover:bg-indigo-50 text-[#1E1B4B] shadow-sm'
                      }`}
                    >
                      {tile.ch}
                    </motion.button>
                  );
                })}
              </div>

              {/* Action Controls */}
              {status === 'correct' ? (
                <button
                  type="button"
                  onClick={nextRound}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer shadow-sm"
                >
                  <Check className="w-4 h-4" />
                  <span>{roundIdx + 1 >= deck.length ? 'ফলাফল দেখুন' : 'পরবর্তী শব্দ'}</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setPickedIndices((p) => p.slice(0, -1))}
                    disabled={pickedIndices.length === 0}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F223A] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    <Delete className="w-3.5 h-3.5" />
                    <span>মুছুন</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playSelect();
                      setShowHint(true);
                    }}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-semibold cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                    <span>হিন্ট</span>
                  </button>
                  <button
                    type="button"
                    onClick={nextRound}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-600 hover:text-[#0F223A] text-xs font-semibold cursor-pointer"
                  >
                    এড়িয়ে যান →
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
