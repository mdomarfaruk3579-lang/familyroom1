import * as THREE from 'three';
import { EraId, EraInfo } from './types';

export const ERAS_CONFIG: Record<EraId, EraInfo> = {
  1: {
    id: 1,
    name: 'Present',
    nameBn: 'বর্তমান',
    period: '২০২৪ - আধুনিক ঢাকা',
    description: 'আধুনিক পাকা রাস্তা, আকাশচুম্বী দালান ও আধুনিক যানবাহন',
    groundColor: 0x3f6212,
    roadColor: 0x2e3239,
    fogColor: 0xcbe8ff,
    skyColor: 0x4ca6e8,
    ambientColor: 0xfff5e4,
    obstacleTypes: ['barrier', 'cones', 'sign'],
  },
  2: {
    id: 2,
    name: '90s Era',
    nameBn: '৯০-এর দশক',
    period: '১৯৯০ - লাল ইটের অলিগলি',
    description: 'স্মৃতিময় পাড়ার অলিগলি, রিকশার টুংটাং শব্দ ও লাল ইটের দেওয়াল',
    groundColor: 0x6b4423,
    roadColor: 0x8a4224,
    fogColor: 0xfde2b8,
    skyColor: 0xf4a261,
    ambientColor: 0xffe6c2,
    obstacleTypes: ['rickshaw', 'crates', 'lamp'],
  },
  3: {
    id: 3,
    name: '60s Era',
    nameBn: '৬০-এর দশক',
    period: '১৯৬০ - বাদল দিনের মেঠোপথ',
    description: 'বৃষ্টিভেজা কাঁচা মেঠোপথ, গরুর গাড়ি, তালগাছ ও কাদার জলছাপ',
    groundColor: 0x1e4620,
    roadColor: 0x5c3a21,
    fogColor: 0xb7cfc4,
    skyColor: 0x5f7d76,
    ambientColor: 0xd9ebe3,
    obstacleTypes: ['mud', 'cart', 'log'],
  },
  4: {
    id: 4,
    name: 'Old Days',
    nameBn: 'পুরনো দিন',
    period: '১৯৩০ - সুবর্ণ নদীর ঘাট',
    description: 'শান্ত নদীর তীর, পালতোলা ডিঙি নৌকা, সোনালী ধানের খড় ও ভোরের কুয়াশা',
    groundColor: 0x6b5322,
    roadColor: 0x8e6b32,
    fogColor: 0xfadcc8,
    skyColor: 0xe8998d,
    ambientColor: 0xffd7b5,
    obstacleTypes: ['haystack', 'boat', 'fence'],
  },
};

export const LANE_POSITIONS = [2.2, 0, -2.2];

export interface ObstacleInstance {
  mesh: THREE.Group;
  lane: number;
  z: number;
  type: string;
  isPassed: boolean;
  canSlideUnder: boolean;
  canJumpOver: boolean;
  box: THREE.Box3;
}

export interface CoinInstance {
  mesh: THREE.Group;
  lane: number;
  z: number;
  collected: boolean;
}

export interface BurstParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export interface EnvironmentScene {
  group: THREE.Group;
  roadMesh: THREE.Mesh;
  groundMesh: THREE.Mesh;
  sceneryObjects: THREE.Group[];
  obstacles: ObstacleInstance[];
  coins: CoinInstance[];
  keyPiece: THREE.Group | null;
  spawnBurst: (x: number, y: number, z: number, colorHex: number, count?: number) => void;
  update: (playerZ: number, delta: number, elapsed: number) => void;
  cleanup: () => void;
}

/* ------------------------------------------------------------------
   Procedural Canvas Texture Generators (100% offline, PBR-sharp)
------------------------------------------------------------------- */

function createCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1,
  maxAniso = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  return tex;
}

