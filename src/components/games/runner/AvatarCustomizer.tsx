import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { motion } from 'framer-motion';
import { Camera, Trash2, ArrowRight, ArrowLeft, RotateCw, Check, Sparkles, ShieldCheck } from 'lucide-react';
import { RunnerConfig } from './types';
import { processFacePhoto, saveRunnerConfig, deleteCustomFacePhoto } from './facePipeline';
import { createCharacter, CharacterRig, animateRunning } from './characterMesh';
import {
  probeWebGL,
  disposeObject3D,
  disposeWebGLRenderer,
  scheduleAfterDraw,
} from './webglUtils';

interface AvatarCustomizerProps {
  initialConfig: RunnerConfig;
  onConfirm: (config: RunnerConfig) => void;
  onBack: () => void;
}

export const AvatarCustomizer: React.FC<AvatarCustomizerProps> = ({
  initialConfig,
  onConfirm,
  onBack,
}) => {
  const [config, setConfig] = useState<RunnerConfig>(initialConfig);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<CharacterRig | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const isDraggingRef = useRef(false);
  const prevMouseXRef = useRef(0);
  const configRef = useRef<RunnerConfig>(config);
  configRef.current = config;

  // Initialize Three.js 3D Preview
  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const probe = probeWebGL();
    if (!probe.supported) {
      setWebglFallback(true);
      return;
    }

    const width = container.clientWidth || 320;
    const height = 360;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !probe.isSoftwareGl,
        alpha: true,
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
    renderer.setPixelRatio(probe.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !probe.isSoftwareGl;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf5f3ee);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
    camera.position.set(0, 1.4, 3.8);
    cameraRef.current = camera;

    // Soft Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xd6bd98, 1.2);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.5);
    dirLight.position.set(3, 5, 4);
    dirLight.castShadow = !probe.isSoftwareGl;
    scene.add(dirLight);

    const backLight = new THREE.DirectionalLight(0xbbf7d0, 0.8);
    backLight.position.set(-3, 3, -3);
    scene.add(backLight);

    // Circular pedestal ground
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(1.2, 1.3, 0.1, 32),
      new THREE.MeshStandardMaterial({ color: 0xe5e5e5, roughness: 0.8 })
    );
    ground.position.y = -0.05;
    ground.receiveShadow = !probe.isSoftwareGl;
    scene.add(ground);

    // Initial character
    const rig = createCharacter(configRef.current, true);
    scene.add(rig.root);
    rigRef.current = rig;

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
      setWebglFallback(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored, false);

    const animate = () => {
      if (cancelled || contextLost) return;
      const elapsedTime = clock.getElapsedTime();
      if (rigRef.current) {
        animateRunning(rigRef.current, elapsedTime, 0.6);
      }
      renderer.render(scene, camera);
      if (probe.isSoftwareGl) {
        scheduleAfterDraw(renderer, animate, (id) => { timerId = id; }, () => cancelled || contextLost);
      } else {
        animId = requestAnimationFrame(animate);
      }
    };
    animate();

    // Mouse / Touch Rotation Handler
    const onMouseDown = (e: MouseEvent) => {
      isDraggingRef.current = true;
      prevMouseXRef.current = e.clientX;
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current || !rigRef.current) return;
      const deltaX = e.clientX - prevMouseXRef.current;
      rigRef.current.root.rotation.y += deltaX * 0.015;
      prevMouseXRef.current = e.clientX;
    };
    const onMouseUp = () => {
      isDraggingRef.current = false;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        isDraggingRef.current = true;
        prevMouseXRef.current = e.touches[0].clientX;
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!isDraggingRef.current || !rigRef.current || e.touches.length !== 1) return;
      const deltaX = e.touches[0].clientX - prevMouseXRef.current;
      rigRef.current.root.rotation.y += deltaX * 0.015;
      prevMouseXRef.current = e.touches[0].clientX;
    };
    const onTouchEnd = () => {
      isDraggingRef.current = false;
    };

    container.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    container.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd);

    return () => {
      cancelled = true;
      cancelAnimationFrame(animId);
      window.clearTimeout(timerId);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      container.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      container.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      disposeObject3D(scene);
      disposeWebGLRenderer(renderer);
      rendererRef.current = null;
      sceneRef.current = null;
      rigRef.current = null;
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update Character Model when config changes
  useEffect(() => {
    if (!sceneRef.current) return;
    const scene = sceneRef.current;
    const currentRotationY = rigRef.current ? rigRef.current.root.rotation.y : 0;

    if (rigRef.current) {
      scene.remove(rigRef.current.root);
      disposeObject3D(rigRef.current.root);
    }

    const newRig = createCharacter(config, true);
    newRig.root.rotation.y = currentRotationY;
    scene.add(newRig.root);
    rigRef.current = newRig;
  }, [config.gender, config.hairStyle, config.hairColor, config.outfit, config.outfitColor, config.skinTone]);

  // Handle Photo Upload & Canvas Processing
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      setErrorMessage('ছবির আকার সর্বোচ্চ ৮ মেগাবাইট হতে পারে।');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const processedTexture = await processFacePhoto(file, {
        scale: config.faceScale,
        offsetY: config.faceOffsetY,
        brightness: config.brightness,
        skinTone: config.skinTone,
      });

      const updated = {
        ...config,
        faceDataUrl: processedTexture,
      };
      setConfig(updated);
      saveRunnerConfig(updated);
      if (rigRef.current) {
        rigRef.current.updateFaceTexture(processedTexture);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'ছবি প্রক্রিয়া করতে সমস্যা হয়েছে। অন্য ছবি দিয়ে চেষ্টা করুন।');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSliderAdjustment = async (
    updates: Partial<Pick<RunnerConfig, 'faceScale' | 'faceOffsetY' | 'brightness' | 'skinTone'>>
  ) => {
    const nextConfig = { ...config, ...updates };
    setConfig(nextConfig);

    // If a face photo exists, re-project with updated sliders
    if (nextConfig.faceDataUrl) {
      try {
        const reprocessed = await processFacePhoto(nextConfig.faceDataUrl, {
          scale: nextConfig.faceScale,
          offsetY: nextConfig.faceOffsetY,
          brightness: nextConfig.brightness,
          skinTone: nextConfig.skinTone,
        });
        nextConfig.faceDataUrl = reprocessed;
        saveRunnerConfig(nextConfig);
        if (rigRef.current) {
          rigRef.current.updateFaceTexture(reprocessed);
        }
      } catch (err) {
        console.error('Adjustment re-render failed', err);
      }
    }
  };

  const handleDeletePhoto = () => {
    deleteCustomFacePhoto();
    const updated = { ...config, faceDataUrl: null };
    setConfig(updated);
    saveRunnerConfig(updated);
    if (rigRef.current) {
      rigRef.current.updateFaceTexture(null);
    }
  };

  const handleSaveAndProceed = () => {
    saveRunnerConfig(config);
    onConfirm(config);
  };

  return (
    <div className="w-full max-w-4xl mx-auto min-w-0">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#0F223A] hover:text-[#0E7C86] py-2 pr-2 transition cursor-pointer shrink-0 whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>ফিরে যান</span>
        </button>

        <span className="text-xs text-slate-500 whitespace-nowrap">
          ধাপ ১ · অবতার সেটিং
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* LEFT COLUMN: 3D Preview */}
        <div className="md:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 shadow-[0_1px_2px_rgba(15,34,58,0.04)] flex flex-col items-center min-w-0">
          <div className="w-full flex flex-wrap items-center justify-between gap-1 mb-2.5">
            <span className="text-xs font-semibold text-[#0F223A]">থ্রিডি প্রিভিউ</span>
            <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
              <RotateCw className="w-3 h-3 shrink-0" /> ড্র্যাগ করে ঘোরান
            </span>
          </div>

          <div className="w-full h-[300px] sm:h-[360px] rounded-xl overflow-hidden bg-slate-100 border border-slate-200 relative">
            <div
              ref={mountRef}
              className={`w-full h-full cursor-grab active:cursor-grabbing ${webglFallback ? 'hidden' : ''}`}
            />
            {webglFallback && (
              <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center">
                <div className="relative mb-3">
                  <div
                    className="w-22 h-22 rounded-full border-4 border-white shadow-sm overflow-hidden flex items-center justify-center"
                    style={{ backgroundColor: config.skinTone }}
                  >
                    {config.faceDataUrl ? (
                      <img src={config.faceDataUrl} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-3xl" aria-hidden="true">
                        {config.gender === 'female' ? '👩' : '👨'}
                      </span>
                    )}
                  </div>
                  <span
                    className="block w-24 h-16 -mt-3 mx-auto rounded-t-[2rem] rounded-b-xl border-2 border-white/70"
                    style={{ backgroundColor: config.outfitColor }}
                  />
                </div>
                <span className="text-xs font-semibold text-[#0F223A]">লাইভ প্রিভিউ (২ডি মোড)</span>
                <span className="text-[11px] text-slate-500 mt-1 break-words">
                  WebGL বন্ধ থাকায় খেলা ২ডি মোডে চলবে।
                </span>
              </div>
            )}
            {isProcessing && (
              <div className="absolute inset-0 bg-[#0F223A]/75 flex flex-col items-center justify-center text-white z-10 p-4 text-center">
                <div className="animate-spin rounded-full h-7 w-7 border-2 border-white/30 border-t-white mb-2" />
                <p className="text-xs">ছবি বসানো হচ্ছে...</p>
              </div>
            )}
          </div>

          <div className="w-full mt-3 flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 bg-[#0F223A] hover:bg-[#0E7C86] text-white text-xs font-semibold min-h-[42px] px-3 rounded-xl transition cursor-pointer whitespace-nowrap">
                <Camera className="w-4 h-4 shrink-0" />
                <span>{config.faceDataUrl ? 'অন্য ছবি' : 'ছবি দিন (ঐচ্ছিক)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>

              {config.faceDataUrl ? (
                <button
                  type="button"
                  onClick={handleDeletePhoto}
                  title="ছবি মুছে ফেলুন"
                  aria-label="ছবি মুছে ফেলুন"
                  className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 transition cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSaveAndProceed}
                  className="min-h-[42px] px-3 rounded-xl border border-slate-200 text-[#0F223A] bg-slate-50 hover:bg-slate-100 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  ছবি ছাড়া খেলুন
                </button>
              )}
            </div>
          </div>

          {errorMessage && (
            <p className="text-xs text-rose-600 mt-2 text-center break-words">{errorMessage}</p>
          )}

          <div className="w-full mt-3 p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 flex items-start gap-2 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-[#0E7C86] shrink-0 mt-0.5" />
            <span className="break-words">
              আপনার ছবি কোনো সার্ভারে যায় না, শুধু আপনার ডিভাইসেই থাকে।
            </span>
          </div>
        </div>

        {/* RIGHT COLUMN: Controls */}
        <div className="md:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-[0_1px_2px_rgba(15,34,58,0.04)] flex flex-col gap-5 min-w-0">
          <h2 className="text-lg sm:text-xl font-serif font-bold text-[#0F223A] border-b border-slate-200 pb-2.5 break-words">
            অবতার সাজান
          </h2>

          {/* Gender */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">লিঙ্গ</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfig({ ...config, gender: 'male', outfit: 'panjabi' })}
                className={`min-h-[42px] px-3 rounded-xl border text-xs sm:text-sm font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  config.gender === 'male'
                    ? 'bg-[#0F223A] text-white border-[#0F223A]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                }`}
              >
                <span>পুরুষ</span>
                {config.gender === 'male' && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
              <button
                type="button"
                onClick={() => setConfig({ ...config, gender: 'female', outfit: 'saree' })}
                className={`min-h-[42px] px-3 rounded-xl border text-xs sm:text-sm font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  config.gender === 'female'
                    ? 'bg-[#0F223A] text-white border-[#0F223A]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                }`}
              >
                <span>মহিলা</span>
                {config.gender === 'female' && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            </div>
          </div>

          {/* Face Sliders */}
          {config.faceDataUrl && (
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-col gap-3">
              <span className="text-xs font-semibold text-[#0F223A] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#0E7C86] shrink-0" />
                ছবি সমন্বয়
              </span>

              <div>
                <div className="flex justify-between text-xs text-slate-600 mb-1">
                  <span>আকার</span>
                  <span className="font-mono tabular-nums">{config.faceScale.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min="0.7"
                  max="1.4"
                  step="0.05"
                  value={config.faceScale}
                  onChange={(e) => handleSliderAdjustment({ faceScale: parseFloat(e.target.value) })}
                  className="w-full accent-[#0E7C86]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-600 mb-1">
                  <span>অবস্থান</span>
                  <span className="font-mono tabular-nums">{config.faceOffsetY.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="-1.0"
                  max="1.0"
                  step="0.1"
                  value={config.faceOffsetY}
                  onChange={(e) => handleSliderAdjustment({ faceOffsetY: parseFloat(e.target.value) })}
                  className="w-full accent-[#0E7C86]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-600 mb-1">
                  <span>উজ্জ্বলতা</span>
                  <span className="font-mono tabular-nums">{Math.round(config.brightness * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.6"
                  max="1.4"
                  step="0.05"
                  value={config.brightness}
                  onChange={(e) => handleSliderAdjustment({ brightness: parseFloat(e.target.value) })}
                  className="w-full accent-[#0E7C86]"
                />
              </div>
            </div>
          )}

          {/* Skin Tone */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">ত্বকের রঙ</label>
            <div className="flex items-center gap-2.5 flex-wrap">
              {[
                { label: 'উজ্জ্বল ফর্সা', color: '#f7d0b3' },
                { label: 'স্বাভাবিক', color: '#e0ac69' },
                { label: 'শ্যামলা', color: '#c68642' },
                { label: 'গাঢ় শ্যামলা', color: '#8d5524' },
              ].map((item) => (
                <button
                  key={item.color}
                  type="button"
                  onClick={() => handleSliderAdjustment({ skinTone: item.color })}
                  title={item.label}
                  aria-label={item.label}
                  className={`w-9 h-9 rounded-full border-2 transition cursor-pointer ${
                    config.skinTone === item.color
                      ? 'border-[#0F223A] scale-105'
                      : 'border-slate-200 hover:border-slate-400'
                  }`}
                  style={{ backgroundColor: item.color }}
                />
              ))}
            </div>
          </div>

          {/* Outfit & Color */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">পোশাক</label>
            <div className="grid grid-cols-3 gap-2 mb-3">
              {config.gender === 'male' ? (
                <>
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, outfit: 'panjabi' })}
                    className={`min-h-[40px] px-2 rounded-xl border text-xs font-medium cursor-pointer break-words ${
                      config.outfit === 'panjabi'
                        ? 'bg-[#0F223A] text-white border-[#0F223A]'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    পাঞ্জাবি
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, outfit: 'shirt_pant' })}
                    className={`min-h-[40px] px-2 rounded-xl border text-xs font-medium cursor-pointer break-words ${
                      config.outfit === 'shirt_pant'
                        ? 'bg-[#0F223A] text-white border-[#0F223A]'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    শার্ট-প্যান্ট
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, outfit: 'casual' })}
                    className={`min-h-[40px] px-2 rounded-xl border text-xs font-medium cursor-pointer break-words ${
                      config.outfit === 'casual'
                        ? 'bg-[#0F223A] text-white border-[#0F223A]'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    ক্যাজুয়াল
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, outfit: 'saree' })}
                    className={`min-h-[40px] px-2 rounded-xl border text-xs font-medium cursor-pointer break-words ${
                      config.outfit === 'saree'
                        ? 'bg-[#0F223A] text-white border-[#0F223A]'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    শাড়ি
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, outfit: 'salwar' })}
                    className={`min-h-[40px] px-2 rounded-xl border text-xs font-medium cursor-pointer break-words leading-tight ${
                      config.outfit === 'salwar'
                        ? 'bg-[#0F223A] text-white border-[#0F223A]'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    সালোয়ার-কামিজ
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, outfit: 'casual' })}
                    className={`min-h-[40px] px-2 rounded-xl border text-xs font-medium cursor-pointer break-words ${
                      config.outfit === 'casual'
                        ? 'bg-[#0F223A] text-white border-[#0F223A]'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    কুর্তি
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-slate-500">রঙ:</span>
              {['#1A3636', '#991b1b', '#1e3a8a', '#854d0e', '#047857', '#4c1d95'].map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setConfig({ ...config, outfitColor: hex })}
                  aria-label={`রঙ ${hex}`}
                  className={`w-7 h-7 rounded-full border-2 transition cursor-pointer ${
                    config.outfitColor === hex ? 'border-[#0F223A] scale-105' : 'border-slate-200'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end">
            <button
              type="button"
              onClick={handleSaveAndProceed}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#0F223A] hover:bg-[#0E7C86] text-white text-sm font-semibold min-h-[44px] px-6 rounded-xl transition cursor-pointer"
            >
              <span>রিলে দল নির্বাচন</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
