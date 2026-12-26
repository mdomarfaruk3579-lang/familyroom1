import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Globe, RotateCcw, Sparkles, Volume2, VolumeX, Check, X } from 'lucide-react';
import { Member } from '../../types';
import { getCountryDisplay, isProbashi } from '../../data/countries';
import { gameAudio } from './gameAudio';

interface ProbashiMapGameProps {
  members: Member[];
  onBackToHub: () => void;
}

interface GeoQuestion {
  prompt: string;
  badge: string;
  flag: string;
  subText: string;
  options: string[];
  answer: string;
}

const FLAG_QUIZ_BANK: { country: string; flag: string; clue: string }[] = [
  { country: 'সৌদি আরব', flag: '🇸🇦', clue: 'পবিত্র মক্কা ও মদিনার দেশ' },
  { country: 'সংযুক্ত আরব আমিরাত', flag: '🇦🇪', clue: 'দুবাই ও বুর্জ খলিফার দেশ' },
  { country: 'যুক্তরাজ্য', flag: '🇬🇧', clue: 'লন্ডন ও বিগ বেনের দেশ' },
  { country: 'যুক্তরাষ্ট্র', flag: '🇺🇸', clue: 'নিউ ইয়র্ক ও স্ট্যাচু অব লিবার্টির দেশ' },
  { country: 'কানাডা', flag: '🇨🇦', clue: 'ম্যাপল পাতার প্রতীকের দেশ' },
  { country: 'ইতালি', flag: '🇮🇹', clue: 'রোম ও ভেনিস শহরের দেশ' },
  { country: 'মালয়েশিয়া', flag: '🇲🇾', clue: 'পেট্রোনাস টুইন টাওয়ারের দেশ' },
  { country: 'কাতার', flag: '🇶🇦', clue: 'দোহা শহর ও মধ্যপ্রাচ্যের উপদ্বীপ' },
  { country: 'ওমান', flag: '🇴🇲', clue: 'মাসকট রাজধানীর দেশ' },
  { country: 'সিঙ্গাপুর', flag: '🇸🇬', clue: 'মেরিনা বে ও বাগান-নগরী' },
  { country: 'জাপান', flag: '🇯🇵', clue: 'উদীয়মান সূর্যের দেশ' },
  { country: 'অস্ট্রেলিয়া', flag: '🇦🇺', clue: 'ক্যাঙ্গারু ও সিডনি অপেরা হাউসের দেশ' },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const bnDigits = (n: number | string) =>
  String(n).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)] || d);

