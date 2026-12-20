import * as THREE from 'three';
import { BlockId, LinkedBombRecord, NukeId } from '../types';
import { InfiniteVoxelWorld } from '../world/infiniteWorld';
import { sfx } from '../audio/sfx';

export const SMOKE_DURATION = 10; // Exact 10-second Minecraft-style voxel smoke duration!

export interface NukeMeta {
  id: NukeId;
  name: string;
  icon: string;
  r1Crater: number;
  r2Radiation: number;
  r3Shockwave: number;
  isNuclear: boolean;
  blockId?: BlockId;
  hint: string;
}

export const NUKE_CATALOG: Record<NukeId, NukeMeta> = {
  tnt: {
    id: 'tnt',
    name: 'TNT Clásica',
    icon: '🧨',
    r1Crater: 3.6,
    r2Radiation: 0,
    r3Shockwave: 6,
    isNuclear: false,
    blockId: BlockId.TNT,
    hint: 'Explosión convencional con mecha corta de 2s',
  },
  bomba_nuclear: {
    id: 'bomba_nuclear',
    name: 'Bomba Nuclear (Remota)',
    icon: 'bomba_nuclear',
    r1Crater: 9.0,
    r2Radiation: 180,
    r3Shockwave: 200,
    isNuclear: true,
    blockId: BlockId.NukeBomb,
    hint: 'NO detona sola: colócala y actívala con el Detonador Nuclear (180m radiación / 200m onda)',
  },
  misil_nuclear: {
    id: 'misil_nuclear',
    name: 'Misil Nuclear Balístico',
    icon: 'misil_nuclear',
    r1Crater: 10.5,
    r2Radiation: 180,
    r3Shockwave: 200,
    isNuclear: true,
    hint: 'Lanzamiento balístico con radiación de 180 bloques y onda expansiva de 200 bloques',
  },
};

export const NUKE_LIST: NukeMeta[] = Object.values(NUKE_CATALOG);

export interface RadiationZone {
  center: THREE.Vector3;
  radius: number;
  remaining: number;
}

interface ActiveTNT {
  pos: THREE.Vector3;
  blockPos: THREE.Vector3;
  remaining: number;
  indicator: THREE.Mesh;
}

interface ActiveMissile {
  mesh: THREE.Group;
  start: THREE.Vector3;
  target: THREE.Vector3;
  progress: number;
  duration: number;
}

interface DustPuff {
  mesh: THREE.Mesh;
  angle: number;
  baseY: number;
  radialOffset: number;
  scaleMult: number;
  speedJitter: number;
}

interface MushroomCloud {
  group: THREE.Group;
  mushroomStem: THREE.Group;
  coreCubes: THREE.Mesh[];
  coreMats: THREE.MeshBasicMaterial[];
  smokeCubes: Array<{ mesh: THREE.Mesh; riseSpeed: number; spreadX: number; spreadZ: number; baseScale: number }>;
  smokeMats: THREE.MeshBasicMaterial[];
  dustFront: THREE.Group;
  dustPuffs: DustPuff[];
  dustMats: THREE.MeshBasicMaterial[];
  maxRadius: number;
  age: number;
  maxAge: number;
  isNuclear: boolean;
}

function disposeObj(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
      else mesh.material.dispose();
    }
  });
}

/**
 * Builds the exact 3D Nuclear Detonator model:
 * - Metallic gray box with vertical black stripes
 * - Top antenna with red tip
 * - Small orange LED indicator
 * - Large red activation button
 */