function createRoadTexture(eraId: EraId, trackLength: number, maxAniso: number): THREE.CanvasTexture {
  const repeatY = Math.max(8, Math.round(trackLength / 10));
  return createCanvasTex(
    512,
    512,
    (ctx, w, h) => {
      if (eraId === 1) {
        // Modern weathered asphalt with subtle tire tracks & aggregate grain
        ctx.fillStyle = '#2d323a';
        ctx.fillRect(0, 0, w, h);
        // Tire wear bands
        ctx.fillStyle = 'rgba(20,24,30,0.4)';
        [75, 195, 315, 435].forEach((x) => ctx.fillRect(x - 18, 0, 36, h));
        // Speckled aggregate
        for (let i = 0; i < 4800; i++) {
          const x = Math.random() * w;
          const y = Math.random() * h;
          const v = 35 + Math.floor(Math.random() * 55);
          ctx.fillStyle = `rgba(${v},${v + 2},${v + 6},0.45)`;
          ctx.fillRect(x, y, 2, 2);
        }
        // Subtle tar crack
        ctx.strokeStyle = 'rgba(15,17,20,0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(140, 0);
        ctx.lineTo(155, 120);
        ctx.lineTo(132, 280);
        ctx.lineTo(148, 512);
        ctx.stroke();
        // Crisp white edge lines
        ctx.fillStyle = '#e5e7eb';
        ctx.fillRect(14, 0, 10, h);
        ctx.fillRect(w - 24, 0, 10, h);
        // Amber lane dashes
        ctx.fillStyle = '#facc15';
        [170, 342].forEach((lx) => {
          ctx.fillRect(lx - 4, 24, 8, 175);
          ctx.fillRect(lx - 4, 280, 8, 175);
        });
      } else if (eraId === 2) {
        // 90s Red Herringbone / Running Brick Alleyway
        ctx.fillStyle = '#6c321b';
        ctx.fillRect(0, 0, w, h);
        const bw = 64;
        const bh = 32;
        for (let r = 0; r < h / bh; r++) {
          const offset = (r % 2) * (bw / 2);
          for (let c = -1; c < w / bw + 1; c++) {
            const shade = Math.floor(Math.random() * 32) - 16;
            const red = 152 + shade;
            const green = 66 + Math.floor(shade * 0.6);
            const blue = 40 + Math.floor(shade * 0.4);
            ctx.fillStyle = `rgb(${red},${green},${blue})`;
            ctx.fillRect(c * bw + offset + 2, r * bh + 2, bw - 4, bh - 4);
            // Dust highlight
            ctx.fillStyle = 'rgba(255,220,180,0.08)';
            ctx.fillRect(c * bw + offset + 2, r * bh + 2, bw - 4, 5);
          }
        }
        // Dark mossy stone curbs
        ctx.fillStyle = '#473021';
        ctx.fillRect(0, 0, 20, h);
        ctx.fillRect(w - 20, 0, 20, h);
        // Subtle worn lane guides
        ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
        [170, 342].forEach((lx) => {
          ctx.fillRect(lx - 3, 40, 6, 130);
          ctx.fillRect(lx - 3, 300, 6, 130);
        });
      } else if (eraId === 3) {
        // 60s Monsoon Wet Muddy Village Path with puddles & cart ruts
        ctx.fillStyle = '#5e3b22';
        ctx.fillRect(0, 0, w, h);
        // Cart wheel ruts
        ctx.fillStyle = 'rgba(42,24,12,0.55)';
        ctx.fillRect(105, 0, 34, h);
        ctx.fillRect(373, 0, 34, h);
        // Soil speckles & pebbles
        for (let i = 0; i < 3600; i++) {
          const x = Math.random() * w;
          const y = Math.random() * h;
          ctx.fillStyle = Math.random() > 0.5 ? 'rgba(130,90,52,0.35)' : 'rgba(40,22,10,0.4)';
          ctx.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 3);
        }
        // Rain puddle glints
        const puddles = [
          { x: 180, y: 120, rx: 46, ry: 22 },
          { x: 325, y: 360, rx: 52, ry: 26 },
        ];
        puddles.forEach((p) => {
          const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.rx);
          g.addColorStop(0, 'rgba(180,210,205,0.48)');
          g.addColorStop(1, 'rgba(65,42,24,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
          ctx.fill();
        });
        // Grassy creeping edges
        ctx.fillStyle = '#2d5a27';
        for (let y = 0; y < h; y += 16) {
          ctx.beginPath();
          ctx.arc(0, y, 16 + Math.random() * 14, 0, Math.PI * 2);
          ctx.arc(w, y, 16 + Math.random() * 14, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Era 4 Golden packed riverbank trail
        ctx.fillStyle = '#a0783c';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 4200; i++) {
          const x = Math.random() * w;
          const y = Math.random() * h;
          ctx.fillStyle = Math.random() > 0.45 ? 'rgba(220,185,115,0.32)' : 'rgba(95,66,24,0.32)';
          ctx.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 2);
        }
        // Subtle woven trail tracks
        ctx.fillStyle = 'rgba(120,86,32,0.28)';
        ctx.fillRect(160, 0, 12, h);
        ctx.fillRect(340, 0, 12, h);
        // Reeds/sand border
        ctx.fillStyle = '#c9a66b';
        ctx.fillRect(0, 0, 22, h);
        ctx.fillRect(w - 22, 0, 22, h);
      }
    },
    1,
    repeatY,
    maxAniso
  );
}

function createGroundTexture(eraId: EraId, trackLength: number, maxAniso: number): THREE.CanvasTexture {
  const repeatY = Math.max(12, Math.round(trackLength / 14));
  return createCanvasTex(
    256,
    256,
    (ctx, w, h) => {
      const base =
        eraId === 1 ? '#3b5c2b' : eraId === 2 ? '#6e4d30' : eraId === 3 ? '#1e4a23' : '#7b6329';
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 2400; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const alpha = 0.12 + Math.random() * 0.22;
        if (eraId === 1 || eraId === 3) {
          ctx.fillStyle = Math.random() > 0.5 ? `rgba(74,124,45,${alpha})` : `rgba(20,48,20,${alpha})`;
        } else {
          ctx.fillStyle = Math.random() > 0.5 ? `rgba(180,140,80,${alpha})` : `rgba(60,38,18,${alpha})`;
        }
        ctx.fillRect(x, y, 2 + Math.random() * 4, 2 + Math.random() * 4);
      }
    },
    8,
    repeatY,
    maxAniso
  );
}

