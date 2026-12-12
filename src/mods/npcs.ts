import * as THREE from 'three';
import { NpcId, ShotgunId } from '../types';
import { SHOTGUN_CATALOG } from '../data/catalog';

export interface NpcMeta {
  id: NpcId;
  name: string;
  faction: 'aldeano' | 'militar' | 'enemigo' | 'mutante';
  icon: string;
  badgeColor: string;
  maxHp: number;
  defaultShotgun?: ShotgunId;
  hint: string;
}

export const NPC_CATALOG: Record<NpcId, NpcMeta> = {
  aldeano_herrero: {
    id: 'aldeano_herrero',
    name: 'Aldeano Herrero',
    faction: 'aldeano',
    icon: '⚒️',
    badgeColor: '#475569',
    maxHp: 60,
    hint: 'Pacífico • Entra a edificios y duerme en camas de noche',
  },
  aldeano_granjero: {
    id: 'aldeano_granjero',
    name: 'Aldeano Granjero',
    faction: 'aldeano',
    icon: '🌾',
    badgeColor: '#eab308',
    maxHp: 60,
    hint: 'Pacífico • Sombrero de paja, cuida cultivos y duerme de noche',
  },
  aldeano_bibliotecario: {
    id: 'aldeano_bibliotecario',
    name: 'Aldeano Bibliotecario',
    faction: 'aldeano',
    icon: '📚',
    badgeColor: '#f8fafc',
    maxHp: 60,
    hint: 'Pacífico • Túnica académica',
  },
  aldeano_ciudadano: {
    id: 'aldeano_ciudadano',
    name: 'Ciudadano / Morador',
    faction: 'aldeano',
    icon: '🧑',
    badgeColor: '#0284c7',
    maxHp: 65,
    hint: 'Pacífico • Habita ciudades y refugios subterráneos',
  },
  militar_moderno: {
    id: 'militar_moderno',
    name: 'Militar Moderno',
    faction: 'militar',
    icon: '🪖',
    badgeColor: '#3f6212',
    maxHp: 120,
    defaultShotgun: 'escopeta_tactica',
    hint: 'Aliado con escopeta • Ataca automáticamente a Artilleros y Saqueadores',
  },
  artillero: {
    id: 'artillero',
    name: 'Artillero (Enemigo)',
    faction: 'enemigo',
    icon: '🎯',
    badgeColor: '#1e293b',
    maxHp: 110,
    defaultShotgun: 'escopeta_pesada',
    hint: 'Facción enemiga táctica oscura con escopeta • Duerme en camas de noche',
  },
  saqueador: {
    id: 'saqueador',
    name: 'Saqueador (Enemigo)',
    faction: 'enemigo',
    icon: '🏴‍☠️',
    badgeColor: '#9a3412',
    maxHp: 90,
    defaultShotgun: 'escopeta_doble',
    hint: 'Asaltante con chatarra/cuero y escopeta • Ataca jugador y aliados',
  },
  mutante_irradiado: {
    id: 'mutante_irradiado',
    name: 'Persona Mutada (Radiación)',
    faction: 'mutante',
    icon: '☢️',
    badgeColor: '#65a30d',
    maxHp: 130,
    hint: 'Humano mutado por exposición nuclear fuera de un refugio',
  },
};

export const NPC_LIST: NpcMeta[] = Object.values(NPC_CATALOG);

export interface LiveNpc {
  id: string;
  type: NpcId;
  meta: NpcMeta;
  shotgun?: ShotgunId;
  mesh: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  hpBarBg: THREE.Mesh;
  hpBarFill: THREE.Mesh;
  sleepBadge: THREE.Sprite;
  position: THREE.Vector3;
  targetPos: THREE.Vector3;
  yaw: number;
  walkPhase: number;
  recoilTimer: number;
  waitTimer: number;
  hp: number;
  maxHp: number;
  sleeping: boolean;
  bedId?: string;
  aiTickAccum: number;
  attackCooldown: number;
  steerAngle: number;
  steerTimer: number;
  stuckCount: number;
  mountedVehicleId?: string;
  seatIndex?: number;
}

function nbox(w: number, h: number, d: number, color: number, x: number, y: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color }));
  m.position.set(x, y, z);
  return m;
}

/**
 * Creates 4 visually distinct 3D Shotgun models:
 * - escopeta_corredera (pump-action with wooden forend)
 * - escopeta_doble (side-by-side twin cylindrical barrels)
 * - escopeta_tactica (black military rail + optic sight)
 * - escopeta_pesada (heavy combat shotgun with cylindrical drum magazine)
 */