export const ProbashiMapGame: React.FC<ProbashiMapGameProps> = ({ members, onBackToHub }) => {
  const [seed, setSeed] = useState(0);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [isMuted, setIsMuted] = useState(() => gameAudio.getIsMuted());

  const questions = useMemo<GeoQuestion[]>(() => {
    const list: GeoQuestion[] = [];
    const probashi: Member[] = shuffle<Member>(members.filter((m) => isProbashi(m.currentlyLiveIn)));

    // First include up to 4 real family probashi questions
    probashi.slice(0, 4).forEach((m) => {
      const info = getCountryDisplay(m.currentlyLiveIn);
      const ans = info.name || m.currentlyLiveIn || 'অন্যান্য দেশ';
      const distractors = shuffle(FLAG_QUIZ_BANK.map((f) => f.country).filter((c) => c !== ans)).slice(0, 3);
      list.push({
        prompt: `${m.name} বর্তমানে কোন দেশে আছেন?`,
        badge: 'আমাদের প্রবাসী',
        flag: '✈️',
        subText: m.role ? `পরিচয়: ${m.role}` : 'পারিবারিক তথ্য থেকে প্রশ্ন',
        options: shuffle([ans, ...distractors]),
        answer: ans,
      });
    });

    // Fill remaining up to 6 with global flag/clue questions
    const flagPicks = shuffle(FLAG_QUIZ_BANK);
    for (const item of flagPicks) {
      if (list.length >= 6) break;
      const distractors = shuffle(FLAG_QUIZ_BANK.map((f) => f.country).filter((c) => c !== item.country)).slice(0, 3);
      list.push({
        prompt: 'এই পতাকা ও সূত্রটি কোন দেশের?',
        badge: 'বিশ্ব মানচিত্র',
        flag: item.flag,
        subText: item.clue,
        options: shuffle([item.country, ...distractors]),
        answer: item.country,
      });
    }

    return shuffle(list);
  }, [members, seed]);

  const current = questions[idx];
  const finished = idx >= questions.length;

  const handlePick = (opt: string) => {
    if (picked || !current) return;
    setPicked(opt);
    if (opt === current.answer) {
      setScore((s) => {
        const next = s + 100;
        try {
          const prev = parseInt(localStorage.getItem('family_game_geo_best') || '0', 10) || 0;
          if (next > prev) localStorage.setItem('family_game_geo_best', String(next));
        } catch {}
        return next;
      });
      setCorrectCount((c) => c + 1);
      gameAudio.playCorrect(correctCount + 1);
    } else {
      gameAudio.playWrong();
    }
  };

  const handleNext = () => {
    if (idx + 1 >= questions.length) gameAudio.playVictory();
    setIdx((i) => i + 1);
    setPicked(null);
  };

  const handleRestart = () => {
    gameAudio.playSelect();
    setSeed((s) => s + 1);
    setIdx(0);
    setPicked(null);
    setScore(0);
    setCorrectCount(0);
  };

  return (
    <div className="w-full max-w-2xl mx-auto min-w-0">
      <div className="rounded-3xl bg-white border border-slate-200 shadow-[0_12px_36px_rgba(15,34,58,0.08)] overflow-hidden">
        <div className="bg-gradient-to-r from-[#062C30] via-[#05595B] to-[#0E7C86] text-white px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <button
              type="button"
              onClick={onBackToHub}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#F5DEAA] hover:text-white cursor-pointer"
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
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#F5D692]" />
            <h2 className="font-bn-display text-lg sm:text-xl font-bold">দেশ-বিদেশ চ্যালেঞ্জ</h2>
          </div>
        </div>

        <div className="p-5 sm:p-7">
          {finished ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-2xl mx-auto bg-gradient-to-br from-[#05595B] to-[#0F223A] text-[#F5D692] flex items-center justify-center shadow-lg">
                <Sparkles className="w-8 h-8" />
              </div>
              <h3 className="font-bn-display text-2xl font-bold text-[#0F223A]">ভ্রমণ সম্পন্ন!</h3>
              <p className="text-sm text-slate-600">
                {bnDigits(questions.length)}টির মধ্যে <strong>{bnDigits(correctCount)}</strong>টি সঠিক · মোট <strong>{bnDigits(score)}</strong> পয়েন্ট
              </p>
              <div className="flex justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#05595B] hover:bg-[#0E7C86] text-white text-xs sm:text-sm font-bold cursor-pointer"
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
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 font-bold">
                  {current.badge}
                </span>
                <span className="text-slate-500 font-semibold tabular-nums">
                  {bnDigits(idx + 1)} / {bnDigits(questions.length)}
                </span>
              </div>

              <div className="rounded-2xl bg-[#F4F9FA] border border-[#CDE3E6] p-5 text-center">
                <div className="text-5xl sm:text-6xl mb-2 select-none">{current.flag}</div>
                <h3 className="font-bn-display text-lg sm:text-xl font-bold text-[#0F223A] leading-snug">
                  {current.prompt}
                </h3>
                <p className="font-tiro text-xs sm:text-sm text-slate-600 mt-1">{current.subText}</p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {current.options.map((opt) => {
                  const isPicked = picked === opt;
                  const isRight = opt === current.answer;
                  let cls = 'bg-white border-slate-200 hover:border-[#0E7C86] text-[#0F223A]';
                  if (picked) {
                    if (isRight) cls = 'bg-emerald-50 border-emerald-600 text-emerald-900';
                    else if (isPicked) cls = 'bg-rose-50 border-rose-500 text-rose-900';
                    else cls = 'bg-white/60 border-slate-200 text-slate-400';
                  }
                  return (
                    <motion.button
                      key={opt}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      disabled={Boolean(picked)}
                      onClick={() => handlePick(opt)}
                      className={`p-3 rounded-2xl border-2 text-xs sm:text-sm font-bold transition cursor-pointer flex items-center justify-center gap-1.5 text-center ${cls}`}
                    >
                      {picked && isRight && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                      {picked && isPicked && !isRight && <X className="w-4 h-4 text-rose-600 shrink-0" />}
                      <span className="leading-snug break-words">{opt}</span>
                    </motion.button>
                  );
                })}
              </div>

              {picked && (
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-5 py-2.5 rounded-xl bg-[#0F223A] hover:bg-[#0E7C86] text-[#FCECC8] text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    {idx + 1 >= questions.length ? 'ফলাফল দেখুন' : 'পরবর্তী →'}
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