export function createDetonator3DMesh(): THREE.Group {
  const g = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.56, 0.22),
    new THREE.MeshBasicMaterial({ color: 0x94a3b8 })
  );
  g.add(box);

  // Vertical black stripes
  for (const sx of [-0.13, 0, 0.13]) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.57, 0.23),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    stripe.position.x = sx;
    g.add(stripe);
  }

  // Top metallic antenna + red tip
  const ant = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.025, 0.34, 8),
    new THREE.MeshBasicMaterial({ color: 0xcbd5e1 })
  );
  ant.position.set(-0.12, 0.44, 0);
  const tip = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  tip.position.set(-0.12, 0.62, 0);
  g.add(ant, tip);

  // Small orange LED indicator
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.038, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xf97316 })
  );
  led.position.set(0.11, 0.17, 0.12);
  g.add(led);

  // Big Red Detonation Button
  const btn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.12, 0.08, 14),
    new THREE.MeshBasicMaterial({ color: 0xdc2626 })
  );
  btn.rotation.x = Math.PI / 2;
  btn.position.set(0, -0.04, 0.13);
  g.add(btn);

  return g;
}

/**
 * Krassman 3.0.0 EXACT 3D Silo & Ballistic Missile Model:
 * - Long white cylindrical body
 * - White conical nosecone with RED tip
 * - 2-row black-and-white checkered band right below the nosecone
 * - Two dark-gray conical exhaust nozzles at the base
 */
export function createSiloMissile3DMesh(withLaunchFlame = false): THREE.Group {
  const group = new THREE.Group();

  // Long white cylindrical body (y = -1.6 .. +1.2)
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.44, 2.8, 16),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc })
  );
  body.position.y = -0.2;
  group.add(body);

  // 2-row black-and-white checkered band right below the nosecone (y = 1.2 .. 1.68)
  const checkCanvas = document.createElement('canvas');
  checkCanvas.width = 64;
  checkCanvas.height = 16;
  const cctx = checkCanvas.getContext('2d')!;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 8; col++) {
      cctx.fillStyle = (row + col) % 2 === 0 ? '#0f172a' : '#ffffff';
      cctx.fillRect(col * 8, row * 8, 8, 8);
    }
  }
  const checkTex = new THREE.CanvasTexture(checkCanvas);
  checkTex.magFilter = THREE.NearestFilter;
  checkTex.colorSpace = THREE.SRGBColorSpace;
  const checkerBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.425, 0.425, 0.48, 16),
    new THREE.MeshBasicMaterial({ map: checkTex })
  );
  checkerBand.position.y = 1.44;
  group.add(checkerBand);

  // White conical nosecone (lower part, y = 1.68 .. 2.38)
  const noseWhite = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.42, 0.72, 16),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc })
  );
  noseWhite.position.y = 2.04;
  group.add(noseWhite);

  // Red pointed tip on top of nosecone (y = 2.40 .. 2.95)
  const noseRedTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.185, 0.56, 16),
    new THREE.MeshBasicMaterial({ color: 0xdc2626 })
  );
  noseRedTip.position.y = 2.68;
  group.add(noseRedTip);

  // Two dark-gray conical nozzles at the base (y = -1.6 .. -2.18)
  const nozzleMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
  for (const nx of [-0.21, 0.21]) {
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, 0.56, 12), nozzleMat);
    nozzle.position.set(nx, -1.86, 0);
    group.add(nozzle);
  }

  if (withLaunchFlame) {
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.36, 1.5, 10),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    flame.rotation.x = Math.PI;
    flame.position.y = -2.75;
    group.add(flame);
  }

  return group;
}

export class NukeSystem {
  public linkedBombs: LinkedBombRecord[] = [];
  private activeTnts: ActiveTNT[] = [];
  private missiles: ActiveMissile[] = [];
  private clouds: MushroomCloud[] = [];
  public radiationZones: RadiationZone[] = [];
  public screenFlashAlpha = 0;
  public cameraShake = 0;

  constructor(
    private scene: THREE.Scene,
    private world: InfiniteVoxelWorld,
    private onNuclearBlast: (center: THREE.Vector3, r1: number, r2: number, r3: number) => void,
    private onNotify?: (msg: string) => void
  ) {}

