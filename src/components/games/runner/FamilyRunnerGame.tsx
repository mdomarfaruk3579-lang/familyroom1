import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, Heart, Coins, Key, Pause, Play, RotateCcw, 
  AlertTriangle, Settings, ChevronLeft, ChevronRight, ArrowUp, ArrowDown,
  Volume2, VolumeX, Sparkles, Layers, ShieldCheck
} from 'lucide-react';
import { Member } from '../../../types';
import { 
  EraId, GenerationRunner, RunnerConfig, GamePhase, QualityLevel 
} from './types';
import { ERAS_CONFIG, LANE_POSITIONS, createEraEnvironment, EnvironmentScene } from './environment';
import { 
  createCharacter, CharacterRig, animateRunning, animateJumping, 
  animateSliding, animateBatonPass 
} from './characterMesh';
import { loadSavedRunnerConfig, DEFAULT_RUNNER_CONFIG } from './facePipeline';
import { AvatarCustomizer } from './AvatarCustomizer';
import { RelayTeamSelector } from './RelayTeamSelector';
import { TrunkCutscene } from './TrunkCutscene';
import { sounds } from './soundEffects';
import {
  probeWebGL,
  disposeObject3D,
  disposeWebGLRenderer,
  scheduleAfterDraw,
} from './webglUtils';

interface FamilyRunnerGameProps {
  members: Member[];
  onBackToHub: () => void;
}