function createBuildingFacadeTexture(tint: string): THREE.CanvasTexture {
  return createCanvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, w, h);
    // Horizontal concrete bands
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let y = 0; y < h; y += 44) ctx.fillRect(0, y, w, 6);
    // Lit & dark glass windows
    const cols = 4;
    const rows = 10;
    const ww = 42;
    const wh = 26;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = 18 + c * 58;
        const y = 16 + r * 48;
        const lit = Math.random() > 0.62;
        const g = ctx.createLinearGradient(x, y, x, y + wh);
        if (lit) {
          g.addColorStop(0, '#fef08a');
          g.addColorStop(1, '#f59e0b');
        } else {
          g.addColorStop(0, '#7dd3fc');
          g.addColorStop(1, '#1e3a5f');
        }
        ctx.fillStyle = g;
        ctx.fillRect(x, y, ww, wh);
        ctx.strokeStyle = 'rgba(15,23,42,0.5)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, ww, wh);
      }
    }
  });
}

function createBrickWallTexture(): THREE.CanvasTexture {
  return createCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#5c2d19';
    ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < 16; r++) {
      const off = (r % 2) * 16;
      for (let c = -1; c < 9; c++) {
        const delta = Math.floor(Math.random() * 28) - 14;
        ctx.fillStyle = `rgb(${168 + delta},${74 + Math.floor(delta * 0.5)},${42 + Math.floor(delta * 0.3)})`;
        ctx.fillRect(c * 32 + off + 1, r * 16 + 1, 30, 14);
      }
    }
  });
}

function createHazardStripeTexture(): THREE.CanvasTexture {
  return createCanvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#dc2626';
    for (let x = -h; x < w + h; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + 24, h);
      ctx.lineTo(x + 24 + h * 0.7, 0);
      ctx.lineTo(x + h * 0.7, 0);
      ctx.closePath();
      ctx.fill();
    }
  });
}

function createWaterTexture(): THREE.CanvasTexture {
  return createCanvasTex(
    256,
    256,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#0369a1');
      g.addColorStop(0.5, '#0284c7');
      g.addColorStop(1, '#0ea5e9');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(224,242,254,0.35)';
      ctx.lineWidth = 3;
      for (let y = 16; y < h; y += 28) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 16) {
          const wy = y + Math.sin((x / w) * Math.PI * 4) * 5;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
    },
    3,
    18
  );
}

