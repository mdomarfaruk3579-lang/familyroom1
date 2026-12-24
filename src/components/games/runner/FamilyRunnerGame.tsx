import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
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
    shakeTime: 0,
    shakeIntensity: 0,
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
    scene.fog = new THREE.Fog(eraInfo.fogColor, 20, 78);
    sceneRef.current = scene;

    // Procedural Studio IBL Environment for realistic metallic coins, key & wet sheen
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 140);
    cameraRef.current = camera;

    // Warm/Cool 3-Point Outdoor Lighting Rig
    const hemiLight = new THREE.HemisphereLight(eraInfo.skyColor, eraInfo.groundColor, 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(eraInfo.ambientColor, 1.55);
    sunLight.position.set(14, 26, 16);
    sunLight.castShadow = enableShadows;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 75;
    sunLight.shadow.camera.left = -16;
    sunLight.shadow.camera.right = 16;
    sunLight.shadow.camera.top = 24;
    sunLight.shadow.camera.bottom = -12;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);
    scene.add(sunLight.target);
    sunLightRef.current = sunLight;

    // Subtle cool rim backlight separating character silhouette
    const rimLight = new THREE.DirectionalLight(0xbde0fe, 0.55);
    rimLight.position.set(-10, 12, -16);
    scene.add(rimLight);

    // Build Environment with procedural textures & max anisotropy
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const env = createEraEnvironment(currentEraId, TRACK_LENGTH, maxAniso);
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

      // Smooth Lane change interpolation (Lerp) + natural lateral body bank
      const prevX = gs.currentX;
      gs.currentX += (gs.targetX - gs.currentX) * Math.min(1, 13 * delta);
      const lateralVel = (gs.currentX - prevX) / Math.max(delta, 0.001);

      // Update Runner Root Position & lean into turn
      runner.root.position.x = gs.currentX;
      runner.root.position.z = gs.z;
      runner.body.rotation.z = THREE.MathUtils.clamp(-lateralVel * 0.028, -0.22, 0.22);

      // Update dynamic camera shake & subtle speed FOV rush
      let shakeX = 0;
      let shakeY = 0;
      if (gs.shakeTime > 0) {
        gs.shakeTime = Math.max(0, gs.shakeTime - delta);
        const mag = gs.shakeIntensity * (gs.shakeTime / 0.35);
        shakeX = (Math.random() - 0.5) * mag;
        shakeY = (Math.random() - 0.5) * mag;
      }

      const targetFov = gs.isPassingBaton ? 52 : 56 + (gs.speed - 16) * 1.1 + (gs.isJumping ? 2.5 : 0);
      camera.fov += (targetFov - camera.fov) * Math.min(1, 6 * delta);
      camera.updateProjectionMatrix();

      // Follow Camera behind runner with upright banking & shake (never mutate Euler rotation.z after lookAt)
      const camBank = THREE.MathUtils.clamp(lateralVel * 0.0045, -0.035, 0.035);
      camera.position.x = gs.currentX * 0.72 + shakeX;
      camera.position.y = 3.55 + (gs.isJumping ? 0.55 : 0) + shakeY;
      camera.position.z = gs.z - 5.9;
      camera.up.set(camBank, 1, 0).normalize();
      camera.lookAt(gs.currentX * 0.45, 1.35, gs.z + 7.5);

      // Move Sunlight with player
      sunLight.position.set(14 + gs.currentX * 0.3, 26, gs.z + 16);
      sunLight.target.position.set(0, 0, gs.z + 6);
      rimLight.position.z = gs.z - 14;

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

      // Update ground running dust particles & dynamic contact shadow
      runner.updateDust(delta, !gs.isJumping && !gs.isSliding && !gs.isPassingBaton);
      runner.updateContactShadow(Math.max(0, runner.body.position.y));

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

      // 4. Update Environment (coins spin, water scroll, rain, clouds, bursts)
      env.update(gs.z, delta, now);

      // 5. Coin Collection Check with Golden Sparkle Burst
      env.coins.forEach((coin) => {
        if (!coin.collected) {
          const dz = Math.abs(coin.z - gs.z);
          const dx = Math.abs(LANE_POSITIONS[coin.lane] - gs.currentX);
          if (dz < 1.45 && dx < 0.95) {
            coin.collected = true;
            coin.mesh.visible = false;
            env.spawnBurst(LANE_POSITIONS[coin.lane], 0.95, coin.z, 0xfacc15, 10);
            setCoins((c) => c + 1);
            sounds.playCoin();
          }
        }
      });

      // 6. Obstacle Collisions with Impact Sparks & Camera Shake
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
                env.spawnBurst(gs.currentX, 0.85, gs.z + 0.5, 0xf43f5e, 14);
                gs.shakeTime = 0.35;
                gs.shakeIntensity = 0.42;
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
      envTarget.dispose();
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
      const sx = w * 0.5 - (worldX - gs.currentX * 0.55) * scale * (w * 0.14);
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

      // Sky gradient + warm sun glow + drifting clouds
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, skyColor);
      skyGrad.addColorStop(1, fogColor);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, horizonY + 2);

      const sunGrad = ctx.createRadialGradient(w * 0.5, horizonY * 0.72, 6, w * 0.5, horizonY * 0.72, Math.min(w, h) * 0.22);
      sunGrad.addColorStop(0, 'rgba(255, 252, 224, 0.92)');
      sunGrad.addColorStop(0.35, 'rgba(255, 215, 145, 0.35)');
      sunGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, w, horizonY);

      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      for (let i = 0; i < 4; i++) {
        const cx = ((i * w * 0.31 + elapsed * (8 + i * 2)) % (w + 140)) - 70;
        const cy = horizonY * (0.28 + (i % 2) * 0.22);
        ctx.beginPath();
        ctx.ellipse(cx, cy, 38, 12, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 22, cy - 6, 26, 11, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - 20, cy - 2, 22, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Distant horizon silhouette (city skyline or rural hills)
      ctx.fillStyle = currentEraId === 1 ? 'rgba(30,41,59,0.28)' : 'rgba(20,50,30,0.22)';
      for (let i = 0; i < 18; i++) {
        const bx = (i / 18) * w;
        const bw = w / 16;
        const bh = currentEraId === 1 ? 18 + ((i * 23) % 42) : 14 + Math.sin(i * 1.1) * 10;
        ctx.fillRect(bx, horizonY - bh, bw, bh + 2);
      }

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

      // Road edge lines
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(topLeft.sx, horizonY);
      ctx.lineTo(botLeft.sx, h);
      ctx.moveTo(topRight.sx, horizonY);
      ctx.lineTo(botRight.sx, h);
      ctx.stroke();

      // Perspective scrolling roadside trees / buildings
      const propStart = Math.floor(gs.z / 10) * 10;
      for (let z = propStart + 50; z > gs.z + 2; z -= 10) {
        const relZ = z - gs.z;
        if (relZ < 2 || relZ > 54) continue;
        [-5.6, 5.6].forEach((sideX) => {
          const pp = project(sideX, relZ, w, h);
          const sc = Math.max(4, 34 * pp.scale);
          if (currentEraId === 1) {
            ctx.fillStyle = '#334155';
            ctx.fillRect(pp.sx - sc * 0.6, pp.sy - sc * 2.4, sc * 1.2, sc * 2.4);
            ctx.fillStyle = 'rgba(254,240,138,0.65)';
            ctx.fillRect(pp.sx - sc * 0.38, pp.sy - sc * 1.9, sc * 0.76, sc * 0.25);
            ctx.fillRect(pp.sx - sc * 0.38, pp.sy - sc * 1.2, sc * 0.76, sc * 0.25);
          } else {
            ctx.fillStyle = '#5d4037';
            ctx.fillRect(pp.sx - sc * 0.14, pp.sy - sc * 1.3, sc * 0.28, sc * 1.3);
            ctx.fillStyle = currentEraId === 3 ? '#166534' : '#15803d';
            ctx.beginPath();
            ctx.arc(pp.sx, pp.sy - sc * 1.55, sc * 0.68, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      }

      // Road lane dashes
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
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

      // Coins (drawn far -> near with specular glint)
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

      // Runner character with stride animation
      const blink = gs.isInvulnerable && Math.floor(elapsed * 14) % 2 === 0;
      if (!blink) {
        const jumpOffset = gs.isJumping ? Math.sin((gs.jumpTime / gs.jumpDuration) * Math.PI) * 85 : 0;
        const rx = w * 0.5 - gs.currentX * (w * 0.08);
        const ry = h * 0.84 - jumpOffset;
        const bodyH = gs.isSliding ? 34 : 74;
        const stride = Math.sin(elapsed * 14) * (gs.isSliding ? 2 : 12);

        // Ground shadow shrinks during jump
        const shScale = Math.max(0.45, 1 - jumpOffset / 170);
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.beginPath();
        ctx.ellipse(rx, h * 0.86, 28 * shScale, 9 * shScale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Legs
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(rx - 9, ry - 20);
        ctx.lineTo(rx - 10, ry + stride * 0.5);
        ctx.moveTo(rx + 9, ry - 20);
        ctx.lineTo(rx + 10, ry - stride * 0.5);
        ctx.stroke();

        // Arms
        ctx.strokeStyle = runnerColor;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(rx - 20, ry - bodyH + 10);
        ctx.lineTo(rx - 28, ry - bodyH + 34 - stride * 0.7);
        ctx.moveTo(rx + 20, ry - bodyH + 10);
        ctx.lineTo(rx + 28, ry - bodyH + 34 + stride * 0.7);
        ctx.stroke();

        // Outfit torso
        ctx.fillStyle = runnerColor;
        ctx.beginPath();
        ctx.roundRect(rx - 20, ry - bodyH, 40, bodyH * 0.74, 12);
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

  // Save best collected coins locally when a run finishes
  useEffect(() => {
    if (phase !== 'game_over' && phase !== 'trunk_open') return;
    try {
      const prevRaw = localStorage.getItem('family_game_runner_best_coins');
      const prev = prevRaw ? parseInt(prevRaw, 10) : 0;
      if (Number.isNaN(prev) || coins > prev) {
        localStorage.setItem('family_game_runner_best_coins', String(coins));
      }
    } catch {
      // Ignore storage errors
    }
  }, [phase, coins]);

  return (
    <div className="w-full min-h-[76vh] flex flex-col items-center justify-center font-sans select-none min-w-0">
      
      {/* ----------------------------------------------------------------- */}
      {/* VIEW 1: INTRO SCREEN */}
      {/* ----------------------------------------------------------------- */}
      {phase === 'intro' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-2xl min-w-0"
        >
          <div className="flex items-center justify-between gap-2 mb-4">
            <button
              type="button"
              onClick={onBackToHub}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#0F223A] hover:text-[#0E7C86] py-2 pr-2 transition cursor-pointer shrink-0 whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>গেম মেনু</span>
            </button>
            <span className="text-xs text-slate-500 whitespace-nowrap">৪ যুগ · ৩ডি / ২ডি</span>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-8 shadow-[0_1px_2px_rgba(15,34,58,0.04)] min-w-0">
            <div className="mb-6">
              <h1 className="text-2xl sm:text-4xl font-serif font-bold text-[#0F223A] break-words">
                ফ্যামিলি রানার
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed break-words">
                হারানো সিন্দুকের চাবি উদ্ধারে চার প্রজন্মের রিলে দৌড়। বাম-ডানে সরে, লাফ দিয়ে ও স্লাইড করে বাধা এড়ান।
              </p>
            </div>

            {/* 4 Eras Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-6">
              {[
                { era: '১ম যুগ', title: 'বর্তমান ঢাকা', sub: 'আধুনিক রাজপথ' },
                { era: '২য় যুগ', title: '৯০-এর দশক', sub: 'লাল ইটের গলি' },
                { era: '৩য় যুগ', title: '৬০-এর দশক', sub: 'বাদল মেঠোপথ' },
                { era: '৪র্থ যুগ', title: 'পুরনো দিন', sub: 'নদীর ঘাট ও নৌকা' },
              ].map((item) => (
                <div
                  key={item.era}
                  className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-left min-w-0"
                >
                  <div className="text-[11px] font-mono text-[#0E7C86] font-semibold mb-1">
                    {item.era}
                  </div>
                  <div className="text-xs sm:text-sm font-serif font-bold text-[#0F223A] leading-snug break-words">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 leading-snug break-words">
                    {item.sub}
                  </div>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCurrentEraId(1);
                  setLives(3);
                  setCoins(0);
                  setKeyPieces(0);
                  setPhase('playing');
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-[#0F223A] hover:bg-[#0E7C86] text-white text-sm font-semibold min-h-[46px] px-6 rounded-xl transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>দৌড় শুরু করুন</span>
              </button>

              <button
                type="button"
                onClick={() => setPhase('customize')}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-[#0F223A] text-sm font-semibold min-h-[46px] px-5 rounded-xl transition-colors cursor-pointer"
              >
                <Settings className="w-4 h-4 text-[#0E7C86] shrink-0" />
                <span>অবতার সাজান</span>
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* VIEW 2: AVATAR CUSTOMIZER */}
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
      {/* VIEW 4: ACTIVE RUNNER CANVAS & HUD */}
      {/* ----------------------------------------------------------------- */}
      {phase === 'playing' && (
        <div
          className="relative w-full max-w-4xl h-[74vh] sm:h-[80vh] min-h-[420px] rounded-2xl overflow-hidden border border-slate-300 bg-slate-900 shadow-sm"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {webglFallback ? (
            <canvas ref={fallbackCanvasRef} className="w-full h-full block" />
          ) : (
            <div ref={canvasContainerRef} className="w-full h-full" />
          )}

          {/* Minimal Top HUD */}
          <div className="absolute top-2.5 inset-x-2.5 flex flex-wrap items-center justify-between gap-2 pointer-events-none z-20">
            <div className="flex items-center gap-2 bg-[#0F223A]/80 px-2.5 py-1.5 rounded-lg text-white">
              <div className="flex items-center gap-0.5">
                {[1, 2, 3].map((i) => (
                  <Heart
                    key={i}
                    className={`w-3.5 h-3.5 ${
                      i <= lives ? 'text-rose-400 fill-rose-400' : 'text-white/30'
                    }`}
                  />
                ))}
              </div>
              <span className="text-white/35">·</span>
              <div className="flex items-center gap-1 text-amber-300 font-mono font-semibold text-xs tabular-nums">
                <Key className="w-3.5 h-3.5 shrink-0" />
                <span>{keyPieces}/4</span>
              </div>
              <span className="text-white/35">·</span>
              <div className="flex items-center gap-1 text-yellow-200 font-mono font-semibold text-xs tabular-nums">
                <Coins className="w-3.5 h-3.5 shrink-0" />
                <span>{coins}</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 pointer-events-auto ml-auto">
              <span className="hidden sm:inline bg-[#0F223A]/80 text-white text-xs font-medium px-2.5 py-1.5 rounded-lg whitespace-nowrap">
                {ERAS_CONFIG[currentEraId].nameBn}
              </span>
              <button
                type="button"
                onClick={() => setIsMuted(sounds.toggleMute())}
                className="w-8 h-8 rounded-lg bg-[#0F223A]/80 hover:bg-[#0F223A] flex items-center justify-center text-white transition cursor-pointer shrink-0"
                title={isMuted ? 'শব্দ চালু করুন' : 'শব্দ বন্ধ করুন'}
                aria-label={isMuted ? 'শব্দ চালু করুন' : 'শব্দ বন্ধ করুন'}
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4 text-emerald-300" />}
              </button>
              <button
                type="button"
                onClick={() => setIsPaused(true)}
                className="w-8 h-8 rounded-lg bg-[#0F223A]/80 hover:bg-[#0F223A] flex items-center justify-center text-white transition cursor-pointer shrink-0"
                title="বিরতি"
                aria-label="বিরতি"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Mobile Era Label + Timeline */}
          <div className="absolute top-12 sm:top-13 inset-x-3 pointer-events-none z-20 flex flex-col gap-1">
            <div className="flex items-center gap-1.5 max-w-sm mx-auto w-full">
              {([1, 2, 3, 4] as EraId[]).map((era) => (
                <div
                  key={era}
                  className={`h-1 flex-1 rounded-full ${
                    era < currentEraId
                      ? 'bg-[#0E7C86]'
                      : era === currentEraId
                      ? 'bg-white'
                      : 'bg-white/30'
                  }`}
                />
              ))}
            </div>
            <div className="sm:hidden text-center text-[11px] font-semibold text-white drop-shadow-xs">
              {ERAS_CONFIG[currentEraId].nameBn}
            </div>
          </div>

          {/* Clean Touch Controls */}
          <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2 pointer-events-none z-20">
            <div className="flex items-center gap-2 pointer-events-auto">
              <button
                type="button"
                onClick={moveLeft}
                aria-label="বামে যান"
                className="w-12 h-12 sm:w-13 sm:h-13 rounded-xl bg-[#0F223A]/75 hover:bg-[#0F223A]/90 active:scale-95 border border-white/30 flex items-center justify-center text-white cursor-pointer transition-transform"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={moveRight}
                aria-label="ডানে যান"
                className="w-12 h-12 sm:w-13 sm:h-13 rounded-xl bg-[#0F223A]/75 hover:bg-[#0F223A]/90 active:scale-95 border border-white/30 flex items-center justify-center text-white cursor-pointer transition-transform"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>

            <div className="flex items-center gap-2 pointer-events-auto">
              <button
                type="button"
                onClick={slide}
                aria-label="স্লাইড"
                className="w-12 h-12 sm:w-13 sm:h-13 rounded-xl bg-[#0F223A]/75 hover:bg-[#0F223A]/90 active:scale-95 border border-white/30 flex flex-col items-center justify-center text-white cursor-pointer transition-transform"
              >
                <ArrowDown className="w-4 h-4" />
                <span className="text-[9px] leading-tight">স্লাইড</span>
              </button>
              <button
                type="button"
                onClick={jump}
                aria-label="লাফ"
                className="w-12 h-12 sm:w-13 sm:h-13 rounded-xl bg-[#0E7C86]/90 hover:bg-[#0E7C86] active:scale-95 border border-white/35 flex flex-col items-center justify-center text-white cursor-pointer transition-transform"
              >
                <ArrowUp className="w-4 h-4" />
                <span className="text-[9px] leading-tight">লাফ</span>
              </button>
            </div>
          </div>

          {isHitInvulnerable && (
            <div className="absolute inset-0 bg-rose-600/20 pointer-events-none z-10" />
          )}

          {/* Pause Modal */}
          {isPaused && (
            <div className="absolute inset-0 bg-[#0F223A]/70 flex items-center justify-center p-4 z-30">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 max-w-xs w-full text-center shadow-xl">
                <h3 className="text-lg font-serif font-bold text-[#0F223A] mb-3 break-words">
                  খেলা বিরতি
                </h3>

                <div className="mb-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 block mb-1.5">
                    গ্রাফিক্স কোয়ালিটি
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['low', 'medium', 'high'] as QualityLevel[]).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => setQuality(q)}
                        className={`min-h-[36px] text-xs rounded-lg font-semibold transition cursor-pointer ${
                          quality === q
                            ? 'bg-[#0F223A] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {q === 'low' ? 'কম' : q === 'medium' ? 'মাঝারি' : 'উচ্চ'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPaused(false)}
                    className="w-full min-h-[42px] rounded-xl bg-[#0F223A] hover:bg-[#0E7C86] text-white font-semibold text-xs sm:text-sm transition cursor-pointer"
                  >
                    চালিয়ে যান
                  </button>
                  <button
                    type="button"
                    onClick={handleRetryCurrentEra}
                    className="w-full min-h-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F223A] font-semibold text-xs transition cursor-pointer"
                  >
                    এই স্তর আবার শুরু
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowQuitConfirm(true)}
                    className="w-full py-2 text-xs font-medium text-rose-700 hover:underline cursor-pointer"
                  >
                    মেনুতে বের হন
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* VIEW 5: BATON PASS TRANSITION */}
      {/* ----------------------------------------------------------------- */}
      {phase === 'baton_pass' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 text-center shadow-[0_1px_2px_rgba(15,34,58,0.04)]"
        >
          <div className="text-4xl mb-2" aria-hidden="true">🤝</div>
          <h3 className="text-xl font-serif font-bold text-[#0F223A] mb-1 break-words">
            চাবি হস্তান্তর সম্পন্ন!
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 mb-4 break-words">
            পরবর্তী প্রজন্ম দৌড় শুরু করছে।
          </p>
          <div className="bg-slate-50 border border-slate-200 text-[#0F223A] p-3 rounded-xl text-xs sm:text-sm font-medium break-words">
            {ERAS_CONFIG[currentEraId].nameBn} · {ERAS_CONFIG[currentEraId].period}
          </div>
        </motion.div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* VIEW 6: GAME OVER / RETRY */}
      {/* ----------------------------------------------------------------- */}
      {phase === 'game_over' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-6 text-center shadow-[0_1px_2px_rgba(15,34,58,0.04)]"
        >
          <h3 className="text-2xl font-serif font-bold text-[#0F223A] mb-1 break-words">
            দৌড় থেমে গেছে
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 mb-5 break-words">
            আপনার সংগৃহীত চাবির টুকরো ও মুদ্রা ({coins}) সুরক্ষিত আছে।
          </p>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleRetryCurrentEra}
              className="inline-flex items-center justify-center gap-2 bg-[#0F223A] hover:bg-[#0E7C86] text-white min-h-[44px] px-5 rounded-xl font-semibold text-sm transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>এই স্তর থেকেই খেলুন</span>
            </button>
            <button
              type="button"
              onClick={handleFullRestart}
              className="inline-flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-[#0F223A] min-h-[42px] px-5 rounded-xl font-semibold text-xs sm:text-sm transition cursor-pointer"
            >
              <span>শুরু থেকে খেলুন</span>
            </button>
            <button
              type="button"
              onClick={onBackToHub}
              className="text-xs font-medium text-slate-500 hover:text-[#0F223A] py-1.5 cursor-pointer"
            >
              গেম মেনুতে ফিরুন
            </button>
          </div>
        </motion.div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* VIEW 7: TRUNK UNLOCKING CUTSCENE */}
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

      {/* Quit Confirmation */}
      {showQuitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F223A]/55">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 max-w-sm w-full text-center shadow-xl">
            <AlertTriangle className="w-8 h-8 text-amber-600 mx-auto mb-2" />
            <h3 className="text-lg font-serif font-bold text-[#0F223A] mb-1 break-words">
              খেলা থেকে বের হতে চান?
            </h3>
            <p className="text-xs text-slate-600 mb-5 break-words">
              এখন বের হলে বর্তমান অগ্রগতি মুছে যাবে।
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
