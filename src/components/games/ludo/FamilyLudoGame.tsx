import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Volume2, VolumeX, RotateCcw, Users, Bot, User, Play, Sparkles, Maximize2, ExternalLink } from 'lucide-react';
import confetti from 'canvas-confetti';
import { Member } from '../../../types';
import { GameMode, LudoPlayer, ClassicToken, PlayerColor, SNAKES_AND_LADDERS, COLOR_CONFIGS, SnakeOrLadder } from './types';
import { ludoAudio } from './ludoAudio';
import { ClassicLudoBoard, SAFE_SPOTS_4, START_OFFSETS_4 } from './ClassicLudoBoard';
import { SnakesLaddersBoard } from './SnakesLaddersBoard';
import { ThreeDDice } from './ThreeDDice';

interface FamilyLudoGameProps {
  members?: Member[];
  onBackToHub: () => void;
}

const getAssignedColors = (count: number): PlayerColor[] => {
  if (count === 2) return ['red', 'yellow'];
  if (count === 3) return ['red', 'green', 'yellow'];
  if (count === 4) return ['red', 'green', 'yellow', 'blue'];
  if (count === 5) return ['red', 'green', 'yellow', 'blue', 'purple'];
  return ['red', 'green', 'yellow', 'blue', 'purple', 'orange'];
};

const COLOR_NAMES_BN: Record<PlayerColor, string> = {
  red: 'লাল',
  green: 'সবুজ',
  yellow: 'হলুদ',
  blue: 'নীল',
  purple: 'বেগুনি',
  orange: 'কমলা',
};

