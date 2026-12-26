import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, RotateCcw, Sparkles, Volume2, VolumeX, Check, X, Flame, BookOpen } from 'lucide-react';
import { gameAudio } from './gameAudio';

interface HeritageTriviaGameProps {
  onBackToHub: () => void;
}

interface TriviaQuestion {
  cat: 'ইসলামিক' | 'বাংলাদেশ' | 'সাহিত্য ও সংস্কৃতি' | 'মজার ধাঁধা';
  q: string;
  options: string[];
  answer: number;
  note: string;
}

const QUESTION_BANK: TriviaQuestion[] = [
  // ইসলামিক
  { cat: 'ইসলামিক', q: 'পবিত্র কুরআনে মোট কতটি সূরা আছে?', options: ['১১৪টি', '১১০টি', '১১২টি', '১২৪টি'], answer: 0, note: 'পবিত্র কুরআনে ১১৪টি সূরা ও ৩০টি পারা রয়েছে।' },
  { cat: 'ইসলামিক', q: 'ইসলামের প্রথম খলিফা কে ছিলেন?', options: ['হযরত উমর (রা.)', 'হযরত আবু বকর (রা.)', 'হযরত আলী (রা.)', 'হযরত উসমান (রা.)'], answer: 1, note: 'হযরত আবু বকর সিদ্দিক (রা.) ছিলেন ইসলামের প্রথম খলিফা।' },
  { cat: 'ইসলামিক', q: 'কুরআনের কোন সূরাকে “কুরআনের হৃদয়” বলা হয়?', options: ['সূরা ফাতিহা', 'সূরা ইখলাস', 'সূরা ইয়াসিন', 'সূরা মুলক'], answer: 2, note: 'সূরা ইয়াসিনকে কুরআনের হৃদয় বলা হয়।' },
  { cat: 'ইসলামিক', q: 'পবিত্র কুরআনের সর্ববৃহৎ সূরা কোনটি?', options: ['সূরা নিসা', 'সূরা বাকারা', 'সূরা মায়িদা', 'সূরা আনআম'], answer: 1, note: 'সূরা আল-বাকারায় মোট ২৮৬টি আয়াত আছে।' },
  { cat: 'ইসলামিক', q: 'কোন মাসে পবিত্র কুরআন অবতীর্ণ হয়েছে?', options: ['শাবান', 'শাওয়াল', 'রমজান', 'মহররম'], answer: 2, note: 'পবিত্র রমজান মাসের লাইলাতুল কদরে কুরআন নাজিল শুরু হয়।' },
  { cat: 'ইসলামিক', q: 'হজ ইসলামের কততম স্তম্ভ?', options: ['তৃতীয়', 'চতুর্থ', 'পঞ্চম', 'দ্বিতীয়'], answer: 2, note: 'সামর্থ্যবানদের জন্য হজ ইসলামের পঞ্চম স্তম্ভ।' },
  { cat: 'ইসলামিক', q: 'ইসলামের প্রথম মুয়াজ্জিন কে ছিলেন?', options: ['হযরত বেলাল (রা.)', 'হযরত সালমান (রা.)', 'হযরত হামজা (রা.)', 'হযরত জায়েদ (রা.)'], answer: 0, note: 'হযরত বেলাল (রা.) ছিলেন মসজিদে নববীর প্রথম মুয়াজ্জিন।' },
  { cat: 'ইসলামিক', q: 'নামাজের আগে পবিত্রতা অর্জনের জন্য কী করতে হয়?', options: ['তাশাহুদ', 'ওযু', 'ইকামত', 'রুকু'], answer: 1, note: 'নামাজ শুদ্ধ হওয়ার পূর্বশর্ত হলো ওযু বা প্রয়োজনে তায়াম্মুম।' },
  // বাংলাদেশ
  { cat: 'বাংলাদেশ', q: 'বাংলাদেশের জাতীয় ফুল কোনটি?', options: ['গোলাপ', 'শাপলা', 'কদম', 'শিউলি'], answer: 1, note: 'সাদা শাপলা বাংলাদেশের জাতীয় ফুল।' },
  { cat: 'বাংলাদেশ', q: 'সুন্দরবন কোন দুটি নদীর মোহনা অঞ্চলে বিস্তৃত?', options: ['পদ্মা-মেঘনা', 'গঙ্গা-ব্রহ্মপুত্র-মেঘনা', 'কর্ণফুলী-সাঙ্গু', 'তিস্তা-ধরলা'], answer: 1, note: 'সুন্দরবন বিশ্বের বৃহত্তম ম্যানগ্রোভ বন।' },
  { cat: 'বাংলাদেশ', q: 'আন্তর্জাতিক মাতৃভাষা দিবস কবে?', options: ['২৬ মার্চ', '২১ ফেব্রুয়ারি', '১৬ ডিসেম্বর', '১৪ এপ্রিল'], answer: 1, note: '১৯৫২ সালের ভাষা আন্দোলনের স্মরণে ইউনেস্কো দিনটি ঘোষণা করে।' },
  { cat: 'বাংলাদেশ', q: 'বাংলাদেশের জাতীয় পাখি কোনটি?', options: ['টিয়া', 'দোয়েল', 'ময়না', 'কাকাতুয়া'], answer: 1, note: 'দোয়েল আমাদের জাতীয় পাখি।' },
  { cat: 'বাংলাদেশ', q: 'বাংলাদেশের দীর্ঘতম সমুদ্র সৈকত কোথায়?', options: ['কুয়াকাটা', 'সেন্টমার্টিন', 'কক্সবাজার', 'ইনানী'], answer: 2, note: 'কক্সবাজার বিশ্বের অন্যতম দীর্ঘ অবিচ্ছিন্ন সমুদ্র সৈকত।' },
  { cat: 'বাংলাদেশ', q: 'পহেলা বৈশাখ কোন মাসের প্রথম দিন?', options: ['চৈত্র', 'বৈশাখ', 'জ্যৈষ্ঠ', 'ফাল্গুন'], answer: 1, note: 'বাংলা নববর্ষের প্রথম মাস বৈশাখ।' },
  // সাহিত্য ও সংস্কৃতি
  { cat: 'সাহিত্য ও সংস্কৃতি', q: '“বিদ্রোহী” কবিতার রচয়িতা কে?', options: ['রবীন্দ্রনাথ ঠাকুর', 'কাজী নজরুল ইসলাম', 'জসীমউদ্দীন', 'জীবনানন্দ দাশ'], answer: 1, note: 'জাতীয় কবি কাজী নজরুল ইসলাম এই অমর কবিতা রচনা করেন।' },
  { cat: 'সাহিত্য ও সংস্কৃতি', q: 'বাংলাদেশের জাতীয় সংগীতের রচয়িতা কে?', options: ['রবীন্দ্রনাথ ঠাকুর', 'সত্যেন্দ্রনাথ দত্ত', 'সুকান্ত ভট্টাচার্য', 'মাইকেল মধুসূদন'], answer: 0, note: '“আমার সোনার বাংলা” রবীন্দ্রনাথ ঠাকুর রচনা করেছেন।' },
  { cat: 'সাহিত্য ও সংস্কৃতি', q: '“নকশী কাঁথার মাঠ” কে লিখেছেন?', options: ['কাজী নজরুল', 'জসীমউদ্দীন', 'আহসান হাবীব', 'শামসুর রাহমান'], answer: 1, note: 'পল্লীকবি জসীমউদ্দীনের বিখ্যাত কাব্যগ্রন্থ।' },
  { cat: 'সাহিত্য ও সংস্কৃতি', q: 'বাংলা বর্ণমালায় মোট কয়টি স্বরবর্ণ আছে?', options: ['৯টি', '১০টি', '১১টি', '১২টি'], answer: 2, note: 'অ থেকে ঔ পর্যন্ত মোট ১১টি স্বরবর্ণ।' },
  { cat: 'সাহিত্য ও সংস্কৃতি', q: 'নবান্ন উৎসব সাধারণত কোন ঋতুতে পালিত হয়?', options: ['গ্রীষ্ম', 'বর্ষা', 'হেমন্ত', 'বসন্ত'], answer: 2, note: 'নতুন আমন ধান ঘরে তোলার আনন্দে হেমন্তে নবান্ন হয়।' },
  // মজার ধাঁধা
  { cat: 'মজার ধাঁধা', q: 'কোন জিনিস যত বাড়ে, ততই কমে?', options: ['বয়স', 'জ্ঞান', 'আলো', 'পানি'], answer: 0, note: 'বয়স বাড়লে বাকি জীবনের সময় কমে!' },
  { cat: 'মজার ধাঁধা', q: 'চার পা আছে, তবু হাঁটতে পারে না — সেটা কী?', options: ['ঘোড়া', 'চেয়ার / টেবিল', 'গাড়ি', 'পাখি'], answer: 1, note: 'চেয়ার বা টেবিলের চারটি পা থাকলেও হাঁটতে পারে না।' },
  { cat: 'মজার ধাঁধা', q: 'যতই ধোয়া হয়, ততই নোংরা হয় কী?', options: ['কাপড়', 'পানি', 'থালা', 'চুল'], answer: 1, note: 'পানি দিয়ে কিছু ধুলে পানিটাই নোংরা হয়ে যায়!' },
  { cat: 'মজার ধাঁধা', q: 'কোন জিনিস ভাঙে, তবু হাতে ধরা যায় না?', options: ['কাচ', 'মন বা প্রতিশ্রুতি', 'ডিম', 'মাটি'], answer: 1, note: 'কথা, মন বা প্রতিশ্রুতি ভাঙা যায় কিন্তু ধরা যায় না।' },
  { cat: 'মজার ধাঁধা', q: 'দিনে ঘুমায়, রাতে জাগে — আকাশে উড়ে যায়, কে?', options: ['চিল', 'বাদুড়', 'মোরগ', 'কাক'], answer: 1, note: 'বাদুড় নিশাচর প্রাণী।' },
  { cat: 'মজার ধাঁধা', q: 'একটি পরিবারে ৪ ভাইয়ের ১টি করে বোন থাকলে মোট সন্তান কয়জন?', options: ['৮ জন', '৫ জন', '৬ জন', '৪ জন'], answer: 1, note: 'বোন তো সবার একই জন — তাই ৪ + ১ = ৫ জন!' },
];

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

