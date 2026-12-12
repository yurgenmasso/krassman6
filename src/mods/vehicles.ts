import * as THREE from 'three';
import { ChestSlotEntry, VehicleId } from '../types';
import { TRUCK_CARGO_SLOTS } from '../config/version';

export interface VehicleMeta {
  id: VehicleId;
  name: string;
  domain: 'land' | 'air' | 'water';
  speed: number;
  nitroMultiplier: number;
  hasNitro: boolean;
  canDropNuke?: boolean;
  maxNukeAmmo?: number;
  cargoSlots?: number;
  maxPassengers: number;
  seatOffsets: Array<[number, number, number]>;
  icon: string;
  hint: string;
}

export const VEHICLE_CATALOG: Record<VehicleId, VehicleMeta> = {
  camion_carga: {
    id: 'camion_carga',
    name: 'Camión de Carga',
    domain: 'land',
    speed: 14,
    nitroMultiplier: 1.4,
    hasNitro: true,
    cargoSlots: TRUCK_CARGO_SLOTS,
    maxPassengers: 2,
    seatOffsets: [
      [0.48, 0.72, -1.65],
      [-0.48, 0.72, -1.65],
    ],
    icon: '🚚',
    hint: 'Camión grande con baúl interactivo de 50 stacks (×64) y cabina para pasajeros',
  },
  avion_nuclear: {
    id: 'avion_nuclear',
    name: 'Avión Nuclear',
    domain: 'air',
    speed: 25,
    nitroMultiplier: 1.6,
    hasNitro: true,
    canDropNuke: true,
    maxNukeAmmo: 1,
    maxPassengers: 0,
    seatOffsets: [],
    icon: '✈️',
    hint: 'Lleva 1 bomba nuclear: tras soltarla debes aterrizar para recargar otra',
  },
  avion_pasajeros: {
    id: 'avion_pasajeros',
    name: 'Avión de Pasajeros',
    domain: 'air',
    speed: 23,
    nitroMultiplier: 1.5,
    hasNitro: true,
    maxPassengers: 6,
    seatOffsets: [
      [-0.45, 0.85, -1.2],
      [0.45, 0.85, -1.2],
      [-0.45, 0.85, 0.0],
      [0.45, 0.85, 0.0],
      [-0.45, 0.85, 1.2],
      [0.45, 0.85, 1.2],
    ],
    icon: '🛫',
    hint: 'Aeronave comercial grande con 6 asientos para transportar personas',
  },
  carro_urbano: {
    id: 'carro_urbano',
    name: 'Carro',
    domain: 'land',
    speed: 18,
    nitroMultiplier: 1.55,
    hasNitro: true,
    maxPassengers: 3,
    seatOffsets: [
      [0.42, 0.55, -0.15],
      [-0.42, 0.55, 0.55],
      [0.42, 0.55, 0.55],
    ],
    icon: '🚙',
    hint: 'Automóvil ágil con Turbo y 3 asientos para pasajeros',
  },
  bus: {
    id: 'bus',
    name: 'Bus',
    domain: 'land',
    speed: 15,
    nitroMultiplier: 1.38,
    hasNitro: true,
    maxPassengers: 8,
    seatOffsets: [
      [-0.55, 0.68, -1.6],
      [0.55, 0.68, -1.6],
      [-0.55, 0.68, -0.4],
      [0.55, 0.68, -0.4],
      [-0.55, 0.68, 0.8],
      [0.55, 0.68, 0.8],
      [-0.55, 0.68, 2.0],
      [0.55, 0.68, 2.0],
    ],
    icon: '🚌',
    hint: 'Autobús urbano grande con 8 asientos para transportar personas',
  },
  // Legacy entries kept for saved-world backward compatibility
  carro_deportivo: {
    id: 'carro_deportivo',
    name: 'Carro Deportivo',
    domain: 'land',
    speed: 22,
    nitroMultiplier: 1.9,
    hasNitro: true,
    maxPassengers: 1,
    seatOffsets: [[0.42, 0.5, 0.1]],
    icon: '🏎️',
    hint: 'Superdeportivo aerodinámico con alerón y Turbo',
  },
  barco_carga: {
    id: 'barco_carga',
    name: 'Barco de Carga',
    domain: 'water',
    speed: 13,
    nitroMultiplier: 1.35,
    hasNitro: true,
    maxPassengers: 4,
    seatOffsets: [
      [-0.6, 1.5, 2.2],
      [0.6, 1.5, 2.2],
      [-0.6, 1.5, 3.0],
      [0.6, 1.5, 3.0],
    ],
    icon: '🚢',
    hint: 'Gran buque oceánico con cubierta llena de contenedores',
  },
};