export const FamilyLudoGame: React.FC<FamilyLudoGameProps> = ({ onBackToHub }) => {
  const [gameMode, setGameMode] = useState<GameMode>('classic');
  const [isPlaying, setIsPlaying] = useState(false);
  const [playerCount, setPlayerCount] = useState<number>(4);

  // Initialize players
  const [players, setPlayers] = useState<LudoPlayer[]>(() => {
    const assigned = getAssignedColors(4);
    return assigned.map((c, i) => ({
      id: `player_${i}`,
      name: `খেলোয়াড় ${i + 1} (${COLOR_NAMES_BN[c]})`,
      color: c,
      isAi: i > 0, // Player 1 is Human, rest Robot AI
    }));
  });

  const [activePlayerIndex, setActivePlayerIndex] = useState(0);

  // Dice & Turn state
  const [diceValue, setDiceValue] = useState<number | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const [hasRolled, setHasRolled] = useState(false);
  const [isMovingStep, setIsMovingStep] = useState(false);
  const [eventLog, setEventLog] = useState<string>('খেলা শুরু করতে ৩ডি ছক্কা ছুঁড়ুন!');
  const [isMuted, setIsMuted] = useState(() => ludoAudio.getIsMuted());

  // Classic Ludo tokens (4 per player)
  const [classicTokens, setClassicTokens] = useState<ClassicToken[]>([]);
  const [movableTokenIds, setMovableTokenIds] = useState<Set<number>>(new Set());

  // Snakes & Ladders positions (1 token per player, position 1..100)
  const [snakePositions, setSnakePositions] = useState<Record<string, number>>({});
  const [lastClimbOrBite, setLastClimbOrBite] = useState<{ text: string; type: 'snake' | 'ladder'; item?: SnakeOrLadder } | null>(null);
  const [pendingHumanMove, setPendingHumanMove] = useState(false);
  const [targetTile, setTargetTile] = useState<number | null>(null);

  // Winner state
  const [winner, setWinner] = useState<LudoPlayer | null>(null);

  // -------------------------------------------------------------
  // Mutex Locks and Synchronous State Mirrors (Zero-Race Guarantee)
  // -------------------------------------------------------------
  const isPlayingRef = useRef(false);
  const isRollingRef = useRef(false);
  const isMovingRef = useRef(false);
  const activePlayerIndexRef = useRef(0);
  const playersRef = useRef(players);
  const classicTokensRef = useRef<ClassicToken[]>([]);
  const snakePositionsRef = useRef<Record<string, number>>({});
  const movableTokenIdsRef = useRef<Set<number>>(new Set());

  // Dedicated Timers to completely prevent stomping or accidental cancellation
  const aiRollTimerRef = useRef<NodeJS.Timeout | null>(null);
  const aiMoveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const turnAdvanceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const stepIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const clearAllTimers = () => {
    if (aiRollTimerRef.current) {
      clearTimeout(aiRollTimerRef.current);
      aiRollTimerRef.current = null;
    }
    if (aiMoveTimerRef.current) {
      clearTimeout(aiMoveTimerRef.current);
      aiMoveTimerRef.current = null;
    }
    if (turnAdvanceTimerRef.current) {
      clearTimeout(turnAdvanceTimerRef.current);
      turnAdvanceTimerRef.current = null;
    }
    if (stepIntervalRef.current) {
      clearInterval(stepIntervalRef.current);
      stepIntervalRef.current = null;
    }
  };

  // Synchronous mirror syncing
  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    playersRef.current = players;
  }, [players]);

  useEffect(() => {
    activePlayerIndexRef.current = activePlayerIndex;
  }, [activePlayerIndex]);

  useEffect(() => {
    classicTokensRef.current = classicTokens;
  }, [classicTokens]);

  useEffect(() => {
    snakePositionsRef.current = snakePositions;
  }, [snakePositions]);

  // Clear timers on unmount
  useEffect(() => {
    return () => {
      clearAllTimers();
    };
  }, []);

  const getTrackLength = (count: number) => count > 4 ? count * 10 : 52;
  const getMaxSteps = (count: number) => count > 4 ? count * 10 + 5 : 57;

  // Update players list when playerCount changes in setup mode
  useEffect(() => {
    if (isPlaying) return;

    const assigned = getAssignedColors(playerCount);
    setPlayers(prev => {
      const list: LudoPlayer[] = [];
      for (let i = 0; i < playerCount; i++) {
        const color = assigned[i] || 'red';
        const existing = prev[i];
        list.push({
          id: `player_${i}`,
          name: existing?.name || `খেলোয়াড় ${i + 1} (${COLOR_NAMES_BN[color]})`,
          color,
          isAi: existing ? existing.isAi : i > 0,
        });
      }
      return list;
    });
  }, [playerCount, isPlaying]);

  // Guaranteed safe activePlayer object
  const activePlayer: LudoPlayer = players[activePlayerIndex] || players[0] || {
    id: 'player_0',
    name: 'খেলোয়াড় ১',
    color: 'red',
    isAi: false,
  };

  const isHumanTurn = !activePlayer.isAi;

  const handleToggleMute = () => {
    const next = ludoAudio.toggleMute();
    setIsMuted(next);
  };

  // -------------------------------------------------------------
  // Turn Advance Engine (Strict Mutex + Failsafe Transition)
  // -------------------------------------------------------------
  const nextTurn = useCallback((extraRoll = false) => {
    clearAllTimers();
    isRollingRef.current = false;
    isMovingRef.current = false;
    setIsRolling(false);
    setIsMovingStep(false);
    setHasRolled(false);
    setDiceValue(null);
    setMovableTokenIds(new Set());
    movableTokenIdsRef.current = new Set();
    setPendingHumanMove(false);
    setTargetTile(null);

    const currentPlayers = playersRef.current;
    if (currentPlayers.length === 0) return;

    if (extraRoll) {
      const currentPlayer = currentPlayers[activePlayerIndexRef.current] || currentPlayers[0];
      if (currentPlayer.isAi) {
        setEventLog(`🎲 ${currentPlayer.name} বাড়তি চাল পাওয়ায় রোবট আবার চাল দিচ্ছে...`);
        // Robot schedules its extra roll automatically
        aiRollTimerRef.current = setTimeout(() => {
          rollDiceCore(true);
        }, 850);
      } else {
        setEventLog(`🎉 বাড়তি চাল পেলেন! আবার ৩ডি ছক্কায় ট্যাপ করুন`);
        // Human must manually tap! No auto-play!
      }
      return;
    }

    const nextIndex = (activePlayerIndexRef.current + 1) % currentPlayers.length;
    activePlayerIndexRef.current = nextIndex;
    setActivePlayerIndex(nextIndex);

    const nextPlayer = currentPlayers[nextIndex] || currentPlayers[0];
    if (nextPlayer.isAi) {
      setEventLog(`🤖 ${nextPlayer.name}-এর চাল! রোবট চাল দিচ্ছে...`);
      // Robot schedules roll automatically
      aiRollTimerRef.current = setTimeout(() => {
        rollDiceCore(true);
      }, 850);
    } else {
      setEventLog(`👤 ${nextPlayer.name}-এর চাল! ৩ডি ছক্কায় ট্যাপ করুন`);
      // Human must tap!
    }
  }, []);

  // -------------------------------------------------------------
  // Snakes & Ladders: Step-by-Step Moving Logic
  // -------------------------------------------------------------
  const executeSnakesStepByStep = (startPos: number, roll: number) => {
    let finalTarget = startPos + roll;
    if (finalTarget > 100) {
      const currentPlayer = playersRef.current[activePlayerIndexRef.current] || activePlayer;
      setEventLog(`${currentPlayer.name}-এর ${roll} পড়েছে কিন্তু ১০০ অতিক্রম করায় চাল সম্ভব নয়`);
      turnAdvanceTimerRef.current = setTimeout(() => nextTurn(roll === 6), 1100);
      return;
    }

    isMovingRef.current = true;
    setIsMovingStep(true);
    setPendingHumanMove(false);
    let curr = startPos;
    let stepCount = 0;
    const currentPlayer = playersRef.current[activePlayerIndexRef.current] || activePlayer;

    stepIntervalRef.current = setInterval(() => {
      curr++;
      stepCount++;
      setSnakePositions(prev => {
        const next = { ...prev, [currentPlayer.id]: curr };
        snakePositionsRef.current = next;
        return next;
      });
      ludoAudio.playMove();
      setEventLog(`${currentPlayer.name}: ধাপ ${stepCount}/${roll} (ঘর ${curr})`);

      if (curr >= finalTarget) {
        if (stepIntervalRef.current) {
          clearInterval(stepIntervalRef.current);
          stepIntervalRef.current = null;
        }
        isMovingRef.current = false;
        setIsMovingStep(false);

        // Check ladder or snake
        const ladder = SNAKES_AND_LADDERS.find(s => s.type === 'ladder' && s.start === finalTarget);
        const snake = SNAKES_AND_LADDERS.find(s => s.type === 'snake' && s.start === finalTarget);

        if (ladder) {
          finalTarget = ladder.end;
          ludoAudio.playLadder();
          setLastClimbOrBite({
            text: `${currentPlayer.name} মই বেয়ে [${ladder.bengaliTitle}] অর্জন করে ${ladder.start} থেকে ${ladder.end}-এ পৌঁছেছেন!`,
            type: 'ladder',
            item: ladder,
          });
          setSnakePositions(prev => {
            const next = { ...prev, [currentPlayer.id]: finalTarget };
            snakePositionsRef.current = next;
            return next;
          });
          setEventLog(`🪜 ${currentPlayer.name} মই বেয়ে ${ladder.end}-এ উঠেছেন!`);
        } else if (snake) {
          finalTarget = snake.end;
          ludoAudio.playSnake();
          setLastClimbOrBite({
            text: `${currentPlayer.name} [${snake.bengaliTitle}] সাপের ছোবলে পড়ে ${snake.start} থেকে ${snake.end}-এ নেমে গেছেন!`,
            type: 'snake',
            item: snake,
          });
          setSnakePositions(prev => {
            const next = { ...prev, [currentPlayer.id]: finalTarget };
            snakePositionsRef.current = next;
            return next;
          });
          setEventLog(`🐍 ${currentPlayer.name} সাপের মুখে পড়ে ${snake.end}-এ নেমে গেছেন!`);
        } else {
          setLastClimbOrBite(null);
          setEventLog(`${currentPlayer.name} সফলভাবে ${roll} ঘর এগিয়ে ${finalTarget}-এ পৌঁছেছেন!`);
        }

        // Winner check
        if (finalTarget === 100) {
          ludoAudio.playVictory();
          setWinner(currentPlayer);
          confetti({ particleCount: 160, spread: 80, origin: { y: 0.6 } });
          return;
        }

        const hasBonus = roll === 6;
        turnAdvanceTimerRef.current = setTimeout(() => nextTurn(hasBonus), 1200);
      }
    }, 180);
  };

  const handleSnakesAfterRoll = (roll: number, player: LudoPlayer) => {
    const currentPos = snakePositionsRef.current[player.id] || 1;
    const target = currentPos + roll;

    if (target > 100) {
      setEventLog(`${player.name}-এর ${roll} পড়েছে কিন্তু ১০০ পার হওয়ায় এগোনো যাবে না`);
      turnAdvanceTimerRef.current = setTimeout(() => nextTurn(roll === 6), 1100);
      return;
    }

    if (player.isAi) {
      // Robot moves automatically
      setEventLog(`🤖 রোবট ${roll} ঘর এগিয়ে যাচ্ছে (ঘর ${currentPos} ➔ ${target})`);
      aiMoveTimerRef.current = setTimeout(() => {
        executeSnakesStepByStep(currentPos, roll);
      }, 700);
    } else {
      // Human must tap to move! Game completely waits for human!
      setPendingHumanMove(true);
      setTargetTile(target);
      setEventLog(`আপনার ছক্কায় পড়েছে: ${roll} ঘর! নিচে "ঘুঁটি এগিয়ে নিন" বাটনে ট্যাপ করুন`);
    }
  };

  const handleHumanSnakesMoveClick = () => {
    if (!pendingHumanMove || !diceValue || activePlayer.isAi || isMovingRef.current) return;
    const currentPos = snakePositionsRef.current[activePlayer.id] || 1;
    executeSnakesStepByStep(currentPos, diceValue);
  };

  // -------------------------------------------------------------
  // Classic Ludo: Step-by-Step Movement Engine
  // -------------------------------------------------------------
  const executeClassicStepMovement = (token: ClassicToken, roll: number) => {
    if (isMovingRef.current) return;
    isMovingRef.current = true;
    setIsMovingStep(true);
    setMovableTokenIds(new Set());
    movableTokenIdsRef.current = new Set();

    const totalPlayers = playersRef.current.length;
    const trackLen = getTrackLength(totalPlayers);
    const maxSteps = getMaxSteps(totalPlayers);
    const currentPlayer = playersRef.current[activePlayerIndexRef.current] || activePlayer;

    let extraTurn = roll === 6;

    if (token.position === -1) {
      // Exit yard directly to 0
      ludoAudio.playSpawn();
      setEventLog(`${currentPlayer.name} নতুন ঘুঁটি মাঠে নামিয়েছেন! (৬ পড়েছে)`);
      const updated = classicTokensRef.current.map(t => t.id === token.id ? { ...t, position: 0 } : t);
      classicTokensRef.current = updated;
      setClassicTokens(updated);
      isMovingRef.current = false;
      setIsMovingStep(false);
      turnAdvanceTimerRef.current = setTimeout(() => nextTurn(true), 700);
      return;
    }

    // Move step-by-step
    let currentStep = token.position;
    const finalStep = token.position + roll;
    let countedSteps = 0;

    stepIntervalRef.current = setInterval(() => {
      currentStep++;
      countedSteps++;
      setClassicTokens(prev => prev.map(t => t.id === token.id ? { ...t, position: currentStep } : t));
      ludoAudio.playMove();
      setEventLog(`${currentPlayer.name}: ঘুঁটি #${(token.id % 4) + 1} চলছে (${countedSteps}/${roll} ঘর) ➔ ঘর ${currentStep}`);

      if (currentStep >= finalStep) {
        if (stepIntervalRef.current) {
          clearInterval(stepIntervalRef.current);
          stepIntervalRef.current = null;
        }
        isMovingRef.current = false;
        setIsMovingStep(false);

        const hasFinished = finalStep >= maxSteps;
        if (hasFinished) {
          ludoAudio.playSpawn();
          extraTurn = true;
          setEventLog(`🎉 ${currentPlayer.name}-এর ঘুঁটি সফলভাবে হোমে পৌঁছেছে!`);
        }

        let updatedTokens = classicTokensRef.current.map(t => {
          if (t.id === token.id) {
            return { ...t, position: finalStep, hasFinished };
          }
          return t;
        });

        // Capture check (Universal for 2 to 6 players)
        if (finalStep >= 0 && finalStep < trackLen) {
          const myPIdx = playersRef.current.findIndex(p => p.id === currentPlayer.id);
          const myOffset = totalPlayers <= 4 ? (START_OFFSETS_4[currentPlayer.color] || 0) : (myPIdx * 10);
          const myAbsSquare = (myOffset + finalStep) % trackLen;

          const isSafe = totalPlayers <= 4
            ? SAFE_SPOTS_4.has(myAbsSquare)
            : (myAbsSquare % 10 === 0 || myAbsSquare % 10 === 5);

          if (!isSafe) {
            const captured = updatedTokens.find(t => {
              if (t.playerId === currentPlayer.id || t.hasFinished || t.position < 0 || t.position >= trackLen) return false;
              const oppIdx = playersRef.current.findIndex(p => p.id === t.playerId);
              const oppOffset = totalPlayers <= 4 ? (START_OFFSETS_4[playersRef.current[oppIdx]?.color || 'red'] || 0) : (oppIdx * 10);
              const oppAbsSquare = (oppOffset + t.position) % trackLen;
              return oppAbsSquare === myAbsSquare;
            });

            if (captured) {
              ludoAudio.playCapture();
              extraTurn = true;
              setEventLog(`⚔️ ${currentPlayer.name} বিপক্ষের ঘুঁটি কেটে দিয়েছেন! বাড়তি চাল পাচ্ছেন`);
              updatedTokens = updatedTokens.map(t => t.id === captured.id ? { ...t, position: -1 } : t);
            }
          }
        }

        classicTokensRef.current = updatedTokens;
        setClassicTokens(updatedTokens);

        // Victory check
        const myFinishedCount = updatedTokens.filter(t => t.playerId === currentPlayer.id && t.hasFinished).length;
        if (myFinishedCount === 4) {
          ludoAudio.playVictory();
          setWinner(currentPlayer);
          confetti({ particleCount: 180, spread: 90, origin: { y: 0.6 } });
          return;
        }

        turnAdvanceTimerRef.current = setTimeout(() => nextTurn(extraTurn), 650);
      }
    }, 150);
  };

  // -------------------------------------------------------------
  // Classic Ludo: Options Analysis & Smart AI Execution
  // -------------------------------------------------------------
  const handleClassicAfterRoll = (roll: number, player: LudoPlayer) => {
    const currentTokens = classicTokensRef.current;
    const myTokens = currentTokens.filter(t => t.playerId === player.id && !t.hasFinished);
    const movable = new Set<number>();
    const totalPlayers = playersRef.current.length;
    const maxSteps = getMaxSteps(totalPlayers);
    const trackLen = getTrackLength(totalPlayers);

    myTokens.forEach(t => {
      if (t.position === -1) {
        if (roll === 6) movable.add(t.id);
      } else if (t.position + roll <= maxSteps) {
        movable.add(t.id);
      }
    });

    setMovableTokenIds(movable);
    movableTokenIdsRef.current = movable;

    if (movable.size === 0) {
      setEventLog(`${player.name} কোনো ঘুঁটি সরাতে পারছেন না (পড়েছে: ${roll})`);
      turnAdvanceTimerRef.current = setTimeout(() => nextTurn(false), 1200);
      return;
    }

    if (player.isAi) {
      // ----------------------------------------------------------
      // SMART AI DECISION LOGIC: Select the best possible move
      // ----------------------------------------------------------
      setEventLog(`🤖 ${player.name} ঘুঁটি চালছে... (পড়েছে: ${roll})`);

      aiMoveTimerRef.current = setTimeout(() => {
        const myPIdx = playersRef.current.findIndex(p => p.id === player.id);
        const myOffset = totalPlayers <= 4 ? (START_OFFSETS_4[player.color] || 0) : (myPIdx * 10);
        const movableList = myTokens.filter(t => movable.has(t.id));

        let bestToken: ClassicToken | null = null;
        let bestScore = -999;

        for (const tok of movableList) {
          let score = 0;

          // Priority 1: Exit yard on 6
          if (tok.position === -1 && roll === 6) {
            score = 70;
          } else {
            const nextPos = tok.position + roll;

            // Priority 2: Reaching home
            if (nextPos >= maxSteps) {
              score = 100;
            } else if (nextPos < trackLen) {
              // Priority 3: Capturing opponent on track
              const nextAbsSquare = (myOffset + nextPos) % trackLen;
              const isSafe = totalPlayers <= 4
                ? SAFE_SPOTS_4.has(nextAbsSquare)
                : (nextAbsSquare % 10 === 0 || nextAbsSquare % 10 === 5);

              if (!isSafe) {
                const canCapture = currentTokens.some(other => {
                  if (other.playerId === player.id || other.hasFinished || other.position < 0 || other.position >= trackLen) return false;
                  const oppIdx = playersRef.current.findIndex(p => p.id === other.playerId);
                  const oppOffset = totalPlayers <= 4 ? (START_OFFSETS_4[playersRef.current[oppIdx]?.color || 'red'] || 0) : (oppIdx * 10);
                  const oppAbsSquare = (oppOffset + other.position) % trackLen;
                  return oppAbsSquare === nextAbsSquare;
                });

                if (canCapture) {
                  score = 120; // Maximum priority!
                }
              }

              // Priority 4: Reaching safe spot
              if (isSafe) {
                score += 30;
              }

              // Priority 5: Advance furthest token
              score += nextPos;
            } else {
              // Safe inside home column
              score += 40 + nextPos;
            }
          }

          if (score > bestScore) {
            bestScore = score;
            bestToken = tok;
          }
        }

        const chosen = bestToken || movableList[0];
        if (chosen) {
          executeClassicStepMovement(chosen, roll);
        } else {
          nextTurn(roll === 6);
        }
      }, 700);
    } else {
      // Human turn: Waits completely for human to tap a highlighted token!
      setEventLog(`👤 আপনার পড়েছে: ${roll} ঘর! বোর্ডের যেকোনো একটি ঘুঁটিতে ট্যাপ করুন`);
    }
  };

  // -------------------------------------------------------------
  // Universal Dice Roll Core (Protected by isRollingRef Mutex)
  // -------------------------------------------------------------
  const rollDiceCore = (isFromAi = false) => {
    if (!isPlayingRef.current || isRollingRef.current || isMovingRef.current || winner) return;

    const currentPlayers = playersRef.current;
    const currentPlayer = currentPlayers[activePlayerIndexRef.current] || activePlayer;

    // Disallow human clicks during AI turn
    if (!isFromAi && currentPlayer.isAi) return;

    isRollingRef.current = true;
    setIsRolling(true);
    ludoAudio.playDiceRoll();

    turnAdvanceTimerRef.current = setTimeout(() => {
      isRollingRef.current = false;
      setIsRolling(false);
      setHasRolled(true);

      const roll = Math.floor(Math.random() * 6) + 1;
      setDiceValue(roll);

      if (gameMode === 'snakes') {
        handleSnakesAfterRoll(roll, currentPlayer);
      } else {
        handleClassicAfterRoll(roll, currentPlayer);
      }
    }, 650);
  };

  // Human player token click handler
  const handleHumanTokenClick = (token: ClassicToken) => {
    if (isMovingRef.current || !hasRolled || !diceValue) return;
    const currentPlayer = playersRef.current[activePlayerIndexRef.current] || activePlayer;
    if (currentPlayer.isAi) return; // Disallow during AI turn
    if (token.playerId !== currentPlayer.id) return;
    if (!movableTokenIdsRef.current.has(token.id)) return;

    executeClassicStepMovement(token, diceValue);
  };

  // Start new game
  const handleStartGame = () => {
    clearAllTimers();
    isRollingRef.current = false;
    isMovingRef.current = false;

    setIsPlaying(true);
    isPlayingRef.current = true;
    activePlayerIndexRef.current = 0;
    setActivePlayerIndex(0);
    setDiceValue(null);
    setHasRolled(false);
    setIsMovingStep(false);
    setPendingHumanMove(false);
    setTargetTile(null);
    setWinner(null);
    setLastClimbOrBite(null);

    const firstPlayer = players[0] || { name: 'খেলোয়াড় ১', isAi: false };

    if (gameMode === 'classic') {
      const initialTokens: ClassicToken[] = [];
      players.forEach(p => {
        for (let t = 0; t < 4; t++) {
          initialTokens.push({
            id: initialTokens.length,
            playerId: p.id,
            position: -1, // in yard
            hasFinished: false,
          });
        }
      });
      classicTokensRef.current = initialTokens;
      setClassicTokens(initialTokens);
    } else {
      const initialPos: Record<string, number> = {};
      players.forEach(p => {
        initialPos[p.id] = 1;
      });
      snakePositionsRef.current = initialPos;
      setSnakePositions(initialPos);
    }

    if (firstPlayer.isAi) {
      setEventLog(`🤖 ${firstPlayer.name}-এর চাল! রোবট চাল দিচ্ছে...`);
      aiRollTimerRef.current = setTimeout(() => {
        rollDiceCore(true);
      }, 900);
    } else {
      setEventLog(`👤 ${firstPlayer.name}-এর চাল! ৩ডি ছক্কায় ট্যাপ করুন`);
    }
  };

  // ----------------------------------------------------
  // View 1: Setup & Player Configuration
  // ----------------------------------------------------
  if (!isPlaying) {
    return (
      <div className="w-full max-w-[540px] mx-auto select-none min-w-0">
        <div className="flex items-center justify-between gap-2 mb-4">
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#0F223A] hover:text-[#0E7C86] py-2 pr-2 transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>গেম মেনু</span>
          </button>

          <button
            type="button"
            onClick={handleToggleMute}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 cursor-pointer shrink-0"
            title={isMuted ? 'সাউন্ড চালু করুন' : 'মিউট করুন'}
            aria-label={isMuted ? 'সাউন্ড চালু করুন' : 'মিউট করুন'}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-rose-600" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#0E7C86]" />
            )}
          </button>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 shadow-[0_1px_2px_rgba(15,34,58,0.04)] p-4 sm:p-6 min-w-0">
          <div className="mb-5">
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#0F223A] break-words">
              ফ্যামিলি লুডু
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed break-words">
              ২–৬ জন পরিবার বা স্মার্ট AI-এর সাথে আসল লুডু ও ১০০ ঘরের সাপ লুডু।
            </p>
          </div>

          {/* Mode Selector */}
          <div className="grid grid-cols-2 gap-2.5 mb-5">
            <button
              type="button"
              onClick={() => setGameMode('classic')}
              className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer min-w-0 ${
                gameMode === 'classic'
                  ? 'border-[#0E7C86] bg-[#0E7C86]/6'
                  : 'border-slate-200 bg-slate-50 hover:bg-white'
              }`}
            >
              <span className="text-xl block mb-1" aria-hidden="true">🎲</span>
              <span className="font-serif font-bold text-sm text-[#0F223A] block break-words">
                আসল লুডু
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block break-words leading-snug">
                ৪ ঘুঁটি · ২–৬ জন
              </span>
            </button>

            <button
              type="button"
              onClick={() => setGameMode('snakes')}
              className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer min-w-0 ${
                gameMode === 'snakes'
                  ? 'border-[#0E7C86] bg-[#0E7C86]/6'
                  : 'border-slate-200 bg-slate-50 hover:bg-white'
              }`}
            >
              <span className="text-xl block mb-1" aria-hidden="true">🐍</span>
              <span className="font-serif font-bold text-sm text-[#0F223A] block break-words">
                সাপ লুডু
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block break-words leading-snug">
                ১–১০০ সাপ ও মই
              </span>
            </button>
          </div>

          {/* Player Count */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4 mb-5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-xs font-semibold text-[#0F223A] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#0E7C86] shrink-0" />
                <span>খেলোয়াড় সংখ্যা</span>
              </span>
              <span className="text-xs text-slate-500">
                {playerCount <= 4 ? 'স্ট্যান্ডার্ড বোর্ড' : 'স্টার বোর্ড'}
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1.5 mb-3.5">
              {[2, 3, 4, 5, 6].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setPlayerCount(count)}
                  className={`min-h-[38px] rounded-lg font-semibold text-xs border transition-colors cursor-pointer whitespace-nowrap ${
                    playerCount === count
                      ? 'bg-[#0F223A] text-white border-[#0F223A]'
                      : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  {count} জন
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2 max-h-[34vh] overflow-y-auto pr-0.5">
              {players.map((p, idx) => {
                const config = COLOR_CONFIGS[p.color] || COLOR_CONFIGS.red;
                return (
                  <div
                    key={p.id}
                    className="p-2 rounded-xl border border-slate-200 bg-white flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 min-w-0"
                  >
                    <div className="flex items-center gap-2 flex-1 min-w-[140px]">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/15"
                        style={{ backgroundColor: config.hex }}
                      />
                      <input
                        type="text"
                        value={p.name}
                        onChange={(e) => {
                          const newName = e.target.value;
                          setPlayers((prev) =>
                            prev.map((pl, i) => (i === idx ? { ...pl, name: newName } : pl))
                          );
                        }}
                        className="text-xs font-medium bg-slate-50 px-2.5 min-h-[36px] rounded-lg border border-slate-200 text-[#0F223A] focus:outline-none focus:border-[#0E7C86] focus:bg-white w-full min-w-0"
                      />
                    </div>

                    <div className="flex items-center gap-1 shrink-0 bg-slate-100 p-0.5 rounded-lg border border-slate-200 ml-auto">
                      <button
                        type="button"
                        onClick={() =>
                          setPlayers((prev) =>
                            prev.map((pl, i) => (i === idx ? { ...pl, isAi: false } : pl))
                          )
                        }
                        className={`inline-flex items-center gap-1 px-2.5 min-h-[30px] rounded-md text-[11px] font-semibold transition cursor-pointer whitespace-nowrap ${
                          !p.isAi ? 'bg-white text-[#0F223A] shadow-2xs' : 'text-slate-500 hover:text-[#0F223A]'
                        }`}
                      >
                        <User className="w-3 h-3 shrink-0" />
                        <span>মানব</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPlayers((prev) =>
                            prev.map((pl, i) => (i === idx ? { ...pl, isAi: true } : pl))
                          )
                        }
                        className={`inline-flex items-center gap-1 px-2.5 min-h-[30px] rounded-md text-[11px] font-semibold transition cursor-pointer whitespace-nowrap ${
                          p.isAi ? 'bg-[#0E7C86] text-white' : 'text-slate-500 hover:text-[#0F223A]'
                        }`}
                      >
                        <Bot className="w-3 h-3 shrink-0" />
                        <span>AI</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleStartGame}
            className="w-full min-h-[46px] rounded-xl bg-[#0F223A] hover:bg-[#0E7C86] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current shrink-0" />
            <span>খেলা শুরু করুন</span>
          </button>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // View 2: Live Game Screen
  // ----------------------------------------------------
  const activeColorConfig = COLOR_CONFIGS[activePlayer.color] || COLOR_CONFIGS.red;

  return (
    <div className="w-full max-w-[500px] mx-auto flex flex-col items-center select-none min-w-0">
      <div className="w-full rounded-2xl bg-white border border-slate-200 shadow-[0_1px_2px_rgba(15,34,58,0.04)] p-3 sm:p-4 min-w-0">
        {/* Top Header */}
        <div className="w-full flex items-center justify-between gap-2 mb-3">
          <button
            type="button"
            onClick={() => setIsPlaying(false)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0F223A] py-1.5 pr-2 transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>সেটিংস</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#0F223A] whitespace-nowrap">
              {gameMode === 'classic' ? 'আসল লুডু' : 'সাপ লুডু'}
            </span>
            <button
              type="button"
              onClick={handleToggleMute}
              className="w-8 h-8 inline-flex items-center justify-center rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 cursor-pointer shrink-0"
              title={isMuted ? 'সাউন্ড চালু করুন' : 'মিউট করুন'}
              aria-label={isMuted ? 'সাউন্ড চালু করুন' : 'মিউট করুন'}
            >
              {isMuted ? (
                <VolumeX className="w-3.5 h-3.5 text-rose-600" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-[#0E7C86]" />
              )}
            </button>
          </div>
        </div>

        {/* Live Mini Scoreboard Strip */}
        <div className="w-full grid grid-cols-2 sm:grid-cols-3 gap-1.5 mb-3">
          {players.map((p, idx) => {
            const c = COLOR_CONFIGS[p.color] || COLOR_CONFIGS.red;
            const isActive = idx === activePlayerIndex;
            const metric =
              gameMode === 'classic'
                ? `${classicTokens.filter((t) => t.playerId === p.id && t.hasFinished).length}/4`
                : `${snakePositions[p.id] || 1}`;
            return (
              <div
                key={p.id}
                className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] border min-w-0 ${
                  isActive
                    ? 'bg-[#0E7C86]/6 border-[#0E7C86] text-[#0F223A] font-semibold'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span className="truncate min-w-0">{p.name.split(' (')[0]}</span>
                </div>
                <span className="font-mono font-semibold tabular-nums shrink-0">{metric}</span>
              </div>
            );
          })}
        </div>

        {/* Turn Banner with Integrated 3D Cube Dice */}
        <div className="w-full mb-3 p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 min-w-0">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0"
              style={{ backgroundColor: activeColorConfig.hex }}
            >
              {activePlayer.name ? activePlayer.name.slice(0, 1) : '১'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <h4 className="font-serif font-bold text-sm text-[#0F223A] break-words leading-snug">
                  {activePlayer.name}
                </h4>
                <span className="text-[11px] text-slate-500 whitespace-nowrap">
                  {activePlayer.isAi ? '· AI' : '· আপনি'}
                  {diceValue ? ` · ${diceValue} ঘর` : ''}
                </span>
              </div>
              <p className="text-xs text-slate-600 break-words leading-snug mt-0.5">
                {eventLog}
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <ThreeDDice
              value={diceValue}
              isRolling={isRolling}
              onRoll={() => rollDiceCore(false)}
              disabled={!isHumanTurn || hasRolled || isMovingStep || pendingHumanMove || isRolling}
              size={46}
            />
          </div>
        </div>

        {/* Board Rendering */}
        {gameMode === 'classic' ? (
          <ClassicLudoBoard
            players={players}
            tokens={classicTokens}
            activePlayer={activePlayer}
            diceValue={diceValue}
            canMove={hasRolled && !isMovingStep && isHumanTurn}
            onTokenClick={handleHumanTokenClick}
            movableTokenIds={movableTokenIds}
          />
        ) : (
          <SnakesLaddersBoard
            players={players}
            positions={snakePositions}
            activePlayer={activePlayer}
            lastClimbOrBite={lastClimbOrBite}
            diceValue={diceValue}
            pendingHumanMove={pendingHumanMove && isHumanTurn}
            onHumanMoveClick={handleHumanSnakesMoveClick}
            targetTile={targetTile}
          />
        )}
      </div>

      {/* Winner Modal */}
      <AnimatePresence>
        {winner && (
          <div className="fixed inset-0 z-50 bg-[#0F223A]/55 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-sm w-full text-center border border-slate-200 shadow-xl"
            >
              <div className="text-4xl mb-2" aria-hidden="true">🏆</div>
              <h3 className="text-2xl font-serif font-bold text-[#0F223A] mb-1 break-words">
                অভিনন্দন!
              </h3>
              <p className="text-base font-semibold text-[#0E7C86] mb-1.5 break-words">
                {winner.name} বিজয়ী হয়েছেন
              </p>
              <p className="text-xs text-slate-600 mb-6 break-words">
                {gameMode === 'classic'
                  ? '৪টি ঘুঁটি সফলভাবে হোমে পৌঁছেছে।'
                  : '১০০তম ঘরে সবার আগে পৌঁছেছেন।'}
              </p>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={handleStartGame}
                  className="flex-1 min-h-[42px] rounded-xl bg-[#0F223A] hover:bg-[#0E7C86] text-white font-semibold text-xs sm:text-sm transition cursor-pointer"
                >
                  আবার খেলুন
                </button>
                <button
                  type="button"
                  onClick={() => setIsPlaying(false)}
                  className="flex-1 min-h-[42px] rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F223A] font-semibold text-xs sm:text-sm transition cursor-pointer"
                >
                  সেটিংস
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