function createSkyDome(eraId: EraId): THREE.Mesh {
  const skyTex = createCanvasTex(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    if (eraId === 1) {
      g.addColorStop(0, '#1d6fb8');
      g.addColorStop(0.42, '#64b5f6');
      g.addColorStop(0.75, '#d6eeff');
      g.addColorStop(1, '#eef7ff');
    } else if (eraId === 2) {
      g.addColorStop(0, '#2c3e6b');
      g.addColorStop(0.35, '#d97757');
      g.addColorStop(0.68, '#f6b97a');
      g.addColorStop(1, '#fde8c5');
    } else if (eraId === 3) {
      g.addColorStop(0, '#304749');
      g.addColorStop(0.45, '#597a74');
      g.addColorStop(0.8, '#a6beb5');
      g.addColorStop(1, '#c8dbd4');
    } else {
      g.addColorStop(0, '#464173');
      g.addColorStop(0.32, '#c87272');
      g.addColorStop(0.66, '#f6b89e');
      g.addColorStop(1, '#fde6cf');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Soft glowing sun disc on horizon
    const sunX = w * 0.5;
    const sunY = h * 0.48;
    const sunR = eraId === 3 ? 26 : 48;
    const sg = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, sunR);
    sg.addColorStop(0, eraId === 3 ? 'rgba(235,245,240,0.65)' : 'rgba(255,250,220,0.95)');
    sg.addColorStop(0.35, eraId === 3 ? 'rgba(200,220,215,0.22)' : 'rgba(255,215,140,0.4)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, w, h);
  });
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(95, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  return dome;
}

/* ------------------------------------------------------------------
   Main Environment Builder
------------------------------------------------------------------- */

export function createEraEnvironment(
  eraId: EraId,
  trackLength = 280,
  maxAniso = 4
): EnvironmentScene {
  const group = new THREE.Group();
  const era = ERAS_CONFIG[eraId];

  // Shared procedural textures (disposed inside cleanup)
  const ownedTextures: THREE.Texture[] = [];
  const roadTex = createRoadTexture(eraId, trackLength, maxAniso);
  const groundTex = createGroundTexture(eraId, trackLength, maxAniso);
  const facadeTexA = createBuildingFacadeTexture('#334155');
  const facadeTexB = createBuildingFacadeTexture('#475569');
  const brickTex = createBrickWallTexture();
  const hazardTex = createHazardStripeTexture();
  ownedTextures.push(roadTex, groundTex, facadeTexA, facadeTexB, brickTex, hazardTex);

  // Sky Dome (follows player Z in update)
  const skyDome = createSkyDome(eraId);
  if ((skyDome.material as THREE.MeshBasicMaterial).map) {
    ownedTextures.push((skyDome.material as THREE.MeshBasicMaterial).map!);
  }
  group.add(skyDome);

  // 1. Textured Road & Sidewalks / Curbs
  const roadWidth = 7.6;
  const roadGeo = new THREE.PlaneGeometry(roadWidth, trackLength + 80);
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: eraId === 3 ? 0.35 : eraId === 1 ? 0.72 : 0.85,
    metalness: eraId === 3 ? 0.22 : 0.05,
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.position.set(0, 0, trackLength / 2);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  // Concrete / Stone Curbs along track edges (Eras 1 & 2)
  if (eraId === 1 || eraId === 2) {
    const curbMat = new THREE.MeshStandardMaterial({
      color: eraId === 1 ? 0xcbd5e1 : 0x7c5338,
      roughness: 0.85,
    });
    const curbGeo = new THREE.BoxGeometry(0.45, 0.22, trackLength + 80);
    [-4.02, 4.02].forEach((x) => {
      const curb = new THREE.Mesh(curbGeo, curbMat);
      curb.position.set(x, 0.09, trackLength / 2);
      curb.receiveShadow = true;
      group.add(curb);
    });
  }

  // Side Ground Terrain
  const groundGeo = new THREE.PlaneGeometry(110, trackLength + 120);
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: 0.94,
    metalness: 0.02,
  });
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.set(0, -0.06, trackLength / 2);
  groundMesh.receiveShadow = true;
  group.add(groundMesh);

  // Shimmering Animated River for Era 4
  let riverTex: THREE.CanvasTexture | null = null;
  if (eraId === 4) {
    riverTex = createWaterTexture();
    ownedTextures.push(riverTex);
    const waterGeo = new THREE.PlaneGeometry(34, trackLength + 100);
    const waterMat = new THREE.MeshStandardMaterial({
      map: riverTex,
      roughness: 0.16,
      metalness: 0.65,
    });
    const river = new THREE.Mesh(waterGeo, waterMat);
    river.rotation.x = -Math.PI / 2;
    river.position.set(-21.5, -0.02, trackLength / 2);
    group.add(river);
  }

  // Monsoon Rain System for Era 3
  let rainPoints: THREE.Points | null = null;
  if (eraId === 3) {
    const rainCount = 320;
    const rainGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 26;
      positions[i * 3 + 1] = Math.random() * 14;
      positions[i * 3 + 2] = Math.random() * 38;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0xdbeafe,
      size: 0.11,
      transparent: true,
      opacity: 0.65,
    });
    rainPoints = new THREE.Points(rainGeo, rainMat);
    group.add(rainPoints);
  }

  // Distant Drifting Clouds
  const clouds: THREE.Group[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: eraId === 3 ? 0x9fb2ac : eraId === 4 ? 0xfce7dd : 0xffffff,
    roughness: 1,
    metalness: 0,
  });
  for (let i = 0; i < 12; i++) {
    const cGroup = new THREE.Group();
    const puffs = 3 + (i % 2);
    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.8 + Math.random() * 1.1, 1),
        cloudMat
      );
      puff.position.set((p - 1) * 1.9, (Math.random() - 0.5) * 0.6, 0);
      puff.scale.y = 0.52;
      cGroup.add(puff);
    }
    cGroup.position.set((Math.random() - 0.5) * 60, 18 + Math.random() * 7, i * 26 + 20);
    clouds.push(cGroup);
    group.add(cGroup);
  }

  // 2. Composite Multi-Part Side Scenery
  const sceneryObjects: THREE.Group[] = [];
  const scenerySpacing = 14;
  const numScenery = Math.floor(trackLength / scenerySpacing);
  const mats = { facadeTexA, facadeTexB, brickTex, hazardTex };

  for (let i = 0; i < numScenery; i++) {
    const z = i * scenerySpacing + 10;
    const leftItem = createSceneryItem(eraId, -6.9 - Math.random() * 1.6, z, true, mats, i);
    group.add(leftItem);
    sceneryObjects.push(leftItem);

    const rightItem = createSceneryItem(eraId, 6.9 + Math.random() * 1.6, z, false, mats, i + 1);
    group.add(rightItem);
    sceneryObjects.push(rightItem);
  }

  // 3. Multi-Part Realistic Obstacles
  const obstacles: ObstacleInstance[] = [];
  const obstacleInterval = 22;
  const startZ = 28;
  const endZ = trackLength - 30;

  for (let z = startZ; z < endZ; z += obstacleInterval + (Math.random() * 8 - 4)) {
    const laneIndex = Math.floor(Math.random() * 3);
    const laneX = LANE_POSITIONS[laneIndex];
    const type = era.obstacleTypes[Math.floor(Math.random() * era.obstacleTypes.length)];

    const { mesh, canSlideUnder, canJumpOver } = createObstacleMesh(type, eraId, hazardTex);
    mesh.position.set(laneX, 0, z);
    group.add(mesh);

    const box = new THREE.Box3().setFromObject(mesh);
    obstacles.push({
      mesh,
      lane: laneIndex,
      z,
      type,
      isPassed: false,
      canSlideUnder,
      canJumpOver,
      box,
    });
  }

  // 4. Rimmed Gold Coins with Inner Star Emboss
  const coins: CoinInstance[] = [];
  const coinRimGeo = new THREE.TorusGeometry(0.32, 0.06, 8, 18);
  const coinCoreGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.06, 16);
  const coinMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.92,
    roughness: 0.16,
    emissive: 0x92400e,
    emissiveIntensity: 0.38,
  });
  const coinInnerMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    metalness: 0.85,
    roughness: 0.12,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
  });

  // Coin arcs of 3 along a lane for juicy Temple-Run feel
  let z = 14;
  while (z < trackLength - 22) {
    const laneIndex = Math.floor(Math.random() * 3);
    const laneX = LANE_POSITIONS[laneIndex];
    const streak = Math.random() > 0.45 ? 3 : 1;
    for (let s = 0; s < streak; s++) {
      const cz = z + s * 2.2;
      if (cz >= trackLength - 20) break;
      const coinGroup = new THREE.Group();
      const core = new THREE.Mesh(coinCoreGeo, coinMat);
      core.rotation.x = Math.PI / 2;
      coinGroup.add(core);
      const rim = new THREE.Mesh(coinRimGeo, coinInnerMat);
      coinGroup.add(rim);
      coinGroup.position.set(laneX, 0.85, cz);
      group.add(coinGroup);
      coins.push({ mesh: coinGroup, lane: laneIndex, z: cz, collected: false });
    }
    z += streak * 2.2 + 7;
  }

  // 5. Ornate Golden Key Piece with Floating Halo Ring at Track End
  const keyPiece = createKeyPieceMesh();
  keyPiece.position.set(0, 1.35, trackLength - 8);
  group.add(keyPiece);

  // Checkered Finish Gate Arch
  const finishGate = createFinishGate(eraId);
  finishGate.position.set(0, 0, trackLength - 8);
  group.add(finishGate);

  // Reusable Burst Particle Pool
  const burstParticles: BurstParticle[] = [];
  const burstGeo = new THREE.OctahedronGeometry(0.11, 0);
  const spawnBurst = (x: number, y: number, zPos: number, colorHex: number, count = 10) => {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(burstGeo, mat);
      mesh.position.set(x, y, zPos);
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 2.2 + Math.random() * 3.2;
      group.add(mesh);
      burstParticles.push({
        mesh,
        vx: Math.cos(angle) * spd,
        vy: 1.8 + Math.random() * 2.8,
        vz: Math.sin(angle) * spd,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.25,
      });
    }
  };

  // High-performance Update Loop
  const update = (playerZ: number, delta: number, elapsed: number) => {
    // Keep sky dome centered on player
    skyDome.position.set(0, -2, playerZ + 12);

    // Animate water scroll in Era 4
    if (riverTex) {
      riverTex.offset.y -= delta * 0.14;
      riverTex.offset.x += delta * 0.02;
    }

    // Animate rain around player in Era 3
    if (rainPoints) {
      rainPoints.position.z = playerZ;
      const arr = rainPoints.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] -= delta * 18;
        if (arr[i + 1] < 0) arr[i + 1] = 13 + Math.random() * 3;
      }
      rainPoints.geometry.attributes.position.needsUpdate = true;
    }

    // Gently drift clouds
    for (let i = 0; i < clouds.length; i++) {
      clouds[i].position.x += delta * 0.35;
      if (clouds[i].position.x > 38) clouds[i].position.x = -38;
    }

    // Spin & bob active coins in view
    const minZ = playerZ - 6;
    const maxZ = playerZ + 52;
    for (let i = 0; i < coins.length; i++) {
      const coin = coins[i];
      if (!coin.collected && coin.z >= minZ && coin.z <= maxZ) {
        coin.mesh.rotation.y += delta * 3.4;
        coin.mesh.position.y = 0.85 + Math.sin(elapsed * 4 + coin.z * 0.35) * 0.11;
      }
    }

    // Spin golden key piece + halo
    if (keyPiece && playerZ > trackLength - 70) {
      keyPiece.rotation.y += delta * 2.2;
      keyPiece.position.y = 1.35 + Math.sin(elapsed * 3.2) * 0.18;
    }

    // Update burst particles
    for (let i = burstParticles.length - 1; i >= 0; i--) {
      const bp = burstParticles[i];
      bp.life += delta;
      if (bp.life >= bp.maxLife) {
        group.remove(bp.mesh);
        (bp.mesh.material as THREE.Material).dispose();
        burstParticles.splice(i, 1);
      } else {
        bp.vy -= 9.5 * delta;
        bp.mesh.position.x += bp.vx * delta;
        bp.mesh.position.y += bp.vy * delta;
        bp.mesh.position.z += bp.vz * delta;
        bp.mesh.rotation.x += delta * 8;
        bp.mesh.rotation.y += delta * 8;
        const t = bp.life / bp.maxLife;
        (bp.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - t;
        bp.mesh.scale.setScalar(1 - t * 0.5);
      }
    }
  };

  const cleanup = () => {
    ownedTextures.forEach((t) => t.dispose());
    burstGeo.dispose();
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        if (obj.geometry && obj.geometry !== burstGeo) obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else if (obj.material) {
          obj.material.dispose();
        }
      }
    });
  };

  return {
    group,
    roadMesh,
    groundMesh,
    sceneryObjects,
    obstacles,
    coins,
    keyPiece,
    spawnBurst,
    update,
    cleanup,
  };
}