/**
 * Exact 5-vehicle catalog for Krassman 2.3.0:
 * 1. Camión de Carga, 2. Avión Nuclear, 3. Avión de Pasajeros, 4. Carro, 5. Bus
 */
export const VEHICLE_LIST: VehicleMeta[] = [
  VEHICLE_CATALOG.camion_carga,
  VEHICLE_CATALOG.avion_nuclear,
  VEHICLE_CATALOG.avion_pasajeros,
  VEHICLE_CATALOG.carro_urbano,
  VEHICLE_CATALOG.bus,
];

export interface LiveVehicle {
  id: string;
  type: VehicleId;
  meta: VehicleMeta;
  mesh: THREE.Group;
  position: THREE.Vector3;
  yaw: number;
  speed: number;
  fuel: number;
  nitroActive: boolean;
  nukeAmmo: number; // 1 when loaded on Avión Nuclear, 0 after drop until landed & reloaded!
  cargo: ChestSlotEntry[]; // Up to 50 stacks of 64 for Camión de Carga
  passengerIds: string[]; // IDs of mounted NPCs traveling inside the vehicle
}

function box(w: number, h: number, d: number, color: number, x: number, y: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color }));
  m.position.set(x, y, z);
  return m;
}

function wheel(radius: number, width: number, x: number, y: number, z: number): THREE.Group {
  const wg = new THREE.Group();
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 12),
    new THREE.MeshBasicMaterial({ color: 0x0f172a })
  );
  tire.rotation.z = Math.PI / 2;
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.55, radius * 0.55, width + 0.02, 10),
    new THREE.MeshBasicMaterial({ color: 0xcbd5e1 })
  );
  rim.rotation.z = Math.PI / 2;
  wg.add(tire, rim);
  wg.position.set(x, y, z);
  return wg;
}

