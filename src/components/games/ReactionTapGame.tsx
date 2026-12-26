import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, RotateCcw, Sparkles, Volume2, VolumeX, Flame } from 'lucide-react';
import { gameAudio } from './gameAudio';

interface ReactionTapGameProps {
  onBackToHub: () => void;
}

type CellKind = 'salami' | 'star' | 'sweets' | 'trap' | null;

const ITEM_META: Record<Exclude<CellKind, null>, { emoji: string; label: string; pts: number; bg: string; border: string }> = {
  salami: { emoji: '🧧', label: '+৩০', pts: 30, bg: 'from-amber-100 to-rose-100', border: 'border-amber-400' },
  star: { emoji: '⭐', label: '+২০', pts: 20, bg: 'from-yellow-50 to-amber-100', border: 'border-yellow-400' },
  sweets: { emoji: '🍬', label: '+১৫', pts: 15, bg: 'from-teal-50 to-emerald-100', border: 'border-teal-400' },
  trap: { emoji: '🌵', label: '-২০', pts: -20, bg: 'from-rose-100 to-red-200', border: 'border-rose-500' },
};

const bnDigits = (n: number | string) =>
  String(n).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)] || d);

const GAME_SECONDS = 30;

export const ReactionTapGame: React.FC<ReactionTapGameProps> = ({ onBackToHub }) => {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'done'>('ready');
  const [cells, setCells] = useState<CellKind[]>(Array(9).fill(null));
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_SECONDS);
  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('family_game_salami_best') || '0', 10) || 0;
    } catch {
      return 0;
    }
  });
  const [isMuted, setIsMuted] = useState(() => gameAudio.getIsMuted());
  const [lastPop, setLastPop] = useState<{ idx: number; text: string; good: boolean } | null>(null);
  const spawnTimerRef = useRef<number | null>(null);

  const stopSpawner = () => {
    if (spawnTimerRef.current !== null) {
      window.clearInterval(spawnTimerRef.current);
      spawnTimerRef.current = null;
    }
  };

  const startGame = useCallback(() => {
    gameAudio.playSelect();
    setPhase('playing');
    setCells(Array(9).fill(null));
    setScore(0);
    setCombo(0);
    setTimeLeft(GAME_SECONDS);
    setLastPop(null);
  }, []);

  // Countdown timer
  useEffect(() => {
    if (phase !== 'playing') return;
    if (timeLeft <= 0) {
      stopSpawner();
      setPhase('done');
      gameAudio.playVictory();
      setBestScore((prev) => {
        if (score > prev) {
          try {
            localStorage.setItem('family_game_salami_best', String(score));
          } catch {}
          return score;
        }
        return prev;
      });
      return;
    }
    const t = window.setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [phase, timeLeft, score]);

  // Spawner loop (speeds up nicely as time winds down)
  useEffect(() => {
    if (phase !== 'playing') {
      stopSpawner();
      return;
    }
    const speedMs = timeLeft > 20 ? 780 : timeLeft > 10 ? 640 : 520;
    spawnTimerRef.current = window.setInterval(() => {
      setCells(() => {
        const next: CellKind[] = Array(9).fill(null);
        const count = Math.random() < 0.4 ? 2 : 1;
        const indices = new Set<number>();
        while (indices.size < count) indices.add(Math.floor(Math.random() * 9));
        indices.forEach((idx) => {
          const r = Math.random();
          if (r < 0.23) next[idx] = 'trap';
          else if (r < 0.48) next[idx] = 'salami';
          else if (r < 0.76) next[idx] = 'star';
          else next[idx] = 'sweets';
        });
        return next;
      });
    }, speedMs);

    return () => stopSpawner();
  }, [phase, Math.floor(timeLeft / 10)]);

  const handleTapCell = (idx: number) => {
    if (phase !== 'playing') return;
    const item = cells[idx];
    if (!item) return;

    const meta = ITEM_META[item];
    setCells((prev) => prev.map((c, i) => (i === idx ? null : c)));

    if (item === 'trap') {
      setCombo(0);
      setScore((s) => Math.max(0, s + meta.pts));
      setLastPop({ idx, text: meta.label, good: false });
      gameAudio.playWrong();
    } else {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      const mult = nextCombo >= 8 ? 3 : nextCombo >= 4 ? 2 : 1;
      const gained = meta.pts * mult;
      setScore((s) => s + gained);
      setLastPop({ idx, text: `+${gained}${mult > 1 ? ` (${mult}x)` : ''}`, good: true });
      gameAudio.playCorrect(Math.min(nextCombo, 5));
    }
    window.setTimeout(() => setLastPop((p) => (p?.idx === idx ? null : p)), 450);
  };

  return (
    <div className="w-full max-w-xl mx-auto min-w-0">
      <div className="rounded-3xl bg-white border border-slate-200 shadow-[0_12px_36px_rgba(15,34,58,0.1)] overflow-hidden">
        <div className="bg-gradient-to-r from-[#3B0A2A] via-[#6B1839] to-[#0F223A] text-white px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <button
              type="button"
              onClick={onBackToHub}
              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-200 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>মেনু</span>
            </button>
            <div className="flex items-center gap-2">
              {combo >= 4 && (
                <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-300">
                  <Flame className="w-3.5 h-3.5" /> {combo >= 8 ? '৩x' : '২x'}
                </span>
              )}
              <span className="text-xs font-bold bg-white/15 px-2.5 py-1 rounded-full tabular-nums">
                {bnDigits(score)} পয়েন্ট
              </span>
              <span
                className={`text-xs font-bold px-2.5 py-1 rounded-full tabular-nums ${
                  phase === 'playing' && timeLeft <= 7 ? 'bg-rose-500 text-white' : 'bg-white/15'
                }`}
              >
                {bnDigits(timeLeft)}s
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
          <h2 className="font-bn-display text-lg sm:text-xl font-bold">ঈদ সালামি ক্যাচ</h2>
          <p className="text-xs text-rose-100">
            সালামি 🧧, তারা ⭐ ও মিষ্টি 🍬 ধরুন — কাঁটা 🌵 এড়িয়ে চলুন!
          </p>
        </div>

        <div className="p-4 sm:p-6 bg-[#FAF6F8]">
          {phase === 'ready' && (
            <div className="py-8 text-center space-y-4">
              <div className="text-5xl select-none">🧧 ⭐ 🍬</div>
              <h3 className="font-bn-display text-2xl font-bold text-[#0F223A]">৩০ সেকেন্ডের সালামি চ্যালেঞ্জ!</h3>
              <p className="text-xs sm:text-sm text-slate-600 max-w-xs mx-auto">
                দ্রুত ট্যাপ করে কম্বো তৈরি করুন। সেরা স্কোর: <strong className="text-[#6B1839]">{bnDigits(bestScore)}</strong>
              </p>
              <button
                type="button"
                onClick={startGame}
                className="px-7 py-3 rounded-2xl bg-gradient-to-r from-[#6B1839] to-[#0F223A] text-[#FCECC8] text-sm font-bold shadow-lg cursor-pointer hover:opacity-95"
              >
                শুরু করুন
              </button>
            </div>
          )}

          {phase === 'playing' && (
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              {cells.map((item, idx) => {
                const meta = item ? ITEM_META[item] : null;
                const pop = lastPop?.idx === idx ? lastPop : null;
                return (
                  <motion.button
                    key={idx}
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    onClick={() => handleTapCell(idx)}
                    className={`relative aspect-square rounded-2xl border-2 flex flex-col items-center justify-center transition cursor-pointer select-none shadow-xs ${
                      meta
                        ? `bg-gradient-to-br ${meta.bg} ${meta.border} shadow-md`
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    {meta && (
                      <motion.span
                        initial={{ scale: 0.4, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.14 }}
                        className="text-4xl sm:text-5xl leading-none"
                      >
                        {meta.emoji}
                      </motion.span>
                    )}
                    {pop && (
                      <span
                        className={`absolute top-1.5 text-[11px] font-extrabold ${
                          pop.good ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {pop.text}
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          )}

          {phase === 'done' && (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl mx-auto bg-gradient-to-br from-[#6B1839] to-[#0F223A] text-[#F5D692] flex items-center justify-center shadow-lg">
                <Sparkles className="w-8 h-8" />
              </div>
              <h3 className="font-bn-display text-2xl font-bold text-[#0F223A]">সময় শেষ!</h3>
              <p className="text-sm text-slate-600">
                মোট স্কোর: <strong className="text-[#6B1839]">{bnDigits(score)}</strong> · সেরা: <strong>{bnDigits(bestScore)}</strong>
              </p>
              <div className="flex justify-center gap-2.5">
                <button
                  type="button"
                  onClick={startGame}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#6B1839] hover:bg-[#881D47] text-white text-xs sm:text-sm font-bold cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>আবার খেলুন</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToHub}
                  className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-[#0F223A] text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  মেনু
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
