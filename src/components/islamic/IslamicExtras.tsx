import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Search, RotateCcw, Volume2, VolumeX, CheckCircle2, Circle,
  Sparkles, Calculator, BookOpen, Compass, X, ChevronDown, ChevronUp, Heart
} from 'lucide-react';
import { asmaUlHusnaList } from '../../data/islamic/asmaUlHusnaData';
import { fivePillarsData, sixKalimasData, articlesOfFaith } from '../../data/islamic/pillarsKalimaData';
import { namazRakatChart, wuduFarzList, wuduSteps, tayammumGuide, essentialShortSurahs } from '../../data/islamic/namazWuduData';
import {
  tasbihPresets,
  dailyFamilySunnahList,
  twentyFiveProphetsData,
  seerahTimelineData,
  zakatEightCategories,
} from '../../data/islamic/tasbihSunnahData';

function playSoftClick(enabled: boolean) {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(420, ctx.currentTime + 0.04);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.055);
    window.setTimeout(() => ctx.close().catch(() => {}), 120);
  } catch {
    // ignore audio errors
  }
}

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function formatBDT(value: number) {
  return new Intl.NumberFormat('bn-BD', { maximumFractionDigits: 0 }).format(Math.max(0, Math.round(value)));
}

/* -------------------------------------------------------------------------- */
/* MODULE 8: ডিজিটাল তাসবিহ ও যিকির কাউন্টার                                   */
/* -------------------------------------------------------------------------- */
export const TasbihModule: React.FC<{ initialZikr?: { arabic: string; title: string; pronunciation: string; meaning: string } | null }> = ({
  initialZikr,
}) => {
  const [selectedId, setSelectedId] = useState<string>(initialZikr ? 'custom' : tasbihPresets[0].id);
  const [target, setTarget] = useState<number>(33);
  const [count, setCount] = useState<number>(0);
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [dailyTotal, setDailyTotal] = useState<number>(() => {
    try {
      const raw = localStorage.getItem('family_islamic_tasbih_daily');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.date === getTodayKey()) return Number(parsed.total) || 0;
      }
    } catch {}
    return 0;
  });

  useEffect(() => {
    if (initialZikr) {
      setSelectedId('custom');
      setCount(0);
    }
  }, [initialZikr]);

  const activeZikr = useMemo(() => {
    if (selectedId === 'custom' && initialZikr) {
      return {
        id: 'custom',
        title: initialZikr.title,
        arabic: initialZikr.arabic,
        pronunciation: initialZikr.pronunciation,
        meaning: initialZikr.meaning,
        defaultTarget: 33,
        virtue: 'আসমাউল হুসনা স্মরণ করে আল্লাহর নৈকট্য কামনা করুন।',
      };
    }
    return tasbihPresets.find((p) => p.id === selectedId) || tasbihPresets[0];
  }, [selectedId, initialZikr]);

  const handleSelectPreset = (id: string, defaultTarget: number) => {
    setSelectedId(id);
    setTarget(defaultTarget);
    setCount(0);
  };

  const handleTap = () => {
    const next = count + 1;
    setCount(next);
    const nextDaily = dailyTotal + 1;
    setDailyTotal(nextDaily);
    try {
      localStorage.setItem(
        'family_islamic_tasbih_daily',
        JSON.stringify({ date: getTodayKey(), total: nextDaily })
      );
    } catch {}
    playSoftClick(soundOn);
    try {
      if (target > 0 && next === target) {
        navigator.vibrate?.([30, 40, 60]);
      } else {
        navigator.vibrate?.(12);
      }
    } catch {}
  };

  const progress = target > 0 ? Math.min(1, count / target) : 0;
  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);
  const completed = target > 0 && count >= target;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="bg-emerald-950/80 rounded-3xl p-5 sm:p-8 border border-amber-400/30 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bn-display font-bold text-amber-100">
              ডিজিটাল তাসবিহ ও যিকির কাউন্টার
            </h2>
            <p className="text-xs sm:text-sm text-stone-300 mt-1">
              বৃত্তে ট্যাপ করে প্রশান্তচিত্তে যিকির গণনা করুন — আজকের মোট যিকির স্বয়ংক্রিয়ভাবে সংরক্ষিত হয়
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/35 border border-amber-400/30 text-xs text-amber-200 hover:bg-emerald-900/60 cursor-pointer"
            >
              {soundOn ? <Volume2 className="w-4 h-4 text-emerald-300" /> : <VolumeX className="w-4 h-4 text-stone-400" />}
              <span>{soundOn ? 'শব্দ চালু' : 'নিঃশব্দ'}</span>
            </button>
            <div className="px-3.5 py-1.5 rounded-xl bg-amber-400/15 border border-amber-400/35 text-xs text-amber-200 font-mono">
              আজকের মোট: <strong>{dailyTotal}</strong>
            </div>
          </div>
        </div>

        {/* Active Zikr Banner */}
        <div className="rounded-2xl bg-black/30 border border-amber-400/25 p-5 sm:p-6 text-center mb-6">
          <p className="font-arabic text-3xl sm:text-4xl text-amber-100 leading-loose select-all">
            {activeZikr.arabic}
          </p>
          <p className="font-tiro text-base sm:text-lg text-amber-200 font-semibold mt-2">
            {activeZikr.pronunciation}
          </p>
          <p className="text-xs sm:text-sm text-stone-300 mt-1">{activeZikr.meaning}</p>
          <p className="text-[11px] text-emerald-300/90 mt-2 italic">{activeZikr.virtue}</p>
        </div>

        {/* Circular Interactive Counter */}
        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={handleTap}
            className="relative w-56 h-56 sm:w-64 sm:h-64 rounded-full flex items-center justify-center cursor-pointer select-none active:scale-95 transition-transform focus:outline-none"
            aria-label="যিকির গণনা করতে ট্যাপ করুন"
          >
            <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 220 220">
              <circle
                cx="110"
                cy="110"
                r={radius}
                stroke="rgba(251, 191, 36, 0.16)"
                strokeWidth="12"
                fill="rgba(6, 44, 36, 0.85)"
              />
              {target > 0 && (
                <circle
                  cx="110"
                  cy="110"
                  r={radius}
                  stroke={completed ? '#34d399' : '#fbbf24'}
                  strokeWidth="12"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-200"
                />
              )}
            </svg>
            <div className="relative z-10 flex flex-col items-center">
              <span className="font-mono text-5xl sm:text-6xl font-bold text-amber-100 tabular-nums">
                {count}
              </span>
              <span className="text-xs text-amber-300/90 mt-1.5 font-medium">
                {target > 0 ? `লক্ষ্য: ${target}` : 'মুক্ত গণনা'}
              </span>
              <span className="text-[11px] text-emerald-300/90 mt-1">
                {completed ? 'আলহামদুলিল্লাহ! পূর্ণ হয়েছে' : 'ট্যাপ করুন'}
              </span>
            </div>
          </button>

          {/* Target & Reset Controls */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
            {[33, 34, 99, 100, 0].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setTarget(val)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  target === val
                    ? 'bg-amber-400 text-stone-950 border-amber-300'
                    : 'bg-black/30 text-amber-100/85 border-amber-400/25 hover:bg-emerald-900/50'
                }`}
              >
                {val === 0 ? 'অসীম' : `${val} বার`}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCount(0)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-400/35 text-xs text-rose-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>রিসেট</span>
            </button>
          </div>
        </div>
      </div>

      {/* Preset Zikr List */}
      <div className="bg-emerald-950/70 rounded-3xl p-5 sm:p-6 border border-amber-400/25">
        <h3 className="text-lg sm:text-xl font-bn-display font-bold text-amber-200 mb-4">
          যিকির নির্বাচন করুন
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {tasbihPresets.map((item) => {
            const active = selectedId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectPreset(item.id, item.defaultTarget)}
                className={`text-left rounded-2xl p-4 border transition cursor-pointer min-w-0 ${
                  active
                    ? 'bg-amber-400/20 border-amber-300 shadow-md'
                    : 'bg-black/25 border-amber-400/20 hover:border-amber-400/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <span className="font-bn-display font-bold text-sm text-amber-100">{item.title}</span>
                  <span className="text-[11px] font-mono text-amber-300 shrink-0">{item.defaultTarget}×</span>
                </div>
                <p className="font-arabic text-lg text-amber-200/95 leading-relaxed text-right">{item.arabic}</p>
                <p className="text-[11px] text-stone-300 mt-1 line-clamp-2">{item.meaning}</p>
              </button>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};

/* -------------------------------------------------------------------------- */
/* MODULE 9: আল্লাহর ৯৯টি নাম (আসমাউল হুসনা)                                    */
/* -------------------------------------------------------------------------- */
export const AsmaUlHusnaModule: React.FC<{
  onSendToTasbih: (item: { arabic: string; title: string; pronunciation: string; meaning: string }) => void;
}> = ({ onSendToTasbih }) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return asmaUlHusnaList;
    return asmaUlHusnaList.filter(
      (n) =>
        String(n.number).includes(q) ||
        n.arabic.includes(q) ||
        n.pronunciation.toLowerCase().includes(q) ||
        n.meaningBn.toLowerCase().includes(q) ||
        n.meaningEn.toLowerCase().includes(q) ||
        n.benefit.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="bg-emerald-950/75 rounded-3xl p-5 sm:p-6 border border-amber-400/30 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bn-display font-bold text-amber-100">
              আল্লাহর ৯৯টি গুণবাচক নাম (আসমাউল হুসনা)
            </h2>
            <p className="text-xs sm:text-sm text-stone-300 mt-1 font-tiro">
              “নিশ্চয়ই আল্লাহর ৯৯টি নাম আছে; যে ব্যক্তি এগুলো আয়ত্ত ও আমল করবে সে জান্নাতে প্রবেশ করবে।” (সহীহ বুখারী: ২৭৩৬)
            </p>
          </div>
          <span className="text-xs font-mono bg-amber-400/20 text-amber-200 border border-amber-400/35 px-3 py-1 rounded-xl">
            {filtered.length} / ৯৯টি নাম
          </span>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-amber-300 absolute left-3.5 top-3.5 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="নামের সংখ্যা, আরবি, উচ্চারণ বা বাংলা অর্থ দিয়ে খুঁজুন..."
            className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm bg-black/40 border border-amber-400/40 rounded-xl text-white placeholder:text-stone-400 focus:outline-none focus:border-amber-300"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-3.5 top-3 text-stone-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((item) => (
          <div
            key={item.number}
            className="bg-emerald-950/80 rounded-2xl p-5 border border-amber-400/25 hover:border-amber-300/65 transition shadow-md flex flex-col justify-between min-w-0"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className="font-mono text-xs font-bold text-amber-300 bg-amber-400/15 border border-amber-400/30 w-8 h-8 rounded-lg flex items-center justify-center shrink-0">
                  {item.number}
                </span>
                <span className="font-arabic text-2xl sm:text-3xl text-amber-100 leading-snug text-right">
                  {item.arabic}
                </span>
              </div>
              <h3 className="font-bn-display text-lg font-bold text-amber-100 mt-1">{item.pronunciation}</h3>
              <p className="text-sm font-semibold text-emerald-300">{item.meaningBn}</p>
              <p className="text-[11px] text-stone-400 italic">{item.meaningEn}</p>
              <p className="text-xs text-stone-300 mt-2.5 leading-relaxed border-t border-white/10 pt-2">
                {item.benefit}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onSendToTasbih({
                  arabic: `يَا ${item.arabic.replace(/^الْ?/, '')}`,
                  title: `ইয়া ${item.pronunciation.replace(/^আল-|^আর-|^আস-|^আশ-|^আয-|^আত-|^আন-|^আদ্ব-/, '')}`,
                  pronunciation: `ইয়া ${item.pronunciation.replace(/^আল-|^আর-|^আস-|^আশ-|^আয-|^আত-|^আন-|^আদ্ব-/, '')}`,
                  meaning: `হে ${item.meaningBn}!`,
                })
              }
              className="mt-3 pt-2 border-t border-amber-400/15 flex items-center justify-between text-[11px] text-amber-300 hover:text-amber-200 cursor-pointer"
            >
              <span>তাসবিহ কাউন্টারে যিকির করুন</span>
              <Sparkles className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </motion.div>
  );
};