export function createShotgun3DMesh(id: ShotgunId): THREE.Group {
  const g = new THREE.Group();
  const cfg = SHOTGUN_CATALOG[id];

  // Stock
  const stockCol = id === 'escopeta_corredera' || id === 'escopeta_doble' ? 0x78350f : 0x1e293b;
  g.add(nbox(0.09, 0.14, 0.28, stockCol, 0, -0.02, -0.14));

  if (id === 'escopeta_doble') {
    // Side-by-side twin cylindrical barrels!
    for (const bx of [-0.032, 0.032]) {
      const brl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.028, cfg.barrelLen, 8),
        new THREE.MeshBasicMaterial({ color: 0x334155 })
      );
      brl.rotation.x = Math.PI / 2;
      brl.position.set(bx, 0.03, cfg.barrelLen * 0.45);
      g.add(brl);
    }
    g.add(nbox(0.11, 0.08, 0.26, 0x92400e, 0, -0.01, 0.16));
  } else {
    const brl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.034, cfg.barrelLen, 8),
      new THREE.MeshBasicMaterial({ color: cfg.color })
    );
    brl.rotation.x = Math.PI / 2;
    brl.position.set(0, 0.03, cfg.barrelLen * 0.45);
    g.add(brl);

    if (id === 'escopeta_corredera') {
      // Classic wooden pump grip
      g.add(nbox(0.1, 0.08, 0.28, 0xb45309, 0, -0.02, 0.3));
    } else if (id === 'escopeta_tactica') {
      // Top red-dot optic sight + tactical foregrip
      g.add(nbox(0.07, 0.08, 0.14, 0x0f172a, 0, 0.09, 0.15));
      g.add(nbox(0.05, 0.04, 0.02, 0x22c55e, 0, 0.1, 0.22));
      g.add(nbox(0.06, 0.14, 0.06, 0x0f172a, 0, -0.07, 0.35));
    } else {
      // escopeta_pesada: cylindrical drum magazine underneath!
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 0.12, 12),
        new THREE.MeshBasicMaterial({ color: 0x0f172a })
      );
      drum.rotation.x = Math.PI / 2;
      drum.position.set(0, -0.09, 0.22);
      g.add(drum);
    }
  }

  return g;
}

function createSleepSprite(): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('💤', 32, 32);
  const tex = new THREE.CanvasTexture(c);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sp.scale.set(0.65, 0.65, 1);
  sp.position.set(0, 2.25, 0);
  sp.visible = false;
  return sp;
}

/**
 * STRICTLY UPRIGHT (+Y) ARTICULATED HUMAN BUILDER:
 * - Root ALWAYS keeps rotation.x = 0 and rotation.z = 0 (rotates ONLY on Y!)
 * - Articulated leg & arm hip/shoulder pivots for natural fluid walking & shotgun recoil
 * - Combat units visibly hold one of the 4 Shotgun variants!
 */