/* ------------------------------------------------------------------
   Composite Multi-Part Scenery
------------------------------------------------------------------- */

function createSceneryItem(
  eraId: EraId,
  x: number,
  z: number,
  isLeft: boolean,
  mats: { facadeTexA: THREE.CanvasTexture; facadeTexB: THREE.CanvasTexture; brickTex: THREE.CanvasTexture },
  idx: number
): THREE.Group {
  const item = new THREE.Group();
  item.position.set(x, 0, z);

  if (eraId === 1) {
    // Alternating modern glass high-rise & streetlamp + tree
    if (idx % 3 === 0) {
      // Streetlamp + Lush Roadside Tree
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.3 });
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 5.2, 8), poleMat);
      pole.position.set(isLeft ? 2.1 : -2.1, 2.6, 0);
      item.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.1), poleMat);
      arm.position.set(isLeft ? 2.75 : -2.75, 5.15, 0);
      item.add(arm);

      const bulb = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.12, 0.25),
        new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
      );
      bulb.position.set(isLeft ? 3.2 : -3.2, 5.05, 0);
      item.add(bulb);

      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.32, 2.6, 8),
        new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 })
      );
      trunk.position.set(0, 1.3, 0);
      item.add(trunk);

      const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
      [[0, 3.2, 0, 1.45], [-0.7, 2.7, 0.4, 1.0], [0.7, 2.8, -0.3, 1.05]].forEach(([lx, ly, lz, r]) => {
        const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leafMat);
        crown.position.set(lx, ly, lz);
        item.add(crown);
      });
    } else {
      const h = 10 + Math.random() * 11;
      const w = 4.6 + Math.random() * 2;
      const bMat = new THREE.MeshStandardMaterial({
        map: idx % 2 === 0 ? mats.facadeTexA : mats.facadeTexB,
        roughness: 0.36,
        metalness: 0.42,
      });
      const bMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 6.2), bMat);
      bMesh.position.y = h / 2;
      bMesh.castShadow = true;
      bMesh.receiveShadow = true;
      item.add(bMesh);

      // Rooftop parapet trim + AC box
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.35, 0.45, 6.55),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 })
      );
      cap.position.y = h + 0.22;
      item.add(cap);
      const ac = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.7, 1.1),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.5, roughness: 0.45 })
      );
      ac.position.set((Math.random() - 0.5) * 1.4, h + 0.8, (Math.random() - 0.5) * 1.8);
      item.add(ac);
    }
  } else if (eraId === 2) {
    // 90s Brick House with Balcony, Tin Awning & Wooden Window Shutters
    const h = 4.4 + Math.random() * 2.8;
    const w = 4.8;
    const wallMat = new THREE.MeshStandardMaterial({ map: mats.brickTex, roughness: 0.92 });
    const bMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 5.2), wallMat);
    bMesh.position.y = h / 2;
    bMesh.castShadow = true;
    item.add(bMesh);

    // Pitched Corrugated Tin Roof
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.68, roughness: 0.38 });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.5, 4), roofMat);
    roof.position.y = h + 0.72;
    roof.rotation.y = Math.PI / 4;
    item.add(roof);

    // Warm Wooden Front Window facing road
    const faceX = isLeft ? w / 2 + 0.04 : -w / 2 - 0.04;
    const win = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.1, 1.25),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xd97706, emissiveIntensity: 0.45 })
    );
    win.position.set(faceX, h * 0.55, 0);
    item.add(win);

    // Wooden Electric Pole near alley curb
    const ePole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.13, 5.8, 7),
      new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.95 })
    );
    ePole.position.set(isLeft ? 2.6 : -2.6, 2.9, 1.8);
    item.add(ePole);
  } else if (eraId === 3) {
    // 60s Monsoon Palm Trees & Traditional Thatch Village Huts
    if (idx % 3 !== 0) {
      // Slightly curved coconut palm trunk
      const segs = 5;
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.95 });
      const curveDir = isLeft ? 0.18 : -0.18;
      let tx = 0;
      for (let s = 0; s < segs; s++) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.2 - s * 0.02, 0.25 - s * 0.02, 1.5, 7), trunkMat);
        seg.position.set(tx, s * 1.38 + 0.7, 0);
        seg.rotation.z = curveDir * 0.35;
        item.add(seg);
        tx += curveDir * 0.4;
      }
      // Arching Palm Fronds
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.75 });
      for (let l = 0; l < 7; l++) {
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.45, 3.6, 4), leafMat);
        frond.position.set(tx, segs * 1.38, 0);
        frond.rotation.x = 1.15;
        frond.rotation.y = (l * Math.PI * 2) / 7;
        frond.scale.z = 0.28;
        item.add(frond);
      }
    } else {
      // Mud-walled Village Hut with Sloped Thatch Roof
      const hutBody = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 2.5, 3.8),
        new THREE.MeshStandardMaterial({ color: 0xa67c52, roughness: 0.95 })
      );
      hutBody.position.y = 1.25;
      hutBody.castShadow = true;
      item.add(hutBody);

      const thatch = new THREE.Mesh(
        new THREE.ConeGeometry(3.2, 1.9, 4),
        new THREE.MeshStandardMaterial({ color: 0x855e22, roughness: 1 })
      );
      thatch.position.y = 3.25;
      thatch.rotation.y = Math.PI / 4;
      item.add(thatch);
    }
  } else {
    // Era 4: Authentic Bangladeshi Sailboat on river & Golden Haystack on land
    if (isLeft) {
      const boatGroup = new THREE.Group();
      const hullMat = new THREE.MeshStandardMaterial({ color: 0x3f1d0b, roughness: 0.85 });
      const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.45, 5.2, 8), hullMat);
      hull.rotation.x = Math.PI / 2;
      hull.scale.set(1, 1, 0.48);
      boatGroup.add(hull);

      // Curved bamboo roof (ছই)
      const hood = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.65, 2.1, 8, 1, false, 0, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.95 })
      );
      hood.rotation.z = Math.PI / 2;
      hood.rotation.y = Math.PI / 2;
      hood.position.set(0, 0.25, -0.4);
      boatGroup.add(hood);

      // Mast & White Billowing Sail (পাল)
      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.06, 4.2, 6),
        new THREE.MeshStandardMaterial({ color: 0x713f12 })
      );
      mast.position.set(0, 2.1, 0.8);
      boatGroup.add(mast);

      const sail = new THREE.Mesh(
        new THREE.PlaneGeometry(2.1, 2.9),
        new THREE.MeshStandardMaterial({ color: 0xfff8eb, side: THREE.DoubleSide, roughness: 0.9 })
      );
      sail.position.set(0, 2.35, 1.0);
      sail.rotation.y = 0.35;
      boatGroup.add(sail);

      boatGroup.position.set(-4.5 - Math.random() * 4, 0.15, 0);
      item.add(boatGroup);
    } else {
      // Tall Golden Haystack (খড়ের গাদা)
      const hayMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.98 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.1, 1.4, 10), hayMat);
      base.position.y = 0.7;
      item.add(base);
      const top = new THREE.Mesh(new THREE.ConeGeometry(2.15, 2.9, 10), hayMat);
      top.position.y = 2.85;
      item.add(top);
    }
  }

  return item;
}

