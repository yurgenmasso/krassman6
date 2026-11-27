import * as THREE from 'three';
import { Resources, WeaponId } from '../types';
import { VoxelWorld } from '../engine/voxelWorld';
import { sfx } from '../audio/sfx';

export interface WeaponMeta {
  id: WeaponId;
  name: string;
  era: number;
  icon: string;
  radius: number;
  damage: number;
  cost: Partial<Resources>;
  description: string;
}

export const WEAPON_CATALOG: Record<WeaponId, WeaponMeta> = {
  tnt_pesada: {
    id: 'tnt_pesada',
    name: 'TNT Pesada',
    era: 7,
    icon: '🧨',
    radius: 4.5,
    damage: 160,
    cost: { wood: 15, metal: 15, energy: 10 },
    description: 'Detona en el sitio y destruye bloques cercanos.',
  },
  bomba_nuclear: {
    id: 'bomba_nuclear',
    name: 'Bomba Nuclear',
    era: 7,
    icon: '☢️',
    radius: 9.5,
    damage: 520,
    cost: { metal: 70, energy: 90 },
    description: 'Explosión atómica gigante con cráter y nube de hongo 3D.',
  },
  misil_nuclear: {
    id: 'misil_nuclear',
    name: 'Misil Nuclear',
    era: 7,
    icon: '🚀',
    radius: 10.5,
    damage: 650,
    cost: { metal: 95, energy: 120 },
    description: 'Se lanza en arco hacia la Base Roja enemiga y la devasta.',
  },
};

interface ActiveMissile {
  mesh: THREE.Group;
  start: THREE.Vector3;
  target: THREE.Vector3;
  progress: number;
  duration: number;
  meta: WeaponMeta;
}

interface MushroomCloud {
  group: THREE.Group;
  shockwave: THREE.Mesh;
  flash: THREE.PointLight;
  age: number;
  maxAge: number;
  isNuclear: boolean;
}

function disposeGroup(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  });
}

export class NukeSystem {
  private missiles: ActiveMissile[] = [];
  private clouds: MushroomCloud[] = [];
  public screenFlashAlpha = 0;

  constructor(
    private scene: THREE.Scene,
    private world: VoxelWorld,
    private onBlastDamage: (center: THREE.Vector3, radius: number, damage: number) => void
  ) {}

