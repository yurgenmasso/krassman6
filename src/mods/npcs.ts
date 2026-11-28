import * as THREE from 'three';
import { NpcId } from '../types';

export interface NpcMeta {
  id: NpcId;
  name: string;
  role: 'aldeano' | 'militar' | 'hostil';
  icon: string;
  badgeColor: string;
  hint: string;
}

export const NPC_CATALOG: Record<NpcId, NpcMeta> = {
  aldeano_herrero: {
    id: 'aldeano_herrero',
    name: 'Aldeano Herrero',
    role: 'aldeano',
    icon: '⚒️',
    badgeColor: '#475569',
    hint: 'Pacífico • Delantal gris de herrería',
  },
  aldeano_granjero: {
    id: 'aldeano_granjero',
    name: 'Aldeano Granjero',
    role: 'aldeano',
    icon: '🌾',
    badgeColor: '#eab308',
    hint: 'Pacífico • Sombrero de paja amarillo',
  },
  aldeano_bibliotecario: {
    id: 'aldeano_bibliotecario',
    name: 'Aldeano Bibliotecario',
    role: 'aldeano',
    icon: '📚',
    badgeColor: '#f8fafc',
    hint: 'Pacífico • Túnica blanca y roja',
  },
  aldeano_ciudadano: {
    id: 'aldeano_ciudadano',
    name: 'Aldeano Ciudadano',
    role: 'aldeano',
    icon: '🧑',
    badgeColor: '#38bdf8',
    hint: 'Pacífico • Habitante moderno de ciudad',
  },
  militar_moderno: {
    id: 'militar_moderno',
    name: 'Militar Moderno',
    role: 'militar',
    icon: '🪖',
    badgeColor: '#3f6212',
    hint: 'Uniforme táctico verde/camuflado • Patrulla y defiende',
  },
  hostil_mutante: {
    id: 'hostil_mutante',
    name: 'Mutante Tóxico',
    role: 'hostil',
    icon: '☣️',
    badgeColor: '#16a34a',
    hint: 'Amenaza opcional • Provoca Veneno (los Militares lo combaten)',
  },
};

export const NPC_LIST: NpcMeta[] = Object.values(NPC_CATALOG);

export interface LiveNpc {
  id: string;
  type: NpcId;
  meta: NpcMeta;
  mesh: THREE.Group;
  position: THREE.Vector3;
  targetPos: THREE.Vector3;
  yaw: number;
  waitTimer: number;
  hp: number;
  attackCooldown: number;
}

function nbox(w: number, h: number, d: number, color: number, x: number, y: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color }));
  m.position.set(x, y, z);
  return m;
}

/**
 * STRICTLY UPRIGHT (+Y) CHARACTER BUILDER:
 * - Feet rest at exact local y = 0.0
 * - Legs: y = 0.0 .. 0.62
 * - Torso & Arms: y = 0.62 .. 1.32
 * - Head & Helmet/Hat: y = 1.32 .. 1.80
 * - Faces +Z in local space; rotated ONLY via root.rotation.set(0, yaw, 0) (NEVER X or Z!).
 */
export function createUprightNpcMesh(type: NpcId): THREE.Group {
  const root = new THREE.Group();
  root.rotation.set(0, 0, 0);

  const isMilitary = type === 'militar_moderno';
  const isHostile = type === 'hostil_mutante';

  // 1. Boots & Legs (y = 0.0 .. 0.62)
  const bootColor = isMilitary ? 0x1c1917 : 0x3f2e21;
  const pantColor = isMilitary ? 0x3f6212 : isHostile ? 0x14532d : 0x334155;
  root.add(nbox(0.24, 0.16, 0.28, bootColor, -0.14, 0.08, 0.02));
  root.add(nbox(0.24, 0.16, 0.28, bootColor, 0.14, 0.08, 0.02));
  root.add(nbox(0.22, 0.46, 0.24, pantColor, -0.14, 0.39, 0));
  root.add(nbox(0.22, 0.46, 0.24, pantColor, 0.14, 0.39, 0));

  // 2. Torso & Arms (y = 0.62 .. 1.32)
  const torsoColor =
    type === 'aldeano_herrero'
      ? 0x78350f
      : type === 'aldeano_granjero'
      ? 0x65a30d
      : type === 'aldeano_bibliotecario'
      ? 0xf8fafc
      : type === 'aldeano_ciudadano'
      ? 0x0284c7
      : isMilitary
      ? 0x4d7c0f
      : 0x15803d;

  root.add(nbox(0.54, 0.7, 0.32, torsoColor, 0, 0.97, 0));
  // Left & Right Arms hanging vertically along sides
  root.add(nbox(0.18, 0.62, 0.2, torsoColor, -0.36, 0.95, 0));
  root.add(nbox(0.18, 0.62, 0.2, torsoColor, 0.36, 0.95, 0));

  // Profession / Tactical torso accents
  if (type === 'aldeano_herrero') {
    root.add(nbox(0.46, 0.56, 0.35, 0x334155, 0, 0.88, 0.01)); // dark blacksmith apron
  } else if (type === 'aldeano_bibliotecario') {
    root.add(nbox(0.56, 0.14, 0.35, 0xdc2626, 0, 0.72, 0)); // red scholar sash
  } else if (isMilitary) {
    // Tactical vest + camo patches + modern rifle held forward (+Z)
    root.add(nbox(0.56, 0.52, 0.36, 0x365314, 0, 0.98, 0));
    root.add(nbox(0.18, 0.18, 0.38, 0x1e293b, 0, 0.92, 0.01)); // chest pouch
    root.add(nbox(0.1, 0.12, 0.78, 0x0f172a, 0.36, 0.96, 0.36)); // modern tactical rifle
  }

  // 3. Head & Eyes facing +Z (y = 1.32 .. 1.76)
  const skinColor = isHostile ? 0x84cc16 : 0xfde68a;
  root.add(nbox(0.46, 0.44, 0.46, skinColor, 0, 1.54, 0));
  root.add(nbox(0.08, 0.08, 0.05, isHostile ? 0xdc2626 : 0x0f172a, -0.1, 1.56, 0.22));
  root.add(nbox(0.08, 0.08, 0.05, isHostile ? 0xdc2626 : 0x0f172a, 0.1, 1.56, 0.22));

  // 4. Hats & Tactical Helmet (y >= 1.72)
  if (type === 'aldeano_granjero') {
    root.add(nbox(0.76, 0.08, 0.76, 0xfacc15, 0, 1.78, 0));
    root.add(nbox(0.48, 0.18, 0.48, 0xeab308, 0, 1.88, 0));
  } else if (type === 'aldeano_bibliotecario') {
    root.add(nbox(0.52, 0.14, 0.52, 0xb91c1c, 0, 1.8, 0));
  } else if (isMilitary) {
    // Modern tactical helmet + visor goggles
    root.add(nbox(0.52, 0.22, 0.52, 0x365314, 0, 1.77, 0));
    root.add(nbox(0.44, 0.1, 0.08, 0x0f172a, 0, 1.72, 0.25));
  }

  return root;
}