/* -------------------------------------------------------------------------- */
/* MODULE 10: ইসলামের ৫ স্তম্ভ, ৬ কালিমা ও ঈমান                                */
/* -------------------------------------------------------------------------- */
export const PillarsKalimaModule: React.FC = () => {
  const [subTab, setSubTab] = useState<'kalima' | 'pillars' | 'faith'>('kalima');

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="bg-emerald-950/75 rounded-3xl p-5 sm:p-6 border border-amber-400/30 shadow-xl">
        <h2 className="text-2xl sm:text-3xl font-bn-display font-bold text-amber-100">
          ইসলামের ৫ স্তম্ভ, ৬ কালিমা ও ঈমান
        </h2>
        <p className="text-xs sm:text-sm text-stone-300 mt-1">
          শিশু-কিশোর ও পরিবারের সকলের শেখার জন্য আরবি, উচ্চারণ ও বাংলা অর্থসহ ইসলামের মূল ভিত্তিসমূহ
        </p>

        <div className="flex flex-wrap gap-2 mt-4">
          {[
            { id: 'kalima', label: '৬ কালিমা ও ঈমান' },
            { id: 'pillars', label: 'ইসলামের ৫ স্তম্ভ' },
            { id: 'faith', label: 'ঈমানের ৬ রুকন' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as 'kalima' | 'pillars' | 'faith')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition cursor-pointer ${
                subTab === t.id
                  ? 'bg-amber-400 text-stone-950 border-amber-300'
                  : 'bg-black/30 text-amber-100 border-amber-400/25 hover:bg-emerald-900/50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'kalima' && (
        <div className="space-y-4">
          {sixKalimasData.map((k) => (
            <div key={k.id} className="bg-emerald-950/80 rounded-2xl p-5 sm:p-6 border border-amber-400/30 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <span className="text-[11px] font-mono text-amber-300">{k.number}</span>
                  <h3 className="font-bn-display text-xl font-bold text-amber-100">{k.title}</h3>
                </div>
                <span className="text-xs text-emerald-300 bg-emerald-900/50 px-3 py-1 rounded-lg border border-emerald-500/30">
                  {k.subtitle}
                </span>
              </div>
              <div className="bg-black/35 rounded-xl p-4 border border-amber-400/20 text-right my-3">
                <p className="font-arabic text-2xl sm:text-3xl text-amber-100 leading-loose select-all">{k.arabic}</p>
              </div>
              <div className="space-y-2 text-xs sm:text-sm">
                <p className="bg-emerald-900/40 p-3 rounded-xl text-amber-100 font-medium">
                  <strong className="text-amber-300">উচ্চারণ:</strong> {k.pronunciation}
                </p>
                <p className="bg-emerald-900/30 p-3 rounded-xl text-stone-200 leading-relaxed font-tiro">
                  <strong className="text-amber-300">অর্থ:</strong> {k.meaning}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'pillars' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {fivePillarsData.map((p) => (
            <div key={p.number} className="bg-emerald-950/80 rounded-2xl p-5 sm:p-6 border border-amber-400/30 shadow-lg">
              <div className="flex items-start justify-between gap-3 mb-2">
                <span className="w-9 h-9 rounded-xl bg-amber-400 text-stone-950 font-bold flex items-center justify-center shrink-0">
                  {p.number}
                </span>
                <span className="font-arabic text-2xl text-amber-200">{p.arabic}</span>
              </div>
              <h3 className="font-bn-display text-xl font-bold text-amber-100 mb-1.5">{p.title}</h3>
              <p className="text-sm text-emerald-200 font-medium mb-2">{p.summary}</p>
              <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">{p.details}</p>
              <p className="text-[11px] font-mono text-amber-300/80 mt-3 pt-2 border-t border-white/10">
                সূত্র: {p.reference}
              </p>
            </div>
          ))}
        </div>
      )}

      {subTab === 'faith' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {articlesOfFaith.map((a) => (
            <div key={a.number} className="bg-emerald-950/80 rounded-2xl p-5 border border-amber-400/30 shadow-md">
              <span className="font-bn-display text-2xl font-bold text-amber-300/90">{a.number}</span>
              <h3 className="font-bn-display text-lg font-bold text-amber-100 mt-2 mb-1.5">{a.title}</h3>
              <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">{a.description}</p>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
};

/* -------------------------------------------------------------------------- */
/* MODULE 11: নামাজ, ওজু, তায়াম্মুম ও প্রয়োজনীয় সূরা                          */
/* -------------------------------------------------------------------------- */
export const NamazWuduModule: React.FC = () => {
  const [subTab, setSubTab] = useState<'rakat' | 'wudu' | 'surah'>('rakat');
  const [openSurahId, setOpenSurahId] = useState<string>('fatiha');

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="bg-emerald-950/75 rounded-3xl p-5 sm:p-6 border border-amber-400/30 shadow-xl">
        <h2 className="text-2xl sm:text-3xl font-bn-display font-bold text-amber-100">
          নামাজ, ওজু, তায়াম্মুম ও ছোট সূরা
        </h2>
        <p className="text-xs sm:text-sm text-stone-300 mt-1">
          পাঁচ ওয়াক্ত নামাজের রাকাত তালিকা, ওজু-তায়াম্মুমের সহীহ নিয়ম ও আয়াতুল কুরসীসহ প্রয়োজনীয় সূরাসমূহ
        </p>

        <div className="flex flex-wrap gap-2 mt-4">
          {[
            { id: 'rakat', label: 'নামাজের রাকাত চার্ট' },
            { id: 'wudu', label: 'ওজু ও তায়াম্মুম গাইড' },
            { id: 'surah', label: 'ছোট সূরা ও আয়াতুল কুরসী' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as 'rakat' | 'wudu' | 'surah')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition cursor-pointer ${
                subTab === t.id
                  ? 'bg-amber-400 text-stone-950 border-amber-300'
                  : 'bg-black/30 text-amber-100 border-amber-400/25 hover:bg-emerald-900/50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'rakat' && (
        <div className="space-y-3">
          {namazRakatChart.map((row) => (
            <div key={row.prayer} className="bg-emerald-950/80 rounded-2xl p-4 sm:p-5 border border-amber-400/25">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <h3 className="font-bn-display text-lg font-bold text-amber-100">{row.prayer}</h3>
                  <p className="text-xs text-stone-300">{row.timeHint}</p>
                </div>
                <span className="text-xs font-semibold bg-amber-400/20 text-amber-200 border border-amber-400/35 px-3 py-1 rounded-lg">
                  মোট: {row.total}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="bg-black/30 rounded-xl p-2.5 border border-white/5">
                  <span className="text-stone-400 block text-[10px]">ফরজের আগে সুন্নাত</span>
                  <strong className="text-amber-100">{row.sunnahBefore}</strong>
                </div>
                <div className="bg-emerald-900/50 rounded-xl p-2.5 border border-emerald-400/25">
                  <span className="text-emerald-300 block text-[10px]">ফরজ</span>
                  <strong className="text-white">{row.farz}</strong>
                </div>
                <div className="bg-black/30 rounded-xl p-2.5 border border-white/5">
                  <span className="text-stone-400 block text-[10px]">ফরজের পরে সুন্নাত</span>
                  <strong className="text-amber-100">{row.sunnahAfter}</strong>
                </div>
                <div className="bg-black/30 rounded-xl p-2.5 border border-white/5">
                  <span className="text-stone-400 block text-[10px]">নফল / বিতর</span>
                  <strong className="text-amber-100">{row.naflOrWitr}</strong>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'wudu' && (
        <div className="space-y-5">
          <div className="bg-emerald-950/80 rounded-2xl p-5 sm:p-6 border border-amber-400/30">
            <h3 className="font-bn-display text-xl font-bold text-amber-200 mb-3">ওজুর ৪টি ফরজ</h3>
            <ul className="space-y-2 text-xs sm:text-sm text-stone-200">
              {wuduFarzList.map((f, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {wuduSteps.map((s) => (
              <div key={s.step} className="bg-emerald-950/80 rounded-2xl p-4 sm:p-5 border border-amber-400/25">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-bold text-amber-300">ধাপ {s.step}</span>
                  <span className="text-[11px] bg-black/35 text-emerald-300 px-2.5 py-0.5 rounded-lg border border-emerald-400/25">
                    {s.count}
                  </span>
                </div>
                <h4 className="font-bn-display text-base font-bold text-amber-100 mb-1">{s.title}</h4>
                <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">{s.description}</p>
              </div>
            ))}
          </div>

          <div className="bg-amber-950/50 rounded-2xl p-5 sm:p-6 border border-amber-400/35">
            <h3 className="font-bn-display text-xl font-bold text-amber-200 mb-1.5">{tayammumGuide.title}</h3>
            <p className="text-xs sm:text-sm text-stone-300 mb-3">{tayammumGuide.when}</p>
            <ul className="space-y-2 text-xs sm:text-sm text-amber-50/90">
              {tayammumGuide.steps.map((st, idx) => (
                <li key={idx}>{st}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {subTab === 'surah' && (
        <div className="space-y-3">
          {essentialShortSurahs.map((s) => {
            const isOpen = openSurahId === s.id;
            return (
              <div key={s.id} className="bg-emerald-950/80 rounded-2xl border border-amber-400/30 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenSurahId(isOpen ? '' : s.id)}
                  className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div>
                    <h3 className="font-bn-display text-lg font-bold text-amber-100">{s.nameBn}</h3>
                    <p className="text-xs text-stone-300">{s.meaningTitle} · {s.surahNumber}</p>
                  </div>
                  {isOpen ? <ChevronUp className="w-5 h-5 text-amber-300 shrink-0" /> : <ChevronDown className="w-5 h-5 text-amber-300 shrink-0" />}
                </button>
                {isOpen && (
                  <div className="px-4 pb-5 sm:px-5 sm:pb-6 pt-2 border-t border-amber-400/15 space-y-3">
                    <div className="bg-black/35 rounded-xl p-4 border border-amber-400/20 text-right">
                      <p className="font-arabic text-2xl sm:text-3xl text-amber-100 leading-loose select-all">{s.arabic}</p>
                    </div>
                    <p className="bg-emerald-900/40 p-3.5 rounded-xl text-xs sm:text-sm text-amber-100 leading-relaxed">
                      <strong className="text-amber-300">উচ্চারণ:</strong> {s.pronunciation}
                    </p>
                    <p className="bg-emerald-900/30 p-3.5 rounded-xl text-xs sm:text-sm text-stone-200 leading-relaxed font-tiro">
                      <strong className="text-amber-300">বাংলা অর্থ:</strong> {s.meaning}
                    </p>
                    <p className="text-[11px] text-emerald-300 italic">ফযীলত: {s.virtue}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
};

/* -------------------------------------------------------------------------- */
/* MODULE 12: যাকাত ও সদকা ক্যালকুলেটর (BDT)                                    */
/* -------------------------------------------------------------------------- */
export const ZakatCalculatorModule: React.FC = () => {
  const [nisabBasis, setNisabBasis] = useState<'silver' | 'gold'>('silver');
  const [silverRatePerGram, setSilverRatePerGram] = useState<string>('180');
  const [goldRatePerGram, setGoldRatePerGram] = useState<string>('11500');
  const [cash, setCash] = useState<string>('');
  const [bank, setBank] = useState<string>('');
  const [goldValue, setGoldValue] = useState<string>('');
  const [silverValue, setSilverValue] = useState<string>('');
  const [investments, setInvestments] = useState<string>('');
  const [businessStock, setBusinessStock] = useState<string>('');
  const [debts, setDebts] = useState<string>('');

  const n = (v: string) => {
    const parsed = parseFloat(v);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  };

  const totalAssets = n(cash) + n(bank) + n(goldValue) + n(silverValue) + n(investments) + n(businessStock);
  const totalDebts = n(debts);
  const netWealth = Math.max(0, totalAssets - totalDebts);
  const nisabAmount =
    nisabBasis === 'silver' ? 612.36 * n(silverRatePerGram) : 87.48 * n(goldRatePerGram);
  const isEligible = nisabAmount > 0 && netWealth >= nisabAmount;
  const zakatDue = isEligible ? netWealth * 0.025 : 0;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="bg-emerald-950/80 rounded-3xl p-5 sm:p-8 border border-amber-400/30 shadow-xl">
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-2xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center text-amber-300 shrink-0">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-2xl sm:text-3xl font-bn-display font-bold text-amber-100">
              যাকাত ও সদকা ক্যালকুলেটর (BDT)
            </h2>
            <p className="text-xs sm:text-sm text-stone-300">
              বর্তমান বাজারদর অনুযায়ী নিসাব ও বার্ষিক ২.৫% যাকাত সহজে হিসাব করুন
            </p>
          </div>
        </div>

        {/* Nisab Basis Switch */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
          <button
            type="button"
            onClick={() => setNisabBasis('silver')}
            className={`text-left p-3.5 rounded-2xl border transition cursor-pointer ${
              nisabBasis === 'silver'
                ? 'bg-amber-400/20 border-amber-300'
                : 'bg-black/25 border-white/10 hover:border-amber-400/40'
            }`}
          >
            <div className="text-xs font-bold text-amber-100">রুপার নিসাব (৬১২.৩৬ গ্রাম / ৫২.৫ তোলা)</div>
            <div className="text-[11px] text-emerald-300 mt-0.5">দরিদ্রদের জন্য অধিক কল্যাণকর (প্রচলিত ফতোয়া)</div>
          </button>
          <button
            type="button"
            onClick={() => setNisabBasis('gold')}
            className={`text-left p-3.5 rounded-2xl border transition cursor-pointer ${
              nisabBasis === 'gold'
                ? 'bg-amber-400/20 border-amber-300'
                : 'bg-black/25 border-white/10 hover:border-amber-400/40'
            }`}
          >
            <div className="text-xs font-bold text-amber-100">সোনার নিসাব (৮৭.৪৮ গ্রাম / ৭.৫ তোলা)</div>
            <div className="text-[11px] text-stone-300 mt-0.5">শুধু স্বর্ণের মানদণ্ডে হিসাব করতে চাইলে</div>
          </button>
        </div>

        {/* Editable Rate */}
        <div className="mb-6">
          <label className="block text-xs font-semibold text-amber-200 mb-1.5">
            {nisabBasis === 'silver' ? 'প্রতি গ্রাম রুপার বর্তমান দাম (টাকা)' : 'প্রতি গ্রাম সোনার বর্তমান দাম (টাকা)'}
          </label>
          <input
            type="number"
            min="0"
            value={nisabBasis === 'silver' ? silverRatePerGram : goldRatePerGram}
            onChange={(e) =>
              nisabBasis === 'silver' ? setSilverRatePerGram(e.target.value) : setGoldRatePerGram(e.target.value)
            }
            className="w-full sm:w-64 bg-black/40 border border-amber-400/40 rounded-xl px-3.5 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-amber-300"
          />
          <span className="block sm:inline sm:ml-3 mt-1.5 text-xs text-amber-200/90 font-mono">
            আনুমানিক নিসাব: ৳ {formatBDT(nisabAmount)}
          </span>
        </div>

        {/* Asset Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            ['হাতে থাকা নগদ টাকা (৳)', cash, setCash],
            ['ব্যাংক ব্যালেন্স / সঞ্চয় (৳)', bank, setBank],
            ['স্বর্ণের বর্তমান মূল্য (৳)', goldValue, setGoldValue],
            ['রুপার বর্তমান মূল্য (৳)', silverValue, setSilverValue],
            ['ব্যবসায়িক পণ্য / স্টক (৳)', businessStock, setBusinessStock],
            ['বিনিয়োগ ও পাওনা টাকা (৳)', investments, setInvestments],
          ].map(([label, val, setter]) => (
            <div key={label as string}>
              <label className="block text-xs text-stone-200 mb-1">{label as string}</label>
              <input
                type="number"
                min="0"
                placeholder="০"
                value={val as string}
                onChange={(e) => (setter as React.Dispatch<React.SetStateAction<string>>)(e.target.value)}
                className="w-full bg-black/40 border border-amber-400/30 rounded-xl px-3.5 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-amber-300"
              />
            </div>
          ))}
        </div>

        <div className="mt-4 max-w-sm">
          <label className="block text-xs text-rose-200 mb-1">বিয়োগ: তাৎক্ষণিক ঋণ ও দেনা (৳)</label>
          <input
            type="number"
            min="0"
            placeholder="০"
            value={debts}
            onChange={(e) => setDebts(e.target.value)}
            className="w-full bg-black/40 border border-rose-400/35 rounded-xl px-3.5 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-rose-300"
          />
        </div>

        {/* Live Result Summary */}
        <div className="mt-6 rounded-2xl bg-black/40 border border-amber-400/40 p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
          <div>
            <span className="text-[11px] text-stone-400 block">মোট যাকাতযোগ্য সম্পদ</span>
            <span className="font-mono text-xl font-bold text-amber-100 tabular-nums">৳ {formatBDT(netWealth)}</span>
          </div>
          <div>
            <span className="text-[11px] text-stone-400 block">অবস্থা (১ চান্দ্রবর্ষ পূর্ণ হলে)</span>
            <span className={`text-sm font-bold inline-block mt-1 ${isEligible ? 'text-emerald-300' : 'text-stone-300'}`}>
              {isEligible ? 'যাকাত প্রদেয় (নিসাব পূর্ণ)' : 'নিসাবের নিচে'}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-amber-300 block">প্রদেয় যাকাত (২.৫%)</span>
            <span className="font-mono text-2xl font-bold text-amber-300 tabular-nums">৳ {formatBDT(zakatDue)}</span>
          </div>
        </div>
        <p className="text-[11px] text-stone-400 mt-3 italic">
          দ্রষ্টব্য: এটি একটি প্রাথমিক সহায়ক হিসাব। জটিল ব্যবসায়িক বা যৌথ সম্পদের ক্ষেত্রে অভিজ্ঞ আলেম বা মুফতির পরামর্শ নিন।
        </p>
      </div>

      {/* 8 Eligible Recipients */}
      <div className="bg-emerald-950/75 rounded-3xl p-5 sm:p-6 border border-amber-400/25">
        <h3 className="font-bn-display text-xl font-bold text-amber-200 mb-1">
          যাকাত প্রদানের ৮টি খাত (সূরা আত-তাওবা ৯:৬০)
        </h3>
        <p className="text-xs text-stone-300 mb-4">আল্লাহ তাআলা কুরআনে যাকাতের অর্থ ব্যয়ের ৮টি সুনির্দিষ্ট খাত নির্ধারণ করেছেন:</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {zakatEightCategories.map((c) => (
            <div key={c.num} className="bg-black/30 rounded-2xl p-4 border border-amber-400/20">
              <span className="text-xs font-bold text-amber-300">{c.num}. {c.name}</span>
              <p className="text-[11px] text-stone-300 mt-1 leading-relaxed">{c.meaning}</p>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
};

/* -------------------------------------------------------------------------- */
/* MODULE 13: পারিবারিক সুন্নাহ, সীরাহ ও ২৫ নবী                                */
/* -------------------------------------------------------------------------- */
export const SunnahSeerahModule: React.FC = () => {
  const [subTab, setSubTab] = useState<'sunnah' | 'seerah' | 'prophets'>('sunnah');
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('family_islamic_sunnah_checks');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.date === getTodayKey() && Array.isArray(parsed.ids)) return parsed.ids;
      }
    } catch {}
    return [];
  });

  const toggleSunnah = (id: string) => {
    const next = checkedIds.includes(id) ? checkedIds.filter((x) => x !== id) : [...checkedIds, id];
    setCheckedIds(next);
    try {
      localStorage.setItem(
        'family_islamic_sunnah_checks',
        JSON.stringify({ date: getTodayKey(), ids: next })
      );
    } catch {}
  };

  const pct = Math.round((checkedIds.length / dailyFamilySunnahList.length) * 100);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="bg-emerald-950/75 rounded-3xl p-5 sm:p-6 border border-amber-400/30 shadow-xl">
        <h2 className="text-2xl sm:text-3xl font-bn-display font-bold text-amber-100">
          পারিবারিক সুন্নাহ, সীরাহ ও নবীগণ
        </h2>
        <p className="text-xs sm:text-sm text-stone-300 mt-1">
          দৈনন্দিন পারিবারিক সুন্নাহ আমল চেকলিস্ট, মহানবী (সা.)-এর জীবনীর গুরুত্বপূর্ণ অধ্যায় ও কুরআনে উল্লিখিত ২৫ জন নবী
        </p>

        <div className="flex flex-wrap gap-2 mt-4">
          {[
            { id: 'sunnah', label: 'দৈনিক সুন্নাহ চেকলিস্ট' },
            { id: 'seerah', label: 'সীরাহ টাইমলাইন' },
            { id: 'prophets', label: '২৫ জন নবী (আ.)' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as 'sunnah' | 'seerah' | 'prophets')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition cursor-pointer ${
                subTab === t.id
                  ? 'bg-amber-400 text-stone-950 border-amber-300'
                  : 'bg-black/30 text-amber-100 border-amber-400/25 hover:bg-emerald-900/50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'sunnah' && (
        <div className="space-y-4">
          <div className="bg-emerald-950/80 rounded-2xl p-4 sm:p-5 border border-amber-400/30">
            <div className="flex items-center justify-between text-xs sm:text-sm mb-2">
              <span className="text-amber-200 font-semibold flex items-center gap-1.5">
                <Heart className="w-4 h-4 text-emerald-400" />
                আজকের পারিবারিক সুন্নাহ অগ্রগতি
              </span>
              <span className="font-mono text-amber-300">{checkedIds.length} / {dailyFamilySunnahList.length} ({pct}%)</span>
            </div>
            <div className="w-full h-2 rounded-full bg-black/40 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-amber-300 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {dailyFamilySunnahList.map((s) => {
              const checked = checkedIds.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleSunnah(s.id)}
                  className={`text-left rounded-2xl p-4 border transition cursor-pointer flex items-start gap-3 ${
                    checked
                      ? 'bg-emerald-900/60 border-emerald-400/55'
                      : 'bg-emerald-950/80 border-amber-400/25 hover:border-amber-400/50'
                  }`}
                >
                  {checked ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-5 h-5 text-stone-500 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <span className="text-[10px] text-amber-300 font-semibold">{s.category}</span>
                    <h4 className={`font-bn-display font-bold text-sm sm:text-base ${checked ? 'text-emerald-200 line-through' : 'text-amber-100'}`}>
                      {s.title}
                    </h4>
                    <p className="text-xs text-stone-300 mt-0.5 leading-relaxed">{s.detail}</p>
                    <span className="text-[10px] font-mono text-amber-300/75 mt-1 block">{s.reference}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'seerah' && (
        <div className="space-y-3">
          {seerahTimelineData.map((m, i) => (
            <div key={i} className="bg-emerald-950/80 rounded-2xl p-5 border border-amber-400/25 flex flex-col sm:flex-row sm:items-start gap-3">
              <span className="font-mono text-xs font-bold text-stone-950 bg-amber-400 px-3 py-1 rounded-lg shrink-0 w-fit">
                {m.year}
              </span>
              <div className="min-w-0">
                <h3 className="font-bn-display text-lg font-bold text-amber-100">{m.title}</h3>
                <p className="text-xs sm:text-sm text-stone-300 mt-1 leading-relaxed font-tiro">{m.summary}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'prophets' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {twentyFiveProphetsData.map((p) => (
            <div key={p.number} className="bg-emerald-950/80 rounded-2xl p-4 border border-amber-400/25 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2 mb-1">
                <span className="font-mono text-[11px] font-bold text-amber-300 bg-amber-400/15 px-2 py-0.5 rounded">
                  {p.number}
                </span>
                <span className="font-arabic text-xl text-amber-100">{p.nameAr}</span>
              </div>
              <h4 className="font-bn-display text-base font-bold text-amber-100 mt-1">{p.nameBn}</h4>
              <p className="text-xs text-stone-300 mt-0.5">{p.title}</p>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
};

// Re-export unused icons suppression
void BookOpen;
void Compass;
