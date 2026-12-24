import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LudoPlayer, SNAKES_AND_LADDERS, COLOR_CONFIGS, SnakeOrLadder } from './types';

interface SnakesLaddersBoardProps {
  players: LudoPlayer[];
  positions: Record<string, number>; // playerId -> 1..100
  activePlayer: LudoPlayer;
  lastClimbOrBite: { text: string; type: 'snake' | 'ladder'; item?: SnakeOrLadder } | null;
  diceValue?: number | null;
  pendingHumanMove?: boolean;
  onHumanMoveClick?: () => void;
  targetTile?: number | null;
}

// Convert tile number (1..100) to percentage coordinates on board (0..100%)
export function getTileCenter(tileNum: number): { x: number; y: number } {
  const clamped = Math.max(1, Math.min(100, tileNum));
  const row = Math.floor((clamped - 1) / 10); // 0 (bottom) to 9 (top)
  const rem = (clamped - 1) % 10;
  // Boustrophedon: row 0 left-to-right (0..9), row 1 right-to-left (9..0)
  const col = row % 2 === 0 ? rem : 9 - rem;

  const x = (col + 0.5) * 10; // 5% to 95%
  const y = ((9 - row) + 0.5) * 10; // 5% to 95%
  return { x, y };
}

export const SnakesLaddersBoard: React.FC<SnakesLaddersBoardProps> = ({
  players,
  positions,
  activePlayer,
  lastClimbOrBite,
  diceValue,
  pendingHumanMove,
  onHumanMoveClick,
  targetTile,
}) => {
  // Boustrophedon rows for tiles rendering
  const rows: number[][] = [];
  for (let r = 9; r >= 0; r--) {
    const start = r * 10 + 1;
    const end = start + 9;
    const rowNums: number[] = [];
    for (let n = start; n <= end; n++) {
      rowNums.push(n);
    }
    if (r % 2 === 1) {
      rowNums.reverse();
    }
    rows.push(rowNums);
  }

  // Active bite or climb cinematic trigger
  const [showCinematic, setShowCinematic] = useState<boolean>(false);

  useEffect(() => {
    if (lastClimbOrBite) {
      setShowCinematic(true);
      const timer = setTimeout(() => setShowCinematic(false), 2200);
      return () => clearTimeout(timer);
    }
  }, [lastClimbOrBite]);

  const ladders = SNAKES_AND_LADDERS.filter(s => s.type === 'ladder');
  const snakes = SNAKES_AND_LADDERS.filter(s => s.type === 'snake');

  return (
    <div
      className="w-full max-w-[430px] sm:max-w-[480px] mx-auto p-2 sm:p-3 rounded-2xl border border-[#8c5d30]/70 select-none relative"
      style={{
        background: 'linear-gradient(145deg, #5c3416 0%, #3b1e0a 55%, #271205 100%)',
        boxShadow: '0 18px 34px -12px rgba(15, 23, 42, 0.45), inset 0 1px 1px rgba(255, 224, 178, 0.25)',
      }}
    >
      {/* Bite / Climb Overlay */}
      <AnimatePresence>
        {showCinematic && lastClimbOrBite && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 z-50 rounded-2xl bg-[#0F223A]/92 flex flex-col items-center justify-center p-5 text-center"
          >
            <div className="text-5xl mb-2" aria-hidden="true">
              {lastClimbOrBite.type === 'snake' ? '🐍' : '🪜'}
            </div>
            <span
              className={`text-xs font-semibold mb-1.5 ${
                lastClimbOrBite.type === 'snake' ? 'text-rose-300' : 'text-emerald-300'
              }`}
            >
              {lastClimbOrBite.type === 'snake' ? 'সাপের ছোবল!' : 'মই বেয়ে উপরে!'}
            </span>
            <h3 className="text-base sm:text-lg font-serif font-bold text-white max-w-xs leading-snug break-words">
              {lastClimbOrBite.text}
            </h3>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Human Move CTA */}
      {pendingHumanMove && targetTile && diceValue && (
        <button
          type="button"
          onClick={onHumanMoveClick}
          className="w-full mb-2.5 p-3 rounded-xl bg-[#0E7C86] hover:bg-[#0B6670] text-white font-semibold flex flex-wrap items-center justify-between gap-2 cursor-pointer transition-colors"
        >
          <div className="text-left min-w-0">
            <span className="text-xs sm:text-sm block break-words">
              ঘুঁটি {diceValue} ঘর এগিয়ে নিন
            </span>
            <span className="text-[11px] text-white/85 font-mono block">
              ঘর {positions[activePlayer.id] || 1} → ঘর {targetTile}
            </span>
          </div>
          <span className="px-3 py-1.5 bg-white text-[#0F223A] rounded-lg text-xs font-semibold shrink-0 whitespace-nowrap">
            এগিয়ে নিন
          </span>
        </button>
      )}

      {/* Main 100-tile Board Canvas with SVG Overlay */}
      <div className="relative aspect-square w-full rounded-xl bg-[#FAF3E3] border-2 border-[#c69c5d] shadow-[inset_0_2px_10px_rgba(59,30,10,0.28)] overflow-hidden">
        
        {/* 1. Underlying 10x10 Grid Tiles */}
        <div className="absolute inset-0 grid grid-cols-10 grid-rows-10">
          {rows.flat().map((num) => {
            const isWinning = num === 100;
            const isStart = num === 1;
            const isEven = (Math.floor((num - 1) / 10) + ((num - 1) % 10)) % 2 === 0;
            const isTarget = targetTile === num;

            return (
              <div
                key={num}
                className={`relative border border-stone-300/60 p-0.5 flex flex-col justify-between items-start transition-colors ${
                  isWinning
                    ? 'bg-gradient-to-tr from-amber-400 via-yellow-300 to-amber-200 text-stone-950 font-bold'
                    : isStart
                    ? 'bg-emerald-100 text-emerald-900 font-bold'
                    : isTarget
                    ? 'bg-amber-100 border-2 border-amber-500 shadow-xs ring-1 ring-amber-400'
                    : isEven
                    ? 'bg-[#FDF9F2]'
                    : 'bg-white'
                }`}
              >
                {/* Target tile badge */}
                {isTarget && (
                  <div className="absolute inset-0 bg-amber-400/25 animate-pulse flex items-center justify-center z-10 pointer-events-none">
                    <span className="text-[6px] sm:text-[8px] font-bold bg-amber-400 text-stone-950 px-1 rounded shadow-2xs">
                      লক্ষ্য (+{diceValue})
                    </span>
                  </div>
                )}

                {/* Tile Number in Bengali font / small clean numeral */}
                <span className={`text-[8px] sm:text-[10.5px] font-mono leading-none ${
                  isWinning ? 'text-amber-950 font-extrabold' : 'text-stone-600 font-semibold'
                }`}>
                  {num}
                </span>

                {isWinning && (
                  <div className="w-full text-center leading-none text-xs sm:text-sm">
                    🏆
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* 2. Realistic SVG Snakes & Ladders Drawn Over Board */}
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
          style={{ overflow: 'visible' }}
        >
          <defs>
            {/* Wooden Ladder Gradient */}
            <linearGradient id="ladderRail" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#5C2E0B" />
              <stop offset="50%" stopColor="#B87333" />
              <stop offset="100%" stopColor="#3E1A04" />
            </linearGradient>

            <linearGradient id="ladderRung" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#D27D2D" />
              <stop offset="100%" stopColor="#8B4513" />
            </linearGradient>

            {/* Snake Body Gradients */}
            <linearGradient id="snakeGreen" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#047857" />
              <stop offset="35%" stopColor="#10B981" />
              <stop offset="70%" stopColor="#059669" />
              <stop offset="100%" stopColor="#064E3B" />
            </linearGradient>

            <linearGradient id="snakeRed" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#BE123C" />
              <stop offset="50%" stopColor="#E11D48" />
              <stop offset="100%" stopColor="#881337" />
            </linearGradient>

            <linearGradient id="snakePython" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#B45309" />
              <stop offset="45%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#78350F" />
            </linearGradient>

            {/* Soft Shadow Filter */}
            <filter id="boardDropShadow" x="-10%" y="-10%" width="130%" height="130%">
              <feDropShadow dx="0.6" dy="1.2" stdDeviation="0.8" floodOpacity="0.45" />
            </filter>
          </defs>

          {/* REAL WOODEN LADDERS */}
          {ladders.map((ladder, idx) => {
            const startPt = getTileCenter(ladder.start);
            const endPt = getTileCenter(ladder.end);

            const dx = endPt.x - startPt.x;
            const dy = endPt.y - startPt.y;
            const dist = Math.hypot(dx, dy);
            if (dist === 0) return null;

            // Normalized perpendicular vector
            const perpX = -dy / dist;
            const perpY = dx / dist;
            const railWidth = 1.3;

            // Rail Left coordinates
            const rx1_a = startPt.x + perpX * railWidth;
            const ry1_a = startPt.y + perpY * railWidth;
            const rx1_b = endPt.x + perpX * railWidth;
            const ry1_b = endPt.y + perpY * railWidth;

            // Rail Right coordinates
            const rx2_a = startPt.x - perpX * railWidth;
            const ry2_a = startPt.y - perpY * railWidth;
            const rx2_b = endPt.x - perpX * railWidth;
            const ry2_b = endPt.y - perpY * railWidth;

            // Rungs count based on distance
            const numRungs = Math.max(3, Math.floor(dist / 3.8));
            const rungs = [];
            for (let i = 1; i <= numRungs; i++) {
              const t = i / (numRungs + 1);
              const px1 = rx1_a + (rx1_b - rx1_a) * t;
              const py1 = ry1_a + (ry1_b - ry1_a) * t;
              const px2 = rx2_a + (rx2_b - rx2_a) * t;
              const py2 = ry2_a + (ry2_b - ry2_a) * t;
              rungs.push({ x1: px1, y1: py1, x2: px2, y2: py2 });
            }

            return (
              <g key={`ladder_${idx}`} filter="url(#boardDropShadow)">
                {/* Left Rail */}
                <line
                  x1={rx1_a}
                  y1={ry1_a}
                  x2={rx1_b}
                  y2={ry1_b}
                  stroke="url(#ladderRail)"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                {/* Right Rail */}
                <line
                  x1={rx2_a}
                  y1={ry2_a}
                  x2={rx2_b}
                  y2={ry2_b}
                  stroke="url(#ladderRail)"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                {/* Wood Rungs */}
                {rungs.map((r, rIdx) => (
                  <line
                    key={rIdx}
                    x1={r.x1}
                    y1={r.y1}
                    x2={r.x2}
                    y2={r.y2}
                    stroke="url(#ladderRung)"
                    strokeWidth="1.1"
                    strokeLinecap="square"
                  />
                ))}
                {/* Gold start and end star accents */}
                <circle cx={startPt.x} cy={startPt.y} r="0.9" fill="#F59E0B" />
                <circle cx={endPt.x} cy={endPt.y} r="0.9" fill="#10B981" />
              </g>
            );
          })}

          {/* REAL ORGANIC COILED SNAKES */}
          {snakes.map((snake, idx) => {
            // Head is at start (higher number), Tail is at end (lower number)
            const headPt = getTileCenter(snake.start);
            const tailPt = getTileCenter(snake.end);

            const dx = tailPt.x - headPt.x;
            const dy = tailPt.y - headPt.y;
            const dist = Math.hypot(dx, dy);
            if (dist === 0) return null;

            // Generate snake S-curves
            const perpX = -dy / dist;
            const perpY = dx / dist;

            // Alternate wave side
            const waveAmp = Math.min(10, Math.max(4, dist * 0.22));
            const sign = idx % 2 === 0 ? 1 : -1;

            const c1x = headPt.x + dx * 0.3 + perpX * waveAmp * sign;
            const c1y = headPt.y + dy * 0.3 + perpY * waveAmp * sign;

            const c2x = headPt.x + dx * 0.7 - perpX * waveAmp * sign;
            const c2y = headPt.y + dy * 0.7 - perpY * waveAmp * sign;

            const snakeGrad = idx % 3 === 0 ? 'url(#snakeRed)' : idx % 3 === 1 ? 'url(#snakeGreen)' : 'url(#snakePython)';
            const pathD = `M ${headPt.x} ${headPt.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tailPt.x} ${tailPt.y}`;

            // Calculate angle for snake head
            const angleDeg = (Math.atan2(c1y - headPt.y, c1x - headPt.x) * 180) / Math.PI;

            return (
              <g key={`snake_${idx}`} filter="url(#boardDropShadow)">
                {/* Snake Body Thickness Stroke */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={snakeGrad}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Snake Belly Pattern Highlight */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="#FEF08A"
                  strokeWidth="0.7"
                  strokeDasharray="1.2 1.8"
                  opacity="0.85"
                />

                {/* Snake Tail (curled tip) */}
                <circle cx={tailPt.x} cy={tailPt.y} r="0.8" fill="#B45309" />

                {/* Snake Head with glowing reptilian eyes and forked tongue */}
                <g transform={`translate(${headPt.x}, ${headPt.y}) rotate(${angleDeg - 180})`}>
                  {/* Forked red tongue */}
                  <path
                    d="M 2.4 0 L 4.0 -0.8 M 2.4 0 L 4.0 0.8"
                    stroke="#EF4444"
                    strokeWidth="0.5"
                    strokeLinecap="round"
                  />
                  {/* Viper Head */}
                  <ellipse cx="0" cy="0" rx="2.2" ry="1.6" fill={idx % 3 === 0 ? '#9F1239' : '#065F46'} />
                  {/* Eyes */}
                  <circle cx="-0.4" cy="-0.9" r="0.55" fill="#FBBF24" />
                  <circle cx="-0.4" cy="0.9" r="0.55" fill="#FBBF24" />
                  <circle cx="-0.4" cy="-0.9" r="0.25" fill="#000000" />
                  <circle cx="-0.4" cy="0.9" r="0.25" fill="#000000" />
                </g>
              </g>
            );
          })}
        </svg>

        {/* 3. Player Tokens Rendered at Precise Coordinates */}
        <div className="absolute inset-0 pointer-events-none z-20">
          {players.map((p, pIdx) => {
            const tileNum = positions[p.id] || 1;
            const pt = getTileCenter(tileNum);
            const isTurn = activePlayer?.id === p.id;
            const config = COLOR_CONFIGS[p.color] || COLOR_CONFIGS.red;

            // Offset tokens when multiple players occupy the same tile
            const playersOnSameTile = players.filter(other => (positions[other.id] || 1) === tileNum);
            const slotIndex = playersOnSameTile.findIndex(other => other.id === p.id);
            const count = playersOnSameTile.length;
            const offsetRadius = count > 1 ? 2.2 : 0;
            const offsetAngle = (slotIndex * (360 / Math.max(1, count))) * (Math.PI / 180);
            const finalX = pt.x + (count > 1 ? offsetRadius * Math.cos(offsetAngle) : 0);
            const finalY = pt.y + (count > 1 ? offsetRadius * Math.sin(offsetAngle) : 0);

            return (
              <motion.div
                key={p.id}
                initial={false}
                animate={{
                  left: `${finalX}%`,
                  top: `${finalY}%`,
                  scale: isTurn ? [1, 1.25, 1] : 1,
                }}
                transition={{
                  left: { type: 'spring', stiffness: 220, damping: 20 },
                  top: { type: 'spring', stiffness: 220, damping: 20 },
                  scale: isTurn ? { duration: 1.2, repeat: Infinity } : { duration: 0.2 },
                }}
                style={{
                  position: 'absolute',
                  transform: 'translate(-50%, -50%)',
                }}
                className="pointer-events-auto"
              >
                <div
                  title={`${p.name || `খেলোয়াড় ${pIdx + 1}`} (ঘর ${tileNum})`}
                  className={`relative w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center font-bold text-[8px] sm:text-[10px] text-white border border-white/80 transition-transform ${
                    isTurn ? 'ring-2 ring-amber-300 ring-offset-1 ring-offset-amber-950/30 z-30' : 'z-20'
                  }`}
                  style={{
                    background: `radial-gradient(circle at 32% 24%, #ffffff 0%, ${config.lightHex} 24%, ${config.hex} 64%, ${config.darkHex} 100%)`,
                    boxShadow: '0 3px 6px rgba(0,0,0,0.5), inset 0 -2px 4px rgba(0,0,0,0.35), inset 0 2px 2px rgba(255,255,255,0.6)',
                  }}
                >
                  <span className="absolute top-[10%] left-[20%] w-[28%] h-[22%] rounded-full bg-white/80 pointer-events-none" />
                  <span className="relative z-10 drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]">
                    {p.name ? p.name.slice(0, 1) : String(pIdx + 1)}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>

      </div>

      {/* Players Progress Summary Strip */}
      <div className="mt-2.5 p-2.5 bg-[#FFFDF9]/95 rounded-xl border border-[#c69c5d]/60">
        <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-slate-600 mb-2">
          <span className="font-semibold text-[#0F223A]">খেলোয়াড়দের অবস্থান</span>
          <span className="text-[11px] text-slate-500">১০০-তে পৌঁছালেই জয়</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {players.map((p, idx) => {
            const pos = positions[p.id] || 1;
            const config = COLOR_CONFIGS[p.color] || COLOR_CONFIGS.red;
            const isTurn = activePlayer?.id === p.id;

            return (
              <div
                key={p.id}
                className={`p-2 rounded-lg border flex items-center justify-between gap-1.5 min-w-0 ${
                  isTurn ? 'border-[#0E7C86] bg-white' : 'border-slate-200 bg-white/70'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: config.hex }}
                  />
                  <span className="text-[11px] font-semibold text-[#0F223A] break-words leading-tight min-w-0">
                    {p.name ? p.name.split(' (')[0] : `খেলোয়াড় ${idx + 1}`}
                  </span>
                </div>
                <span className="text-[11px] font-semibold font-mono tabular-nums text-slate-700 shrink-0">
                  {pos}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
