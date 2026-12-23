import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Star, CheckCircle2, XCircle, RotateCcw, AlertTriangle, UserCheck, ChevronRight, Flame, Search, Sparkles } from 'lucide-react';
import { Member } from '../../types';
import { generateQuizQuestions, RelationQuestion } from '../../utils/familyRelations';

interface RelationQuizGameProps {
  members: Member[];
  onBackToHub: () => void;
}

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

export const RelationQuizGame: React.FC<RelationQuizGameProps> = ({ members, onBackToHub }) => {
  const [myMember, setMyMember] = useState<Member | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [questions, setQuestions] = useState<RelationQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [isGameOver, setIsGameOver] = useState(false);
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const filteredMembers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) => m.name.toLowerCase().includes(q) || (m.role || '').toLowerCase().includes(q)
    );
  }, [members, searchTerm]);

  const handleStartGame = (selected: Member) => {
    setMyMember(selected);
    const generated = generateQuizQuestions(selected, members);
    setQuestions(generated);
    setCurrentIndex(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setTimeLeft(15);
    setIsGameOver(false);
  };

  const handleRestart = () => {
    if (!myMember) return;
    const generated = generateQuizQuestions(myMember, members);
    setQuestions(generated);
    setCurrentIndex(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setTimeLeft(15);
    setIsGameOver(false);
  };

  const handleChangeMe = () => {
    setMyMember(null);
    setQuestions([]);
    setIsGameOver(false);
    setSearchTerm('');
  };

  const handleOptionClick = (option: string | null) => {
    if (isAnswered) return;
    if (timerRef.current) clearInterval(timerRef.current);

    setSelectedOption(option);
    setIsAnswered(true);

    const currentQ = questions[currentIndex];
    if (!currentQ) return;
    const isCorrect = option === currentQ.correctRelation;
    if (isCorrect) {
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

  const handleNextQuestion = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
      setTimeLeft(15);
    } else {
      setIsGameOver(true);
    }
  };

  // 15-second ring timer
  useEffect(() => {
    if (!myMember || questions.length === 0 || isGameOver || isAnswered) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleOptionClick(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentIndex, isAnswered, isGameOver, myMember, questions.length]);

  // Keyboard shortcuts: 1-4 to answer, Enter for next
  useEffect(() => {
    if (!myMember || isGameOver || questions.length === 0) return;
    const currentQ = questions[currentIndex];
    if (!currentQ) return;

    const onKey = (e: KeyboardEvent) => {
      if (showQuitConfirm) return;
      if (!isAnswered) {
        const idx = ['1', '2', '3', '4'].indexOf(e.key);
        if (idx >= 0 && currentQ.options[idx]) {
          handleOptionClick(currentQ.options[idx]);
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNextQuestion();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [myMember, isGameOver, isAnswered, currentIndex, questions, showQuitConfirm]);

  const handleBackPress = () => {
    if (myMember && !isGameOver && currentIndex > 0) {
      setShowQuitConfirm(true);
    } else {
      try {
        localStorage.removeItem('family_game_selected_me_id');
      } catch {}
      setMyMember(null);
      onBackToHub();
    }
  };

  const getStars = () => {
    if (score >= 9) return 3;
    if (score >= 6) return 2;
    if (score >= 3) return 1;
    return 0;
  };

  // VIEW A: Midnight Botanical Player Selection
  if (!myMember) {
    return (
      <div className="w-full max-w-3xl mx-auto py-4 px-2 sm:px-4">
        <div className="flex items-center justify-between mb-5">
          <button
            onClick={onBackToHub}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E8C99B] bg-[#0B2226] hover:bg-[#14393F] px-4 py-2 rounded-full border border-[#E8C99B]/30 transition cursor-pointer shadow-sm"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> মেনুতে ফিরুন
          </button>
          <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#0E5D68]">
            Quiz Arena • Step 1
          </span>
        </div>

        <div className="rounded-[2rem] overflow-hidden bg-[radial-gradient(circle_at_top_right,#17474C_0%,#0B2226_60%,#071518_100%)] border border-[#E8C99B]/30 shadow-[0_28px_70px_rgba(7,21,24,0.45)] p-6 sm:p-8 text-white">
          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E8C99B] mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>কে কার কী? • রিলেশন শো</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-serif font-bold text-[#F7E8D0] mb-2">
              প্রথমে নিজের নামটি বেছে নিন
            </h2>
            <p className="text-xs sm:text-sm text-teal-100/75 max-w-md mx-auto leading-relaxed">
              আপনার নামের সাপেক্ষে পরিবারের প্রতিটি রক্ত ও বৈবাহিক সম্পর্ক তৈরি হবে লাইভ কুইজে।
            </p>
          </div>

          {/* Search input */}
          <div className="relative max-w-md mx-auto mb-6">
            <Search className="w-4 h-4 text-[#E8C99B]/70 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="নাম বা সম্পর্ক দিয়ে খুঁজুন..."
              className="w-full pl-11 pr-4 py-2.5 rounded-full bg-white/10 border border-[#E8C99B]/30 text-sm text-white placeholder:text-teal-100/50 focus:outline-none focus:border-[#E8C99B]"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[54vh] overflow-y-auto pr-1">
            {filteredMembers.map((m) => (
              <motion.button
                key={m.id}
                whileHover={{ y: -2, scale: 1.015 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleStartGame(m)}
                className="p-3 rounded-2xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/12 hover:border-[#E8C99B]/70 transition text-left flex items-center gap-3 cursor-pointer group"
              >
                <div className="w-10 h-10 rounded-full overflow-hidden border border-[#E8C99B]/60 bg-[#14393F] shrink-0">
                  {m.photoUrl ? (
                    <img src={m.photoUrl} alt={m.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-bold text-[#F7E8D0]">
                      {m.name.slice(0, 1)}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs font-bold text-white truncate group-hover:text-[#F3DEC0]">
                    {m.name}
                  </h4>
                  <p className="text-[10px] text-teal-100/60 truncate">{m.role || m.type}</p>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // VIEW B: Results Stage
  if (isGameOver) {
    const stars = getStars();
    const accuracy = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-xl mx-auto py-6 px-3 text-center"
      >
        <div className="rounded-[2rem] bg-[radial-gradient(circle_at_top,#16454A_0%,#0B2226_65%,#061316_100%)] border border-[#E8C99B]/45 p-7 sm:p-10 shadow-[0_28px_80px_rgba(6,19,22,0.5)] text-white">
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#E8C99B] mb-2">
            Final Result
          </p>
          <h2 className="text-3xl sm:text-4xl font-serif font-bold text-[#F7E8D0] mb-1">
            কুইজ সম্পন্ন!
          </h2>
          <p className="text-xs text-teal-100/75 mb-6">
            খেলোয়াড়: <strong className="text-white">{myMember.name}</strong>
          </p>

          <div className="flex items-center justify-center gap-3 mb-7">
            {[1, 2, 3].map((starNum) => (
              <motion.div
                key={starNum}
                initial={{ scale: 0, rotate: -30 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: starNum * 0.16, type: 'spring' }}
              >
                <Star
                  className={`w-11 h-11 ${
                    starNum <= stars
                      ? 'text-amber-300 fill-amber-300 drop-shadow-[0_0_16px_rgba(252,211,77,0.75)]'
                      : 'text-white/15'
                  }`}
                />
              </motion.div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-3 mb-7">
            <div className="rounded-2xl bg-white/[0.08] border border-white/10 p-3.5">
              <div className="text-2xl sm:text-3xl font-mono font-bold text-[#F3DEC0]">
                {score}/{questions.length}
              </div>
              <div className="text-[10px] text-teal-100/65 mt-0.5">সঠিক উত্তর</div>
            </div>
            <div className="rounded-2xl bg-white/[0.08] border border-white/10 p-3.5">
              <div className="text-2xl sm:text-3xl font-mono font-bold text-emerald-300">
                {accuracy}%
              </div>
              <div className="text-[10px] text-teal-100/65 mt-0.5">নির্ভুলতা</div>
            </div>
            <div className="rounded-2xl bg-white/[0.08] border border-white/10 p-3.5">
              <div className="text-2xl sm:text-3xl font-mono font-bold text-amber-300">
                {bestStreak}
              </div>
              <div className="text-[10px] text-teal-100/65 mt-0.5">সেরা স্ট্রিক</div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={handleRestart}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#E8C99B] hover:bg-[#F3DEC0] text-[#0B2226] font-bold text-xs sm:text-sm px-6 py-3 rounded-full transition shadow-lg cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> আবার খেলুন
            </button>
            <button
              onClick={handleChangeMe}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-semibold text-xs sm:text-sm px-5 py-3 rounded-full transition cursor-pointer"
            >
              <UserCheck className="w-4 h-4 text-[#E8C99B]" /> অন্য সদস্য
            </button>
            <button
              onClick={onBackToHub}
              className="text-xs font-semibold text-teal-100/75 hover:text-white py-2 px-3 cursor-pointer"
            >
              মেনুতে ফিরুন
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  // VIEW C: Active Quiz Show Stage
  const currentQ = questions[currentIndex];
  if (!currentQ) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#0E7C86]/25 border-t-[#0B2226] mb-3" />
        <p className="text-sm font-medium text-[#0B2226]">সম্পর্কের প্রশ্নগুলো তৈরি হচ্ছে...</p>
      </div>
    );
  }

  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (timeLeft / 15) * circumference;

  return (
    <div className="w-full max-w-2xl mx-auto py-3 px-2 sm:px-4">
      <div className="rounded-[2rem] bg-[radial-gradient(circle_at_15%_10%,#194B50_0%,#0B2226_58%,#061316_100%)] border border-[#E8C99B]/35 shadow-[0_28px_80px_rgba(6,19,22,0.48)] p-5 sm:p-8 text-white">
        {/* Top HUD Strip */}
        <div className="flex items-center justify-between gap-2 mb-5">
          <button
            onClick={handleBackPress}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F3DEC0] bg-white/10 hover:bg-white/20 px-3.5 py-1.5 rounded-full border border-white/15 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> প্রস্থান
          </button>

          <div className="flex items-center gap-2 text-xs">
            {streak > 1 && (
              <span className="inline-flex items-center gap-1 font-bold text-amber-200 bg-amber-500/20 border border-amber-300/40 px-2.5 py-1 rounded-full">
                <Flame className="w-3.5 h-3.5 text-amber-300" /> {streak}x
              </span>
            )}
            <span className="font-mono font-bold text-[#F3DEC0] bg-white/10 px-3 py-1 rounded-full border border-white/15">
              {score} পয়েন্ট
            </span>
          </div>

          {/* Glowing Ring Timer */}
          <div className="relative flex items-center justify-center w-14 h-14 shrink-0">
            <svg className="w-14 h-14 -rotate-90" viewBox="0 0 58 58">
              <circle cx="29" cy="29" r={radius} stroke="rgba(255,255,255,0.12)" strokeWidth="4" fill="transparent" />
              <circle
                cx="29"
                cy="29"
                r={radius}
                stroke={timeLeft <= 4 ? '#FB7185' : '#E8C99B'}
                strokeWidth="4"
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-1000 ease-linear"
              />
            </svg>
            <span className={`absolute text-xs font-bold font-mono ${timeLeft <= 4 ? 'text-rose-300 animate-pulse' : 'text-[#F3DEC0]'}`}>
              {timeLeft}s
            </span>
          </div>
        </div>

        {/* Segmented Round Progress */}
        <div className="flex items-center gap-1 mb-6">
          {questions.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                i < currentIndex
                  ? 'bg-[#E8C99B]'
                  : i === currentIndex
                  ? 'bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.75)]'
                  : 'bg-white/12'
              }`}
            />
          ))}
        </div>

        {/* Question Spotlight */}
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="text-center"
        >
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#E8C99B]/85 mb-4">
            প্রশ্ন {currentIndex + 1} / {questions.length} • {myMember.name}-এর সাপেক্ষে
          </p>

          <div className="relative w-28 h-28 sm:w-32 sm:h-32 mx-auto mb-4">
            <div className="absolute -inset-2 rounded-full bg-[#E8C99B]/20 blur-xl" />
            <div className="relative w-full h-full rounded-full overflow-hidden border-[3px] border-[#E8C99B] bg-[#14393F] shadow-2xl">
              {currentQ.targetMember.photoUrl ? (
                <img src={currentQ.targetMember.photoUrl} alt={currentQ.targetMember.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-serif text-3xl font-bold text-[#F3DEC0]">
                  {currentQ.targetMember.name.slice(0, 1)}
                </div>
              )}
            </div>
          </div>

          <h3 className="text-2xl sm:text-3xl font-serif font-bold text-[#F7E8D0] mb-1">
            {currentQ.targetMember.name}
          </h3>
          <p className="text-xs sm:text-sm text-teal-100/80 mb-7">
            আপনার (<strong className="text-white">{myMember.name}</strong>-এর) কী হন?
          </p>

          {/* A / B / C / D Answer Plates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
            {currentQ.options.map((option, oIdx) => {
              const isChosen = selectedOption === option;
              const isCorrect = option === currentQ.correctRelation;

              let plateClass = 'bg-white/[0.08] border-white/15 text-white hover:bg-white/[0.15] hover:border-[#E8C99B]/70';
              if (isAnswered) {
                if (isCorrect) {
                  plateClass = 'bg-emerald-600/90 border-emerald-300 text-white shadow-[0_0_24px_rgba(16,185,129,0.4)] font-bold';
                } else if (isChosen && !isCorrect) {
                  plateClass = 'bg-rose-600/90 border-rose-300 text-white font-bold';
                } else {
                  plateClass = 'bg-white/[0.03] border-white/8 text-white/35';
                }
              }

              return (
                <motion.button
                  key={oIdx}
                  whileTap={!isAnswered ? { scale: 0.98 } : undefined}
                  disabled={isAnswered}
                  onClick={() => handleOptionClick(option)}
                  className={`min-h-[54px] p-3.5 rounded-2xl border text-sm font-semibold transition-all flex items-center justify-between gap-3 cursor-pointer text-left ${plateClass}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-black/25 border border-white/15 flex items-center justify-center text-xs font-mono font-bold text-[#E8C99B] shrink-0">
                      {OPTION_KEYS[oIdx]}
                    </span>
                    <span className="truncate">{option}</span>
                  </div>
                  {isAnswered && isCorrect && <CheckCircle2 className="w-5 h-5 text-white shrink-0" />}
                  {isAnswered && isChosen && !isCorrect && <XCircle className="w-5 h-5 text-white shrink-0" />}
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence>
            {isAnswered && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-left rounded-2xl bg-black/30 border border-white/15 p-4 mt-4"
              >
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex-1 min-w-[200px]">
                    <div className={`text-xs sm:text-sm font-bold mb-1 ${selectedOption === currentQ.correctRelation ? 'text-emerald-300' : 'text-rose-300'}`}>
                      {selectedOption === currentQ.correctRelation
                        ? 'সঠিক উত্তর! চমৎকার।'
                        : `সঠিক উত্তর: ${currentQ.correctRelation}`}
                    </div>
                    <p className="text-xs text-teal-100/80 leading-relaxed">{currentQ.explanation}</p>
                  </div>
                  <button
                    onClick={handleNextQuestion}
                    className="inline-flex items-center gap-1.5 bg-[#E8C99B] hover:bg-[#F3DEC0] text-[#0B2226] px-5 py-2.5 rounded-full font-bold text-xs shadow-lg transition cursor-pointer shrink-0"
                  >
                    <span>{currentIndex + 1 < questions.length ? 'পরবর্তী' : 'ফলাফল'}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Quit Confirm */}
      {showQuitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/76">
          <div className="bg-[#0B2226] border border-[#E8C99B]/45 rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl text-white">
            <AlertTriangle className="w-10 h-10 text-amber-300 mx-auto mb-2" />
            <h3 className="text-lg font-serif font-bold text-[#F7E8D0] mb-1">খেলা থেকে বের হতে চান?</h3>
            <p className="text-xs text-teal-100/75 mb-5">এখন বের হলে আপনার বর্তমান স্কোর মুছে যাবে।</p>
            <div className="flex gap-2 justify-center">
              <button onClick={() => setShowQuitConfirm(false)} className="px-4 py-2 rounded-full text-xs font-semibold bg-white/15 hover:bg-white/25 cursor-pointer">
                থাকুন
              </button>
              <button
                onClick={() => {
                  try {
                    localStorage.removeItem('family_game_selected_me_id');
                  } catch {}
                  setMyMember(null);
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
