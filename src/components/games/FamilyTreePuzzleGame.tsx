import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, RotateCcw, HelpCircle, AlertTriangle, ChevronRight, Check, Volume2, VolumeX, Flame } from 'lucide-react';
import { Member } from '../../types';
import { gameAudio } from './gameAudio';

interface FamilyTreePuzzleGameProps {
  members: Member[];
  onBackToHub: () => void;
}

type PuzzleLevel = 2 | 3 | 4;

interface PuzzleSlot {
  slotId: string;
  member: Member;
  tier: 1 | 2 | 3 | 4;
  isInitialEmpty: boolean;
  placedMemberId: string | null;
}

const TIER_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: '১ম প্রজন্ম',
  2: '২য় প্রজন্ম',
  3: '৩য় প্রজন্ম',
  4: '৪র্থ প্রজন্ম',
};

export const FamilyTreePuzzleGame: React.FC<FamilyTreePuzzleGameProps> = ({ members, onBackToHub }) => {
  const [level, setLevel] = useState<PuzzleLevel>(2);
  const [moves, setMoves] = useState(0);
  const [selectedTrayMember, setSelectedTrayMember] = useState<Member | null>(null);
  const [shakingSlotId, setShakingSlotId] = useState<string | null>(null);
  const [hintSlotId, setHintSlotId] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);
  const [lastPlacedSlotId, setLastPlacedSlotId] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(() => gameAudio.getIsMuted());
  const [isCompleted, setIsCompleted] = useState(false);
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);

  const grandpas = useMemo(() => members.filter((m) => m.type === 'grandpa'), [members]);
  const grandmas = useMemo(() => members.filter((m) => m.type === 'grandma'), [members]);
  const sons = useMemo(() => members.filter((m) => m.type === 'son').slice(0, 4), [members]);
  const daughters = useMemo(() => members.filter((m) => m.type === 'daughter').slice(0, 3), [members]);
  const grandchildren = useMemo(() => members.filter((m) => m.type === 'grandchild').slice(0, 4), [members]);
  const greatGrandchildren = useMemo(
    () =>
      members
        .filter((m) => m.type === 'great-grandchild' || m.type === 'great-great-grandchild')
        .slice(0, 2),
    [members]
  );

  const [slots, setSlots] = useState<PuzzleSlot[]>([]);
  const [trayMembers, setTrayMembers] = useState<Member[]>([]);

  const initLevel = (lvl: PuzzleLevel) => {
    setLevel(lvl);
    setMoves(0);
    setSelectedTrayMember(null);
    setShakingSlotId(null);
    setHintSlotId(null);
    setStreak(0);
    setLastPlacedSlotId(null);
    setIsCompleted(false);

    const generatedSlots: PuzzleSlot[] = [];
    const missingMembers: Member[] = [];

    const gp = grandpas[0] || members[0];
    const gm = grandmas[0] || members[1];
    if (gp) {
      generatedSlots.push({
        slotId: 'slot-gp',
        member: gp,
        tier: 1,
        isInitialEmpty: false,
        placedMemberId: gp.id,
      });
    }
    if (gm) {
      generatedSlots.push({
        slotId: 'slot-gm',
        member: gm,
        tier: 1,
        isInitialEmpty: true,
        placedMemberId: null,
      });
      missingMembers.push(gm);
    }

    const gen2Pool = [...sons, ...daughters].slice(0, lvl === 2 ? 4 : 5);
    gen2Pool.forEach((child, idx) => {
      const shouldEmpty = idx % 2 === 1 || lvl >= 3;
      generatedSlots.push({
        slotId: `slot-gen2-${child.id}`,
        member: child,
        tier: 2,
        isInitialEmpty: shouldEmpty,
        placedMemberId: shouldEmpty ? null : child.id,
      });
      if (shouldEmpty) missingMembers.push(child);
    });

    if (lvl >= 3) {
      const gen3Pool = grandchildren.slice(0, lvl === 3 ? 3 : 4);
      gen3Pool.forEach((gc) => {
        generatedSlots.push({
          slotId: `slot-gen3-${gc.id}`,
          member: gc,
          tier: 3,
          isInitialEmpty: true,
          placedMemberId: null,
        });
        missingMembers.push(gc);
      });
    }

    if (lvl >= 4) {
      const gen4Pool = greatGrandchildren.slice(0, 2);
      gen4Pool.forEach((ggc) => {
        generatedSlots.push({
          slotId: `slot-gen4-${ggc.id}`,
          member: ggc,
          tier: 4,
          isInitialEmpty: true,
          placedMemberId: null,
        });
        missingMembers.push(ggc);
      });
    }

    setSlots(generatedSlots);
    setTrayMembers([...missingMembers].sort(() => 0.5 - Math.random()));
  };

  useEffect(() => {
    initLevel(level);
  }, [level]);

  useEffect(() => {
    if (slots.length === 0) return;
    if (slots.every((s) => s.placedMemberId !== null) && trayMembers.length === 0 && !isCompleted) {
      setIsCompleted(true);
      gameAudio.playVictory();
      try {
        const prevRaw = localStorage.getItem('family_game_puzzle_best_moves');
        const prevMoves = prevRaw ? parseInt(prevRaw, 10) : Infinity;
        if (Number.isNaN(prevMoves) || moves < prevMoves) {
          localStorage.setItem('family_game_puzzle_best_moves', String(moves));
        }
      } catch {
        // Ignore storage errors
      }
    }
  }, [slots, trayMembers, isCompleted, moves]);

  const handlePlaceMember = (slot: PuzzleSlot, droppedMember?: Member) => {
    const memberToPlace = droppedMember || selectedTrayMember;
    if (!memberToPlace || slot.placedMemberId !== null) return;
    setMoves((prev) => prev + 1);

    if (memberToPlace.id === slot.member.id) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setLastPlacedSlotId(slot.slotId);
      setTimeout(() => setLastPlacedSlotId(null), 600);
      gameAudio.playCorrect(nextStreak);
      setSlots((prev) =>
        prev.map((s) => (s.slotId === slot.slotId ? { ...s, placedMemberId: memberToPlace.id } : s))
      );
      setTrayMembers((prev) => prev.filter((m) => m.id !== memberToPlace.id));
      setSelectedTrayMember(null);
      setHintSlotId(null);
    } else {
      setStreak(0);
      gameAudio.playWrong();
      setShakingSlotId(slot.slotId);
      setTimeout(() => setShakingSlotId(null), 480);
      setSelectedTrayMember(null);
    }
  };

  const handleHint = () => {
    const emptySlot = slots.find((s) => s.placedMemberId === null);
    if (!emptySlot) return;
    gameAudio.playSelect();
    setHintSlotId(emptySlot.slotId);
    const match = trayMembers.find((m) => m.id === emptySlot.member.id);
    if (match) setSelectedTrayMember(match);
    setTimeout(() => setHintSlotId(null), 3000);
  };

  const filledCount = slots.filter((s) => s.placedMemberId !== null).length;
  const pct = slots.length > 0 ? Math.round((filledCount / slots.length) * 100) : 0;

  const groupedTiers = ([1, 2, 3, 4] as const)
    .map((tier) => ({ tier, items: slots.filter((s) => s.tier === tier) }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="w-full max-w-4xl mx-auto min-w-0">
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 shadow-[0_1px_2px_rgba(15,34,58,0.04)] min-w-0">
        {/* Top Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 mb-4">
          <button
            type="button"
            onClick={() => (moves > 0 && !isCompleted ? setShowQuitConfirm(true) : onBackToHub())}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-[#0F223A] py-2 pr-2 transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>প্রস্থান</span>
          </button>

          <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            {([2, 3, 4] as PuzzleLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => initLevel(lvl)}
                className={`px-3 min-h-[34px] rounded-lg text-xs font-semibold cursor-pointer transition whitespace-nowrap ${
                  level === lvl
                    ? 'bg-white text-[#0F223A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F223A]'
                }`}
              >
                {lvl} প্রজন্ম
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 ml-auto sm:ml-0">
            <button
              type="button"
              onClick={() => setIsMuted(gameAudio.toggleMute())}
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 transition cursor-pointer shrink-0"
              aria-label={isMuted ? 'শব্দ চালু করুন' : 'শব্দ বন্ধ করুন'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            {streak > 1 && (
              <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
                <Flame className="w-3.5 h-3.5 shrink-0" />
                {streak}x
              </span>
            )}
            <span className="text-xs font-mono font-semibold tabular-nums text-[#0F223A] whitespace-nowrap">
              {moves} চাল
            </span>
            <button
              type="button"
              onClick={handleHint}
              className="inline-flex items-center gap-1 bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-[#0F223A] text-xs font-medium px-2.5 min-h-[36px] rounded-lg transition cursor-pointer whitespace-nowrap"
            >
              <HelpCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>হিন্ট</span>
            </button>
            <button
              type="button"
              onClick={() => {
                gameAudio.playSelect();
                initLevel(level);
              }}
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition cursor-pointer shrink-0"
              title="রিসেট"
              aria-label="রিসেট"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Progress */}
        <div className="flex items-center justify-between gap-2 text-xs text-slate-600 mb-1.5">
          <span className="break-words">বংশলতা · {filledCount}/{slots.length} পূর্ণ</span>
          <span className="font-mono font-semibold tabular-nums text-[#0E7C86] shrink-0">{pct}%</span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden mb-5">
          <div
            className="h-full bg-[#0E7C86] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Heirloom Parchment Tree Board — Zero Overlap on Mobile */}
        <div
          className="relative rounded-2xl border-2 border-[#c69c5d]/70 p-3.5 sm:p-6 overflow-hidden shadow-[inset_0_2px_12px_rgba(92,52,22,0.12)]"
          style={{
            background: 'radial-gradient(circle at 50% 0%, #fffdf7 0%, #f5ecda 65%, #eadcc2 100%)',
          }}
        >
          <div className="flex flex-col gap-5 sm:gap-6">
            {groupedTiers.map(({ tier, items }, groupIdx) => (
              <div key={tier} className="relative flex flex-col items-center">
                {groupIdx > 0 && (
                  <div className="flex flex-col items-center -mt-4 mb-2" aria-hidden="true">
                    <div className="w-0.5 h-4 bg-[#8c6b3f]/65" />
                    <div className="w-36 sm:w-56 h-0.5 bg-[#8c6b3f]/55 rounded-full" />
                  </div>
                )}

                <span className="text-[11px] font-semibold text-[#5c3d1e] mb-2.5 tracking-wide">
                  {TIER_LABELS[tier]}
                </span>

                <div className="w-full flex flex-wrap items-start justify-center gap-2.5 sm:gap-4">
                  {items.map((slot) => {
                    const isFilled = slot.placedMemberId !== null;
                    const isShaking = shakingSlotId === slot.slotId;
                    const isHinted = hintSlotId === slot.slotId;
                    const isJustPlaced = lastPlacedSlotId === slot.slotId;
                    const isTargetReady = selectedTrayMember !== null && !isFilled;

                    return (
                      <motion.button
                        key={slot.slotId}
                        type="button"
                        animate={{
                          x: isShaking ? [0, -6, 6, -4, 4, 0] : 0,
                          scale: isJustPlaced ? [1, 1.12, 1] : 1,
                        }}
                        transition={{ duration: 0.35 }}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const id = e.dataTransfer.getData('text/plain');
                          const found = trayMembers.find((m) => m.id === id);
                          if (found) handlePlaceMember(slot, found);
                        }}
                        onClick={() => handlePlaceMember(slot)}
                        className={`w-[104px] sm:w-[126px] p-2.5 rounded-xl border transition-all flex flex-col items-center text-center min-w-0 cursor-pointer ${
                          isFilled
                            ? 'bg-[#fffdf9] border-emerald-600/80 shadow-[0_6px_14px_-6px_rgba(15,34,58,0.28)] cursor-default'
                            : isHinted
                            ? 'bg-amber-50 border-amber-500 border-dashed shadow-sm'
                            : isTargetReady
                            ? 'bg-[#0E7C86]/10 border-[#0E7C86] border-dashed hover:bg-[#0E7C86]/15 shadow-xs'
                            : 'bg-[#fffaf0]/80 border-[#b09266]/65 border-dashed'
                        }`}
                      >
                        <div
                          className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center overflow-hidden border mb-1.5 shrink-0 ${
                            isFilled
                              ? 'border-emerald-500 bg-slate-100'
                              : isHinted
                              ? 'border-amber-500 bg-amber-100/60'
                              : 'border-slate-300 bg-slate-100'
                          }`}
                        >
                          {isFilled ? (
                            slot.member.photoUrl ? (
                              <img
                                src={slot.member.photoUrl}
                                alt={slot.member.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="font-serif text-sm font-bold text-[#0F223A]">
                                {slot.member.name.slice(0, 1)}
                              </span>
                            )
                          ) : (
                            <span className="text-sm font-bold text-slate-400">?</span>
                          )}
                        </div>

                        <span className="text-[11px] sm:text-xs font-semibold text-[#0F223A] leading-snug break-words w-full">
                          {isFilled ? slot.member.name : slot.member.role || 'সদস্য'}
                        </span>

                        {isFilled && !slot.isInitialEmpty && (
                          <span className="mt-1 inline-flex items-center gap-0.5 text-[10px] text-emerald-700 font-medium">
                            <Check className="w-3 h-3 shrink-0" />
                            <span>সঠিক</span>
                          </span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Completion Overlay */}
          <AnimatePresence>
            {isCompleted && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 bg-white/95 flex flex-col items-center justify-center p-5 text-center z-20"
              >
                <h3 className="text-xl sm:text-2xl font-serif font-bold text-[#0F223A] mb-1.5 break-words">
                  বংশলতা সম্পূর্ণ হয়েছে!
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mb-5 break-words">
                  মাত্র <strong className="text-[#0E7C86] font-mono">{moves}</strong> চালে {level} প্রজন্ম সাজিয়েছেন।
                </p>
                <div className="flex flex-wrap gap-2.5 justify-center">
                  {level < 4 ? (
                    <button
                      type="button"
                      onClick={() => initLevel((level + 1) as PuzzleLevel)}
                      className="inline-flex items-center gap-1.5 bg-[#0F223A] hover:bg-[#0E7C86] text-white font-semibold text-xs sm:text-sm px-5 min-h-[42px] rounded-xl transition cursor-pointer whitespace-nowrap"
                    >
                      <span>পরবর্তী ({level + 1} প্রজন্ম)</span>
                      <ChevronRight className="w-4 h-4 shrink-0" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => initLevel(2)}
                      className="inline-flex items-center gap-1.5 bg-[#0F223A] hover:bg-[#0E7C86] text-white font-semibold text-xs sm:text-sm px-5 min-h-[42px] rounded-xl transition cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-4 h-4 shrink-0" />
                      <span>আবার খেলুন</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onBackToHub}
                    className="px-4 min-h-[42px] rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F223A] text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
                  >
                    গেম মেনু
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Responsive Card Tray */}
        <div className="mt-4 pt-4 border-t border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="text-xs sm:text-sm font-semibold text-[#0F223A]">
              সদস্য কার্ড (বাকি {trayMembers.length})
            </span>
            <span className="text-xs text-slate-500 break-words">
              {selectedTrayMember
                ? `এখন "${selectedTrayMember.name}"-এর ফাঁকা ঘরে ট্যাপ করুন`
                : 'কার্ডে ট্যাপ বা ড্র্যাগ করুন'}
            </span>
          </div>

          {trayMembers.length === 0 ? (
            <p className="text-xs sm:text-sm text-emerald-700 font-medium text-center py-2">
              সব সদস্য সঠিক স্থানে বসে গেছেন।
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {trayMembers.map((member) => {
                const isSelected = selectedTrayMember?.id === member.id;
                return (
                  <div
                    key={member.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer?.setData('text/plain', member.id)}
                    onClick={() => {
                      gameAudio.playSelect();
                      setSelectedTrayMember(isSelected ? null : member);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedTrayMember(isSelected ? null : member);
                      }
                    }}
                    className={`min-h-[54px] p-2.5 rounded-xl border flex items-center gap-2.5 cursor-pointer transition select-none min-w-0 ${
                      isSelected
                        ? 'border-[#0E7C86] bg-[#0E7C86]/8'
                        : 'border-slate-200 bg-slate-50/70 hover:bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-full overflow-hidden border border-slate-200 bg-slate-200 shrink-0 flex items-center justify-center">
                      {member.photoUrl ? (
                        <img
                          src={member.photoUrl}
                          alt={member.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs font-bold text-[#0F223A]">
                          {member.name.slice(0, 1)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 text-left">
                      <div className="text-xs sm:text-sm font-semibold text-[#0F223A] leading-snug break-words">
                        {member.name}
                      </div>
                      <div className="text-[11px] text-slate-500 leading-snug break-words">
                        {member.role || member.type}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {showQuitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F223A]/55">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 max-w-sm w-full text-center shadow-xl">
            <AlertTriangle className="w-8 h-8 text-amber-600 mx-auto mb-2" />
            <h3 className="text-lg font-serif font-bold text-[#0F223A] mb-1 break-words">
              পাজল ছাড়তে চান?
            </h3>
            <p className="text-xs text-slate-600 mb-5 break-words">
              বর্তমান অগ্রগতি রিসেট হয়ে যাবে।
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