/* ------------------------------------------------------------------
   Composite Multi-Part Realistic Obstacles
------------------------------------------------------------------- */

function createObstacleMesh(
  type: string,
  eraId: EraId,
  hazardTex: THREE.CanvasTexture
): { mesh: THREE.Group; canSlideUnder: boolean; canJumpOver: boolean } {
  const mesh = new THREE.Group();
  let canSlideUnder = false;
  let canJumpOver = true;

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.35 });

  if (type === 'barrier' || type === 'sign') {
    // Striped A-Frame Highway Barrier with Amber Beacon
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.52, 0.18),
      new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.45, metalness: 0.1 })
    );
    board.position.y = 0.62;
    board.castShadow = true;
    mesh.add(board);

    [-0.72, 0.72].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.86, 0.12), steelMat);
      leg.position.set(lx, 0.43, 0);
      leg.castShadow = true;
      mesh.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.55), steelMat);
      foot.position.set(lx, 0.04, 0);
      mesh.add(foot);
    });
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b })
    );
    beacon.position.set(0, 0.98, 0);
    mesh.add(beacon);
    canJumpOver = true;
  } else if (type === 'cones') {
    // Weighted Traffic Cones with White Reflective Collars
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xffffff, emissiveIntensity: 0.15 });
    [-0.5, 0.5].forEach((c) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.54), steelMat);
      base.position.set(c, 0.04, 0);
      mesh.add(base);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.76, 12), coneMat);
      cone.position.set(c, 0.44, 0);
      cone.castShadow = true;
      mesh.add(cone);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.14, 12), collarMat);
      collar.position.set(c, 0.48, 0);
      mesh.add(collar);
    });
    canJumpOver = true;
  } else if (type === 'rickshaw') {
    // Authentic 90s Bangladeshi Cycle Rickshaw (3 wheels, ornate hood, seat)
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.25 });
    const addWheel = (x: number, z: number) => {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 8, 18), wheelMat);
      tire.rotation.y = Math.PI / 2;
      tire.position.set(x, 0.4, z);
      tire.castShadow = true;
      mesh.add(tire);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 8), rimMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(x, 0.4, z);
      mesh.add(hub);
    };
    addWheel(-0.62, -0.35);
    addWheel(0.62, -0.35);
    addWheel(0, 0.75);

    // Colorful Rickshaw Seat & Chassis
    const seat = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.34, 0.78),
      new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.65 })
    );
    seat.position.set(0, 0.66, -0.35);
    seat.castShadow = true;
    mesh.add(seat);

    // Iconic Curved Hood (হুড)
    const hood = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 1.18, 10, 1, false, 0, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 })
    );
    hood.rotation.z = Math.PI / 2;
    hood.position.set(0, 1.05, -0.42);
    hood.castShadow = true;
    mesh.add(hood);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.3), steelMat);
    frame.position.set(0, 0.56, 0.25);
    mesh.add(frame);
    canJumpOver = false;
  } else if (type === 'crates' || type === 'lamp') {
    if (Math.random() > 0.38) {
      // Wooden Shipping Crate with Cross Braces
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x9a5f2a, roughness: 0.9 });
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.78, 1.25), woodMat);
      crate.position.y = 0.39;
      crate.castShadow = true;
      mesh.add(crate);

      const strapMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 });
      const strap = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 1.3), strapMat);
      strap.position.y = 0.66;
      mesh.add(strap);
      canJumpOver = true;
    } else {
      // Overhead Bamboo Arch / Banner (Clearly read slide-under obstacle!)
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
      [-0.95, 0.95].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.3, 8), poleMat);
        post.position.set(px, 1.15, 0);
        post.castShadow = true;
        mesh.add(post);
      });
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(2.05, 0.42, 0.16),
        new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.5 })
      );
      beam.position.set(0, 1.55, 0);
      beam.castShadow = true;
      mesh.add(beam);
      canSlideUnder = true;
      canJumpOver = false;
    }
  } else if (type === 'mud' || type === 'log') {
    if (type === 'log') {
      const log = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.36, 1.75, 10),
        new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.96 })
      );
      log.rotation.z = Math.PI / 2;
      log.position.y = 0.32;
      log.castShadow = true;
      mesh.add(log);
    } else {
      // Glossy Monsoon Mud Puddle with dirt rim
      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.05, 0.08, 12),
        new THREE.MeshStandardMaterial({ color: 0x4a2f1b, roughness: 0.95 })
      );
      rim.position.y = 0.04;
      mesh.add(rim);
      const puddle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.75, 0.1, 12),
        new THREE.MeshStandardMaterial({ color: 0x3b2f2f, roughness: 0.08, metalness: 0.65 })
      );
      puddle.position.y = 0.05;
      mesh.add(puddle);
    }
    canJumpOver = true;
  } else if (type === 'cart') {
    // Rural Bullock Cart with Large Wooden Spoked Wheels & Bamboo Hood
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.92 });
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.25, 1.9), woodMat);
    bed.position.y = 0.62;
    bed.castShadow = true;
    mesh.add(bed);
    [-0.82, 0.82].forEach((wx) => {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 8, 16), woodMat);
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(wx, 0.56, 0);
      wheel.castShadow = true;
      mesh.add(wheel);
    });
    const canopy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72, 0.72, 1.5, 8, 1, false, 0, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.98 })
    );
    canopy.rotation.z = Math.PI / 2;
    canopy.position.set(0, 0.75, 0);
    canopy.castShadow = true;
    mesh.add(canopy);
    canJumpOver = false;
  } else if (type === 'haystack') {
    const hayMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 1 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.9, 0.7, 10), hayMat);
    base.position.y = 0.35;
    base.castShadow = true;
    mesh.add(base);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.92, 1.15, 10), hayMat);
    cone.position.y = 1.25;
    cone.castShadow = true;
    mesh.add(cone);
    canJumpOver = false;
  } else {
    // Lashed Bamboo Rail Fence
    const bamMat = new THREE.MeshStandardMaterial({ color: 0xb08946, roughness: 0.85 });
    [-0.7, 0.7].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.8, 7), bamMat);
      post.position.set(px, 0.4, 0);
      post.castShadow = true;
      mesh.add(post);
    });
    [0.32, 0.62].forEach((py) => {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.75, 7), bamMat);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(0, py, 0);
      rail.castShadow = true;
      mesh.add(rail);
    });
    canJumpOver = true;
  }

  // Silence unused param warning for eraId
  void eraId;
  return { mesh, canSlideUnder, canJumpOver };
}

