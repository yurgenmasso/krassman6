import * as THREE from 'three';
import { Resources, VehicleDomain, VehicleId } from '../types';

export interface VehicleMeta {
  id: VehicleId;
  name: string;
  era: number;
  domain: VehicleDomain;
  speed: number;
  nitroMultiplier: number;
  hasNitro: boolean;
  hasCannon: boolean;
  icon: string;
  cost: Partial<Resources>;
}

export const VEHICLE_CATALOG: Record<VehicleId, VehicleMeta> = {
  barco_remo: {
    id: 'barco_remo',
    name: 'Barco de Vela',
    era: 2,
    domain: 'water',
    speed: 7.5,
    nitroMultiplier: 1.2,
    hasNitro: false,
    hasCannon: false,
    icon: '⛵',
    cost: { wood: 30 },
  },
  galeon: {
    id: 'galeon',
    name: 'Galeón',
    era: 4,
    domain: 'water',
    speed: 9.5,
    nitroMultiplier: 1.3,
    hasNitro: false,
    hasCannon: true,
    icon: '🏴‍☠️',
    cost: { wood: 55, metal: 20 },
  },
  barco_vapor: {
    id: 'barco_vapor',
    name: 'Barco de Vapor',
    era: 5,
    domain: 'water',
    speed: 12,
    nitroMultiplier: 1.4,
    hasNitro: true,
    hasCannon: true,
    icon: '🚢',
    cost: { wood: 40, metal: 45, energy: 15 },
  },
  auto_clasico: {
    id: 'auto_clasico',
    name: 'Auto Clásico',
    era: 5,
    domain: 'land',
    speed: 11,
    nitroMultiplier: 1.4,
    hasNitro: false,
    hasCannon: false,
    icon: '🚗',
    cost: { metal: 35, energy: 10 },
  },
  carro_urbano: {
    id: 'carro_urbano',
    name: 'Carro Urbano',
    era: 6,
    domain: 'land',
    speed: 14,
    nitroMultiplier: 1.6,
    hasNitro: true,
    hasCannon: false,
    icon: '🚙',
    cost: { metal: 45, energy: 20 },
  },
  tanque: {
    id: 'tanque',
    name: 'Tanque',
    era: 6,
    domain: 'land',
    speed: 9.5,
    nitroMultiplier: 1.2,
    hasNitro: false,
    hasCannon: true,
    icon: '🪖',
    cost: { metal: 75, energy: 30 },
  },
  avion_clasico: {
    id: 'avion_clasico',
    name: 'Avión Clásico',
    era: 6,
    domain: 'air',
    speed: 16,
    nitroMultiplier: 1.4,
    hasNitro: true,
    hasCannon: false,
    icon: '✈️',
    cost: { wood: 30, metal: 65, energy: 35 },
  },
  caza: {
    id: 'caza',
    name: 'Caza Reactor',
    era: 7,
    domain: 'air',
    speed: 22,
    nitroMultiplier: 1.65,
    hasNitro: true,
    hasCannon: true,
    icon: '🛩️',
    cost: { metal: 95, energy: 65 },
  },
  super_car: {
    id: 'super_car',
    name: 'Super Car Turbo',
    era: 8,
    domain: 'land',
    speed: 19,
    nitroMultiplier: 2.1,
    hasNitro: true,
    hasCannon: false,
    icon: '🏎️',
    cost: { metal: 85, energy: 60 },
  },
  dron: {
    id: 'dron',
    name: 'Dron Táctico',
    era: 8,
    domain: 'air',
    speed: 18,
    nitroMultiplier: 1.5,
    hasNitro: true,
    hasCannon: true,
    icon: '🛸',
    cost: { metal: 65, energy: 75 },
  },
  avion_hipersonico: {
    id: 'avion_hipersonico',
    name: 'Avión Hipersónico',
    era: 9,
    domain: 'air',
    speed: 28,
    nitroMultiplier: 1.8,
    hasNitro: true,
    hasCannon: true,
    icon: '🚀',
    cost: { metal: 120, energy: 110 },
  },
};

export interface LiveVehicle {
  id: string;
  type: VehicleId;
  meta: VehicleMeta;
  mesh: THREE.Group;
  position: THREE.Vector3;
  yaw: number;
  speed: number;
  nitroActive: boolean;
  nitroEnergy: number;
}

function vbox(w: number, h: number, d: number, color: number, x: number, y: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
  m.position.set(x, y, z);
  return m;
}

