import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, RotateCcw, Sparkles, Volume2, VolumeX, Timer } from 'lucide-react';
import { Member } from '../../types';
import { gameAudio } from './gameAudio';

interface MemoryPairsGameProps {
  members: Member[];
  onBackToHub: () => void;
}

interface CardItem {
  uid: string;
  memberId: string;
  name: string;
  photoUrl?: string;
  role?: string;
  matched: boolean;
}

const bnDigits = (n: number | string) =>
  String(n).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)] || d);

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const MemoryPairsGame: React.FC<MemoryPairsGameProps> = ({ members, onBackToHub }) => {
  const [pairCount, setPairCount] = useState<6 | 8>(6);
  const [cards, setCards] = useState<CardItem[]>([]);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [matches, setMatches] = useState(0);
  const [streak, setStreak] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [locked, setLocked] = useState(false);
  const [won, setWon] = useState(false);
  const [isMuted, setIsMuted] = useState(() => gameAudio.getIsMuted());

  const initBoard = useCallback((pairs: 6 | 8) => {
    setPairCount(pairs);
    const pool: Member[] = shuffle<Member>(members.filter((m) => Boolean(m.name?.trim()))).slice(0, pairs);
    const deck: CardItem[] = shuffle<CardItem>(
      pool.flatMap((m) => [
        { uid: `${m.id}-a`, memberId: m.id, name: m.name, photoUrl: m.photoUrl, role: m.role, matched: false },
        { uid: `${m.id}-b`, memberId: m.id, name: m.name, photoUrl: m.photoUrl, role: m.role, matched: false },
      ])
    );
    setCards(deck);
    setFlipped([]);
    setMoves(0);
    setMatches(0);
    setStreak(0);
    setElapsed(0);
    setLocked(false);
    setWon(false);
  }, [members]);

  useEffect(() => {
    initBoard(pairCount);
  }, []);

  useEffect(() => {
    if (won || cards.length === 0) return;
    const t = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(t);
  }, [won, cards.length]);

  const handleFlip = (index: number) => {
    if (locked || won) return;
    const card = cards[index];
    if (!card || card.matched || flipped.includes(index)) return;

    gameAudio.playSelect();
    const nextFlipped = [...flipped, index];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      setLocked(true);
      setMoves((m) => m + 1);
      const [firstIdx, secondIdx] = nextFlipped;
      const first = cards[firstIdx];
      const second = cards[secondIdx];

      if (first.memberId === second.memberId) {
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        gameAudio.playCorrect(nextStreak);
        window.setTimeout(() => {
          setCards((prev) =>
            prev.map((c, idx) => (idx === firstIdx || idx === secondIdx ? { ...c, matched: true } : c))
          );
          setFlipped([]);
          setLocked(false);
          setMatches((prev) => {
            const nextM = prev + 1;
            if (nextM >= pairCount) {
              setWon(true);
              gameAudio.playVictory();
              try {
                const prevBest = parseInt(localStorage.getItem('family_game_memory_best_moves') || '999', 10);
                if (moves + 1 < prevBest) {
                  localStorage.setItem('family_game_memory_best_moves', String(moves + 1));
                }
              } catch {}
            }
            return nextM;
          });
        }, 420);
      } else {
        setStreak(0);
        gameAudio.playWrong();
        window.setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 720);
      }
    }
  };

  const gridCols = pairCount === 6 ? 'grid-cols-3 sm:grid-cols-4' : 'grid-cols-4';

  return (
    <div className="w-full max-w-2xl mx-auto min-w-0">
      <div className="rounded-3xl bg-white border border-slate-200 shadow-[0_12px_36px_rgba(15,34,58,0.08)] overflow-hidden">
        <div className="bg-gradient-to-r from-[#0B2239] via-[#0E5D68] to-[#114B5F] text-white px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <button
              type="button"
              onClick={onBackToHub}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#F5DEAA] hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>মেনু</span>
            </button>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold bg-white/15 px-2.5 py-1 rounded-full tabular-nums">
                <Timer className="w-3.5 h-3.5 text-[#5EEAD4]" />
                {bnDigits(elapsed)}s
              </span>
              <span className="text-xs font-semibold bg-white/15 px-2.5 py-1 rounded-full tabular-nums">
                {bnDigits(moves)} চাল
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

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bn-display text-lg sm:text-xl font-bold">স্মৃতির কার্ড (জোড়া মিলান)</h2>
              <p className="text-xs text-[#CFE7EC]">
                মিলিয়েছেন {bnDigits(matches)}/{bnDigits(pairCount)} জোড়া {streak > 1 ? `· ${bnDigits(streak)}x কম্বো!` : ''}
              </p>
            </div>

            <div className="inline-flex bg-black/25 p-1 rounded-xl gap-1">
              {([6, 8] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => initBoard(n)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    pairCount === n ? 'bg-[#E8C99B] text-[#09182D]' : 'text-white/80 hover:text-white'
                  }`}
                >
                  {bnDigits(n)} জোড়া
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-3.5 sm:p-5 bg-[#F4F8FA]">
          {won ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              className="py-8 text-center space-y-4"
            >
              <div className="w-16 h-16 rounded-2xl mx-auto bg-gradient-to-br from-[#0E7C86] to-[#0F223A] text-[#F5D692] flex items-center justify-center shadow-lg">
                <Sparkles className="w-8 h-8" />
              </div>
              <h3 className="font-bn-display text-2xl font-bold text-[#0F223A]">অসাধারণ স্মৃতিশক্তি!</h3>
              <p className="text-sm text-slate-600">
                মাত্র <strong>{bnDigits(moves)}</strong> চালে ও <strong>{bnDigits(elapsed)}</strong> সেকেন্ডে সব জোড়া মিলিয়েছেন।
              </p>
              <div className="flex justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => initBoard(pairCount)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0F223A] hover:bg-[#0E7C86] text-[#FCECC8] text-xs sm:text-sm font-bold cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>নতুন কার্ড</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToHub}
                  className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-[#0F223A] text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  মেনু
                </button>
              </div>
            </motion.div>
          ) : (
            <div className={`grid ${gridCols} gap-2 sm:gap-3`}>
              {cards.map((card, idx) => {
                const isOpen = card.matched || flipped.includes(idx);
                return (
                  <motion.button
                    key={card.uid}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => handleFlip(idx)}
                    className={`aspect-[3/4] rounded-2xl border-2 p-2 flex flex-col items-center justify-center text-center transition-all cursor-pointer overflow-hidden ${
                      card.matched
                        ? 'bg-emerald-50 border-emerald-500 shadow-sm'
                        : isOpen
                        ? 'bg-white border-[#0E7C86] shadow-md'
                        : 'bg-gradient-to-br from-[#0F223A] to-[#0E5D68] border-[#E8C99B]/55 hover:border-[#F5D692]'
                    }`}
                  >
                    {isOpen ? (
                      <>
                        <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-full overflow-hidden bg-[#0F223A] text-[#F5D692] flex items-center justify-center mb-1.5 shrink-0 border border-[#E8C99B]/40">
                          {card.photoUrl ? (
                            <img src={card.photoUrl} alt={card.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="font-bn-display text-lg font-bold">
                              {card.name.trim().slice(0, 1)}
                            </span>
                          )}
                        </div>
                        <span className="text-[10.5px] sm:text-xs font-bold text-[#0F223A] leading-tight line-clamp-2 break-words">
                          {card.name}
                        </span>
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center text-[#F5D692]/90">
                        <span className="text-xl sm:text-2xl leading-none">✦</span>
                        <span className="text-[9px] tracking-widest uppercase mt-1 opacity-70">Family</span>
                      </div>
                    )}
                  </motion.button>
                );
              })}
            </div>
          )}

          {!won && (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={() => initBoard(pairCount)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-[#0F223A] text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>পুনরায় সাজান</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
