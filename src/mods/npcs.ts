import * as THREE from 'three';
import { NpcId } from '../types';

export interface NpcMeta {
  id: NpcId;
  name: string;
  role: 'aldeano' | 'guerrero_aliado' | 'guerrero_enemigo';
  icon: string;
  eggColor: string;
  hint: string;
}

export const NPC_CATALOG: Record<NpcId, NpcMeta> = {
  aldeano_herrero: {
    id: 'aldeano_herrero',
    name: 'Aldeano Herrero',
    role: 'aldeano',
    icon: '⚒️',
    eggColor: '#475569',
    hint: 'Pacífico • Delantal gris oscuro, explora tu pueblo',
  },
  aldeano_granjero: {
    id: 'aldeano_granjero',
    name: 'Aldeano Granjero',
    role: 'aldeano',
    icon: '🌾',
    eggColor: '#eab308',
    hint: 'Pacífico • Sombrero de paja amarillo',
  },
  aldeano_bibliotecario: {
    id: 'aldeano_bibliotecario',
    name: 'Aldeano Bibliotecario',
    role: 'aldeano',
    icon: '📚',
    eggColor: '#f8fafc',
    hint: 'Pacífico • Túnica blanca y roja',
  },
  aldeano_constructor: {
    id: 'aldeano_constructor',
    name: 'Aldeano Constructor',
    role: 'aldeano',
    icon: '🦺',
    eggColor: '#f97316',
    hint: 'Pacífico • Chaleco naranja y casco amarillo',
  },
  guerrero_caballero: {
    id: 'guerrero_caballero',
    name: 'Guerrero Caballero',
    role: 'guerrero_aliado',
    icon: '🛡️',
    eggColor: '#2563eb',
    hint: 'Guerrero aliado • Solo combate si sacas guerreros enemigos',
  },
  guerrero_enemigo: {
    id: 'guerrero_enemigo',
    name: 'Guerrero Enemigo',
    role: 'guerrero_enemigo',
    icon: '⚔️',
    eggColor: '#dc2626',
    hint: 'Guerrero enemigo • Solo aparece si decides sacarlo',
  },
};

export const VILLAGER_LIST: NpcMeta[] = [
  NPC_CATALOG.aldeano_herrero,
  NPC_CATALOG.aldeano_granjero,
  NPC_CATALOG.aldeano_bibliotecario,
  NPC_CATALOG.aldeano_constructor,
];

export const WARRIOR_LIST: NpcMeta[] = [
  NPC_CATALOG.guerrero_caballero,
  NPC_CATALOG.guerrero_enemigo,
];

export interface LiveNpc {
  id: string;
  type: NpcId;
  meta: NpcMeta;
  mesh: THREE.Group;
  position: THREE.Vector3;
  targetPos: THREE.Vector3;
  waitTimer: number;
  hp: number;
  attackCooldown: number;
}

function nbox(w: number, h: number, d: number, color: number, x: number, y: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color }));
  m.position.set(x, y, z);
  return m;
}

export function createNpcMesh(type: NpcId): THREE.Group {
  const g = new THREE.Group();

  // Legs
  const legColor =
    type === 'guerrero_caballero'
      ? 0x1e40af
      : type === 'guerrero_enemigo'
      ? 0x450a0a
      : 0x5c4033;
  g.add(nbox(0.22, 0.55, 0.24, legColor, -0.14, 0.275, 0));
  g.add(nbox(0.22, 0.55, 0.24, legColor, 0.14, 0.275, 0));

  // Skin head
  const skinColor = type === 'guerrero_enemigo' ? 0xd6d3d1 : 0xfde68a;
  g.add(nbox(0.46, 0.46, 0.46, skinColor, 0, 1.46, 0));
  // Eyes
  g.add(nbox(0.08, 0.08, 0.05, 0x0f172a, -0.1, 1.5, -0.22));
  g.add(nbox(0.08, 0.08, 0.05, 0x0f172a, 0.1, 1.5, -0.22));

  if (type === 'aldeano_herrero') {
    // Brown tunic + dark/gray blacksmith apron
    g.add(nbox(0.54, 0.68, 0.34, 0x78350f, 0, 0.89, 0));
    g.add(nbox(0.48, 0.55, 0.38, 0x334155, 0, 0.82, -0.02));
  } else if (type === 'aldeano_granjero') {
    // Farmer tunic + wide yellow straw hat!
    g.add(nbox(0.54, 0.68, 0.34, 0x65a30d, 0, 0.89, 0));
    g.add(nbox(0.76, 0.1, 0.76, 0xfacc15, 0, 1.72, 0));
    g.add(nbox(0.46, 0.2, 0.46, 0xeab308, 0, 1.84, 0));
  } else if (type === 'aldeano_bibliotecario') {
    // White robe + red academic trim/hat
    g.add(nbox(0.54, 0.72, 0.36, 0xf8fafc, 0, 0.89, 0));
    g.add(nbox(0.56, 0.14, 0.38, 0xdc2626, 0, 0.66, 0));
    g.add(nbox(0.52, 0.16, 0.52, 0xb91c1c, 0, 1.74, 0));
  } else if (type === 'aldeano_constructor') {
    // High-vis orange vest + yellow hard hat
    g.add(nbox(0.54, 0.68, 0.34, 0xf97316, 0, 0.89, 0));
    g.add(nbox(0.56, 0.1, 0.36, 0xfef08a, 0, 0.85, 0));
    g.add(nbox(0.54, 0.2, 0.54, 0xfacc15, 0, 1.74, 0));
  } else if (type === 'guerrero_caballero') {
    // Blue & silver knight with sword & shield
    g.add(nbox(0.58, 0.7, 0.38, 0x2563eb, 0, 0.89, 0));
    g.add(nbox(0.52, 0.22, 0.52, 0xcbd5e1, 0, 1.73, 0));
    g.add(nbox(0.12, 0.12, 0.9, 0xe2e8f0, 0.38, 0.92, -0.35)); // sword
    g.add(nbox(0.12, 0.5, 0.42, 0x60a5fa, -0.38, 0.9, -0.1)); // shield
  } else {
    // Guerrero Enemigo (dark crimson + axe)
    g.add(nbox(0.58, 0.7, 0.38, 0x991b1b, 0, 0.89, 0));
    g.add(nbox(0.52, 0.2, 0.52, 0x1e293b, 0, 1.72, 0));
    g.add(nbox(0.12, 0.12, 0.92, 0xef4444, 0.38, 0.92, -0.35)); // axe
  }

  return g;
}
