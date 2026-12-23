import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, RotateCcw, HelpCircle, AlertTriangle, ChevronRight, Sparkles } from 'lucide-react';
import { Member } from '../../types';

interface FamilyTreePuzzleGameProps {
  members: Member[];
  onBackToHub: () => void;
}

type PuzzleLevel = 2 | 3 | 4;

interface PuzzleSlot {
  slotId: string;
  member: Member;
  level: PuzzleLevel;
  isInitialEmpty: boolean;
  placedMemberId: string | null;
  x: number;
  y: number;
}

export const FamilyTreePuzzleGame: React.FC<FamilyTreePuzzleGameProps> = ({ members, onBackToHub }) => {
  const [level, setLevel] = useState<PuzzleLevel>(2);
  const [moves, setMoves] = useState(0);
  const [selectedTrayMember, setSelectedTrayMember] = useState<Member | null>(null);
  const [shakingSlotId, setShakingSlotId] = useState<string | null>(null);
  const [hintSlotId, setHintSlotId] = useState<string | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);

  const grandpas = useMemo(() => members.filter((m) => m.type === 'grandpa'), [members]);
  const grandmas = useMemo(() => members.filter((m) => m.type === 'grandma'), [members]);
  const sons = useMemo(() => members.filter((m) => m.type === 'son').slice(0, 4), [members]);
  const daughters = useMemo(() => members.filter((m) => m.type === 'daughter').slice(0, 3), [members]);
  const grandchildren = useMemo(() => members.filter((m) => m.type === 'grandchild').slice(0, 4), [members]);
  const greatGrandchildren = useMemo(
    () => members.filter((m) => m.type === 'great-grandchild' || m.type === 'great-great-grandchild').slice(0, 2),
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
    setIsCompleted(false);

    const generatedSlots: PuzzleSlot[] = [];
    const missingMembers: Member[] = [];

    const gp = grandpas[0] || members[0];
    const gm = grandmas[0] || members[1];
    if (gp) {
      generatedSlots.push({
        slotId: 'slot-gp',
        member: gp,
        level: 2,
        isInitialEmpty: false,
        placedMemberId: gp.id,
        x: 40,
        y: 14,
      });
    }
    if (gm) {
      generatedSlots.push({
        slotId: 'slot-gm',
        member: gm,
        level: 2,
        isInitialEmpty: true,
        placedMemberId: null,
        x: 60,
        y: 14,
      });
      missingMembers.push(gm);
    }

    const gen2Pool = [...sons, ...daughters].slice(0, lvl === 2 ? 4 : 5);
    const stepX = 82 / (gen2Pool.length + 1);
    gen2Pool.forEach((child, idx) => {
      const shouldEmpty = idx % 2 === 1 || lvl >= 3;
      generatedSlots.push({
        slotId: `slot-gen2-${child.id}`,
        member: child,
        level: 2,
        isInitialEmpty: shouldEmpty,
        placedMemberId: shouldEmpty ? null : child.id,
        x: 9 + (idx + 1) * stepX,
        y: 44,
      });
      if (shouldEmpty) missingMembers.push(child);
    });

    if (lvl >= 3) {
      const gen3Pool = grandchildren.slice(0, lvl === 3 ? 3 : 4);
      const stepX3 = 84 / (gen3Pool.length + 1);
      gen3Pool.forEach((gc, idx) => {
        generatedSlots.push({
          slotId: `slot-gen3-${gc.id}`,
          member: gc,
          level: 3,
          isInitialEmpty: true,
          placedMemberId: null,
          x: 8 + (idx + 1) * stepX3,
          y: 72,
        });
        missingMembers.push(gc);
      });
    }

    if (lvl >= 4) {
      const gen4Pool = greatGrandchildren.slice(0, 2);
      const stepX4 = 50 / (gen4Pool.length + 1);
      gen4Pool.forEach((ggc, idx) => {
        generatedSlots.push({
          slotId: `slot-gen4-${ggc.id}`,
          member: ggc,
          level: 4,
          isInitialEmpty: true,
          placedMemberId: null,
          x: 25 + (idx + 1) * stepX4,
          y: 90,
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
    }
  }, [slots, trayMembers, isCompleted]);

  const handlePlaceMember = (slot: PuzzleSlot, droppedMember?: Member) => {
    const memberToPlace = droppedMember || selectedTrayMember;
    if (!memberToPlace || slot.placedMemberId !== null) return;
    setMoves((prev) => prev + 1);

    if (memberToPlace.id === slot.member.id) {
      setSlots((prev) => prev.map((s) => (s.slotId === slot.slotId ? { ...s, placedMemberId: memberToPlace.id } : s)));
      setTrayMembers((prev) => prev.filter((m) => m.id !== memberToPlace.id));
      setSelectedTrayMember(null);
      setHintSlotId(null);
    } else {
      setShakingSlotId(slot.slotId);
      setTimeout(() => setShakingSlotId(null), 500);
      setSelectedTrayMember(null);
    }
  };

  const handleHint = () => {
    const emptySlot = slots.find((s) => s.placedMemberId === null);
    if (!emptySlot) return;
    setHintSlotId(emptySlot.slotId);
    const match = trayMembers.find((m) => m.id === emptySlot.member.id);
    if (match) setSelectedTrayMember(match);
    setTimeout(() => setHintSlotId(null), 3000);
  };

  const filledCount = slots.filter((s) => s.placedMemberId !== null).length;
  const pct = slots.length > 0 ? Math.round((filledCount / slots.length) * 100) : 0;

  return (
    <div className="w-full max-w-4xl mx-auto py-3 px-2 sm:px-4">
      <div className="rounded-[2rem] bg-[radial-gradient(circle_at_50%_15%,#164556_0%,#0C2632_64%,#06161E_100%)] border border-[#E8C99B]/35 shadow-[0_28px_80px_rgba(6,22,30,0.5)] p-4 sm:p-6 text-white">
        {/* Top Controls Bar */}
        <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
          <button
            onClick={() => (moves > 0 && !isCompleted ? setShowQuitConfirm(true) : onBackToHub())}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F3DEC0] bg-white/10 hover:bg-white/20 px-3.5 py-1.5 rounded-full border border-white/15 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> প্রস্থান
          </button>

          <div className="flex items-center gap-1 bg-black/30 p-1 rounded-full border border-white/15">
            {([2, 3, 4] as PuzzleLevel[]).map((lvl) => (
              <button
                key={lvl}
                onClick={() => initLevel(lvl)}
                className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition ${
                  level === lvl ? 'bg-[#E8C99B] text-[#0C2632]' : 'text-sky-100/75 hover:text-white'
                }`}
              >
                {lvl} প্রজন্ম
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold bg-white/10 border border-white/15 px-3 py-1.5 rounded-full text-[#F3DEC0]">
              {moves} চাল
            </span>
            <button
              onClick={handleHint}
              className="inline-flex items-center gap-1 bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 text-amber-200 text-xs font-semibold px-3 py-1.5 rounded-full transition cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">হিন্ট</span>
            </button>
            <button
              onClick={() => initLevel(level)}
              className="p-2 rounded-full border border-white/15 bg-white/10 hover:bg-white/20 text-[#F3DEC0] transition cursor-pointer"
              title="রিসেট"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Blueprint Progress Bar */}
        <div className="flex items-center justify-between text-[11px] text-sky-100/75 mb-1.5 px-1">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-[#E8C99B]" />
            <span>বংশলতা ব্লুপ্রিন্ট • {filledCount}/{slots.length} পূর্ণ</span>
          </span>
          <span className="font-mono text-[#E8C99B]">{pct}%</span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden mb-4">
          <div
            className="h-full bg-gradient-to-r from-[#E8C99B] to-emerald-300 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Drafting Blueprint Canvas */}
        <div
          className={`relative w-full h-[360px] sm:h-[420px] rounded-3xl border border-[#E8C99B]/35 overflow-hidden transition-all duration-500 ${
            isCompleted ? 'ring-2 ring-amber-300 shadow-[0_0_40px_rgba(232,201,155,0.3)]' : ''
          }`}
          style={{
            backgroundColor: '#0A202B',
            backgroundImage:
              'linear-gradient(rgba(232,201,155,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(232,201,155,0.06) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        >
          {/* Generation Axis Labels */}
          <div className="hidden sm:block absolute left-3 top-[12%] text-[9px] uppercase tracking-[0.2em] text-[#E8C99B]/45 font-mono">
            GEN 1
          </div>
          <div className="hidden sm:block absolute left-3 top-[42%] text-[9px] uppercase tracking-[0.2em] text-[#E8C99B]/45 font-mono">
            GEN 2
          </div>
          {level >= 3 && (
            <div className="hidden sm:block absolute left-3 top-[70%] text-[9px] uppercase tracking-[0.2em] text-[#E8C99B]/45 font-mono">
              GEN 3
            </div>
          )}

          {/* Luminous SVG Lineage Connectors */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none fill-none" strokeWidth="2">
            <path d="M 50% 18% L 50% 30%" stroke="rgba(232,201,155,0.55)" strokeDasharray="4 4" />
            <path d="M 16% 30% L 84% 30%" stroke="rgba(232,201,155,0.45)" />
            {slots
              .filter((s) => s.level === 2 && s.y > 20)
              .map((s) => (
                <path
                  key={`c-${s.slotId}`}
                  d={`M ${s.x}% 30% L ${s.x}% ${s.y}%`}
                  stroke={s.placedMemberId ? '#6EE7B7' : 'rgba(232,201,155,0.35)'}
                  strokeWidth={s.placedMemberId ? 2.5 : 1.5}
                />
              ))}
            {level >= 3 && (
              <>
                <path d="M 28% 50% L 28% 60% L 72% 60% L 72% 50%" stroke="rgba(232,201,155,0.35)" strokeDasharray="3 3" />
                {slots
                  .filter((s) => s.level === 3)
                  .map((s) => (
                    <path
                      key={`c3-${s.slotId}`}
                      d={`M ${s.x}% 60% L ${s.x}% ${s.y}%`}
                      stroke={s.placedMemberId ? '#6EE7B7' : 'rgba(232,201,155,0.3)'}
                      strokeWidth={s.placedMemberId ? 2.5 : 1.5}
                    />
                  ))}
              </>
            )}
          </svg>

          {/* Avatar Nodes */}
          {slots.map((slot) => {
            const isFilled = slot.placedMemberId !== null;
            const isShaking = shakingSlotId === slot.slotId;
            const isHinted = hintSlotId === slot.slotId;
            const isTargetSelected = selectedTrayMember !== null && !isFilled;

            return (
              <div
                key={slot.slotId}
                style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData('text/plain');
                  const found = trayMembers.find((m) => m.id === id);
                  if (found) handlePlaceMember(slot, found);
                }}
                onClick={() => handlePlaceMember(slot)}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer"
              >
                <motion.div
                  animate={{
                    x: isShaking ? [0, -7, 7, -5, 5, 0] : 0,
                    scale: isFilled ? 1 : isHinted ? [1, 1.12, 1] : 1,
                    boxShadow: isFilled
                      ? '0 0 18px rgba(110,231,183,0.45)'
                      : isHinted
                      ? '0 0 24px rgba(251,191,36,0.75)'
                      : isTargetSelected
                      ? '0 0 14px rgba(232,201,155,0.35)'
                      : 'none',
                  }}
                  transition={{ duration: isShaking ? 0.36 : 0.4 }}
                  className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center p-0.5 border-2 transition-colors ${
                    isFilled
                      ? 'border-emerald-300 bg-[#0C2632]'
                      : isHinted
                      ? 'border-amber-300 bg-amber-400/20 border-dashed'
                      : isTargetSelected
                      ? 'border-[#E8C99B] bg-[#E8C99B]/15 border-dashed'
                      : 'border-white/30 bg-white/5 border-dashed'
                  }`}
                >
                  {isFilled ? (
                    <div className="w-full h-full rounded-full overflow-hidden">
                      {slot.member.photoUrl ? (
                        <img src={slot.member.photoUrl} alt={slot.member.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-serif font-bold text-sm text-[#F3DEC0] bg-[#164556]">
                          {slot.member.name.slice(0, 1)}
                        </div>
                      )}
                    </div>
                  ) : (
                    <span className="text-sm font-bold text-[#E8C99B]/75">?</span>
                  )}
                </motion.div>

                <div className="mt-1 px-2.5 py-0.5 rounded-full bg-[#06161E]/90 border border-[#E8C99B]/30 max-w-[96px] truncate">
                  <span className="text-[9px] sm:text-[10px] font-semibold text-[#F3DEC0] truncate block">
                    {isFilled ? slot.member.name : slot.member.role || 'সদস্য'}
                  </span>
                </div>
              </div>
            );
          })}

          <AnimatePresence>
            {isCompleted && (
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                className="absolute inset-0 bg-[#06161E]/95 flex flex-col items-center justify-center text-white p-6 z-30 text-center"
              >
                <p className="text-[11px] uppercase tracking-[0.26em] text-[#E8C99B] mb-2">Completed</p>
                <h3 className="text-2xl sm:text-3xl font-serif font-bold text-[#F7E8D0] mb-2">
                  বংশলতা সম্পূর্ণ হয়েছে!
                </h3>
                <p className="text-xs sm:text-sm text-sky-100/80 mb-5">
                  আপনি মাত্র <strong className="text-emerald-300">{moves} চালে</strong> {level} প্রজন্ম সাজিয়েছেন।
                </p>
                <div className="flex gap-2.5 flex-wrap justify-center">
                  {level < 4 ? (
                    <button
                      onClick={() => initLevel((level + 1) as PuzzleLevel)}
                      className="inline-flex items-center gap-1.5 bg-[#E8C99B] hover:bg-[#F3DEC0] text-[#0C2632] font-bold text-xs px-5 py-2.5 rounded-full transition cursor-pointer"
                    >
                      <span>পরবর্তী ({level + 1} প্রজন্ম)</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={() => initLevel(2)}
                      className="inline-flex items-center gap-1.5 bg-[#E8C99B] hover:bg-[#F3DEC0] text-[#0C2632] font-bold text-xs px-5 py-2.5 rounded-full transition cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" /> আবার খেলুন
                    </button>
                  )}
                  <button
                    onClick={onBackToHub}
                    className="px-4 py-2.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-semibold cursor-pointer"
                  >
                    মেনুতে ফিরুন
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Magnetic Bottom Card Tray */}
        <div className="mt-4 rounded-2xl bg-black/30 border border-[#E8C99B]/25 p-3.5">
          <div className="flex items-center justify-between mb-2.5 px-1">
            <span className="text-xs font-bold text-[#F3DEC0]">
              কার্ড ট্রে (বাকি: {trayMembers.length})
            </span>
            <span className="text-[11px] text-sky-100/60">
              ট্যাপ অথবা ড্র্যাগ করে সঠিক ঘরে বসান
            </span>
          </div>

          {trayMembers.length === 0 ? (
            <p className="text-xs text-emerald-300 text-center py-3">সকল সদস্য সঠিক স্থানে বসে গেছেন!</p>
          ) : (
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {trayMembers.map((member) => {
                const isSelected = selectedTrayMember?.id === member.id;
                return (
                  <motion.div
                    key={member.id}
                    draggable
                    onDragStart={(e) => (e as unknown as React.DragEvent).dataTransfer?.setData('text/plain', member.id)}
                    onClick={() => setSelectedTrayMember(isSelected ? null : member)}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.96 }}
                    className={`min-w-[132px] p-2.5 rounded-2xl border flex items-center gap-2.5 cursor-pointer transition shrink-0 select-none ${
                      isSelected
                        ? 'border-[#E8C99B] bg-[#E8C99B]/20 shadow-[0_0_16px_rgba(232,201,155,0.3)]'
                        : 'border-white/15 bg-white/[0.08] hover:border-[#E8C99B]/60'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-full overflow-hidden border border-[#E8C99B]/60 bg-[#164556] shrink-0">
                      {member.photoUrl ? (
                        <img src={member.photoUrl} alt={member.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs font-bold text-[#F3DEC0]">
                          {member.name.slice(0, 1)}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h5 className="text-xs font-bold text-white truncate">{member.name}</h5>
                      <p className="text-[10px] text-sky-100/60 truncate">{member.role || member.type}</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {showQuitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/76">
          <div className="bg-[#0C2632] border border-[#E8C99B]/45 rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl text-white">
            <AlertTriangle className="w-10 h-10 text-amber-300 mx-auto mb-2" />
            <h3 className="text-lg font-serif font-bold text-[#F7E8D0] mb-1">পাজল ছাড়তে চান?</h3>
            <p className="text-xs text-sky-100/75 mb-5">বর্তমান অগ্রগতি রিসেট হয়ে যাবে।</p>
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
