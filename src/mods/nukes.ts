import * as THREE from 'three';
import { BlockId, LinkedBombRecord, NukeId } from '../types';
import { InfiniteVoxelWorld } from '../world/infiniteWorld';
import { sfx } from '../audio/sfx';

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
    icon: '☢️',
    r1Crater: 6.5,
    r2Radiation: 80,
    r3Shockwave: 100,
    isNuclear: true,
    blockId: BlockId.NukeBomb,
    hint: 'NO detona sola: colócala y actívala con el Detonador Nuclear (80m radiación / 100m onda)',
  },
  misil_nuclear: {
    id: 'misil_nuclear',
    name: 'Misil Nuclear Balístico',
    icon: '🚀',
    r1Crater: 7.2,
    r2Radiation: 80,
    r3Shockwave: 100,
    isNuclear: true,
    hint: 'Lanzamiento balístico con radiación de 80 bloques y onda expansiva de 100 bloques',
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
    const group = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.42, 3.0, 12),
      new THREE.MeshBasicMaterial({ color: 0xf1f5f9 })
    );
    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.37, 0.39, 0.5, 12),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    stripe.position.y = 0.6;
    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.38, 1.1, 12),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    nose.position.y = 2.05;
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.35, 1.3, 10),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    flame.rotation.x = Math.PI;
    flame.position.y = -2.0;
    group.add(body, stripe, nose, flame);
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

  private spawnVisualCloud(center: THREE.Vector3, isNuclear: boolean, maxRadius: number) {
    const group = new THREE.Group();
    group.position.copy(center);

    const mushroomStem = new THREE.Group();
    const stemMat = new THREE.MeshBasicMaterial({
      color: isNuclear ? 0xf97316 : 0x64748b,
      transparent: true,
      opacity: 0.92,
    });
    const capMat = new THREE.MeshBasicMaterial({
      color: isNuclear ? 0xfef08a : 0xf97316,
      transparent: true,
      opacity: 0.95,
    });

    if (isNuclear) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 3.4, 15, 12), stemMat);
      stem.position.y = 7.5;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(7.2, 14, 10), capMat);
      cap.scale.set(1.5, 0.72, 1.5);
      cap.position.y = 16.5;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(5.2, 1.3, 8, 16), stemMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 11.2;
      mushroomStem.add(stem, cap, ring);
    } else {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(2.8, 10, 8), capMat);
      puff.position.y = 1.8;
      mushroomStem.add(puff);
    }
    group.add(mushroomStem);

    // Realistic Volumetric Expanding Dust & Debris Cloud Front (replaces flat ring!)
    const dustFront = new THREE.Group();
    const dustPuffs: DustPuff[] = [];
    const dustColors = isNuclear
      ? [0x78716c, 0xa8a29e, 0x57534e, 0xd6d3d1, 0x92400e, 0x64748b]
      : [0x94a3b8, 0x78716c, 0x57534e];
    const dustMats = dustColors.map(
      (col) =>
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: isNuclear ? 0.78 : 0.65,
          depthWrite: false,
        })
    );
    const puffGeo = new THREE.DodecahedronGeometry(isNuclear ? 2.4 : 1.0, 0);
    const puffCount = isNuclear ? 56 : 16;

    for (let i = 0; i < puffCount; i++) {
      const angle = (i / puffCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
      const mat = dustMats[i % dustMats.length];
      const mesh = new THREE.Mesh(puffGeo, mat);
      const baseY = isNuclear ? 0.8 + (i % 3) * 1.45 + Math.random() * 0.9 : 0.5 + Math.random() * 0.8;
      const radialOffset = (Math.random() - 0.5) * (isNuclear ? 4.5 : 1.2);
      const scaleMult = 0.75 + Math.random() * 0.85;
      const speedJitter = 0.92 + Math.random() * 0.16;
      mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      dustFront.add(mesh);
      dustPuffs.push({ mesh, angle, baseY, radialOffset, scaleMult, speedJitter });
    }
    group.add(dustFront);

    this.scene.add(group);
    this.clouds.push({
      group,
      mushroomStem,
      dustFront,
      dustPuffs,
      dustMats,
      maxRadius,
      age: 0,
      maxAge: isNuclear ? 6.5 : 1.9,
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

      // Rising mushroom cloud
      const s = c.isNuclear ? 0.55 + Math.min(1.8, t * 2.4) : 0.6 + t;
      c.mushroomStem.scale.set(s, s, s);
      c.mushroomStem.position.y += dt * (c.isNuclear ? 1.35 : 0.6);

      // Fast expanding volumetric dust & debris cloud front reaching 100 blocks!
      const waveProgress = Math.min(1, c.age / (c.isNuclear ? 4.4 : 1.3));
      const easeOut = 1 - Math.pow(1 - waveProgress, 1.85);
      const radius = 2 + easeOut * (c.maxRadius - 2);
      const billowScale = c.isNuclear ? 1.0 + easeOut * 2.8 : 0.8 + easeOut * 1.4;

      for (const p of c.dustPuffs) {
        const r = Math.max(1, radius * p.speedJitter + p.radialOffset);
        p.mesh.position.set(
          Math.cos(p.angle) * r,
          p.baseY + easeOut * (c.isNuclear ? 4.2 : 1.2),
          Math.sin(p.angle) * r
        );
        const ps = p.scaleMult * billowScale;
        p.mesh.scale.set(ps * 1.35, ps * 0.95, ps * 1.35);
        p.mesh.rotation.y += dt * 0.9;
      }

      const dustOpacity = Math.max(0, (c.isNuclear ? 0.78 : 0.65) * (1 - Math.pow(t, 1.6)));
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