  /**
   * Places a Nuclear Bomb linked to the Remote Detonator (NEVER explodes automatically!).
   */
  public placeLinkedNuclearBomb(blockPos: THREE.Vector3) {
    const bx = Math.floor(blockPos.x);
    const by = Math.floor(blockPos.y);
    const bz = Math.floor(blockPos.z);
    this.world.setBlock(bx, by, bz, BlockId.NukeBomb);
    if (!this.linkedBombs.some((b) => b.x === bx && b.y === by && b.z === bz)) {
      this.linkedBombs.push({ x: bx, y: by, z: bz });
    }
    sfx.playCountdownBeep(true);
    this.onNotify?.(`☢️ Bomba Nuclear vinculada (${this.linkedBombs.length} lista). Usa el Detonador Nuclear para activar.`);
  }

  public removeLinkedBombIfPresent(x: number, y: number, z: number) {
    const bx = Math.floor(x); const by = Math.floor(y); const bz = Math.floor(z);
    this.linkedBombs = this.linkedBombs.filter((b) => !(b.x === bx && b.y === by && b.z === bz));
  }

  /**
   * Activated ONLY by the player's Remote Detonator!
   */
  public detonateAllLinkedBombs(): number {
    if (this.linkedBombs.length === 0) return 0;
    sfx.playDetonatorBeep();
    const toDetonate = [...this.linkedBombs];
    this.linkedBombs = [];
    for (const b of toDetonate) {
      this.world.setBlock(b.x, b.y, b.z, BlockId.Air, true, false);
      this.detonateNuclear3Rings(new THREE.Vector3(b.x + 0.5, b.y + 0.5, b.z + 0.5), NUKE_CATALOG.bomba_nuclear);
    }
    return toDetonate.length;
  }