export function createUprightHumanNpc(
  type: NpcId,
  overrideShotgun?: ShotgunId
): Omit<LiveNpc, 'id' | 'position' | 'targetPos' | 'yaw' | 'walkPhase' | 'recoilTimer' | 'waitTimer' | 'hp' | 'maxHp' | 'sleeping' | 'bedId' | 'aiTickAccum' | 'attackCooldown' | 'steerAngle' | 'steerTimer' | 'stuckCount' | 'mountedVehicleId' | 'seatIndex'> {
  const meta = NPC_CATALOG[type];
  const root = new THREE.Group();
  root.rotation.set(0, 0, 0);

  // Pick varied shotgun for combat units (some share classic pump-action, others carry tactical/double/heavy!)
  let shotgun: ShotgunId | undefined = overrideShotgun || meta.defaultShotgun;
  if (!overrideShotgun && (meta.faction === 'militar' || meta.faction === 'enemigo')) {
    const roll = Math.random();
    if (roll < 0.38) shotgun = 'escopeta_corredera';
    else if (type === 'militar_moderno') shotgun = roll < 0.78 ? 'escopeta_tactica' : 'escopeta_pesada';
    else if (type === 'artillero') shotgun = roll < 0.75 ? 'escopeta_pesada' : 'escopeta_tactica';
    else shotgun = roll < 0.75 ? 'escopeta_doble' : 'escopeta_corredera';
  }

  const bootCol = type === 'artillero' ? 0x0f172a : 0x292524;
  const pantCol =
    type === 'militar_moderno'
      ? 0x3f6212
      : type === 'artillero'
      ? 0x1e293b
      : type === 'saqueador'
      ? 0x78350f
      : type === 'mutante_irradiado'
      ? 0x365314
      : 0x334155;

  // Articulated Left & Right Legs (hip pivot at y = 0.62, foot touches y = 0.0!)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.62, 0);
  leftLeg.add(nbox(0.21, 0.46, 0.23, pantCol, 0, -0.23, 0));
  leftLeg.add(nbox(0.23, 0.16, 0.27, bootCol, 0, -0.54, 0.02));

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.62, 0);
  rightLeg.add(nbox(0.21, 0.46, 0.23, pantCol, 0, -0.23, 0));
  rightLeg.add(nbox(0.23, 0.16, 0.27, bootCol, 0, -0.54, 0.02));
  root.add(leftLeg, rightLeg);

  // Torso (y = 0.62 .. 1.32)
  const torsoCol =
    type === 'aldeano_herrero'
      ? 0x78350f
      : type === 'aldeano_granjero'
      ? 0x65a30d
      : type === 'aldeano_bibliotecario'
      ? 0xf8fafc
      : type === 'aldeano_ciudadano'
      ? 0x0284c7
      : type === 'militar_moderno'
      ? 0x4d7c0f
      : type === 'artillero'
      ? 0x334155
      : type === 'saqueador'
      ? 0x9a3412
      : 0x4d7c0f;

  root.add(nbox(0.52, 0.7, 0.3, torsoCol, 0, 0.97, 0));

  if (type === 'aldeano_herrero') {
    root.add(nbox(0.46, 0.56, 0.33, 0x334155, 0, 0.88, 0.01));
  } else if (type === 'militar_moderno') {
    root.add(nbox(0.55, 0.5, 0.35, 0x365314, 0, 0.98, 0)); // camo tactical vest
  } else if (type === 'artillero') {
    root.add(nbox(0.56, 0.52, 0.36, 0x0f172a, 0, 0.98, 0)); // dark gunner combat armor
    root.add(nbox(0.22, 0.18, 0.38, 0x475569, 0, 0.96, 0));
  } else if (type === 'saqueador') {
    // Scrap metal shoulder pad + leather harness
    root.add(nbox(0.55, 0.45, 0.34, 0x451a03, 0, 0.96, 0));
    root.add(nbox(0.26, 0.18, 0.32, 0x64748b, -0.32, 1.28, 0));
  }

  // Articulated Left & Right Arms (shoulder pivot at y = 1.26)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.35, 1.26, 0);
  leftArm.add(nbox(0.18, 0.6, 0.2, torsoCol, 0, -0.3, 0));

  const rightArm = new THREE.Group();
  rightArm.position.set(0.35, 1.26, 0);
  rightArm.add(nbox(0.18, 0.6, 0.2, torsoCol, 0, -0.3, 0));

  if (shotgun) {
    // Raise right arm slightly forward to hold the 3D Shotgun!
    rightArm.rotation.x = -0.55;
    const gunMesh = createShotgun3DMesh(shotgun);
    gunMesh.position.set(-0.04, -0.52, 0.16);
    gunMesh.rotation.x = 0.55;
    rightArm.add(gunMesh);
  }
  root.add(leftArm, rightArm);

  // Head & Eyes (+Z forward, y = 1.32 .. 1.76)
  const skinCol = type === 'mutante_irradiado' ? 0x84cc16 : 0xfde68a;
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.44, 0.44),
    new THREE.MeshBasicMaterial({ color: skinCol })
  );
  head.position.set(0, 1.54, 0);
  root.add(head);

  const eyeCol = type === 'mutante_irradiado' || type === 'artillero' ? 0xef4444 : 0x0f172a;
  root.add(nbox(0.08, 0.08, 0.05, eyeCol, -0.1, 1.56, 0.21));
  root.add(nbox(0.08, 0.08, 0.05, eyeCol, 0.1, 1.56, 0.21));

  // Hats & Helmets
  if (type === 'aldeano_granjero') {
    root.add(nbox(0.74, 0.08, 0.74, 0xfacc15, 0, 1.78, 0));
    root.add(nbox(0.46, 0.16, 0.46, 0xeab308, 0, 1.88, 0));
  } else if (type === 'militar_moderno') {
    root.add(nbox(0.5, 0.2, 0.5, 0x365314, 0, 1.76, 0));
  } else if (type === 'artillero') {
    root.add(nbox(0.5, 0.22, 0.5, 0x1e293b, 0, 1.76, 0));
    root.add(nbox(0.42, 0.1, 0.08, 0x22c55e, 0, 1.62, 0.23)); // tactical visor
  } else if (type === 'saqueador') {
    root.add(nbox(0.48, 0.16, 0.48, 0x78350f, 0, 1.76, 0));
  }

  // Discrete floating HP bar (only shown when hp < maxHp)
  const hpBarBg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.75, 0.09),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
  );
  hpBarBg.position.set(0, 2.02, 0);
  hpBarBg.visible = false;

  const hpBarFill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.71, 0.06),
    new THREE.MeshBasicMaterial({
      color: meta.faction === 'enemigo' || meta.faction === 'mutante' ? 0xef4444 : 0x22c55e,
      side: THREE.DoubleSide,
    })
  );
  hpBarFill.position.set(0, 2.02, 0.01);
  hpBarFill.visible = false;

  const sleepBadge = createSleepSprite();
  root.add(hpBarBg, hpBarFill, sleepBadge);

  return {
    type,
    meta,
    shotgun,
    mesh: root,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    hpBarBg,
    hpBarFill,
    sleepBadge,
  };
}