function createKeyPieceMesh(): THREE.Group {
  const group = new THREE.Group();
  const keyMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    metalness: 0.96,
    roughness: 0.14,
    emissive: 0xd97706,
    emissiveIntensity: 0.5,
  });

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.0, 12), keyMat);
  stem.rotation.z = Math.PI / 2;
  group.add(stem);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 10, 20), keyMat);
  ring.position.x = -0.58;
  group.add(ring);

  const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.28, 0.09), keyMat);
  tooth1.position.set(0.3, -0.16, 0);
  group.add(tooth1);

  const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.38, 0.09), keyMat);
  tooth2.position.set(0.45, -0.21, 0);
  group.add(tooth2);

  // Floating Golden Halo Ring
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.035, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.72 })
  );
  group.add(halo);

  const light = new THREE.PointLight(0xfef08a, 2.2, 8);
  group.add(light);

  group.scale.set(1.4, 1.4, 1.4);
  return group;
}

function createFinishGate(eraId: EraId): THREE.Group {
  const gate = new THREE.Group();
  const pillarMat = new THREE.MeshStandardMaterial({
    color: eraId === 1 ? 0x0f223a : 0x78350f,
    metalness: eraId === 1 ? 0.65 : 0.15,
    roughness: 0.38,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    metalness: 0.9,
    roughness: 0.18,
    emissive: 0x92400e,
    emissiveIntensity: 0.35,
  });

  [-3.8, 3.8].forEach((x) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 5.2, 10), pillarMat);
    pillar.position.set(x, 2.6, 0);
    gate.add(pillar);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), goldMat);
    finial.position.set(x, 5.35, 0);
    gate.add(finial);
  });

  const banner = new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.78, 0.35), goldMat);
  banner.position.set(0, 4.95, 0);
  gate.add(banner);

  return gate;
}