  public launchMissile(from: THREE.Vector3, target: THREE.Vector3, meta: WeaponMeta) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 2.4, 8),
      new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })
    );
    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.35, 0.9, 8),
      new THREE.MeshLambertMaterial({ color: 0xef4444 })
    );
    nose.position.y = 1.6;
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 1.1, 8),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    flame.rotation.x = Math.PI;
    flame.position.y = -1.5;

    group.add(body, nose, flame);
    group.position.copy(from);
    this.scene.add(group);

    sfx.playNukeLaunch();
    this.missiles.push({
      mesh: group,
      start: from.clone(),
      target: target.clone(),
      progress: 0,
      duration: 2.3,
      meta,
    });
  }

  public detonateAt(center: THREE.Vector3, meta: WeaponMeta) {
    const isNuclear = meta.id !== 'tnt_pesada';
    if (isNuclear) {
      sfx.playNukeExplosion();
      this.screenFlashAlpha = 0.85;
    } else {
      sfx.playCannon();
      this.screenFlashAlpha = 0.25;
    }

    // Real voxel crater destruction
    this.world.carveCrater(center.x, center.y, center.z, meta.radius);

    // Damage troops, buildings, and bases
    this.onBlastDamage(center, meta.radius * 1.45, meta.damage);

    // Spawn 3D Mushroom Cloud + Shockwave Ring
    const group = new THREE.Group();
    group.position.copy(center);

    const stemMat = new THREE.MeshLambertMaterial({
      color: isNuclear ? 0xf97316 : 0x52525b,
      emissive: isNuclear ? 0x7c2d12 : 0x18181b,
      transparent: true,
      opacity: 0.92,
    });
    const capMat = new THREE.MeshLambertMaterial({
      color: isNuclear ? 0xfef08a : 0xf97316,
      emissive: isNuclear ? 0xea580c : 0x7c2d12,
      transparent: true,
      opacity: 0.95,
    });

    if (isNuclear) {
      // Rising voxel-style mushroom stem + cap
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.6, 11, 10), stemMat);
      stem.position.y = 5.5;
      group.add(stem);

      const cap = new THREE.Mesh(new THREE.SphereGeometry(5.6, 12, 10), capMat);
      cap.scale.set(1.35, 0.72, 1.35);
      cap.position.y = 12.2;
      group.add(cap);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(4.2, 1.15, 8, 16), stemMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 8.4;
      group.add(ring);
    } else {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(3.2, 10, 8), capMat);
      puff.position.y = 2.0;
      group.add(puff);
    }

    const shockwave = new THREE.Mesh(
      new THREE.RingGeometry(1.2, 2.5, 24),
      new THREE.MeshBasicMaterial({
        color: isNuclear ? 0xfef08a : 0xfb923c,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    shockwave.rotation.x = -Math.PI / 2;
    shockwave.position.y = 0.6;
    group.add(shockwave);

    const flash = new THREE.PointLight(isNuclear ? 0xfef08a : 0xf97316, isNuclear ? 10 : 4, 48);
    flash.position.y = 4;
    group.add(flash);

    this.scene.add(group);
    this.clouds.push({
      group,
      shockwave,
      flash,
      age: 0,
      maxAge: isNuclear ? 7.5 : 2.2,
      isNuclear,
    });
  }

  public update(dt: number) {
    if (this.screenFlashAlpha > 0) {
      this.screenFlashAlpha = Math.max(0, this.screenFlashAlpha - dt * 1.4);
    }

    // Update missiles in flight
    for (let i = this.missiles.length - 1; i >= 0; i--) {
      const m = this.missiles[i];
      m.progress += dt / m.duration;
      const t = Math.min(1, m.progress);

      const pos = new THREE.Vector3().lerpVectors(m.start, m.target, t);
      const arcHeight = 24 * 4 * t * (1 - t);
      pos.y += arcHeight;

      const nextT = Math.min(1, t + 0.02);
      const nextPos = new THREE.Vector3().lerpVectors(m.start, m.target, nextT);
      nextPos.y += 24 * 4 * nextT * (1 - nextT);

      m.mesh.position.copy(pos);
      m.mesh.lookAt(nextPos);
      m.mesh.rotateX(Math.PI / 2);

      if (m.progress >= 1) {
        this.scene.remove(m.mesh);
        disposeGroup(m.mesh);
        this.detonateAt(m.target, m.meta);
        this.missiles.splice(i, 1);
      }
    }

    // Update mushroom clouds & shockwaves
    for (let i = this.clouds.length - 1; i >= 0; i--) {
      const c = this.clouds[i];
      c.age += dt;
      const t = c.age / c.maxAge;

      const scaleGrow = c.isNuclear ? 0.45 + Math.min(1.5, t * 2.2) : 0.6 + t * 1.1;
      c.group.scale.set(scaleGrow, scaleGrow, scaleGrow);
      c.group.position.y += dt * (c.isNuclear ? 1.1 : 0.7);

      const swScale = 1 + t * (c.isNuclear ? 11 : 4.5);
      c.shockwave.scale.set(swScale, swScale, 1);
      (c.shockwave.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 * (1 - t));
      c.flash.intensity = Math.max(0, (c.isNuclear ? 10 : 4) * (1 - t * 2.5));

      if (c.age >= c.maxAge) {
        this.scene.remove(c.group);
        disposeGroup(c.group);
        this.clouds.splice(i, 1);
      }
    }
  }
}
