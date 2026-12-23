import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, CheckCircle2, XCircle, RotateCcw, AlertTriangle, ChevronRight, Camera, Eye, EyeOff, Flame } from 'lucide-react';
import { Member } from '../../types';

interface PhotoGuessGameProps {
  members: Member[];
  onBackToHub: () => void;
}

interface PhotoRound {
  target: Member;
  photoUrl: string;
  options: Member[];
}

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

export const PhotoGuessGame: React.FC<PhotoGuessGameProps> = ({ members, onBackToHub }) => {
  const [rounds, setRounds] = useState<PhotoRound[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [blurChallenge, setBlurChallenge] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);

  const getPhotoForMember = (m: Member): string => {
    if (m.photoUrl && m.photoUrl.trim().length > 0) return m.photoUrl;
    const seed = encodeURIComponent(m.name || m.role || 'family');
    const style = m.gender === 'female' ? 'lorelei' : 'micah';
    return `https://api.dicebear.com/9.x/${style}/svg?seed=${seed}&backgroundColor=F2ECE1`;
  };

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
        photoUrl: getPhotoForMember(target),
        options: [target, ...distractors].sort(() => Math.random() - 0.5),
      };
    });

    setRounds(newRounds);
    setCurrentIndex(0);
    setSelectedOptionId(null);
    setIsAnswered(false);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setIsGameOver(false);
  };

  useEffect(() => {
    generateRounds();
  }, [members]);

  const currentRound = rounds[currentIndex];

  const handleSelectOption = (option: Member) => {
    if (isAnswered || !currentRound) return;
    setSelectedOptionId(option.id);
    setIsAnswered(true);

    if (option.id === currentRound.target.id) {
      setScore((prev) => prev + 1);
      setStreak((prev) => {
        const next = prev + 1;
        setBestStreak((b) => Math.max(b, next));
        return next;
      });
    } else {
      setStreak(0);
    }
  };

  const handleNextRound = () => {
    if (currentIndex + 1 < rounds.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOptionId(null);
      setIsAnswered(false);
    } else {
      setIsGameOver(true);
    }
  };

  // Keyboard shortcuts: 1-4 to pick, Enter for next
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
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#D6BD98]/30 border-t-[#2A1E19] mb-4" />
        <p className="text-sm text-[#5C4A42]">গ্যালারির ছবি প্রস্তুত হচ্ছে...</p>
      </div>
    );
  }

  // GALLERY DARKROOM RESULTS
  if (isGameOver) {
    const isPerfect = score === rounds.length;
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-lg mx-auto rounded-[2rem] bg-[radial-gradient(circle_at_top,#3C2A22_0%,#1C1613_68%,#100C0A_100%)] border border-[#E6C99C]/40 p-7 sm:p-10 text-center shadow-[0_28px_80px_rgba(16,12,10,0.52)] text-white"
      >
        <p className="text-[11px] uppercase tracking-[0.26em] text-[#E6C99C] mb-2">
          Album Review
        </p>
        <h2 className="text-3xl font-serif font-bold text-[#F8EBD4] mb-2">
          {isPerfect ? 'নিখুঁত স্মৃতিশক্তি!' : score >= 3 ? 'চমৎকার চেনা!' : 'ভালো চেষ্টা!'}
        </h2>
        <p className="text-xs sm:text-sm text-stone-300 mb-7">
          {isPerfect
            ? 'অ্যালবামের প্রতিটি মুখই আপনার একদম চেনা!'
            : 'আবার খেলে পরিবারের প্রতিটি ছবি আরও ভালোভাবে চিনে নিন।'}
        </p>

        <div className="grid grid-cols-3 gap-3 mb-7">
          <div className="rounded-2xl bg-white/[0.07] border border-white/10 p-3.5">
            <div className="text-2xl sm:text-3xl font-mono font-bold text-[#F8EBD4]">
              {score}/{rounds.length}
            </div>
            <div className="text-[10px] text-stone-400 mt-0.5">সঠিক ছবি</div>
          </div>
          <div className="rounded-2xl bg-white/[0.07] border border-white/10 p-3.5">
            <div className="text-2xl sm:text-3xl font-mono font-bold text-amber-300">
              {Math.round((score / rounds.length) * 100)}%
            </div>
            <div className="text-[10px] text-stone-400 mt-0.5">স্কোর হার</div>
          </div>
          <div className="rounded-2xl bg-white/[0.07] border border-white/10 p-3.5">
            <div className="text-2xl sm:text-3xl font-mono font-bold text-emerald-300">
              {bestStreak}
            </div>
            <div className="text-[10px] text-stone-400 mt-0.5">সেরা স্ট্রিক</div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={generateRounds}
            className="inline-flex items-center justify-center gap-2 bg-[#E6C99C] hover:bg-[#F3DEC0] text-[#1C1613] px-6 py-3 rounded-full font-bold text-xs sm:text-sm shadow-lg transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> আবার খেলুন
          </button>
          <button
            onClick={onBackToHub}
            className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 px-6 py-3 rounded-full font-semibold text-xs sm:text-sm transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> মেনুতে ফিরুন
          </button>
        </div>
      </motion.div>
    );
  }

  // GALLERY DARKROOM ACTIVE STAGE
  return (
    <div className="w-full max-w-2xl mx-auto px-2 sm:px-4 py-3">
      <div className="rounded-[2rem] bg-[radial-gradient(circle_at_50%_20%,#3B2A22_0%,#1C1613_62%,#110D0B_100%)] border border-[#E6C99C]/35 shadow-[0_28px_80px_rgba(16,12,10,0.5)] p-5 sm:p-8 text-white">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-2 flex-wrap mb-5">
          <button
            onClick={() => (currentIndex > 0 || isAnswered ? setShowQuitConfirm(true) : onBackToHub())}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F3DEC0] bg-white/10 hover:bg-white/20 px-3.5 py-1.5 rounded-full border border-white/15 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> বের হন
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBlurChallenge((b) => !b)}
              className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-full border transition cursor-pointer ${
                blurChallenge
                  ? 'bg-[#E6C99C] text-[#1C1613] border-[#E6C99C]'
                  : 'bg-white/10 text-stone-200 border-white/15 hover:bg-white/20'
              }`}
            >
              {blurChallenge ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{blurChallenge ? 'ঝাপসা চালু' : 'স্পষ্ট ছবি'}</span>
            </button>

            {streak > 1 && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-200 bg-amber-500/20 border border-amber-300/40 px-2.5 py-1 rounded-full">
                <Flame className="w-3.5 h-3.5 text-amber-300" /> {streak}x
              </span>
            )}

            <span className="text-xs font-mono font-bold text-[#F3DEC0] bg-white/10 border border-white/15 px-3 py-1 rounded-full">
              {score} পয়েন্ট
            </span>
          </div>
        </div>

        {/* Film Strip Progress Dots */}
        <div className="flex items-center justify-center gap-2 mb-6">
          {rounds.map((_, idx) => (
            <div
              key={idx}
              className={`h-2 rounded-full transition-all duration-300 ${
                idx < currentIndex
                  ? 'w-7 bg-[#E6C99C]'
                  : idx === currentIndex
                  ? 'w-10 bg-white shadow-[0_0_10px_rgba(255,255,255,0.65)]'
                  : 'w-4 bg-white/20'
              }`}
            />
          ))}
        </div>

        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <div className="text-center mb-5">
            <div className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.24em] text-[#E6C99C] mb-1">
              <Camera className="w-3.5 h-3.5" />
              <span>ফ্রেম {currentIndex + 1} / {rounds.length}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#F8EBD4]">
              ছবিটি দেখে বলুন — ইনি কে?
            </h2>
          </div>

          {/* Spotlight Polaroid */}
          <div className="relative mx-auto w-52 sm:w-60 mb-7">
            <div className="absolute -inset-6 bg-[#E6C99C]/15 blur-2xl rounded-full pointer-events-none" />
            <div className="relative bg-[#FAF6EE] p-3 pb-7 rounded-sm shadow-[0_24px_60px_rgba(0,0,0,0.55)] -rotate-1 hover:rotate-0 transition-transform duration-300">
              <div className="w-full aspect-square overflow-hidden bg-stone-800 relative">
                <img
                  src={currentRound.photoUrl}
                  alt="Family Member"
                  className={`w-full h-full object-cover transition-all duration-500 ${
                    blurChallenge && !isAnswered ? 'blur-lg scale-110' : 'blur-0 scale-100'
                  }`}
                />
              </div>
              <p className="mt-2.5 text-center text-xs font-serif italic text-stone-600 truncate">
                {isAnswered ? currentRound.target.name : blurChallenge ? 'ফোকাস চ্যালেঞ্জ চালু' : 'পরিবারের স্মৃতি অ্যালবাম'}
              </p>
            </div>
          </div>

          {/* Darkroom Option Plates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            {currentRound.options.map((option, idx) => {
              const isCorrect = option.id === currentRound.target.id;
              const isSelected = option.id === selectedOptionId;

              let plateStyle = 'bg-white/[0.07] hover:bg-white/[0.14] border-white/15 hover:border-[#E6C99C]/70 text-white';
              if (isAnswered) {
                if (isCorrect) {
                  plateStyle = 'bg-emerald-600/90 border-emerald-300 text-white shadow-[0_0_22px_rgba(16,185,129,0.4)] font-bold';
                } else if (isSelected && !isCorrect) {
                  plateStyle = 'bg-rose-600/90 border-rose-300 text-white font-bold';
                } else {
                  plateStyle = 'bg-white/[0.03] border-white/8 text-white/35';
                }
              }

              return (
                <motion.button
                  key={option.id}
                  whileTap={!isAnswered ? { scale: 0.98 } : undefined}
                  onClick={() => handleSelectOption(option)}
                  disabled={isAnswered}
                  className={`w-full p-3.5 rounded-2xl border text-left font-serif text-sm sm:text-base transition-all flex items-center justify-between gap-2 cursor-pointer ${plateStyle}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-black/30 border border-white/15 flex items-center justify-center text-xs font-mono font-bold text-[#E6C99C] shrink-0">
                      {OPTION_KEYS[idx]}
                    </span>
                    <span className="truncate">{option.name}</span>
                  </div>
                  {isAnswered && isCorrect && <CheckCircle2 className="w-5 h-5 text-white shrink-0" />}
                  {isAnswered && isSelected && !isCorrect && <XCircle className="w-5 h-5 text-white shrink-0" />}
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence>
            {isAnswered && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl bg-black/35 border border-white/15 p-4 mt-4 flex items-center justify-between gap-3 flex-wrap"
              >
                <div className="flex-1 min-w-[200px]">
                  <p className={`text-sm font-bold mb-1 ${selectedOptionId === currentRound.target.id ? 'text-emerald-300' : 'text-amber-300'}`}>
                    {selectedOptionId === currentRound.target.id
                      ? 'সঠিক উত্তর! দারুণ চিনেছেন।'
                      : `সঠিক উত্তর: ${currentRound.target.name}`}
                  </p>
                  <p className="text-xs text-stone-300 leading-relaxed">
                    {currentRound.target.role || 'পরিবারের সদস্য'}
                    {currentRound.target.fatherName ? ` • পিতা: ${currentRound.target.fatherName}` : ''}
                    {currentRound.target.currentlyLiveIn ? ` • অবস্থান: ${currentRound.target.currentlyLiveIn}` : ''}
                  </p>
                </div>
                <button
                  onClick={handleNextRound}
                  className="inline-flex items-center gap-1.5 bg-[#E6C99C] hover:bg-[#F3DEC0] text-[#1C1613] px-5 py-2.5 rounded-full font-bold text-xs shadow-lg transition cursor-pointer shrink-0"
                >
                  <span>{currentIndex + 1 < rounds.length ? 'পরবর্তী ছবি' : 'ফলাফল'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      {showQuitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/76">
          <div className="bg-[#1C1613] border border-[#E6C99C]/45 rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl text-white">
            <AlertTriangle className="w-10 h-10 text-amber-300 mx-auto mb-2" />
            <h3 className="text-lg font-serif font-bold text-[#F8EBD4] mb-1">খেলা থেকে বের হতে চান?</h3>
            <p className="text-xs text-stone-300 mb-5">এখন বের হলে আপনার বর্তমান স্কোর মুছে যাবে।</p>
            <div className="flex gap-2 justify-center">
              <button onClick={() => setShowQuitConfirm(false)} className="px-4 py-2 rounded-full text-xs font-semibold bg-white/15 hover:bg-white/25 cursor-pointer">
                থাকুন
              </button>
              <button
                onClick={() => {
                  setShowQuitConfirm(false);
                  onBackToHub();
                }}
                className="px-4 py-2 rounded-full text-xs font-semibold bg-rose-600 hover:bg-rose-700 cursor-pointer"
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