export const FamilyRunnerGame: React.FC<FamilyRunnerGameProps> = ({
  members,
  onBackToHub,
}) => {
  // Game Flow State
  const [phase, setPhase] = useState<GamePhase>('intro');
  const [playerConfig, setPlayerConfig] = useState<RunnerConfig>(loadSavedRunnerConfig);
  const [relayTeam, setRelayTeam] = useState<GenerationRunner[]>([]);
  const [currentEraId, setCurrentEraId] = useState<EraId>(1);
  const [quality, setQuality] = useState<QualityLevel>('medium');
  const [isMuted, setIsMuted] = useState(sounds.getIsMuted());

  // Active Gameplay Stats
  const [lives, setLives] = useState(3);
  const [coins, setCoins] = useState(0);
  const [keyPieces, setKeyPieces] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);
  const [isHitInvulnerable, setIsHitInvulnerable] = useState(false);
  const [webglFallback, setWebglFallback] = useState(false);

  // 3D Canvas Refs
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const fallbackCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const isSoftwareGlRef = useRef(false);
  const runnerRigRef = useRef<CharacterRig | null>(null);
  const nextRunnerRigRef = useRef<CharacterRig | null>(null);
  const envRef = useRef<EnvironmentScene | null>(null);
  const batonTimerRef = useRef<number | null>(null);

  // Live state refs so Pause / Quality / Team changes never tear down WebGL
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const qualityRef = useRef(quality);
  qualityRef.current = quality;
  const relayTeamRef = useRef(relayTeam);
  relayTeamRef.current = relayTeam;
  const playerConfigRef = useRef(playerConfig);
  playerConfigRef.current = playerConfig;

  // Gameplay Simulation State Refs
  const gameStateRef = useRef({
    currentLane: 1, // 0 = left, 1 = center, 2 = right
    targetX: 0,
    currentX: 0,
    z: 0,
    speed: 16.5,
    isJumping: false,
    jumpTime: 0,
    jumpDuration: 0.65,
    isSliding: false,
    slideTime: 0,
    slideDuration: 0.7,
    isInvulnerable: false,
    invulnerableTimer: 0,
    isPassingBaton: false,
    passProgress: 0,
    trackLength: 300,
  });

  // Track Length per era
  const TRACK_LENGTH = 280;

  // Initialize Default Relay Team if empty
  useEffect(() => {
    if (relayTeam.length === 0 && members.length > 0) {
      const parentMember = members.find(m => m.type === 'son' || m.type === 'daughter') || members[1] || null;
      const grandMember = members.find(m => m.type === 'grandpa' || m.type === 'grandma') || members[0] || null;
      const elderMember = members.find(m => m.type === 'grandpa') || members[0] || null;

      const initialTeam: GenerationRunner[] = [
        {
          eraId: 1,
          generationTitle: '১ম রানার (বর্তমান)',
          eraName: 'বর্তমান - আধুনিক ঢাকা',
          member: null,
          config: playerConfig,
        },
        {
          eraId: 2,
          generationTitle: '২য় রানার (৯০-এর দশক)',
          eraName: '৯০-এর দশক - রিকশার অলিগলি',
          member: parentMember,
          config: {
            ...DEFAULT_RUNNER_CONFIG,
            gender: parentMember?.gender || 'male',
            outfit: parentMember?.gender === 'female' ? 'saree' : 'shirt_pant',
            outfitColor: '#92400e',
            faceDataUrl: parentMember?.photoUrl || null,
          },
        },
        {
          eraId: 3,
          generationTitle: '৩য় রানার (৬০-এর দশক)',
          eraName: '৬০-এর দশক - মেঠোপথ ও বাদল দিন',
          member: grandMember,
          config: {
            ...DEFAULT_RUNNER_CONFIG,
            gender: grandMember?.gender || 'male',
            outfit: grandMember?.gender === 'female' ? 'saree' : 'panjabi',
            outfitColor: '#166534',
            faceDataUrl: grandMember?.photoUrl || null,
          },
        },
        {
          eraId: 4,
          generationTitle: '৪র্থ রানার (পুরনো দিন)',
          eraName: 'পুরনো দিন - নদীর ঘাট ও পালতোলা নৌকা',
          member: elderMember,
          config: {
            ...DEFAULT_RUNNER_CONFIG,
            gender: elderMember?.gender || 'male',
            outfit: 'panjabi',
            outfitColor: '#78350f',
            faceDataUrl: elderMember?.photoUrl || null,
          },
        },
      ];
      setRelayTeam(initialTeam);
    }
  }, [members, playerConfig]);

  // Keyboard controls listener
  useEffect(() => {
    if (phase !== 'playing' || isPaused) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const gs = gameStateRef.current;
      if (gs.isPassingBaton) return;

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        moveLeft();
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        moveRight();
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        e.preventDefault();
        jump();
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        slide();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, isPaused]);

  // Touch Swipe Gesture Handling
  const touchStartPos = useRef<{ x: number; y: number } | null>(null);
  const handleTouchStart = (e: React.TouchEvent) => {
    if (phase !== 'playing' || isPaused) return;
    const touch = e.touches[0];
    touchStartPos.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartPos.current || phase !== 'playing' || isPaused) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStartPos.current.x;
    const dy = touch.clientY - touchStartPos.current.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (Math.max(absX, absY) > 28) {
      if (absX > absY) {
        if (dx > 0) moveRight();
        else moveLeft();
      } else {
        if (dy < 0) jump();
        else slide();
      }
    }
    touchStartPos.current = null;
  };

  // Movement Action Functions
  const moveLeft = () => {
    const gs = gameStateRef.current;
    if (gs.currentLane > 0) {
      gs.currentLane -= 1;
      gs.targetX = LANE_POSITIONS[gs.currentLane];
    }
  };

  const moveRight = () => {
    const gs = gameStateRef.current;
    if (gs.currentLane < 2) {
      gs.currentLane += 1;
      gs.targetX = LANE_POSITIONS[gs.currentLane];
    }
  };

  const jump = () => {
    const gs = gameStateRef.current;
    if (!gs.isJumping && !gs.isSliding) {
      gs.isJumping = true;
      gs.jumpTime = 0;
      sounds.playJump();
    }
  };

  const slide = () => {
    const gs = gameStateRef.current;
    if (!gs.isSliding && !gs.isJumping) {
      gs.isSliding = true;
      gs.slideTime = 0;
      sounds.playSlide();
    }
  };

  // Clear baton transition timer on unmount
  useEffect(() => {
    return () => {
      if (batonTimerRef.current !== null) {
        window.clearTimeout(batonTimerRef.current);
      }
      sounds.stopBgm();
    };
  }, []);

  // Sync BGM with play/pause without rebuilding WebGL
  useEffect(() => {
    if (phase === 'playing' && !isPaused) {
      sounds.startBgm();
    } else {
      sounds.stopBgm();
    }
  }, [phase, isPaused]);

  // Apply graphics quality updates in-place without recreating WebGLRenderer
  useEffect(() => {
    const renderer = rendererRef.current;
    const sunLight = sunLightRef.current;
    if (!renderer || isSoftwareGlRef.current) return;
    renderer.setPixelRatio(quality === 'high' ? Math.min(window.devicePixelRatio, 2) : 1);
    const enableShadows = quality !== 'low';
    renderer.shadowMap.enabled = enableShadows;
    if (sunLight) sunLight.castShadow = enableShadows;
  }, [quality]);

  // Start Level & Setup 3D Scene (only re-runs on phase / era change — never on pause!)
  useEffect(() => {
    if (phase !== 'playing' || webglFallback) return;
    if (!canvasContainerRef.current) return;

    const probe = probeWebGL();
    if (!probe.supported) {
      setWebglFallback(true);
      return;
    }
    isSoftwareGlRef.current = probe.isSoftwareGl;

    const container = canvasContainerRef.current;
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 520;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !probe.isSoftwareGl && qualityRef.current !== 'low',
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFallback(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setSize(width, height);
    renderer.setPixelRatio(
      probe.isSoftwareGl ? 1 : qualityRef.current === 'high' ? Math.min(window.devicePixelRatio, 2) : 1
    );
    const enableShadows = !probe.isSoftwareGl && qualityRef.current !== 'low';
    renderer.shadowMap.enabled = enableShadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    const eraInfo = ERAS_CONFIG[currentEraId];
    scene.background = new THREE.Color(eraInfo.skyColor);
    scene.fog = new THREE.Fog(eraInfo.fogColor, 18, 70);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(54, width / height, 0.1, 120);
    cameraRef.current = camera;

    // Lighting
    const hemiLight = new THREE.HemisphereLight(eraInfo.skyColor, eraInfo.groundColor, 1.1);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(eraInfo.ambientColor, 1.4);
    sunLight.position.set(12, 24, 15);
    sunLight.castShadow = enableShadows;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    scene.add(sunLight);
    scene.add(sunLight.target);
    sunLightRef.current = sunLight;

    // Build Environment
    const env = createEraEnvironment(currentEraId, TRACK_LENGTH);
    scene.add(env.group);
    envRef.current = env;

    // Build Current Runner
    const currentRunnerConfig = relayTeamRef.current[currentEraId - 1]?.config || playerConfigRef.current;
    const runner = createCharacter(currentRunnerConfig, true);
    scene.add(runner.root);
    runnerRigRef.current = runner;
    nextRunnerRigRef.current = null;

    // Reset Simulation State
    const gs = gameStateRef.current;
    gs.currentLane = 1;
    gs.targetX = 0;
    gs.currentX = 0;
    gs.z = 0;
    gs.speed = currentEraId === 1 ? 16 : currentEraId === 2 ? 17 : currentEraId === 3 ? 17.5 : 18;
    gs.isJumping = false;
    gs.isSliding = false;
    gs.isInvulnerable = false;
    gs.isPassingBaton = false;
    gs.passProgress = 0;
    gs.trackLength = TRACK_LENGTH;

    let cancelled = false;
    let contextLost = false;
    let animId = 0;
    let timerId = 0;
    const clock = new THREE.Clock();

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      setWebglFallback(true);
    };
    const handleContextRestored = () => {
      contextLost = false;
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored, false);

    const scheduleNext = () => {
      if (cancelled || contextLost) return;
      if (probe.isSoftwareGl) {
        scheduleAfterDraw(renderer, gameLoop, (id) => { timerId = id; }, () => cancelled || contextLost);
      } else {
        animId = requestAnimationFrame(gameLoop);
      }
    };

    const gameLoop = () => {
      if (cancelled || contextLost) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      if (isPausedRef.current) {
        renderer.render(scene, camera);
        scheduleNext();
        return;
      }

      const now = clock.getElapsedTime();

      // 1. Move Player Forward along Z
      if (!gs.isPassingBaton) {
        gs.z += gs.speed * delta;
      }

      // Smooth Lane change interpolation (Lerp)
      gs.currentX += (gs.targetX - gs.currentX) * Math.min(1, 12 * delta);

      // Update Runner Root Position
      runner.root.position.x = gs.currentX;
      runner.root.position.z = gs.z;

      // Follow Camera behind runner
      camera.position.x = gs.currentX * 0.7;
      camera.position.y = 3.6 + (gs.isJumping ? 0.6 : 0);
      camera.position.z = gs.z - 5.8;
      camera.lookAt(gs.currentX * 0.5, 1.4, gs.z + 6);

      // Move Sunlight with player
      sunLight.position.z = gs.z + 15;
      sunLight.target.position.set(0, 0, gs.z);

      // 2. Character Pose & Animation
      if (gs.isJumping) {
        gs.jumpTime += delta;
        const progress = Math.min(gs.jumpTime / gs.jumpDuration, 1);
        animateJumping(runner, progress);
        if (progress >= 1) {
          gs.isJumping = false;
          runner.body.position.y = 0;
        }
      } else if (gs.isSliding) {
        gs.slideTime += delta;
        const progress = Math.min(gs.slideTime / gs.slideDuration, 1);
        animateSliding(runner);
        if (progress >= 1) {
          gs.isSliding = false;
          runner.body.position.y = 0;
          runner.torso.rotation.x = 0;
        }
      } else if (gs.isPassingBaton) {
        gs.passProgress += delta * 0.8;
        if (nextRunnerRigRef.current) {
          animateBatonPass(runner, nextRunnerRigRef.current, gs.passProgress);
          nextRunnerRigRef.current.root.position.z = gs.z + 2.4 + gs.passProgress * 4;
        }
        if (gs.passProgress >= 1.2) {
          handleBatonPassComplete();
          return;
        }
      } else {
        animateRunning(runner, now, 1.1);
      }

      // Update ground running dust particles
      runner.updateDust(delta, !gs.isJumping && !gs.isSliding && !gs.isPassingBaton);

      // 3. Invulnerability Flash Timer
      if (gs.isInvulnerable) {
        gs.invulnerableTimer -= delta;
        runner.root.visible = Math.floor(now * 14) % 2 === 0;
        if (gs.invulnerableTimer <= 0) {
          gs.isInvulnerable = false;
          runner.root.visible = true;
          setIsHitInvulnerable(false);
        }
      }

      // 4. Update Environment (coins spin, key piece spin)
      env.update(gs.z, delta);

      // 5. Coin Collection Check
      env.coins.forEach((coin) => {
        if (!coin.collected) {
          const dz = Math.abs(coin.z - gs.z);
          const dx = Math.abs(LANE_POSITIONS[coin.lane] - gs.currentX);
          if (dz < 1.4 && dx < 0.9) {
            coin.collected = true;
            coin.mesh.visible = false;
            setCoins((c) => c + 1);
            sounds.playCoin();
          }
        }
      });

      // 6. Obstacle Collisions
      if (!gs.isInvulnerable && !gs.isPassingBaton) {
        env.obstacles.forEach((obs) => {
          if (!obs.isPassed) {
            const dz = obs.z - gs.z;
            const isNearZ = dz > -0.8 && dz < 1.0;
            const sameLane = obs.lane === gs.currentLane;

            if (isNearZ && sameLane) {
              let isAvoided = false;
              if (obs.canJumpOver && gs.isJumping) isAvoided = true;
              if (obs.canSlideUnder && gs.isSliding) isAvoided = true;

              if (!isAvoided) {
                handleObstacleHit();
                obs.isPassed = true;
              }
            }
          }
        });
      }

      // 7. Reach Key Piece & Trigger Level Complete / Baton Pass
      if (!gs.isPassingBaton && gs.z >= TRACK_LENGTH - 12) {
        triggerBatonPass();
      }

      renderer.render(scene, camera);
      scheduleNext();
    };

    scheduleNext();

    // Resize Handler
    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelled = true;
      cancelAnimationFrame(animId);
      window.clearTimeout(timerId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      env.cleanup();
      disposeObject3D(runner.root);
      disposeObject3D(nextRunnerRigRef.current?.root);
      disposeWebGLRenderer(renderer);
      rendererRef.current = null;
      sunLightRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      runnerRigRef.current = null;
      nextRunnerRigRef.current = null;
      envRef.current = null;
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [phase, currentEraId, webglFallback]);

  // Smooth 2D Canvas Pseudo-3D Fallback (runs when WebGL is blocked/unavailable)
  useEffect(() => {
    if (phase !== 'playing' || !webglFallback) return;
    const canvas = fallbackCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const eraInfo = ERAS_CONFIG[currentEraId];
    const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
    const skyColor = hex(eraInfo.skyColor);
    const groundColor = hex(eraInfo.groundColor);
    const roadColor = hex(eraInfo.roadColor);
    const fogColor = hex(eraInfo.fogColor);

    const gs = gameStateRef.current;
    gs.currentLane = 1;
    gs.targetX = 0;
    gs.currentX = 0;
    gs.z = 0;
    gs.speed = currentEraId === 1 ? 16 : currentEraId === 2 ? 17 : currentEraId === 3 ? 17.5 : 18;
    gs.isJumping = false;
    gs.isSliding = false;
    gs.isInvulnerable = false;
    gs.isPassingBaton = false;
    gs.passProgress = 0;
    gs.trackLength = TRACK_LENGTH;

    const coins2D = Array.from({ length: Math.floor((TRACK_LENGTH - 34) / 9) }, (_, i) => ({
      lane: Math.floor(Math.random() * 3),
      z: 14 + i * 9,
      collected: false,
    }));
    const obstacles2D: { lane: number; z: number; canJumpOver: boolean; canSlideUnder: boolean; passed: boolean }[] = [];
    for (let z = 28; z < TRACK_LENGTH - 30; z += 22 + (Math.random() * 8 - 4)) {
      const slideType = Math.random() < 0.25;
      obstacles2D.push({
        lane: Math.floor(Math.random() * 3),
        z,
        canJumpOver: !slideType,
        canSlideUnder: slideType,
        passed: false,
      });
    }

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth || 800;
      canvas.height = parent.clientHeight || 520;
    };
    resize();
    window.addEventListener('resize', resize);

    let animId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const project = (worldX: number, relZ: number, w: number, h: number) => {
      const horizonY = h * 0.34;
      const depth = Math.max(0.4, relZ);
      const scale = 6.2 / depth;
      const sx = w * 0.5 + (worldX - gs.currentX * 0.55) * scale * (w * 0.14);
      const sy = horizonY + scale * (h * 0.11);
      return { sx, sy, scale };
    };

    const runnerColor = relayTeamRef.current[currentEraId - 1]?.config.outfitColor || playerConfigRef.current.outfitColor || '#1A3636';
    const skinTone = relayTeamRef.current[currentEraId - 1]?.config.skinTone || playerConfigRef.current.skinTone || '#e0ac69';

    const loop = (now: number) => {
      animId = requestAnimationFrame(loop);
      const delta = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;

      if (!isPausedRef.current) {
        elapsed += delta;
        if (!gs.isPassingBaton) {
          gs.z += gs.speed * delta;
        }
        gs.currentX += (gs.targetX - gs.currentX) * Math.min(1, 12 * delta);

        if (gs.isJumping) {
          gs.jumpTime += delta;
          if (gs.jumpTime >= gs.jumpDuration) gs.isJumping = false;
        } else if (gs.isSliding) {
          gs.slideTime += delta;
          if (gs.slideTime >= gs.slideDuration) gs.isSliding = false;
        } else if (gs.isPassingBaton) {
          gs.passProgress += delta * 0.85;
          if (gs.passProgress >= 1.1) {
            handleBatonPassComplete();
            return;
          }
        }

        if (gs.isInvulnerable) {
          gs.invulnerableTimer -= delta;
          if (gs.invulnerableTimer <= 0) {
            gs.isInvulnerable = false;
            setIsHitInvulnerable(false);
          }
        }

        for (const c of coins2D) {
          if (!c.collected && Math.abs(c.z - gs.z) < 1.5 && Math.abs(LANE_POSITIONS[c.lane] - gs.currentX) < 0.95) {
            c.collected = true;
            setCoins((v) => v + 1);
            sounds.playCoin();
          }
        }

        if (!gs.isInvulnerable && !gs.isPassingBaton) {
          for (const o of obstacles2D) {
            if (!o.passed && o.z - gs.z > -0.8 && o.z - gs.z < 1.1 && o.lane === gs.currentLane) {
              const avoided = (o.canJumpOver && gs.isJumping) || (o.canSlideUnder && gs.isSliding);
              if (!avoided) {
                o.passed = true;
                handleObstacleHit();
              }
            }
          }
        }

        if (!gs.isPassingBaton && gs.z >= TRACK_LENGTH - 12) {
          gs.isPassingBaton = true;
          gs.passProgress = 0;
          setKeyPieces((k) => Math.min(4, k + 1));
          sounds.playKeyPiece();
          sounds.playBatonPass();
        }
      }

      const w = canvas.width;
      const h = canvas.height;
      const horizonY = h * 0.34;

      // Sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, skyColor);
      skyGrad.addColorStop(1, fogColor);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, horizonY + 2);

      // Ground
      ctx.fillStyle = groundColor;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // Perspective road trapezoid
      const topLeft = project(-3.7, 52, w, h);
      const topRight = project(3.7, 52, w, h);
      const botLeft = project(-3.7, 1.5, w, h);
      const botRight = project(3.7, 1.5, w, h);
      ctx.fillStyle = roadColor;
      ctx.beginPath();
      ctx.moveTo(topLeft.sx, horizonY);
      ctx.lineTo(topRight.sx, horizonY);
      ctx.lineTo(botRight.sx, h);
      ctx.lineTo(botLeft.sx, h);
      ctx.closePath();
      ctx.fill();

      // Road lane dashes
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.75)';
      ctx.lineWidth = 3;
      const dashOffset = Math.floor(gs.z / 5) * 5;
      for (let z = dashOffset; z < gs.z + 52; z += 5) {
        const rel1 = z - gs.z;
        const rel2 = rel1 + 2.4;
        if (rel2 <= 1.2) continue;
        for (const lx of [-1.1, 1.1]) {
          const p1 = project(lx, Math.max(1.2, rel1), w, h);
          const p2 = project(lx, rel2, w, h);
          ctx.beginPath();
          ctx.moveTo(p1.sx, p1.sy);
          ctx.lineTo(p2.sx, p2.sy);
          ctx.stroke();
        }
      }

      // Coins (drawn far -> near)
      for (const c of coins2D) {
        if (c.collected) continue;
        const relZ = c.z - gs.z;
        if (relZ < 0.8 || relZ > 48) continue;
        const p = project(LANE_POSITIONS[c.lane], relZ, w, h);
        const r = Math.max(3, 18 * p.scale);
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = Math.max(1, r * 0.2);
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy - r * 1.4, r * (0.6 + 0.4 * Math.abs(Math.cos(elapsed * 4))), r, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Obstacles
      for (const o of obstacles2D) {
        const relZ = o.z - gs.z;
        if (relZ < 0.8 || relZ > 50) continue;
        const p = project(LANE_POSITIONS[o.lane], relZ, w, h);
        const ow = Math.max(10, 82 * p.scale);
        const oh = Math.max(6, (o.canSlideUnder ? 26 : 52) * p.scale);
        if (o.canSlideUnder) {
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(p.sx - ow * 0.65, p.sy - oh * 2.8, ow * 1.3, oh * 0.55);
          ctx.fillStyle = '#44403c';
          ctx.fillRect(p.sx - ow * 0.65, p.sy - oh * 2.8, Math.max(2, ow * 0.08), oh * 2.8);
          ctx.fillRect(p.sx + ow * 0.57, p.sy - oh * 2.8, Math.max(2, ow * 0.08), oh * 2.8);
        } else {
          ctx.fillStyle = '#e11d48';
          ctx.fillRect(p.sx - ow * 0.5, p.sy - oh, ow, oh);
          ctx.fillStyle = '#fff1f2';
          ctx.fillRect(p.sx - ow * 0.5, p.sy - oh * 0.65, ow, oh * 0.2);
        }
      }

      // Golden Key Piece at Track End
      const keyRelZ = TRACK_LENGTH - 8 - gs.z;
      if (keyRelZ > 0.5 && keyRelZ < 55) {
        const p = project(0, keyRelZ, w, h);
        const ks = Math.max(8, 38 * p.scale);
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(p.sx, p.sy - ks * 1.6, ks * 0.48, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(p.sx - ks * 0.14, p.sy - ks * 1.15, ks * 0.28, ks * 0.85);
      }

      // Runner character
      const blink = gs.isInvulnerable && Math.floor(elapsed * 14) % 2 === 0;
      if (!blink) {
        const jumpOffset = gs.isJumping ? Math.sin((gs.jumpTime / gs.jumpDuration) * Math.PI) * 85 : 0;
        const rx = w * 0.5 + gs.currentX * (w * 0.08);
        const ry = h * 0.84 - jumpOffset;
        const bodyH = gs.isSliding ? 34 : 74;

        // Ground shadow
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.beginPath();
        ctx.ellipse(rx, h * 0.86, 26, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        // Outfit torso
        ctx.fillStyle = runnerColor;
        ctx.beginPath();
        ctx.roundRect(rx - 20, ry - bodyH, 40, bodyH * 0.72, 12);
        ctx.fill();

        // Head
        ctx.fillStyle = skinTone;
        ctx.beginPath();
        ctx.arc(rx, ry - bodyH - 14, 16, 0, Math.PI * 2);
        ctx.fill();

        // Hair cap
        ctx.fillStyle = '#1c1917';
        ctx.beginPath();
        ctx.arc(rx, ry - bodyH - 18, 16, Math.PI, Math.PI * 2);
        ctx.fill();
      }

      // Progress bar label inside fallback mode
      const progressPct = Math.min(100, Math.round((gs.z / (TRACK_LENGTH - 12)) * 100));
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(w * 0.35, h - 22, w * 0.3, 6);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(w * 0.35, h - 22, w * 0.3 * (progressPct / 100), 6);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [phase, currentEraId, webglFallback]);

  // Handle Player Colliding with Obstacle
  const handleObstacleHit = () => {
    sounds.playHit();
    setLives((prev) => {
      const nextLives = prev - 1;
      if (nextLives <= 0) {
        // Soft Retry Screen
        setPhase('game_over');
      }
      return Math.max(0, nextLives);
    });

    const gs = gameStateRef.current;
    gs.isInvulnerable = true;
    gs.invulnerableTimer = 1.5;
    setIsHitInvulnerable(true);
  };

  // Trigger Baton Pass Cutscene
  const triggerBatonPass = () => {
    const gs = gameStateRef.current;
    gs.isPassingBaton = true;
    gs.passProgress = 0;
    setKeyPieces((k) => Math.min(4, k + 1));
    sounds.playKeyPiece();
    sounds.playBatonPass();

    // Spawn Next Generation Runner in front to receive the baton!
    if (sceneRef.current && currentEraId < 4) {
      const nextRunnerConfig = relayTeam[currentEraId]?.config || DEFAULT_RUNNER_CONFIG;
      const nextRunner = createCharacter(nextRunnerConfig, false);
      nextRunner.root.position.set(gs.currentX, 0, gs.z + 2.2);
      sceneRef.current.add(nextRunner.root);
      nextRunnerRigRef.current = nextRunner;
    }
  };

  // Complete Baton Pass & Transition to next Era or Trunk Opening
  const handleBatonPassComplete = () => {
    if (currentEraId < 4) {
      const nextEra = (currentEraId + 1) as EraId;
      setCurrentEraId(nextEra);
      setPhase('baton_pass');
      if (batonTimerRef.current !== null) {
        window.clearTimeout(batonTimerRef.current);
      }
      batonTimerRef.current = window.setTimeout(() => {
        setPhase('playing');
      }, 1600);
    } else {
      setPhase('trunk_open');
    }
  };

  // Restart current era or full run
  const handleRetryCurrentEra = () => {
    setLives(3);
    setPhase('playing');
  };

  const handleFullRestart = () => {
    setLives(3);
    setCoins(0);
    setKeyPieces(0);
    setCurrentEraId(1);
    setPhase('playing');
  };

  return (
    <div className="w-full min-h-[85vh] flex flex-col items-center justify-center font-sans select-none">
      
      {/* ----------------------------------------------------------------- */}
      {/* VIEW 1: INTRO SCREEN (Story: হারানো সিন্দুকের চাবি) */}
      {/* ----------------------------------------------------------------- */}
      {phase === 'intro' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-3xl rounded-[2rem] bg-[radial-gradient(circle_at_top_right,#134D59_0%,#0B1F33_58%,#06111D_100%)] border border-[#E8C99B]/35 p-6 sm:p-9 shadow-[0_30px_85px_rgba(6,17,29,0.52)] text-white relative overflow-hidden"
        >
          <div className="text-center mb-7">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#E8C99B] mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>3D Heritage Relay</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-serif font-bold text-[#F7E8D0] mb-2">
              ফ্যামিলি রানার
            </h1>
            <p className="text-sm sm:text-base font-serif italic text-sky-100/80">
              “হারানো সিন্দুকের চাবি ও চার প্রজন্মের রিলে দৌড়”
            </p>
          </div>

          {/* 4 Visual Era Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-7">
            {[
              { era: '১ম যুগ', title: 'বর্তমান ঢাকা', sub: 'আধুনিক রাজপথ', grad: 'from-sky-500/30 to-slate-900/80', dot: '#38BDF8' },
              { era: '২য় যুগ', title: '৯০-এর দশক', sub: 'লাল ইটের গলি', grad: 'from-amber-500/30 to-stone-900/80', dot: '#FBBF24' },
              { era: '৩য় যুগ', title: '৬০-এর দশক', sub: 'বাদল মেঠোপথ', grad: 'from-emerald-500/30 to-emerald-950/80', dot: '#34D399' },
              { era: '৪র্থ যুগ', title: 'পুরনো দিন', sub: 'নদীর ঘাট ও নৌকা', grad: 'from-rose-400/25 to-amber-950/80', dot: '#FB7185' },
            ].map((item) => (
              <div
                key={item.era}
                className={`rounded-2xl bg-gradient-to-b ${item.grad} border border-white/12 p-3.5 text-left`}
              >
                <div className="flex items-center gap-1.5 mb-2">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.dot }} />
                  <span className="text-[10px] font-mono text-white/75">{item.era}</span>
                </div>
                <div className="text-xs sm:text-sm font-serif font-bold text-[#F7E8D0]">{item.title}</div>
                <div className="text-[10px] text-white/65 mt-0.5">{item.sub}</div>
              </div>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
            <button
              onClick={() => {
                setCurrentEraId(1);
                setLives(3);
                setCoins(0);
                setKeyPieces(0);
                setPhase('playing');
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#E8C99B] hover:bg-[#F3DEC0] text-[#0B1F33] text-xs sm:text-sm font-bold py-3.5 px-7 rounded-full shadow-lg hover:scale-105 active:scale-95 transition cursor-pointer"
            >
              <Play className="w-4 h-4 fill-[#0B1F33]" />
              <span>সরাসরি দৌড় শুরু করুন</span>
            </button>

            <button
              onClick={() => setPhase('customize')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs sm:text-sm font-semibold py-3.5 px-6 rounded-full transition cursor-pointer"
            >
              <Settings className="w-4 h-4 text-[#E8C99B]" />
              <span>অবতার ও ছবি সাজান</span>
            </button>

            <button
              onClick={onBackToHub}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-sky-100/75 hover:text-white py-2 px-3 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>ফিরে যান</span>
            </button>
          </div>
        </motion.div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* VIEW 2: AVATAR CUSTOMIZER ("রানার সেটিং") */}
      {/* ----------------------------------------------------------------- */}
      {phase === 'customize' && (
        <AvatarCustomizer
          initialConfig={playerConfig}
          onConfirm={(updated) => {
            setPlayerConfig(updated);
            setPhase('relay_select');
          }}
          onBack={() => setPhase('intro')}
        />
      )}

      {/* ----------------------------------------------------------------- */}
      {/* VIEW 3: RELAY TEAM SELECTOR */}
      {/* ----------------------------------------------------------------- */}
      {phase === 'relay_select' && (
        <RelayTeamSelector
          members={members}
          playerConfig={playerConfig}
          onConfirmTeam={(team) => {
            setRelayTeam(team);
            setCurrentEraId(1);
            setLives(3);
            setCoins(0);
            setKeyPieces(0);
            setPhase('playing');
          }}
          onBack={() => setPhase('customize')}
        />
      )}

      {/* ----------------------------------------------------------------- */}
      {/* VIEW 4: ACTIVE 3D RUNNER CANVAS & HUD */}
      {/* ----------------------------------------------------------------- */}
      {phase === 'playing' && (
        <div 
          className="relative w-full max-w-4xl h-[78vh] sm:h-[82vh] rounded-3xl overflow-hidden shadow-2xl border-2 border-[#D6BD98] bg-stone-900"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Three.js Canvas Container or 2D Canvas Fallback */}
          {webglFallback ? (
            <canvas ref={fallbackCanvasRef} className="w-full h-full block" />
          ) : (
            <div ref={canvasContainerRef} className="w-full h-full" />
          )}

          {/* HUD Top Bar: Lives, Key Pieces, Coins, Era Info, Pause */}
          <div className="absolute top-3 inset-x-3 flex items-center justify-between pointer-events-none z-20">
            {/* Lives & Keys */}
            <div className="flex items-center gap-2">
              <div className="bg-black/75 px-3 py-1.5 rounded-full flex items-center gap-1 border border-white/20 text-white shadow-md">
                {[1, 2, 3].map((i) => (
                  <Heart
                    key={i}
                    className={`w-4 h-4 ${
                      i <= lives ? 'text-rose-500 fill-rose-500' : 'text-stone-500'
                    }`}
                  />
                ))}
              </div>

              <div className="bg-black/75 px-3 py-1.5 rounded-full flex items-center gap-1.5 border border-white/20 text-amber-300 font-mono font-bold text-xs shadow-md">
                <Key className="w-4 h-4 text-amber-400" />
                <span>{keyPieces} / 4</span>
              </div>
            </div>

            {/* Current Era Badge */}
            <div className="bg-black/80 px-3.5 py-1.5 rounded-full border border-amber-300/40 text-amber-200 text-xs font-bold font-serif shadow-md">
              <span>{ERAS_CONFIG[currentEraId].nameBn}</span>
            </div>

            {/* Coins, Sound Toggle & Pause Button */}
            <div className="flex items-center gap-2 pointer-events-auto">
              <div className="bg-black/75 px-3 py-1.5 rounded-full flex items-center gap-1.5 border border-white/20 text-yellow-300 font-mono font-bold text-xs shadow-md">
                <Coins className="w-4 h-4 text-yellow-400" />
                <span>{coins}</span>
              </div>

              {/* Sound Mute/Unmute Button */}
              <button
                onClick={() => setIsMuted(sounds.toggleMute())}
                className="w-8 h-8 rounded-full bg-black/75 border border-white/20 flex items-center justify-center text-white hover:bg-black/90 transition cursor-pointer"
                title={isMuted ? 'শব্দ চালু করুন' : 'শব্দ বন্ধ করুন'}
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
              </button>

              <button
                onClick={() => setIsPaused(true)}
                className="w-8 h-8 rounded-full bg-black/75 border border-white/20 flex items-center justify-center text-white hover:bg-black/90 transition cursor-pointer"
                title="বিরতি"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Sleek Era Timeline Indicator */}
          <div className="absolute top-14 inset-x-12 sm:inset-x-28 pointer-events-none z-20 flex items-center gap-1.5">
            {([1, 2, 3, 4] as EraId[]).map((era) => (
              <div
                key={era}
                className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                  era < currentEraId
                    ? 'bg-amber-400'
                    : era === currentEraId
                    ? 'bg-white/90 shadow-[0_0_8px_rgba(255,255,255,0.65)]'
                    : 'bg-white/25'
                }`}
              />
            ))}
          </div>

          {/* On-Screen Mobile Touch Controls (Lane switches, Jump, Slide) */}
          <div className="absolute bottom-4 inset-x-4 flex items-center justify-between pointer-events-none z-20">
            {/* Left & Right Lane Switch Buttons */}
            <div className="flex items-center gap-2 pointer-events-auto">
              <button
                onClick={moveLeft}
                className="w-13 h-13 rounded-2xl bg-black/55 hover:bg-black/70 active:bg-black/80 border border-white/40 flex items-center justify-center text-white text-xl shadow-lg cursor-pointer"
              >
                <ChevronLeft className="w-7 h-7" />
              </button>
              <button
                onClick={moveRight}
                className="w-13 h-13 rounded-2xl bg-black/55 hover:bg-black/70 active:bg-black/80 border border-white/40 flex items-center justify-center text-white text-xl shadow-lg cursor-pointer"
              >
                <ChevronRight className="w-7 h-7" />
              </button>
            </div>

            {/* Jump & Slide Buttons */}
            <div className="flex items-center gap-2 pointer-events-auto">
              <button
                onClick={slide}
                className="w-13 h-13 rounded-2xl bg-amber-900/75 hover:bg-amber-800/85 active:bg-amber-700/90 border border-amber-300/60 flex flex-col items-center justify-center text-amber-100 text-xs font-bold shadow-lg cursor-pointer"
              >
                <ArrowDown className="w-5 h-5 mb-0.5" />
                <span className="text-[9px]">স্লাইড</span>
              </button>
              <button
                onClick={jump}
                className="w-13 h-13 rounded-2xl bg-emerald-900/75 hover:bg-emerald-800/85 active:bg-emerald-700/90 border border-emerald-300/60 flex flex-col items-center justify-center text-emerald-100 text-xs font-bold shadow-lg cursor-pointer"
              >
                <ArrowUp className="w-5 h-5 mb-0.5" />
                <span className="text-[9px]">লাফ</span>
              </button>
            </div>
          </div>

          {/* Invulnerability Red Flash Effect */}
          {isHitInvulnerable && (
            <div className="absolute inset-0 bg-red-600/25 pointer-events-none z-10" />
          )}

          {/* Pause Modal */}
          {isPaused && (
            <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-4 z-30">
              <div className="bg-[#FAF9F6] border-2 border-[#D6BD98] rounded-3xl p-6 max-w-xs w-full text-center shadow-2xl">
                <h3 className="text-xl font-serif font-bold text-[#1A3636] mb-3">
                  খেলা স্থগিত (Pause)
                </h3>

                {/* Quality Toggle */}
                <div className="mb-5 text-left">
                  <span className="text-[11px] font-bold text-stone-700 block mb-1">
                    গ্রাফিক্স কোয়ালিটি:
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['low', 'medium', 'high'] as QualityLevel[]).map((q) => (
                      <button
                        key={q}
                        onClick={() => setQuality(q)}
                        className={`py-1.5 text-xs rounded-lg font-bold capitalize transition cursor-pointer ${
                          quality === q
                            ? 'bg-[#1A3636] text-amber-200'
                            : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                        }`}
                      >
                        {q === 'low' ? 'কম' : q === 'medium' ? 'মাঝারি' : 'উচ্চ'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => setIsPaused(false)}
                    className="w-full py-2.5 rounded-full bg-[#1A3636] hover:bg-[#40534C] text-white font-bold text-xs transition cursor-pointer"
                  >
                    খেলা চালিয়ে যান
                  </button>
                  <button
                    onClick={handleRetryCurrentEra}
                    className="w-full py-2.5 rounded-full bg-stone-200 hover:bg-stone-300 text-stone-800 font-bold text-xs transition cursor-pointer"
                  >
                    বর্তমান স্তর পুনরায় শুরু করুন
                  </button>
                  <button
                    onClick={() => setShowQuitConfirm(true)}
                    className="w-full py-2 text-xs text-rose-700 hover:underline cursor-pointer"
                  >
                    মেনুতে প্রস্থান করুন
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* VIEW 5: BATON PASS TRANSITION CUTSCENE */}
      {/* ----------------------------------------------------------------- */}
      {phase === 'baton_pass' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-[#FAF9F6] border-2 border-[#D6BD98] rounded-3xl p-6 text-center shadow-xl"
        >
          <div className="w-16 h-16 mx-auto rounded-full bg-amber-100 border-2 border-amber-400 flex items-center justify-center text-3xl mb-3">
            🤝
          </div>
          <h3 className="text-xl font-serif font-bold text-[#1A3636] mb-1">
            মশাল ও চাবি হস্তান্তর সফল!
          </h3>
          <p className="text-xs text-[#40534C] mb-4">
            পরবর্তী প্রজন্ম দায়িত্ব গ্রহণ করেছে। নতুন যুগের পথ খুলে যাচ্ছে...
          </p>

          <div className="bg-[#1A3636] text-amber-200 p-3 rounded-2xl text-xs font-serif mb-2">
            প্রবেশ করছেন: <strong>{ERAS_CONFIG[currentEraId].nameBn} ({ERAS_CONFIG[currentEraId].period})</strong>
          </div>
        </motion.div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* VIEW 6: SOFT RETRY / GAME OVER SCREEN */}
      {/* ----------------------------------------------------------------- */}
      {phase === 'game_over' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-sm bg-[#FAF9F6] border-2 border-[#D6BD98] rounded-3xl p-6 text-center shadow-xl"
        >
          <div className="w-16 h-16 mx-auto rounded-full bg-rose-100 border-2 border-rose-300 flex items-center justify-center text-3xl mb-3 text-rose-600">
            💔
          </div>
          <h3 className="text-2xl font-serif font-bold text-[#1A3636] mb-1">
            জীবন শেষ হয়ে গেছে!
          </h3>
          <p className="text-xs text-[#736B65] mb-5">
            চিন্তা নেই, আপনার অর্জিত চাবির টুকরো অক্ষুণ্ণ আছে।
          </p>

          <div className="flex flex-col gap-2.5">
            <button
              onClick={handleRetryCurrentEra}
              className="inline-flex items-center justify-center gap-2 bg-[#1A3636] hover:bg-[#40534C] text-white py-3 px-6 rounded-full font-bold text-xs sm:text-sm shadow-md transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>এই স্তর থেকেই আবার চেষ্টা করুন</span>
            </button>
            <button
              onClick={handleFullRestart}
              className="inline-flex items-center justify-center gap-2 bg-white hover:bg-stone-100 text-[#1A3636] border border-[#D6BD98] py-2.5 px-6 rounded-full font-bold text-xs transition cursor-pointer"
            >
              <span>শুরু থেকে খেলুন</span>
            </button>
            <button
              onClick={onBackToHub}
              className="text-xs text-stone-500 hover:text-stone-800 py-1"
            >
              ফ্যামিলি গেমসে ফিরে যান
            </button>
          </div>
        </motion.div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* VIEW 7: TRUNK UNLOCKING & MEMORY CUTSCENE */}
      {/* ----------------------------------------------------------------- */}
      {phase === 'trunk_open' && (
        <TrunkCutscene
          score={keyPieces}
          totalCoins={coins}
          members={members}
          onPlayAgain={handleFullRestart}
          onBackToHub={onBackToHub}
        />
      )}

      {/* Quit Confirmation Dialog */}
      {showQuitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/74">
          <div className="bg-[#FAF9F6] border-2 border-[#D6BD98] rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl">
            <AlertTriangle className="w-10 h-10 text-amber-600 mx-auto mb-2" />
            <h3 className="text-lg font-serif font-bold text-[#1A3636] mb-1">
              খেলা থেকে বের হতে চান?
            </h3>
            <p className="text-xs text-[#736B65] mb-5">
              এখন বের হলে বর্তমান অগ্রগতি সাময়িকভাবে মুছে যাবে।
            </p>
            <div className="flex gap-2 justify-center">
              <button
                onClick={() => setShowQuitConfirm(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-200 text-stone-800 hover:bg-stone-300 cursor-pointer"
              >
                খেলায় থাকুন
              </button>
              <button
                onClick={() => {
                  setShowQuitConfirm(false);
                  onBackToHub();
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#C85A38] text-white hover:bg-rose-700 cursor-pointer shadow-sm"
              >
                হ্যাঁ, বের হব
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
