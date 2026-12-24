import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Sparkles, Key, Lock, Unlock, RotateCcw, ArrowLeft, Heart, Award } from 'lucide-react';
import { Member } from '../../../types';
import { sounds } from './soundEffects';

interface TrunkCutsceneProps {
  score: number;
  totalCoins: number;
  members: Member[];
  onPlayAgain: () => void;
  onBackToHub: () => void;
}

export const TrunkCutscene: React.FC<TrunkCutsceneProps> = ({
  totalCoins,
  members,
  onPlayAgain,
  onBackToHub,
}) => {
  const [stage, setStage] = useState<'merging' | 'unlocking' | 'opened'>('merging');

  // Trigger stage transitions, sound effects, and confetti
  useEffect(() => {
    sounds.playKeyPiece();

    const t1 = setTimeout(() => {
      setStage('unlocking');
      sounds.playTrunkUnlock();
    }, 2200);

    const t2 = setTimeout(() => {
      setStage('opened');
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#D4AF37', '#F59E0B', '#10B981', '#FAF5FF'],
        });
      } catch {}
    }, 4500);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  // Pick grandfather or eldest ancestor from members list
  const grandfather = members.find((m) => m.type === 'grandpa') || members[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F223A]/75 overflow-y-auto">
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 text-center shadow-xl relative my-auto min-w-0">
        {stage !== 'opened' && (
          <div className="py-6">
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#0F223A] mb-2 break-words">
              {stage === 'merging' ? 'চাবির ৪টি খণ্ড একত্রিত হচ্ছে...' : 'পুরনো সিন্দুক খোলা হচ্ছে...'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mb-6 break-words">
              চার প্রজন্ম পেরিয়ে হারানো চাবিটি পূর্ণাঙ্গ রূপ পাচ্ছে।
            </p>

            <div className="relative w-40 h-40 mx-auto flex items-center justify-center">
              {stage === 'merging' ? (
                [0, 1, 2, 3].map((idx) => {
                  const angles = [0, 90, 180, 270];
                  const angle = (angles[idx] * Math.PI) / 180;
                  const r = 44;
                  return (
                    <motion.div
                      key={idx}
                      initial={{
                        x: Math.cos(angle) * r,
                        y: Math.sin(angle) * r,
                        opacity: 0.75,
                        scale: 0.85,
                      }}
                      animate={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                      transition={{ duration: 1.7, ease: 'easeInOut' }}
                      className="absolute w-10 h-10 rounded-full bg-amber-100 border border-amber-400 flex items-center justify-center text-amber-800"
                    >
                      <Key className="w-5 h-5 rotate-45" />
                    </motion.div>
                  );
                })
              ) : (
                <motion.div
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="flex flex-col items-center"
                >
                  <motion.div
                    animate={{ rotate: [0, -8, 8, -4, 0] }}
                    transition={{ duration: 1.0 }}
                    className="w-20 h-20 rounded-2xl bg-[#0F223A] flex items-center justify-center text-white mb-2"
                  >
                    <Unlock className="w-10 h-10" />
                  </motion.div>
                  <span className="text-xs font-medium text-[#0E7C86]">তালা খুলে গেল!</span>
                </motion.div>
              )}
            </div>
          </div>
        )}

        {stage === 'opened' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="flex flex-col items-center min-w-0"
          >
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#0F223A] mb-1 break-words">
              পারিবারিক স্মৃতি উন্মোচিত
            </h2>
            <p className="text-xs text-slate-600 mb-5 break-words">
              সিন্দুকের ভেতর থেকে পাওয়া স্মৃতিবার্তা
            </p>

            <div className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 mb-5 text-left min-w-0">
              <div className="flex items-center gap-3 mb-3 border-b border-slate-200 pb-3 min-w-0">
                <div className="w-11 h-11 rounded-full overflow-hidden border border-slate-200 bg-white shrink-0 flex items-center justify-center">
                  {grandfather?.photoUrl ? (
                    <img
                      src={grandfather.photoUrl}
                      alt={grandfather.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-lg" aria-hidden="true">👴</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="font-serif font-bold text-[#0F223A] text-sm break-words leading-snug">
                    {grandfather?.name || 'মরহুম হাজী আব্দুর রহমান'}
                  </h4>
                  <p className="text-[11px] text-slate-500 break-words leading-snug">
                    {grandfather?.role || 'পরিবারের অভিভাবক'}
                  </p>
                </div>
              </div>

              <div className="text-xs sm:text-sm text-slate-700 leading-relaxed space-y-2 break-words">
                <p>
                  "এই সিন্দুকটি কোনো ধন-দৌলত দিয়ে ভরা নয়, এর মধ্যে রয়েছে আমাদের পারিবারিক বন্ধন, সততা ও ভালোবাসা। সময় বদলে গেলেও আমাদের আত্মীয়তার এই মশাল তোমরা হাতে নিয়ে এগিয়ে যাও।"
                </p>
                <p className="text-right text-[11px] text-slate-500 pt-1">
                  — পারিবারিক স্মৃতিফলক
                </p>
              </div>
            </div>

            <div className="w-full grid grid-cols-2 gap-2.5 mb-5">
              <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl text-center">
                <span className="text-[11px] text-slate-500 block mb-0.5">অর্জিত মুদ্রা</span>
                <span className="text-xl font-mono font-bold tabular-nums text-[#0F223A]">
                  {totalCoins}
                </span>
              </div>
              <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl text-center">
                <span className="text-[11px] text-slate-500 block mb-0.5">অতিক্রান্ত যুগ</span>
                <span className="text-xl font-mono font-bold tabular-nums text-[#0E7C86]">
                  ৪/৪
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 w-full">
              <button
                type="button"
                onClick={onPlayAgain}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-[#0F223A] hover:bg-[#0E7C86] text-white text-xs sm:text-sm font-semibold min-h-[44px] px-5 rounded-xl transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>আবার খেলুন</span>
              </button>
              <button
                type="button"
                onClick={onBackToHub}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-[#0F223A] text-xs sm:text-sm font-semibold min-h-[44px] px-5 rounded-xl transition cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>গেম মেনু</span>
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};
