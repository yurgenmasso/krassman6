import * as THREE from 'three';
import { BlockId, NukeId } from '../types';
import { InfiniteVoxelWorld } from '../world/infiniteWorld';
import { sfx } from '../audio/sfx';

export interface NukeMeta {
  id: NukeId;
  name: string;
  icon: string;
  radius: number;
  countdown: number;
  isNuclear: boolean;
  blockId?: BlockId;
  hint: string;
}

export const NUKE_CATALOG: Record<NukeId, NukeMeta> = {
  tnt: {
    id: 'tnt',
    name: 'TNT',
    icon: '🧨',
    radius: 3.8,
    countdown: 2.0,
    isNuclear: false,
    blockId: BlockId.TNT,
    hint: 'Explosión clásica (hace detonar petróleo y gasolina)',
  },
  bomba_nuclear: {
    id: 'bomba_nuclear',
    name: 'Bomba Nuclear',
    icon: '☢️',
    radius: 8.5,
    countdown: 3.0,
    isNuclear: true,
    blockId: BlockId.NukeBomb,
    hint: 'Nube de hongo 3D, cráter y zona temporal de Radiación',
  },
  misil_nuclear: {
    id: 'misil_nuclear',
    name: 'Misil Nuclear',
    icon: '🚀',
    radius: 9.2,
    countdown: 0,
    isNuclear: true,
    hint: 'Misil lanzable con arco balístico y zona radiactiva',
  },
};

export const NUKE_LIST: NukeMeta[] = Object.values(NUKE_CATALOG);

export interface RadiationZone {
  center: THREE.Vector3;
  radius: number;
  remaining: number;
}

interface ArmedBomb {
  pos: THREE.Vector3;
  blockPos: THREE.Vector3;
  meta: NukeMeta;
  remaining: number;
  beepTick: number;
  indicator: THREE.Mesh;
}

interface ActiveMissile {
  mesh: THREE.Group;
  start: THREE.Vector3;
  target: THREE.Vector3;
  progress: number;
  duration: number;
  meta: NukeMeta;
}

interface MushroomCloud {
  group: THREE.Group;
  shockwave: THREE.Mesh;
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

export class NukeSystem {
  private armed: ArmedBomb[] = [];
  private missiles: ActiveMissile[] = [];
  private clouds: MushroomCloud[] = [];
  public radiationZones: RadiationZone[] = [];
  public screenFlashAlpha = 0;

  constructor(
    private scene: THREE.Scene,
    private world: InfiniteVoxelWorld,
    private onNotify?: (msg: string) => void
  ) {}

