import * as THREE from 'three';
import { VehicleId } from '../types';

export interface VehicleMeta {
  id: VehicleId;
  name: string;
  domain: 'land' | 'air';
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
    hint: 'Auto moderno (usa gasolina en Supervivencia)',
  },
  super_car: {
    id: 'super_car',
    name: 'Super Car Turbo',
    domain: 'land',
    speed: 21,
    nitroMultiplier: 2.0,
    hasNitro: true,
    icon: '🏎️',
    hint: 'Deportivo veloz con botón Turbo/Nitro',
  },
  avion: {
    id: 'avion',
    name: 'Avión Pilotable',
    domain: 'air',
    speed: 22,
    nitroMultiplier: 1.6,
    hasNitro: true,
    icon: '✈️',
    hint: 'Despega, sube, baja y vuela por el mundo infinito',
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
  fuel: number; // 0..100
  nitroActive: boolean;
}

function vbox(w: number, h: number, d: number, color: number, x: number, y: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color }));
  m.position.set(x, y, z);
  return m;
}

export function createVehicleMesh(type: VehicleId): THREE.Group {
  const g = new THREE.Group();

  if (type === 'carro_urbano' || type === 'super_car') {
    const isSuper = type === 'super_car';
    const h = isSuper ? 0.52 : 0.72;
    g.add(vbox(1.75, h, 3.25, isSuper ? 0xef4444 : 0x2563eb, 0, 0.55, 0));
    g.add(vbox(1.42, isSuper ? 0.44 : 0.62, 1.55, 0xbae6fd, 0, 0.55 + h * 0.8, 0.15));
    g.add(vbox(0.32, 0.18, 0.1, 0xfef08a, -0.58, 0.56, -1.64));
    g.add(vbox(0.32, 0.18, 0.1, 0xfef08a, 0.58, 0.56, -1.64));
    if (isSuper) {
      g.add(vbox(1.88, 0.14, 0.36, 0x0f172a, 0, 1.15, 1.45));
      g.add(vbox(0.36, 0.08, 3.27, 0xfacc15, 0, 0.85, 0));
    }
    for (const wx of [-0.92, 0.92])
      for (const wz of [-1.05, 1.05])
        g.add(vbox(0.32, 0.52, 0.52, 0x0f172a, wx, 0.3, wz));
    return g;
  }

  // Avión pilotable
  g.add(vbox(0.92, 0.86, 4.3, 0xf8fafc, 0, 0.8, 0));
  g.add(vbox(0.76, 0.45, 1.15, 0x38bdf8, 0, 1.25, -0.4));
  g.add(vbox(5.0, 0.16, 1.35, 0xef4444, 0, 0.8, 0.15));
  g.add(vbox(1.9, 0.14, 0.65, 0xf8fafc, 0, 0.9, 1.9));
  g.add(vbox(0.16, 1.05, 0.72, 0xef4444, 0, 1.38, 1.9));
  g.add(vbox(1.5, 0.16, 0.12, 0x1e293b, 0, 0.8, -2.2));
  return g;
}