export function createVehicleMesh(type: VehicleId): THREE.Group {
  const g = new THREE.Group();

  if (type === 'barco_remo' || type === 'galeon' || type === 'barco_vapor') {
    const hullColor = type === 'barco_vapor' ? 0x334155 : 0x92400e;
    const len = type === 'barco_remo' ? 2.8 : 4.2;
    const wid = type === 'barco_remo' ? 1.4 : 1.9;
    g.add(vbox(wid, 0.55, len, hullColor, 0, 0.35, 0));
    g.add(vbox(wid * 0.82, 0.35, len * 0.85, 0xb45309, 0, 0.65, 0));

    if (type === 'barco_vapor') {
      g.add(vbox(0.55, 1.8, 0.55, 0x1e293b, 0, 1.5, 0.3));
      g.add(vbox(0.62, 0.25, 0.62, 0xdc2626, 0, 2.2, 0.3));
      g.add(vbox(1.3, 0.7, 1.3, 0xf8fafc, 0, 1.15, -0.6));
    } else {
      // Mast + Sail
      g.add(vbox(0.18, 2.8, 0.18, 0x78350f, 0, 1.9, 0));
      g.add(vbox(type === 'galeon' ? 2.2 : 1.5, 1.6, 0.12, 0xf8fafc, 0, 2.1, 0.15));
      if (type === 'galeon') {
        g.add(vbox(0.9, 0.4, 0.1, 0x2563eb, 0, 3.3, 0));
      }
    }
    return g;
  }

  if (type === 'auto_clasico' || type === 'carro_urbano' || type === 'super_car' || type === 'tanque') {
    const bodyColor =
      type === 'super_car'
        ? 0xef4444
        : type === 'carro_urbano'
        ? 0x2563eb
        : type === 'tanque'
        ? 0x3f6212
        : 0xd97706;

    if (type === 'tanque') {
      g.add(vbox(2.1, 0.75, 3.0, bodyColor, 0, 0.6, 0));
      g.add(vbox(0.45, 0.55, 3.1, 0x1e293b, -1.05, 0.35, 0));
      g.add(vbox(0.45, 0.55, 3.1, 0x1e293b, 1.05, 0.35, 0));
      g.add(vbox(1.3, 0.65, 1.4, 0x4d7c0f, 0, 1.25, 0.1));
      g.add(vbox(0.24, 0.24, 2.1, 0x1e293b, 0, 1.28, -1.3));
    } else {
      const h = type === 'super_car' ? 0.52 : 0.7;
      g.add(vbox(1.75, h, 3.2, bodyColor, 0, 0.55, 0));
      // Cabin
      g.add(vbox(1.42, type === 'super_car' ? 0.45 : 0.62, 1.55, 0xbae6fd, 0, 0.55 + h * 0.8, 0.15));
      if (type === 'super_car') {
        // Spoiler + Neon stripe
        g.add(vbox(1.85, 0.14, 0.35, 0x0f172a, 0, 1.15, 1.45));
        g.add(vbox(0.35, 0.08, 3.22, 0xfacc15, 0, 0.85, 0));
      }
      // 4 wheels
      for (const wx of [-0.92, 0.92]) {
        for (const wz of [-1.05, 1.05]) {
          g.add(vbox(0.32, 0.52, 0.52, 0x0f172a, wx, 0.3, wz));
        }
      }
    }
    return g;
  }

  // Air vehicles: avion_clasico, caza, dron, avion_hipersonico
  if (type === 'dron') {
    g.add(vbox(1.2, 0.35, 1.2, 0x4f46e5, 0, 0.5, 0));
    g.add(vbox(2.4, 0.12, 0.25, 0x1e293b, 0, 0.58, 0));
    g.add(vbox(0.25, 0.12, 2.4, 0x1e293b, 0, 0.58, 0));
    for (const [rx, rz] of [[-1.1, 0], [1.1, 0], [0, -1.1], [0, 1.1]]) {
      g.add(vbox(0.55, 0.08, 0.55, 0x22d3ee, rx, 0.7, rz));
    }
    return g;
  }

  const fuselageColor =
    type === 'avion_hipersonico' ? 0x06b6d4 : type === 'caza' ? 0x64748b : 0xe2e8f0;
  const accentColor =
    type === 'avion_hipersonico' ? 0x22d3ee : type === 'caza' ? 0xfacc15 : 0xdc2626;

  g.add(vbox(0.9, 0.85, 4.2, fuselageColor, 0, 0.8, 0));
  g.add(vbox(0.75, 0.45, 1.1, 0x38bdf8, 0, 1.25, -0.4));
  // Wings
  g.add(vbox(type === 'avion_hipersonico' ? 5.2 : 4.6, 0.16, 1.4, accentColor, 0, 0.8, 0.15));
  // Tail
  g.add(vbox(1.8, 0.14, 0.65, fuselageColor, 0, 0.9, 1.85));
  g.add(vbox(0.16, 1.0, 0.7, accentColor, 0, 1.35, 1.85));
  return g;
}