  public armBombAt(blockPos: THREE.Vector3, meta: NukeMeta) {
    if (meta.blockId) {
      this.world.setBlock(blockPos.x, blockPos.y, blockPos.z, meta.blockId);
    }
    const indicator = new THREE.Mesh(
      new THREE.BoxGeometry(1.08, 1.08, 1.08),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })
    );
    indicator.position.set(blockPos.x + 0.5, blockPos.y + 0.5, blockPos.z + 0.5);
    this.scene.add(indicator);
    sfx.playCountdownBeep(false);
    this.onNotify?.(`${meta.icon} ${meta.name} armada (${meta.countdown.toFixed(0)}s)...`);
    this.armed.push({
      pos: indicator.position.clone(),
      blockPos: blockPos.clone(),
      meta,
      remaining: meta.countdown,
      beepTick: 0,
      indicator,
    });
  }

  public launchMissile(from: THREE.Vector3, target: THREE.Vector3, meta: NukeMeta) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 2.3, 8),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
    );
    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.35, 0.9, 8),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    nose.position.y = 1.55;
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.3, 1.1, 8),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    flame.rotation.x = Math.PI;
    flame.position.y = -1.45;
    group.add(body, nose, flame);
    group.position.copy(from);
    this.scene.add(group);

    sfx.playNukeLaunch();
    this.onNotify?.('🚀 ¡Misil Nuclear lanzado!');
    this.missiles.push({
      mesh: group,
      start: from.clone(),
      target: target.clone(),
      progress: 0,
      duration: 2.1,
      meta,
    });
  }

  public detonateAt(center: THREE.Vector3, meta: NukeMeta) {
    sfx.playNukeExplosion(meta.isNuclear);
    this.screenFlashAlpha = meta.isNuclear ? 0.8 : 0.28;

    // Check if Oil or Gasoline is nearby -> boosts explosion radius!
    let extraRadius = 0;
    for (let dx = -3; dx <= 3; dx += 2) {
      for (let dz = -3; dz <= 3; dz += 2) {
        const b = this.world.getBlock(center.x + dx, center.y, center.z + dz);
        if (b === BlockId.Oil || b === BlockId.Gasoline) extraRadius = 2.5;
      }
    }

    this.world.carveCrater(center.x, center.y, center.z, meta.radius + extraRadius);

    if (meta.isNuclear) {
      this.radiationZones.push({
        center: center.clone(),
        radius: meta.radius + 7,
        remaining: 45,
      });
      this.onNotify?.('☢️ Zona de Radiación temporal activa (equipa Armadura de Plomo)');
    }

    const group = new THREE.Group();
    group.position.copy(center);
    const stemMat = new THREE.MeshBasicMaterial({
      color: meta.isNuclear ? 0xf97316 : 0x64748b,
      transparent: true,
      opacity: 0.9,
    });
    const capMat = new THREE.MeshBasicMaterial({
      color: meta.isNuclear ? 0xfef08a : 0xf97316,
      transparent: true,
      opacity: 0.95,
    });

    if (meta.isNuclear) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 2.4, 10, 8), stemMat);
      stem.position.y = 5;
      group.add(stem);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(5.2, 10, 8), capMat);
      cap.scale.set(1.35, 0.72, 1.35);
      cap.position.y = 11.4;
      group.add(cap);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3.9, 1.0, 6, 12), stemMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 7.8;
      group.add(ring);
    } else {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(2.8, 8, 6), capMat);
      puff.position.y = 1.6;
      group.add(puff);
    }

    const shockwave = new THREE.Mesh(
      new THREE.RingGeometry(1.2, 2.4, 20),
      new THREE.MeshBasicMaterial({
        color: meta.isNuclear ? 0xfef08a : 0xfb923c,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    shockwave.rotation.x = -Math.PI / 2;
    shockwave.position.y = 0.6;
    group.add(shockwave);

    this.scene.add(group);
    this.clouds.push({
      group,
      shockwave,
      age: 0,
      maxAge: meta.isNuclear ? 6.5 : 1.9,
      isNuclear: meta.isNuclear,
    });
  }

  public update(dt: number) {
    if (this.screenFlashAlpha > 0) {
      this.screenFlashAlpha = Math.max(0, this.screenFlashAlpha - dt * 1.45);
    }

    for (let i = this.radiationZones.length - 1; i >= 0; i--) {
      this.radiationZones[i].remaining -= dt;
      if (this.radiationZones[i].remaining <= 0) this.radiationZones.splice(i, 1);
    }

    for (let i = this.armed.length - 1; i >= 0; i--) {
      const b = this.armed[i];
      b.remaining -= dt;
      b.beepTick += dt;
      (b.indicator.material as THREE.MeshBasicMaterial).opacity = Math.sin(b.remaining * 18) > 0 ? 0.65 : 0.1;
      if (b.beepTick >= 0.6) {
        b.beepTick = 0;
        sfx.playCountdownBeep(b.remaining < 1);
      }
      if (b.remaining <= 0) {
        this.scene.remove(b.indicator);
        disposeObj(b.indicator);
        this.world.setBlock(b.blockPos.x, b.blockPos.y, b.blockPos.z, BlockId.Air, true, false);
        this.detonateAt(b.pos, b.meta);
        this.armed.splice(i, 1);
      }
    }

    for (let i = this.missiles.length - 1; i >= 0; i--) {
      const m = this.missiles[i];
      m.progress += dt / m.duration;
      const t = Math.min(1, m.progress);
      const pos = new THREE.Vector3().lerpVectors(m.start, m.target, t);
      pos.y += 20 * 4 * t * (1 - t);
      const nextT = Math.min(1, t + 0.02);
      const nextPos = new THREE.Vector3().lerpVectors(m.start, m.target, nextT);
      nextPos.y += 20 * 4 * nextT * (1 - nextT);
      m.mesh.position.copy(pos);
      m.mesh.lookAt(nextPos);
      m.mesh.rotateX(Math.PI / 2);

      if (m.progress >= 1) {
        this.scene.remove(m.mesh);
        disposeObj(m.mesh);
        this.detonateAt(m.target, m.meta);
        this.missiles.splice(i, 1);
      }
    }

    for (let i = this.clouds.length - 1; i >= 0; i--) {
      const c = this.clouds[i];
      c.age += dt;
      const t = c.age / c.maxAge;
      const s = c.isNuclear ? 0.45 + Math.min(1.45, t * 2.1) : 0.6 + t;
      c.group.scale.set(s, s, s);
      c.group.position.y += dt * (c.isNuclear ? 1.05 : 0.6);
      const sw = 1 + t * (c.isNuclear ? 10 : 4);
      c.shockwave.scale.set(sw, sw, 1);
      (c.shockwave.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 * (1 - t));
      if (c.age >= c.maxAge) {
        this.scene.remove(c.group);
        disposeObj(c.group);
        this.clouds.splice(i, 1);
      }
    }
  }

  public clearAll() {
    for (const b of this.armed) { this.scene.remove(b.indicator); disposeObj(b.indicator); }
    for (const m of this.missiles) { this.scene.remove(m.mesh); disposeObj(m.mesh); }
    for (const c of this.clouds) { this.scene.remove(c.group); disposeObj(c.group); }
    this.armed = [];
    this.missiles = [];
    this.clouds = [];
    this.radiationZones = [];
  }
}