export function createVehicleMesh(type: VehicleId): THREE.Group {
  const g = new THREE.Group();

  if (type === 'camion_carga') {
    // Large Heavy Cargo Truck: armored cab in front (-Z) + big interactive 50-stack cargo box in back (+Z)
    g.add(box(2.3, 0.35, 6.4, 0x1e293b, 0, 0.55, 0)); // steel chassis frame
    // Front Cab (bright red/orange industrial cab)
    g.add(box(2.2, 1.55, 2.0, 0xdc2626, 0, 1.48, -2.05));
    g.add(box(2.05, 0.65, 0.14, 0x7dd3fc, 0, 1.72, -3.02)); // windshield
    g.add(box(0.36, 0.22, 0.1, 0xfef08a, -0.78, 0.95, -3.08)); // headlights
    g.add(box(0.36, 0.22, 0.1, 0xfef08a, 0.78, 0.95, -3.08));
    // Rear Interactive Cargo Container (50-stack trunk!)
    g.add(box(2.35, 2.05, 4.05, 0xe2e8f0, 0, 1.75, 1.08));
    g.add(box(2.4, 0.24, 4.1, 0xf59e0b, 0, 1.75, 1.08)); // cargo stripe
    g.add(box(2.1, 1.7, 0.12, 0x475569, 0, 1.68, 3.1)); // rear cargo doors
    g.add(box(0.36, 0.16, 0.1, 0xef4444, -0.82, 0.85, 3.16)); // taillights
    g.add(box(0.36, 0.16, 0.1, 0xef4444, 0.82, 0.85, 3.16));
    // 6 heavy truck wheels
    for (const wx of [-1.18, 1.18]) {
      for (const wz of [-2.1, 0.9, 2.25]) {
        g.add(wheel(0.46, 0.34, wx, 0.46, wz));
      }
    }
    return g;
  }

  if (type === 'bus') {
    // Large Urban Passenger Bus with panoramic windows, yellow/blue livery & interior seats!
    g.add(box(2.35, 0.36, 7.2, 0x1e293b, 0, 0.52, 0)); // lower chassis
    g.add(box(2.32, 0.95, 7.1, 0xeab308, 0, 1.15, 0)); // lower yellow body
    g.add(box(2.34, 0.22, 7.14, 0x2563eb, 0, 1.22, 0)); // blue accent stripe
    g.add(box(2.32, 0.32, 7.1, 0xf8fafc, 0, 2.68, 0)); // white roof
    // Side window pillars & panoramic glass
    g.add(box(2.26, 0.98, 6.7, 0x7dd3fc, 0, 2.08, 0));
    for (const pz of [-3.4, -1.8, -0.2, 1.4, 3.4]) {
      g.add(box(2.36, 1.05, 0.24, 0xeab308, 0, 2.08, pz));
    }
    // Front windshield + destination board + headlights/taillights
    g.add(box(2.05, 0.9, 0.14, 0x38bdf8, 0, 2.05, -3.56));
    g.add(box(1.5, 0.26, 0.12, 0x0f172a, 0, 2.62, -3.56));
    g.add(box(0.36, 0.2, 0.1, 0xfef08a, -0.82, 0.92, -3.58));
    g.add(box(0.36, 0.2, 0.1, 0xfef08a, 0.82, 0.92, -3.58));
    g.add(box(0.36, 0.18, 0.1, 0xdc2626, -0.82, 0.92, 3.58));
    g.add(box(0.36, 0.18, 0.1, 0xdc2626, 0.82, 0.92, 3.58));
    // 4 bus wheels
    for (const wx of [-1.18, 1.18]) {
      for (const wz of [-2.2, 2.2]) {
        g.add(wheel(0.44, 0.34, wx, 0.44, wz));
      }
    }
    return g;
  }

  if (type === 'carro_urbano' || type === 'carro_deportivo') {
    const sport = type === 'carro_deportivo';
    const bodyCol = sport ? 0xef4444 : 0x0284c7;
    g.add(box(1.85, sport ? 0.46 : 0.6, 3.5, bodyCol, 0, 0.52, 0));
    const cabin = box(1.52, sport ? 0.44 : 0.56, 1.65, 0x1e293b, 0, sport ? 0.92 : 1.05, 0.15);
    g.add(cabin);
    const glass = box(1.46, 0.48, 0.12, 0x7dd3fc, 0, sport ? 0.9 : 1.02, -0.68);
    glass.rotation.x = 0.45;
    g.add(glass);
    g.add(box(0.34, 0.16, 0.1, 0xfef08a, -0.62, 0.55, -1.76));
    g.add(box(0.34, 0.16, 0.1, 0xfef08a, 0.62, 0.55, -1.76));
    g.add(box(0.38, 0.14, 0.1, 0xdc2626, -0.62, 0.58, 1.76));
    g.add(box(0.38, 0.14, 0.1, 0xdc2626, 0.62, 0.58, 1.76));
    if (sport) {
      g.add(box(1.9, 0.1, 0.38, 0x0f172a, 0, 1.08, 1.58));
      g.add(box(0.3, 0.05, 3.52, 0xfacc15, 0, 0.76, 0));
    }
    for (const wx of [-0.95, 0.95])
      for (const wz of [-1.12, 1.12])
        g.add(wheel(0.36, 0.28, wx, 0.36, wz));
    return g;
  }

  if (type === 'barco_carga') {
    g.add(box(3.4, 0.85, 8.6, 0x991b1b, 0, 0.42, 0));
    g.add(box(3.6, 0.65, 8.8, 0x1e293b, 0, 1.1, 0));
    const bow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 1.8, 1.8, 4),
      new THREE.MeshBasicMaterial({ color: 0x1e293b })
    );
    bow.rotation.x = -Math.PI / 2;
    bow.rotation.z = Math.PI / 4;
    bow.position.set(0, 1.0, -5.0);
    g.add(bow);
    g.add(box(2.8, 2.2, 1.8, 0xf8fafc, 0, 2.4, 2.9));
    g.add(box(2.85, 0.35, 0.2, 0x38bdf8, 0, 3.1, 1.98));
    g.add(box(1.35, 1.1, 2.2, 0x2563eb, -0.78, 1.95, -0.4));
    g.add(box(1.35, 1.1, 2.2, 0xea580c, 0.78, 1.95, -0.4));
    g.add(box(1.35, 1.1, 2.2, 0x16a34a, -0.78, 1.95, -2.8));
    g.add(box(1.35, 1.1, 2.2, 0xeab308, 0.78, 1.95, -2.8));
    return g;
  }

  if (type === 'avion_nuclear') {
    const fuselage = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.58, 5.8, 12),
      new THREE.MeshBasicMaterial({ color: 0x334155 })
    );
    fuselage.rotation.x = Math.PI / 2;
    fuselage.position.y = 1.0;
    g.add(fuselage);

    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 1.5, 12),
      new THREE.MeshBasicMaterial({ color: 0x1e293b })
    );
    nose.rotation.x = -Math.PI / 2;
    nose.position.set(0, 1.0, -3.65);
    g.add(nose);

    const leftWing = box(3.4, 0.14, 1.8, 0x475569, -1.8, 0.98, 0.3);
    leftWing.rotation.y = 0.28;
    const rightWing = box(3.4, 0.14, 1.8, 0x475569, 1.8, 0.98, 0.3);
    rightWing.rotation.y = -0.28;
    g.add(leftWing, rightWing);

    g.add(box(0.66, 0.42, 1.35, 0x38bdf8, 0, 1.42, -1.2));
    g.add(box(0.2, 1.15, 0.95, 0xeab308, 0, 1.65, 2.3));
    return g;
  }

  // Avión de Pasajeros
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.75, 7.2, 16),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc })
  );
  body.rotation.x = Math.PI / 2;
  body.position.y = 1.3;
  g.add(body);

  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc })
  );
  nose.scale.set(1, 0.9, 1.5);
  nose.position.set(0, 1.3, -3.6);
  g.add(nose);

  g.add(box(1.54, 0.18, 7.0, 0x0284c7, 0, 1.35, 0));
  g.add(box(0.95, 0.32, 0.65, 0x0f172a, 0, 1.58, -3.7));

  const lw = box(4.2, 0.15, 1.5, 0xe2e8f0, -2.3, 1.15, 0.1);
  lw.rotation.y = 0.2;
  const rw = box(4.2, 0.15, 1.5, 0xe2e8f0, 2.3, 1.15, 0.1);
  rw.rotation.y = -0.2;
  g.add(lw, rw);

  for (const ex of [-1.8, 1.8]) {
    const eng = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 1.2, 12),
      new THREE.MeshBasicMaterial({ color: 0x0284c7 })
    );
    eng.rotation.x = Math.PI / 2;
    eng.position.set(ex, 0.82, -0.1);
    g.add(eng);
  }

  g.add(box(0.18, 1.65, 1.1, 0x0284c7, 0, 2.35, 3.1));
  g.add(box(2.6, 0.12, 0.85, 0xe2e8f0, 0, 1.4, 3.2));
  return g;
}