  public armClassicTNT(blockPos: THREE.Vector3) {
    this.world.setBlock(blockPos.x, blockPos.y, blockPos.z, BlockId.TNT);
    const ind = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 1.06, 1.06),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })
    );
    ind.position.set(blockPos.x + 0.5, blockPos.y + 0.5, blockPos.z + 0.5);
    this.scene.add(ind);
    sfx.playCountdownBeep(false);
    this.activeTnts.push({
      pos: ind.position.clone(),
      blockPos: blockPos.clone(),
      remaining: 2.0,
      indicator: ind,
    });
  }

  public launchMissile(from: THREE.Vector3, target: THREE.Vector3) {
    const group = createSiloMissile3DMesh(true);
    group.position.copy(from);
    this.scene.add(group);

    sfx.playNukeLaunch();
    this.onNotify?.(`🚀 ¡Misil Nuclear en vuelo hacia (${Math.round(target.x)}, ${Math.round(target.z)})!`);
    this.missiles.push({
      mesh: group,
      start: from.clone(),
      target: target.clone(),
      progress: 0,
      duration: 2.6,
    });
  }

  public detonateSimpleTNT(center: THREE.Vector3) {
    sfx.playNukeExplosion(false);
    this.screenFlashAlpha = 0.25;
    this.cameraShake = Math.max(this.cameraShake, 0.35);
    this.world.carveSimpleCrater(center.x, center.y, center.z, 3.6);
    this.spawnVisualCloud(center, false, 8);
  }

  public detonateNuclear3Rings(center: THREE.Vector3, meta: NukeMeta) {
    sfx.playNukeExplosion(true);
    this.screenFlashAlpha = 0.92;
    this.cameraShake = 1.0;

    // Progressive 80m Radiation + 100m Shockwave (1-2 chunks/frame, zero mobile lag!)
    this.world.applyNuclear3Rings(
      center.x,
      center.y,
      center.z,
      meta.r1Crater,
      meta.r2Radiation,
      meta.r3Shockwave
    );

    this.radiationZones.push({
      center: center.clone(),
      radius: meta.r2Radiation,
      remaining: 75,
    });

    this.onNuclearBlast(center, meta.r1Crater, meta.r2Radiation, meta.r3Shockwave);
    this.spawnVisualCloud(center, true, meta.r3Shockwave);
  }

  /**
   * Minecraft-Style Volumetric Voxel Smoke (2.3.0):
   * - Stacked & rising blocky smoke cubes in dark gray, light gray, ash, plus initial orange/white core
   * - Forms both a towering blocky voxel mushroom cloud AND an expanding blocky voxel shockwave front
   * - Lasts exactly SMOKE_DURATION = 10 seconds, dissipating smoothly and freeing memory with dispose()
   */
  private spawnVisualCloud(center: THREE.Vector3, isNuclear: boolean, maxRadius: number) {
    const group = new THREE.Group();
    group.position.copy(center);

    const mushroomStem = new THREE.Group();
    const coreColors = [0xfef08a, 0xf97316, 0xfef9c3];
    const coreMats = coreColors.map(
      (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.96, depthWrite: false })
    );
    const smokeColors = [0x334155, 0x475569, 0x64748b, 0x94a3b8, 0x78716c, 0xcbd5e1];
    const smokeMats = smokeColors.map(
      (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false })
    );
    const voxelGeo = new THREE.BoxGeometry(1, 1, 1);

    const coreCubes: THREE.Mesh[] = [];
    const smokeCubes: MushroomCloud['smokeCubes'] = [];

    if (isNuclear) {
      // Initial glowing orange/white blocky core (fades/cools during first ~3s)
      for (let i = 0; i < 10; i++) {
        const m = new THREE.Mesh(voxelGeo, coreMats[i % coreMats.length]);
        const a = (i / 10) * Math.PI * 2;
        const r = i < 4 ? 1.5 : 3.2;
        m.position.set(Math.cos(a) * r, 2.5 + (i % 4) * 2.4, Math.sin(a) * r);
        const s = 3.2 + (i % 3) * 1.1;
        m.scale.set(s, s, s);
        mushroomStem.add(m);
        coreCubes.push(m);
      }

      // Stacked voxel smoke stem cubes rising upward
      for (let i = 0; i < 24; i++) {
        const m = new THREE.Mesh(voxelGeo, smokeMats[i % smokeMats.length]);
        const layer = Math.floor(i / 3);
        const a = (i * 2.1) % (Math.PI * 2);
        const rad = 1.4 + (layer < 2 ? 1.8 : 0.6);
        m.position.set(Math.cos(a) * rad, 1.5 + layer * 2.2, Math.sin(a) * rad);
        const s = 2.6 + (i % 3) * 0.7;
        m.scale.set(s, s, s);
        mushroomStem.add(m);
        smokeCubes.push({
          mesh: m,
          riseSpeed: 1.4 + (i % 4) * 0.35,
          spreadX: Math.cos(a) * 0.35,
          spreadZ: Math.sin(a) * 0.35,
          baseScale: s,
        });
      }

      // Wide blocky voxel mushroom cap (stacked rings of smoke cubes!)
      for (let i = 0; i < 34; i++) {
        const m = new THREE.Mesh(voxelGeo, smokeMats[(i + 2) % smokeMats.length]);
        const ring = i < 14 ? 0 : i < 26 ? 1 : 2;
        const count = ring === 0 ? 14 : ring === 1 ? 12 : 8;
        const idx = ring === 0 ? i : ring === 1 ? i - 14 : i - 26;
        const a = (idx / count) * Math.PI * 2 + ring * 0.35;
        const rad = ring === 0 ? 7.2 : ring === 1 ? 4.8 : 2.2;
        const y = ring === 0 ? 17.5 : ring === 1 ? 20.5 : 23.0;
        m.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad);
        const s = ring === 0 ? 3.8 : ring === 1 ? 3.4 : 3.0;
        m.scale.set(s, s, s);
        mushroomStem.add(m);
        smokeCubes.push({
          mesh: m,
          riseSpeed: 0.9 + ring * 0.35,
          spreadX: Math.cos(a) * (0.95 - ring * 0.2),
          spreadZ: Math.sin(a) * (0.95 - ring * 0.2),
          baseScale: s,
        });
      }
    } else {
      // Classic TNT blocky Minecraft smoke puffs
      for (let i = 0; i < 12; i++) {
        const m = new THREE.Mesh(voxelGeo, smokeMats[i % smokeMats.length]);
        const a = (i / 12) * Math.PI * 2;
        m.position.set(Math.cos(a) * 1.4, 1.0 + (i % 3) * 0.9, Math.sin(a) * 1.4);
        const s = 1.6 + (i % 2) * 0.6;
        m.scale.set(s, s, s);
        mushroomStem.add(m);
        smokeCubes.push({
          mesh: m,
          riseSpeed: 0.8 + (i % 3) * 0.25,
          spreadX: Math.cos(a) * 0.5,
          spreadZ: Math.sin(a) * 0.5,
          baseScale: s,
        });
      }
    }
    group.add(mushroomStem);

    // Blocky Minecraft-style Voxel Shockwave Smoke Front (cubes expanding outward!)
    const dustFront = new THREE.Group();
    const dustPuffs: DustPuff[] = [];
    const dustColors = isNuclear
      ? [0x334155, 0x475569, 0x64748b, 0x94a3b8, 0x78716c, 0xcbd5e1]
      : [0x64748b, 0x94a3b8, 0x475569];
    const dustMats = dustColors.map(
      (col) =>
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: isNuclear ? 0.86 : 0.72,
          depthWrite: false,
        })
    );
    const puffGeo = new THREE.BoxGeometry(isNuclear ? 3.2 : 1.4, isNuclear ? 3.2 : 1.4, isNuclear ? 3.2 : 1.4);
    const puffCount = isNuclear ? 52 : 14;

    for (let i = 0; i < puffCount; i++) {
      const angle = (i / puffCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.1;
      const mat = dustMats[i % dustMats.length];
      const mesh = new THREE.Mesh(puffGeo, mat);
      const baseY = isNuclear ? 1.2 + (i % 3) * 1.8 : 0.6 + (i % 2) * 0.7;
      const radialOffset = (Math.random() - 0.5) * (isNuclear ? 4.2 : 1.0);
      const scaleMult = 0.75 + Math.random() * 0.75;
      const speedJitter = 0.93 + Math.random() * 0.14;
      dustFront.add(mesh);
      dustPuffs.push({ mesh, angle, baseY, radialOffset, scaleMult, speedJitter });
    }
    group.add(dustFront);

    this.scene.add(group);
    this.clouds.push({
      group,
      mushroomStem,
      coreCubes,
      coreMats,
      smokeCubes,
      smokeMats,
      dustFront,
      dustPuffs,
      dustMats,
      maxRadius,
      age: 0,
      maxAge: isNuclear ? SMOKE_DURATION : 2.2, // Exact 10 seconds for nuclear & shockwave smoke!
      isNuclear,
    });
  }

  public update(dt: number) {
    if (this.screenFlashAlpha > 0) {
      this.screenFlashAlpha = Math.max(0, this.screenFlashAlpha - dt * 1.35);
    }
    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 0.38);
    }

    for (let i = this.radiationZones.length - 1; i >= 0; i--) {
      this.radiationZones[i].remaining -= dt;
      if (this.radiationZones[i].remaining <= 0) this.radiationZones.splice(i, 1);
    }

    for (let i = this.activeTnts.length - 1; i >= 0; i--) {
      const b = this.activeTnts[i];
      b.remaining -= dt;
      (b.indicator.material as THREE.MeshBasicMaterial).opacity = Math.sin(b.remaining * 18) > 0 ? 0.65 : 0.1;
      if (b.remaining <= 0) {
        this.scene.remove(b.indicator);
        disposeObj(b.indicator);
        this.world.setBlock(b.blockPos.x, b.blockPos.y, b.blockPos.z, BlockId.Air, true, false);
        this.detonateSimpleTNT(b.pos);
        this.activeTnts.splice(i, 1);
      }
    }

    for (let i = this.missiles.length - 1; i >= 0; i--) {
      const m = this.missiles[i];
      m.progress += dt / m.duration;
      const t = Math.min(1, m.progress);
      const pos = new THREE.Vector3().lerpVectors(m.start, m.target, t);
      pos.y += 28 * 4 * t * (1 - t);
      const nextT = Math.min(1, t + 0.02);
      const nextPos = new THREE.Vector3().lerpVectors(m.start, m.target, nextT);
      nextPos.y += 28 * 4 * nextT * (1 - nextT);
      m.mesh.position.copy(pos);
      m.mesh.lookAt(nextPos);
      m.mesh.rotateX(Math.PI / 2);

      if (m.progress >= 1) {
        this.scene.remove(m.mesh);
        disposeObj(m.mesh);
        this.detonateNuclear3Rings(m.target, NUKE_CATALOG.misil_nuclear);
        this.missiles.splice(i, 1);
      }
    }

    for (let i = this.clouds.length - 1; i >= 0; i--) {
      const c = this.clouds[i];
      c.age += dt;
      const t = Math.min(1, c.age / c.maxAge);

      // Rising & billowing blocky Minecraft voxel mushroom smoke (exact 10s life!)
      const coreOpacity = Math.max(0, 1 - t * 2.8);
      for (const cm of c.coreMats) cm.opacity = coreOpacity;
      for (const cc of c.coreCubes) {
        cc.position.y += dt * 1.8;
        cc.visible = coreOpacity > 0.02;
      }

      const smokeOpacity = t < 0.65 ? 0.9 : Math.max(0, 0.9 * (1 - (t - 0.65) / 0.35));
      for (const sm of c.smokeMats) sm.opacity = smokeOpacity;
      for (const sc of c.smokeCubes) {
        sc.mesh.position.y += sc.riseSpeed * dt;
        sc.mesh.position.x += sc.spreadX * dt;
        sc.mesh.position.z += sc.spreadZ * dt;
        const grow = sc.baseScale * (1 + t * 0.75);
        sc.mesh.scale.set(grow, grow, grow);
      }

      // Expanding blocky Minecraft voxel shockwave smoke ring (exact 10s life!)
      const waveProgress = Math.min(1, c.age / (c.isNuclear ? 5.2 : 1.5));
      const easeOut = 1 - Math.pow(1 - waveProgress, 1.85);
      const radius = 2 + easeOut * (c.maxRadius - 2);
      const billowScale = c.isNuclear ? 0.9 + easeOut * 1.85 : 0.8 + easeOut * 1.1;

      for (const p of c.dustPuffs) {
        const r = Math.max(1, radius * p.speedJitter + p.radialOffset);
        p.mesh.position.set(
          Math.cos(p.angle) * r,
          p.baseY + t * (c.isNuclear ? 6.5 : 1.6),
          Math.sin(p.angle) * r
        );
        const ps = p.scaleMult * billowScale;
        p.mesh.scale.set(ps, ps, ps);
      }

      const dustOpacity =
        t < 0.62
          ? c.isNuclear ? 0.86 : 0.72
          : Math.max(0, (c.isNuclear ? 0.86 : 0.72) * (1 - (t - 0.62) / 0.38));
      for (const mat of c.dustMats) mat.opacity = dustOpacity;

      if (c.age >= c.maxAge) {
        this.scene.remove(c.group);
        disposeObj(c.group);
        this.clouds.splice(i, 1);
      }
    }
  }

  public clearAll() {
    for (const b of this.activeTnts) { this.scene.remove(b.indicator); disposeObj(b.indicator); }
    for (const m of this.missiles) { this.scene.remove(m.mesh); disposeObj(m.mesh); }
    for (const c of this.clouds) { this.scene.remove(c.group); disposeObj(c.group); }
    this.activeTnts = [];
    this.missiles = [];
    this.clouds = [];
    this.radiationZones = [];
    this.linkedBombs = [];
  }
}
