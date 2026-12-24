import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Star,
  CheckCircle2,
  XCircle,
  RotateCcw,
  AlertTriangle,
  UserCheck,
  ChevronRight,
  Flame,
  Search,
  Volume2,
  VolumeX,
  Scissors,
} from 'lucide-react';
import { Member } from '../../types';
import { generateQuizQuestions, RelationQuestion } from '../../utils/familyRelations';
import { gameAudio } from './gameAudio';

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
  const [totalPoints, setTotalPoints] = useState(0);
  const [lastPop, setLastPop] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [isGameOver, setIsGameOver] = useState(false);
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);
  const [fiftyFiftyUsed, setFiftyFiftyUsed] = useState(false);
  const [eliminatedOptions, setEliminatedOptions] = useState<string[]>([]);
  const [wrongShake, setWrongShake] = useState(false);
  const [isMuted, setIsMuted] = useState(() => gameAudio.getIsMuted());
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const filteredMembers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) => m.name.toLowerCase().includes(q) || (m.role || '').toLowerCase().includes(q)
    );
  }, [members, searchTerm]);

  const resetRoundExtras = () => {
    setScore(0);
    setTotalPoints(0);
    setLastPop(null);
    setStreak(0);
    setBestStreak(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setFiftyFiftyUsed(false);
    setEliminatedOptions([]);
    setWrongShake(false);
    setTimeLeft(15);
    setIsGameOver(false);
  };

  const handleStartGame = (selected: Member) => {
    gameAudio.playSelect();
    setMyMember(selected);
    const generated = generateQuizQuestions(selected, members);
    setQuestions(generated);
    setCurrentIndex(0);
    resetRoundExtras();
  };

  const handleRestart = () => {
    if (!myMember) return;
    gameAudio.playSelect();
    const generated = generateQuizQuestions(myMember, members);
    setQuestions(generated);
    setCurrentIndex(0);
    resetRoundExtras();
  };

  const handleChangeMe = () => {
    setMyMember(null);
    setQuestions([]);
    setIsGameOver(false);
    setSearchTerm('');
  };

  const handleFiftyFifty = () => {
    if (fiftyFiftyUsed || isAnswered) return;
    const currentQ = questions[currentIndex];
    if (!currentQ) return;
    const wrongs = currentQ.options.filter((o) => o !== currentQ.correctRelation);
    const toRemove = [...wrongs].sort(() => Math.random() - 0.5).slice(0, 2);
    setEliminatedOptions(toRemove);
    setFiftyFiftyUsed(true);
    gameAudio.playSelect();
  };

  const handleOptionClick = (option: string | null) => {
    if (isAnswered) return;
    if (option && eliminatedOptions.includes(option)) return;
    if (timerRef.current) clearInterval(timerRef.current);

    setSelectedOption(option);
    setIsAnswered(true);

    const currentQ = questions[currentIndex];
    if (!currentQ) return;
    const isCorrect = option === currentQ.correctRelation;
    if (isCorrect) {
      const nextStreak = streak + 1;
      const bonus = 10 + timeLeft + Math.min(nextStreak - 1, 5) * 5;
      setScore((prev) => prev + 1);
      setTotalPoints((prev) => prev + bonus);
      setLastPop(`+${bonus}`);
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

  const handleNextQuestion = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
      setEliminatedOptions([]);
      setTimeLeft(15);
      gameAudio.playSelect();
    } else {
      setIsGameOver(true);
      gameAudio.playVictory();
    }
  };

  // Persist best score locally
  useEffect(() => {
    if (!isGameOver || questions.length === 0) return;
    try {
      const prevRaw = localStorage.getItem('family_game_quiz_best');
      const prevScore = prevRaw ? parseInt(prevRaw.split('/')[0], 10) : -1;
      if (Number.isNaN(prevScore) || score >= prevScore) {
        localStorage.setItem('family_game_quiz_best', `${score}/${questions.length}`);
      }
    } catch {
      // Ignore storage errors
    }
  }, [isGameOver, score, questions.length]);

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
        if (prev <= 5) gameAudio.playTick(true);
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentIndex, isAnswered, isGameOver, myMember, questions.length]);

  // Keyboard shortcuts: 1-4 to answer, Enter/Space for next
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
      } catch {
        // Ignore storage errors
      }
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

  // VIEW A: Player Selection
  if (!myMember) {
    return (
      <div className="w-full max-w-3xl mx-auto min-w-0">
        <div className="flex items-center justify-between gap-2 mb-4">
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#0F223A] hover:text-[#0E7C86] py-2 pr-2 transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>গেম মেনু</span>
          </button>
          <span className="text-xs text-slate-500 whitespace-nowrap">ধাপ ১ · নিজের নাম</span>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-7 shadow-[0_1px_2px_rgba(15,34,58,0.04)] min-w-0">
          <div className="mb-5">
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#0F223A] break-words">
              কে কার কী?
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed break-words">
              প্রথমে নিজের নাম বেছে নিন। আপনার সাপেক্ষেই পরিবারের সম্পর্কগুলোর প্রশ্ন তৈরি হবে।
            </p>
          </div>

          <div className="relative mb-5">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="নাম বা সম্পর্ক খুঁজুন..."
              className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-[#0F223A] placeholder:text-slate-400 focus:outline-none focus:border-[#0E7C86] focus:bg-white transition"
            />
          </div>

          {filteredMembers.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8 break-words">
              কোনো সদস্য পাওয়া যায়নি।
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[58vh] overflow-y-auto pr-0.5">
              {filteredMembers.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleStartGame(m)}
                  className="w-full min-h-[58px] p-3 rounded-xl bg-slate-50/70 hover:bg-white border border-slate-200 hover:border-[#0E7C86] transition text-left flex items-center gap-3 cursor-pointer min-w-0"
                >
                  <div className="w-10 h-10 rounded-full overflow-hidden border border-slate-200 bg-slate-200 shrink-0 flex items-center justify-center">
                    {m.photoUrl ? (
                      <img src={m.photoUrl} alt={m.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs font-bold text-[#0F223A]">{m.name.slice(0, 1)}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-[#0F223A] leading-snug break-words">
                      {m.name}
                    </div>
                    <div className="text-xs text-slate-500 leading-snug break-words">
                      {m.role || m.type}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // VIEW B: Results
  if (isGameOver) {
    const stars = getStars();
    const accuracy = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg mx-auto py-4 min-w-0"
      >
        <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-8 text-center shadow-[0_1px_2px_rgba(15,34,58,0.04)]">
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#0F223A] break-words">
            কুইজ সম্পন্ন
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 mb-5 break-words">
            খেলোয়াড়: <strong className="text-[#0F223A]">{myMember.name}</strong>
          </p>

          <div className="flex items-center justify-center gap-2 mb-6">
            {[1, 2, 3].map((starNum) => (
              <Star
                key={starNum}
                className={`w-8 h-8 ${
                  starNum <= stars ? 'text-amber-500 fill-amber-500' : 'text-slate-200'
                }`}
              />
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-6">
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 min-w-0">
              <div className="text-xl sm:text-2xl font-mono font-bold tabular-nums text-[#0F223A]">
                {score}/{questions.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 break-words">সঠিক</div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 min-w-0">
              <div className="text-xl sm:text-2xl font-mono font-bold tabular-nums text-[#0E7C86]">
                {accuracy}%
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 break-words">নির্ভুলতা</div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 min-w-0">
              <div className="text-xl sm:text-2xl font-mono font-bold tabular-nums text-amber-700">
                {bestStreak}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 break-words">সেরা স্ট্রিক</div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center justify-center gap-2 bg-[#0F223A] hover:bg-[#0E7C86] text-white font-semibold text-sm px-5 min-h-[44px] rounded-xl transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>আবার খেলুন</span>
            </button>
            <button
              type="button"
              onClick={handleChangeMe}
              className="inline-flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-[#0F223A] font-semibold text-sm px-5 min-h-[44px] rounded-xl transition cursor-pointer"
            >
              <UserCheck className="w-4 h-4 shrink-0" />
              <span>অন্য সদস্য</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onBackToHub}
            className="mt-3 text-xs sm:text-sm font-medium text-slate-500 hover:text-[#0F223A] py-2 px-3 cursor-pointer"
          >
            গেম মেনুতে ফিরুন
          </button>
        </div>
      </motion.div>
    );
  }

  // VIEW C: Active Quiz Stage
  const currentQ = questions[currentIndex];
  if (!currentQ) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-slate-200 border-t-[#0E7C86] mb-3" />
        <p className="text-sm text-slate-600">প্রশ্ন তৈরি হচ্ছে...</p>
      </div>
    );
  }

  const radius = 19;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (timeLeft / 15) * circumference;

  return (
    <div className="w-full max-w-2xl mx-auto min-w-0">
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-7 shadow-[0_1px_2px_rgba(15,34,58,0.04)] min-w-0">
        {/* Top HUD Strip */}
        <div className="flex items-center justify-between gap-2 mb-4">
          <button
            type="button"
            onClick={handleBackPress}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-[#0F223A] py-2 pr-2 transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>প্রস্থান</span>
          </button>

          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMuted(gameAudio.toggleMute())}
              className="w-8 h-8 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
              aria-label={isMuted ? 'শব্দ চালু করুন' : 'শব্দ বন্ধ করুন'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>

            <div className="relative text-right text-xs text-slate-600 flex items-center gap-2 flex-wrap justify-end">
              {streak > 1 && (
                <span className="inline-flex items-center gap-1 font-semibold text-amber-700 whitespace-nowrap">
                  <Flame className="w-3.5 h-3.5 shrink-0" />
                  {streak}x
                </span>
              )}
              <span className="font-mono font-semibold tabular-nums text-[#0F223A] whitespace-nowrap">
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

            {/* Compact Ring Timer */}
            <div className="relative flex items-center justify-center w-11 h-11 shrink-0">
              <svg className="w-11 h-11 -rotate-90" viewBox="0 0 46 46">
                <circle cx="23" cy="23" r={radius} stroke="#E2E8F0" strokeWidth="3.5" fill="transparent" />
                <circle
                  cx="23"
                  cy="23"
                  r={radius}
                  stroke={timeLeft <= 4 ? '#BE123C' : '#0E7C86'}
                  strokeWidth="3.5"
                  fill="transparent"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  className="transition-all duration-1000 ease-linear"
                />
              </svg>
              <span
                className={`absolute text-xs font-bold font-mono tabular-nums ${
                  timeLeft <= 4 ? 'text-rose-700' : 'text-[#0F223A]'
                }`}
              >
                {timeLeft}
              </span>
            </div>
          </div>
        </div>

        {/* Minimal Progress Bar */}
        <div className="flex items-center gap-1 mb-5">
          {questions.map((_, i) => (
            <div
              key={i}
              className={`h-1 flex-1 rounded-full transition-colors ${
                i < currentIndex ? 'bg-[#0E7C86]' : i === currentIndex ? 'bg-[#0F223A]' : 'bg-slate-200'
              }`}
            />
          ))}
        </div>

        {/* Question Spotlight Stage */}
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0, x: wrongShake ? [0, -7, 7, -5, 5, 0] : 0 }}
          transition={{ duration: wrongShake ? 0.35 : 0.2 }}
          className="text-center min-w-0"
        >
          <div className="rounded-2xl p-4 sm:p-6 mb-5 bg-gradient-to-br from-[#0F223A] via-[#153152] to-[#0E7C86] text-white shadow-inner">
            <p className="text-xs text-white/75 mb-4 break-words">
              প্রশ্ন {currentIndex + 1}/{questions.length} · সম্পর্ক নির্ণয় করুন
            </p>

            {/* Visual Connection Bridge: Player → ? → Target */}
            <div className="flex items-center justify-center gap-3 sm:gap-5 mb-4">
              <div className="flex flex-col items-center gap-1 min-w-0 max-w-[96px]">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden border-2 border-white/40 bg-white/10 flex items-center justify-center shrink-0">
                  {myMember.photoUrl ? (
                    <img src={myMember.photoUrl} alt={myMember.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="font-serif text-lg font-bold text-white">{myMember.name.slice(0, 1)}</span>
                  )}
                </div>
                <span className="text-[11px] text-white/80 leading-tight break-words w-full">আপনি</span>
              </div>

              <div className="flex items-center gap-1 shrink-0 text-amber-300 font-bold text-sm" aria-hidden="true">
                <span className="w-4 sm:w-7 h-px bg-white/40" />
                <span className="w-7 h-7 rounded-full border border-amber-300/70 bg-amber-400/15 flex items-center justify-center text-xs">
                  ?
                </span>
                <span className="w-4 sm:w-7 h-px bg-white/40" />
              </div>

              <div className="flex flex-col items-center gap-1 min-w-0 max-w-[116px]">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border-2 border-amber-300 bg-white/15 flex items-center justify-center shrink-0 shadow-lg">
                  {currentQ.targetMember.photoUrl ? (
                    <img
                      src={currentQ.targetMember.photoUrl}
                      alt={currentQ.targetMember.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="font-serif text-2xl font-bold text-white">
                      {currentQ.targetMember.name.slice(0, 1)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <h3 className="text-xl sm:text-2xl font-serif font-bold text-white break-words leading-snug px-1">
              {currentQ.targetMember.name}
            </h3>
            <p className="text-xs sm:text-sm text-white/80 mt-1 break-words px-1">
              আপনার (<strong className="text-amber-200">{myMember.name}</strong>-এর) কী হন?
            </p>
          </div>

          {/* 50:50 Lifeline Bar */}
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs text-slate-500">সঠিক উত্তরটি বেছে নিন</span>
            <button
              type="button"
              onClick={handleFiftyFifty}
              disabled={fiftyFiftyUsed || isAnswered}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 min-h-[34px] rounded-lg border transition cursor-pointer whitespace-nowrap ${
                fiftyFiftyUsed || isAnswered
                  ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
              }`}
            >
              <Scissors className="w-3.5 h-3.5 shrink-0" />
              <span>{fiftyFiftyUsed ? '৫০:৫০ ব্যবহৃত' : '৫০:৫০ লাইফলাইন'}</span>
            </button>
          </div>

          {/* Answer Options — wrapping safely on mobile */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
            {currentQ.options.map((option, oIdx) => {
              const isChosen = selectedOption === option;
              const isCorrect = option === currentQ.correctRelation;
              const isEliminated = eliminatedOptions.includes(option) && !isAnswered;

              let plateClass =
                'bg-slate-50 border-slate-200 text-[#0F223A] hover:border-[#0E7C86] hover:bg-white';
              let keyClass = 'bg-white border-slate-200 text-slate-600';

              if (isAnswered) {
                if (isCorrect) {
                  plateClass = 'bg-emerald-50 border-emerald-600 text-emerald-900 font-semibold';
                  keyClass = 'bg-emerald-600 border-emerald-600 text-white';
                } else if (isChosen && !isCorrect) {
                  plateClass = 'bg-rose-50 border-rose-500 text-rose-900 font-semibold';
                  keyClass = 'bg-rose-600 border-rose-600 text-white';
                } else {
                  plateClass = 'bg-slate-50 border-slate-100 text-slate-400';
                  keyClass = 'bg-slate-100 border-slate-200 text-slate-400';
                }
              }

              if (isEliminated) {
                plateClass = 'bg-slate-100/70 border-slate-200/60 text-slate-300 line-through opacity-45';
                keyClass = 'bg-slate-100 border-slate-200 text-slate-300';
              }

              return (
                <button
                  key={oIdx}
                  type="button"
                  disabled={isAnswered || isEliminated}
                  onClick={() => handleOptionClick(option)}
                  className={`w-full min-h-[52px] p-3 rounded-xl border text-sm font-medium transition-all flex items-center justify-between gap-2.5 cursor-pointer disabled:cursor-default text-left min-w-0 ${plateClass}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span
                      className={`w-7 h-7 rounded-lg border flex items-center justify-center text-xs font-mono font-semibold shrink-0 ${keyClass}`}
                    >
                      {OPTION_KEYS[oIdx]}
                    </span>
                    <span className="break-words leading-snug min-w-0 flex-1">{option}</span>
                  </div>
                  {isAnswered && isCorrect && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                  )}
                  {isAnswered && isChosen && !isCorrect && (
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Explanation & Next Button */}
          <AnimatePresence>
            {isAnswered && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-left rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4 mt-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-xs sm:text-sm font-semibold mb-1 break-words ${
                        selectedOption === currentQ.correctRelation
                          ? 'text-emerald-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {selectedOption === currentQ.correctRelation
                        ? 'সঠিক উত্তর!'
                        : `সঠিক উত্তর: ${currentQ.correctRelation}`}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed break-words">
                      {currentQ.explanation}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-[#0F223A] hover:bg-[#0E7C86] text-white px-5 min-h-[42px] rounded-xl font-semibold text-xs sm:text-sm transition cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <span>{currentIndex + 1 < questions.length ? 'পরবর্তী' : 'ফলাফল'}</span>
                    <ChevronRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Quit Confirm */}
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
                  try {
                    localStorage.removeItem('family_game_selected_me_id');
                  } catch {
                    // Ignore storage errors
                  }
                  setMyMember(null);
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
