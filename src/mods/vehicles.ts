import * as THREE from 'three';
import { VehicleId } from '../types';

export type VehicleDomain = 'land' | 'water' | 'air';

export interface VehicleMeta {
  id: VehicleId;
  name: string;
  domain: VehicleDomain;
  speed: number;
  nitroMultiplier: number;
  hasNitro: boolean;
  icon: string;
  hint: string;
}

export const VEHICLE_CATALOG: Record<VehicleId, VehicleMeta> = {
  carro_urbano: {
    id: 'carro_urbano',
    name: 'Carro Urbano',
    domain: 'land',
    speed: 14,
    nitroMultiplier: 1.5,
    hasNitro: true,
    icon: '🚙',
    hint: 'Auto cómodo para explorar caminos y ciudades',
  },
  super_car: {
    id: 'super_car',
    name: 'Super Car Turbo',
    domain: 'land',
    speed: 20,
    nitroMultiplier: 2.1,
    hasNitro: true,
    icon: '🏎️',
    hint: 'Deportivo veloz con botón Turbo/Nitro',
  },
  avion: {
    id: 'avion',
    name: 'Avión Pilotable',
    domain: 'air',
    speed: 21,
    nitroMultiplier: 1.6,
    hasNitro: true,
    icon: '✈️',
    hint: 'Despega, sube, baja y vuela sobre el océano',
  },
  barco: {
    id: 'barco',
    name: 'Barco',
    domain: 'water',
    speed: 11,
    nitroMultiplier: 1.4,
    hasNitro: true,
    icon: '⛵',
    hint: 'Colócalo en el agua para navegar el océano',
  },
};

export const VEHICLE_LIST: VehicleMeta[] = Object.values(VEHICLE_CATALOG);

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
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color }));
  m.position.set(x, y, z);
  return m;
}

export function createVehicleMesh(type: VehicleId): THREE.Group {
  const g = new THREE.Group();

  if (type === 'barco') {
    g.add(vbox(1.7, 0.55, 3.6, 0x92400e, 0, 0.35, 0));
    g.add(vbox(1.4, 0.35, 3.1, 0xb45309, 0, 0.62, 0));
    g.add(vbox(0.16, 2.8, 0.16, 0x78350f, 0, 1.9, 0));
    g.add(vbox(1.9, 1.6, 0.12, 0xf8fafc, 0, 2.1, 0.16));
    g.add(vbox(0.65, 0.3, 0.1, 0xef4444, 0, 3.15, 0));
    return g;
  }

  if (type === 'carro_urbano' || type === 'super_car') {
    const isSuper = type === 'super_car';
    const bodyColor = isSuper ? 0xef4444 : 0x2563eb;
    const h = isSuper ? 0.52 : 0.72;
    g.add(vbox(1.75, h, 3.25, bodyColor, 0, 0.55, 0));
    g.add(vbox(1.42, isSuper ? 0.44 : 0.62, 1.55, 0xbae6fd, 0, 0.55 + h * 0.8, 0.15));
    // Headlights
    g.add(vbox(0.32, 0.18, 0.1, 0xfef08a, -0.58, 0.56, -1.64));
    g.add(vbox(0.32, 0.18, 0.1, 0xfef08a, 0.58, 0.56, -1.64));
    if (isSuper) {
      g.add(vbox(1.88, 0.14, 0.36, 0x0f172a, 0, 1.15, 1.45));
      g.add(vbox(0.36, 0.08, 3.27, 0xfacc15, 0, 0.85, 0));
    }
    for (const wx of [-0.92, 0.92]) {
      for (const wz of [-1.05, 1.05]) {
        g.add(vbox(0.32, 0.52, 0.52, 0x0f172a, wx, 0.3, wz));
      }
    }
    return g;
  }

  // Avión pilotable
  g.add(vbox(0.92, 0.86, 4.3, 0xf8fafc, 0, 0.8, 0));
  g.add(vbox(0.76, 0.45, 1.15, 0x38bdf8, 0, 1.25, -0.4));
  g.add(vbox(5.0, 0.16, 1.35, 0xef4444, 0, 0.8, 0.15));
  g.add(vbox(1.9, 0.14, 0.65, 0xf8fafc, 0, 0.9, 1.9));
  g.add(vbox(0.16, 1.05, 0.72, 0xef4444, 0, 1.38, 1.9));
  // Propeller
  g.add(vbox(1.5, 0.16, 0.12, 0x1e293b, 0, 0.8, -2.2));
  return g;
}
