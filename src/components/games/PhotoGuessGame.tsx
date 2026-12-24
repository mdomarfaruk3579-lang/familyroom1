import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  RotateCcw,
  AlertTriangle,
  ChevronRight,
  Eye,
  EyeOff,
  Flame,
  Volume2,
  VolumeX,
  Focus,
} from 'lucide-react';
import { Member } from '../../types';
import { gameAudio } from './gameAudio';

interface PhotoGuessGameProps {
  members: Member[];
  onBackToHub: () => void;
}

interface PhotoRound {
  target: Member;
  photoUrl: string | null;
  options: Member[];
}

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

export const PhotoGuessGame: React.FC<PhotoGuessGameProps> = ({ members, onBackToHub }) => {
  const [rounds, setRounds] = useState<PhotoRound[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [totalPoints, setTotalPoints] = useState(0);
  const [lastPop, setLastPop] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [blurChallenge, setBlurChallenge] = useState(true);
  const [blurStep, setBlurStep] = useState(2); // 2 = heavy, 1 = soft, 0 = sharp
  const [shutterFlash, setShutterFlash] = useState(false);
  const [wrongShake, setWrongShake] = useState(false);
  const [isMuted, setIsMuted] = useState(() => gameAudio.getIsMuted());
  const [isGameOver, setIsGameOver] = useState(false);
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);
  const [imgError, setImgError] = useState(false);

  const generateRounds = () => {
    if (!members || members.length === 0) return;
    const membersWithPhoto = members.filter((m) => m.photoUrl && m.photoUrl.trim().length > 0);
    let pool: Member[] = [...membersWithPhoto];
    if (pool.length < 5) {
      const remaining = members.filter((m) => !membersWithPhoto.some((p) => p.id === m.id));
      pool = [...pool, ...remaining];
    }

    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const chosenTargets = shuffled.slice(0, Math.min(5, shuffled.length));

    const newRounds: PhotoRound[] = chosenTargets.map((target) => {
      const otherMembers = members.filter((m) => m.id !== target.id);
      const distractors = [...otherMembers].sort(() => Math.random() - 0.5).slice(0, 3);
      return {
        target,
        photoUrl: target.photoUrl && target.photoUrl.trim().length > 0 ? target.photoUrl : null,
        options: [target, ...distractors].sort(() => Math.random() - 0.5),
      };
    });

    setRounds(newRounds);
    setCurrentIndex(0);
    setSelectedOptionId(null);
    setIsAnswered(false);
    setImgError(false);
    setScore(0);
    setTotalPoints(0);
    setLastPop(null);
    setStreak(0);
    setBestStreak(0);
    setBlurStep(2);
    setWrongShake(false);
    setIsGameOver(false);
  };

  useEffect(() => {
    generateRounds();
  }, [members]);

  useEffect(() => {
    setImgError(false);
  }, [currentIndex]);

  useEffect(() => {
    if (!isGameOver || rounds.length === 0) return;
    try {
      const prevRaw = localStorage.getItem('family_game_photo_best');
      const prevScore = prevRaw ? parseInt(prevRaw.split('/')[0], 10) : -1;
      if (Number.isNaN(prevScore) || score >= prevScore) {
        localStorage.setItem('family_game_photo_best', `${score}/${rounds.length}`);
      }
    } catch {
      // Ignore storage errors
    }
  }, [isGameOver, score, rounds.length]);

  const currentRound = rounds[currentIndex];

  const handleSelectOption = (option: Member) => {
    if (isAnswered || !currentRound) return;
    setSelectedOptionId(option.id);
    setIsAnswered(true);
    setBlurStep(0);

    if (option.id === currentRound.target.id) {
      const nextStreak = streak + 1;
      const focusBonus = blurChallenge ? blurStep * 10 : 0;
      const pts = 20 + focusBonus + (nextStreak - 1) * 5;
      setScore((prev) => prev + 1);
      setTotalPoints((prev) => prev + pts);
      setLastPop(`+${pts}`);
      setTimeout(() => setLastPop(null), 950);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      gameAudio.playCorrect(nextStreak);
    } else {
      setStreak(0);
      setWrongShake(true);
      setTimeout(() => setWrongShake(false), 450);
      gameAudio.playWrong();
    }
  };

  const handleNextRound = () => {
    if (currentIndex + 1 < rounds.length) {
      gameAudio.playShutter();
      setShutterFlash(true);
      setTimeout(() => setShutterFlash(false), 180);
      setCurrentIndex((prev) => prev + 1);
      setSelectedOptionId(null);
      setIsAnswered(false);
      setBlurStep(2);
    } else {
      setIsGameOver(true);
      gameAudio.playVictory();
    }
  };

  // Keyboard shortcuts: 1-4 to pick, Enter/Space for next
  useEffect(() => {
    if (isGameOver || !currentRound || showQuitConfirm) return;
    const onKey = (e: KeyboardEvent) => {
      if (!isAnswered) {
        const idx = ['1', '2', '3', '4'].indexOf(e.key);
        if (idx >= 0 && currentRound.options[idx]) {
          handleSelectOption(currentRound.options[idx]);
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNextRound();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isGameOver, isAnswered, currentRound, showQuitConfirm]);

  if (rounds.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-slate-200 border-t-[#0E7C86] mb-3" />
        <p className="text-sm text-slate-600">ছবি প্রস্তুত হচ্ছে...</p>
      </div>
    );
  }

  // RESULTS VIEW
  if (isGameOver) {
    const isPerfect = score === rounds.length;
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg mx-auto py-4 min-w-0"
      >
        <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-8 text-center shadow-[0_1px_2px_rgba(15,34,58,0.04)]">
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#0F223A] break-words">
            {isPerfect ? 'নিখুঁত স্মৃতিশক্তি!' : score >= 3 ? 'চমৎকার হয়েছে!' : 'ভালো চেষ্টা!'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1.5 mb-6 break-words">
            {isPerfect
              ? 'প্রতিটি ছবিই আপনি সঠিকভাবে চিনেছেন।'
              : 'আবার খেলে পরিবারের প্রতিটি ছবি আরও ভালোভাবে চিনে নিন।'}
          </p>

          <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-6">
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 min-w-0">
              <div className="text-xl sm:text-2xl font-mono font-bold tabular-nums text-[#0F223A]">
                {score}/{rounds.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 break-words">সঠিক</div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 min-w-0">
              <div className="text-xl sm:text-2xl font-mono font-bold tabular-nums text-[#0E7C86]">
                {Math.round((score / rounds.length) * 100)}%
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 break-words">স্কোর হার</div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 min-w-0">
              <div className="text-xl sm:text-2xl font-mono font-bold tabular-nums text-amber-700">
                {bestStreak}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 break-words">সেরা স্ট্রিক</div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
            <button
              type="button"
              onClick={generateRounds}
              className="inline-flex items-center justify-center gap-2 bg-[#0F223A] hover:bg-[#0E7C86] text-white px-5 min-h-[44px] rounded-xl font-semibold text-sm transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>আবার খেলুন</span>
            </button>
            <button
              type="button"
              onClick={onBackToHub}
              className="inline-flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-[#0F223A] px-5 min-h-[44px] rounded-xl font-semibold text-sm transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>গেম মেনু</span>
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  const hasValidPhoto = Boolean(currentRound.photoUrl) && !imgError;

  // ACTIVE STAGE
  return (
    <div className="w-full max-w-2xl mx-auto min-w-0">
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-7 shadow-[0_1px_2px_rgba(15,34,58,0.04)] min-w-0">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <button
            type="button"
            onClick={() =>
              currentIndex > 0 || isAnswered ? setShowQuitConfirm(true) : onBackToHub()
            }
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-[#0F223A] py-2 pr-2 transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>প্রস্থান</span>
          </button>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            <button
              type="button"
              onClick={() => setIsMuted(gameAudio.toggleMute())}
              className="w-9 h-9 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
              aria-label={isMuted ? 'শব্দ চালু করুন' : 'শব্দ বন্ধ করুন'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setBlurChallenge((b) => !b);
                gameAudio.playSelect();
              }}
              className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 min-h-[36px] rounded-lg border transition cursor-pointer whitespace-nowrap ${
                blurChallenge
                  ? 'bg-[#0F223A] text-white border-[#0F223A]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              {blurChallenge ? <EyeOff className="w-3.5 h-3.5 shrink-0" /> : <Eye className="w-3.5 h-3.5 shrink-0" />}
              <span>{blurChallenge ? 'ফোকাস মোড' : 'স্পষ্ট ছবি'}</span>
            </button>

            {streak > 1 && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 whitespace-nowrap">
                <Flame className="w-3.5 h-3.5 shrink-0" />
                {streak}x
              </span>
            )}

            <div className="relative">
              <span className="text-xs font-mono font-semibold tabular-nums text-[#0F223A] whitespace-nowrap">
                {totalPoints} পয়েন্ট
              </span>
              <AnimatePresence>
                {lastPop && (
                  <motion.span
                    initial={{ opacity: 1, y: 0, scale: 0.9 }}
                    animate={{ opacity: 0, y: -22, scale: 1.15 }}
                    exit={{ opacity: 0 }}
                    className="pointer-events-none absolute -top-4 right-0 font-mono text-xs font-bold text-emerald-600"
                  >
                    {lastPop}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Progress */}
        <div className="flex items-center gap-1.5 mb-5">
          {rounds.map((_, idx) => (
            <div
              key={idx}
              className={`h-1 flex-1 rounded-full transition-colors ${
                idx < currentIndex ? 'bg-[#0E7C86]' : idx === currentIndex ? 'bg-[#0F223A]' : 'bg-slate-200'
              }`}
            />
          ))}
        </div>

        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0, x: wrongShake ? [0, -7, 7, -5, 5, 0] : 0 }}
          transition={{ duration: wrongShake ? 0.35 : 0.2 }}
          className="min-w-0"
        >
          {/* Dark Gallery Spotlight Stage */}
          <div className="relative rounded-2xl p-4 sm:p-6 mb-5 bg-gradient-to-b from-[#0F223A] via-[#132944] to-[#0B192B] overflow-hidden">
            {shutterFlash && (
              <div className="absolute inset-0 bg-white/85 z-20 pointer-events-none transition-opacity" />
            )}
            <div className="text-center mb-4">
              <p className="text-xs text-white/70 mb-1">
                ফ্রেম {currentIndex + 1} / {rounds.length}
              </p>
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-white break-words">
                ছবিটি দেখে বলুন — ইনি কে?
              </h2>
            </div>

            {/* Tactile Polaroid Portrait Frame */}
            <div className="mx-auto w-48 sm:w-56 max-w-full">
              <div className="bg-[#FFFDF8] p-2.5 pb-4 rounded-xl shadow-[0_16px_32px_rgba(0,0,0,0.45)] rotate-[-0.8deg]">
                <div className="w-full aspect-square rounded-lg overflow-hidden bg-slate-200 flex items-center justify-center">
                  {hasValidPhoto ? (
                    <img
                      src={currentRound.photoUrl!}
                      alt="পরিবারের সদস্য"
                      onError={() => setImgError(true)}
                      className={`w-full h-full object-cover transition-all duration-300 ${
                        !blurChallenge || isAnswered || blurStep === 0
                          ? 'blur-0 scale-100'
                          : blurStep === 2
                          ? 'blur-lg scale-125'
                          : 'blur-sm scale-110'
                      }`}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-[#0F223A]/10 text-[#0F223A] p-4 text-center">
                      <span className="font-serif text-4xl font-bold mb-1">
                        {currentRound.target.name.slice(0, 1)}
                      </span>
                      <span className="text-[11px] text-slate-500 break-words">
                        {currentRound.target.role || 'সদস্য'}
                      </span>
                    </div>
                  )}
                </div>
                <p className="mt-2.5 text-center text-xs font-medium text-[#0F223A] break-words leading-snug">
                  {isAnswered
                    ? currentRound.target.name
                    : blurChallenge && blurStep > 0
                    ? `বোনাস +${blurStep * 10} (ঝাপসা অবস্থায়)`
                    : 'পরিবারের ছবি'}
                </p>
              </div>
            </div>

            {/* Focus Sharpen Step Button */}
            {blurChallenge && !isAnswered && blurStep > 0 && hasValidPhoto && (
              <div className="mt-4 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setBlurStep((s) => Math.max(0, s - 1));
                    gameAudio.playShutter();
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 min-h-[36px] rounded-lg bg-white/15 hover:bg-white/25 text-white border border-white/25 cursor-pointer transition whitespace-nowrap"
                >
                  <Focus className="w-3.5 h-3.5 shrink-0" />
                  <span>{blurStep === 2 ? 'একটু স্পষ্ট করুন' : 'পুরোপুরি স্পষ্ট করুন'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Options — full wrap on mobile */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
            {currentRound.options.map((option, idx) => {
              const isCorrect = option.id === currentRound.target.id;
              const isSelected = option.id === selectedOptionId;

              let plateStyle =
                'bg-slate-50 hover:bg-white border-slate-200 hover:border-[#0E7C86] text-[#0F223A]';
              let keyStyle = 'bg-white border-slate-200 text-slate-600';

              if (isAnswered) {
                if (isCorrect) {
                  plateStyle = 'bg-emerald-50 border-emerald-600 text-emerald-900 font-semibold';
                  keyStyle = 'bg-emerald-600 border-emerald-600 text-white';
                } else if (isSelected && !isCorrect) {
                  plateStyle = 'bg-rose-50 border-rose-500 text-rose-900 font-semibold';
                  keyStyle = 'bg-rose-600 border-rose-600 text-white';
                } else {
                  plateStyle = 'bg-slate-50 border-slate-100 text-slate-400';
                  keyStyle = 'bg-slate-100 border-slate-200 text-slate-400';
                }
              }

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleSelectOption(option)}
                  disabled={isAnswered}
                  className={`w-full min-h-[52px] p-3 rounded-xl border text-left text-sm font-medium transition-colors flex items-center justify-between gap-2.5 cursor-pointer disabled:cursor-default min-w-0 ${plateStyle}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span
                      className={`w-7 h-7 rounded-lg border flex items-center justify-center text-xs font-mono font-semibold shrink-0 ${keyStyle}`}
                    >
                      {OPTION_KEYS[idx]}
                    </span>
                    <span className="break-words leading-snug min-w-0 flex-1">{option.name}</span>
                  </div>
                  {isAnswered && isCorrect && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                  )}
                  {isAnswered && isSelected && !isCorrect && (
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          <AnimatePresence>
            {isAnswered && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4 mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-xs sm:text-sm font-semibold mb-1 break-words ${
                      selectedOptionId === currentRound.target.id
                        ? 'text-emerald-700'
                        : 'text-rose-700'
                    }`}
                  >
                    {selectedOptionId === currentRound.target.id
                      ? 'সঠিক উত্তর!'
                      : `সঠিক উত্তর: ${currentRound.target.name}`}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed break-words">
                    {currentRound.target.role || 'পরিবারের সদস্য'}
                    {currentRound.target.fatherName ? ` · পিতা: ${currentRound.target.fatherName}` : ''}
                    {currentRound.target.currentlyLiveIn
                      ? ` · ${currentRound.target.currentlyLiveIn}`
                      : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleNextRound}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-[#0F223A] hover:bg-[#0E7C86] text-white px-5 min-h-[42px] rounded-xl font-semibold text-xs sm:text-sm transition cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <span>{currentIndex + 1 < rounds.length ? 'পরবর্তী ছবি' : 'ফলাফল'}</span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      {showQuitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F223A]/55">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 max-w-sm w-full text-center shadow-xl">
            <AlertTriangle className="w-8 h-8 text-amber-600 mx-auto mb-2" />
            <h3 className="text-lg font-serif font-bold text-[#0F223A] mb-1 break-words">
              খেলা থেকে বের হতে চান?
            </h3>
            <p className="text-xs text-slate-600 mb-5 break-words">
              এখন বের হলে বর্তমান স্কোর মুছে যাবে।
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowQuitConfirm(false)}
                className="flex-1 min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 hover:bg-slate-200 text-[#0F223A] cursor-pointer"
              >
                থাকুন
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowQuitConfirm(false);
                  onBackToHub();
                }}
                className="flex-1 min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                বের হব
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