type CatFilter = 'সব' | TriviaQuestion['cat'];

export const HeritageTriviaGame: React.FC<HeritageTriviaGameProps> = ({ onBackToHub }) => {
  const [category, setCategory] = useState<CatFilter>('সব');
  const [seed, setSeed] = useState(0);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [hiddenOptions, setHiddenOptions] = useState<number[]>([]);
  const [lifelineUsed, setLifelineUsed] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [isMuted, setIsMuted] = useState(() => gameAudio.getIsMuted());

  const deck = useMemo(() => {
    const pool = category === 'সব' ? QUESTION_BANK : QUESTION_BANK.filter((q) => q.cat === category);
    return shuffle(pool).slice(0, Math.min(8, pool.length));
  }, [category, seed]);

  const current = deck[idx];
  const finished = idx >= deck.length;

  useEffect(() => {
    if (finished || picked !== null || !current) return;
    if (timeLeft <= 0) {
      setPicked(-1);
      setStreak(0);
      gameAudio.playWrong();
      return;
    }
    const t = window.setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [timeLeft, picked, finished, current]);

  const startFresh = (nextCat: CatFilter = category) => {
    gameAudio.playSelect();
    setCategory(nextCat);
    setSeed((s) => s + 1);
    setIdx(0);
    setPicked(null);
    setHiddenOptions([]);
    setLifelineUsed(false);
    setScore(0);
    setStreak(0);
    setTimeLeft(15);
  };

  const handlePick = (optIdx: number) => {
    if (picked !== null || !current) return;
    setPicked(optIdx);
    if (optIdx === current.answer) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      const pts = 100 + timeLeft * 4 + Math.min(nextStreak - 1, 4) * 20;
      setScore((s) => {
        const next = s + pts;
        try {
          const prev = parseInt(localStorage.getItem('family_game_trivia_best') || '0', 10) || 0;
          if (next > prev) localStorage.setItem('family_game_trivia_best', String(next));
        } catch {}
        return next;
      });
      gameAudio.playCorrect(nextStreak);
    } else {
      setStreak(0);
      gameAudio.playWrong();
    }
  };

  const useFiftyFifty = () => {
    if (lifelineUsed || !current || picked !== null) return;
    const wrong = shuffle([0, 1, 2, 3].filter((i) => i !== current.answer)).slice(0, 2);
    setHiddenOptions(wrong);
    setLifelineUsed(true);
    gameAudio.playSelect();
  };

  const nextQuestion = () => {
    if (idx + 1 >= deck.length) gameAudio.playVictory();
    setIdx((i) => i + 1);
    setPicked(null);
    setHiddenOptions([]);
    setTimeLeft(15);
  };

  return (
    <div className="w-full max-w-2xl mx-auto min-w-0">
      <div className="rounded-3xl bg-white border border-slate-200 shadow-[0_12px_36px_rgba(15,34,58,0.08)] overflow-hidden">
        <div className="bg-gradient-to-r from-[#064E3B] via-[#065F46] to-[#0F223A] text-white px-4 sm:px-6 py-4">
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
              {streak > 1 && (
                <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-300">
                  <Flame className="w-3.5 h-3.5" /> {bnDigits(streak)}x
                </span>
              )}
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

          <div className="flex items-center gap-2 mb-3">
            <BookOpen className="w-5 h-5 text-[#F5D692]" />
            <h2 className="font-bn-display text-lg sm:text-xl font-bold">পারিবারিক আড্ডা কুইজ</h2>
          </div>

          {/* Category filter pills */}
          <div className="flex flex-wrap gap-1.5">
            {(['সব', 'ইসলামিক', 'বাংলাদেশ', 'সাহিত্য ও সংস্কৃতি', 'মজার ধাঁধা'] as CatFilter[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => startFresh(cat)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                  category === cat
                    ? 'bg-[#E8C99B] text-[#064E3B]'
                    : 'bg-white/12 text-white/85 hover:bg-white/20'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 sm:p-6">
          {finished ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-2xl mx-auto bg-gradient-to-br from-emerald-700 to-[#0F223A] text-[#F5D692] flex items-center justify-center shadow-lg">
                <Sparkles className="w-8 h-8" />
              </div>
              <h3 className="font-bn-display text-2xl font-bold text-[#0F223A]">মাশাআল্লাহ, দারুণ খেলেছেন!</h3>
              <p className="text-sm text-slate-600">
                মোট স্কোর: <strong className="text-emerald-700">{bnDigits(score)} পয়েন্ট</strong>
              </p>
              <div className="flex justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => startFresh(category)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold cursor-pointer"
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
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
                  {current.cat} · {bnDigits(idx + 1)}/{bnDigits(deck.length)}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={lifelineUsed || picked !== null}
                    onClick={useFiftyFifty}
                    className="px-2.5 py-1 rounded-full border border-amber-300 bg-amber-50 text-amber-900 font-bold disabled:opacity-35 cursor-pointer"
                  >
                    ৫০:৫০
                  </button>
                  <span
                    className={`px-2.5 py-1 rounded-full font-bold tabular-nums ${
                      timeLeft <= 5 ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-[#0F223A]'
                    }`}
                  >
                    {bnDigits(timeLeft)}s
                  </span>
                </div>
              </div>

              <h3 className="font-bn-display text-lg sm:text-xl font-bold text-[#0F223A] leading-snug p-4 rounded-2xl bg-[#F4F8F6] border border-emerald-100">
                {current.q}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {current.options.map((opt, optIdx) => {
                  if (hiddenOptions.includes(optIdx)) return <div key={optIdx} className="hidden sm:block" />;
                  const isRight = optIdx === current.answer;
                  const isPicked = picked === optIdx;
                  let cls = 'bg-white border-slate-200 hover:border-emerald-500 text-[#0F223A]';
                  if (picked !== null) {
                    if (isRight) cls = 'bg-emerald-50 border-emerald-600 text-emerald-900';
                    else if (isPicked) cls = 'bg-rose-50 border-rose-500 text-rose-900';
                    else cls = 'bg-slate-50 border-slate-200 text-slate-400';
                  }
                  return (
                    <motion.button
                      key={optIdx}
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      disabled={picked !== null}
                      onClick={() => handlePick(optIdx)}
                      className={`p-3.5 rounded-2xl border-2 text-left text-sm font-bold transition cursor-pointer flex items-center justify-between gap-2 ${cls}`}
                    >
                      <span className="leading-snug">{opt}</span>
                      {picked !== null && isRight && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                      {picked !== null && isPicked && !isRight && <X className="w-4 h-4 text-rose-600 shrink-0" />}
                    </motion.button>
                  );
                })}
              </div>

              {picked !== null && (
                <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <p className="font-tiro text-xs sm:text-sm text-slate-700 flex-1 min-w-0">
                    💡 {current.note}
                  </p>
                  <button
                    type="button"
                    onClick={nextQuestion}
                    className="px-4 py-2 rounded-xl bg-[#0F223A] hover:bg-emerald-800 text-[#FCECC8] text-xs font-bold cursor-pointer shrink-0"
                  >
                    {idx + 1 >= deck.length ? 'ফলাফল' : 'পরবর্তী →'}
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
