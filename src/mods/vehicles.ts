import * as THREE from 'three';
import { VehicleId } from '../types';

export interface VehicleMeta {
  id: VehicleId;
  name: string;
  domain: 'land' | 'air' | 'water';
  speed: number;
  nitroMultiplier: number;
  hasNitro: boolean;
  canDropNuke?: boolean;
  icon: string;
  hint: string;
}

export const VEHICLE_CATALOG: Record<VehicleId, VehicleMeta> = {
  carro_urbano: {
    id: 'carro_urbano',
    name: 'Carro Urbano',
    domain: 'land',
    speed: 15,
    nitroMultiplier: 1.45,
    hasNitro: true,
    icon: '🚙',
    hint: 'Sedán moderno con ruedas redondas y parabrisas inclinado',
  },
  carro_deportivo: {
    id: 'carro_deportivo',
    name: 'Carro Deportivo',
    domain: 'land',
    speed: 22,
    nitroMultiplier: 1.9,
    hasNitro: true,
    icon: '🏎️',
    hint: 'Superdeportivo aerodinámico con alerón y Turbo',
  },
  avion_nuclear: {
    id: 'avion_nuclear',
    name: 'Avión Nuclear',
    domain: 'air',
    speed: 25,
    nitroMultiplier: 1.6,
    hasNitro: true,
    canDropNuke: true,
    icon: '✈️',
    hint: 'Bombardero estratégico: suelta bombas nucleares activables con detonador',
  },
  barco_carga: {
    id: 'barco_carga',
    name: 'Barco de Carga',
    domain: 'water',
    speed: 13,
    nitroMultiplier: 1.35,
    hasNitro: true,
    icon: '🚢',
    hint: 'Gran buque oceánico con cubierta llena de contenedores',
  },
  avion_pasajeros: {
    id: 'avion_pasajeros',
    name: 'Avión de Pasajeros',
    domain: 'air',
    speed: 23,
    nitroMultiplier: 1.5,
    hasNitro: true,
    icon: '🛫',
    hint: 'Avión comercial grande con fuselaje cilíndrico y turbinas',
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
  fuel: number;
  nitroActive: boolean;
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

  if (type === 'carro_urbano' || type === 'carro_deportivo') {
    const sport = type === 'carro_deportivo';
    const bodyCol = sport ? 0xef4444 : 0x0284c7;
    // Lower sculpted chassis + sloped hood + angled cabin
    g.add(box(1.85, sport ? 0.46 : 0.6, 3.5, bodyCol, 0, 0.52, 0));
    const cabin = box(1.52, sport ? 0.44 : 0.56, 1.65, 0x1e293b, 0, sport ? 0.92 : 1.05, 0.15);
    g.add(cabin);
    // Sloped glass windshield
    const glass = box(1.46, 0.48, 0.12, 0x7dd3fc, 0, sport ? 0.9 : 1.02, -0.68);
    glass.rotation.x = 0.45;
    g.add(glass);
    // Round headlights & taillights
    g.add(box(0.34, 0.16, 0.1, 0xfef08a, -0.62, 0.55, -1.76));
    g.add(box(0.34, 0.16, 0.1, 0xfef08a, 0.62, 0.55, -1.76));
    g.add(box(0.38, 0.14, 0.1, 0xdc2626, -0.62, 0.58, 1.76));
    g.add(box(0.38, 0.14, 0.1, 0xdc2626, 0.62, 0.58, 1.76));
    if (sport) {
      g.add(box(1.9, 0.1, 0.38, 0x0f172a, 0, 1.08, 1.58));
      g.add(box(0.3, 0.05, 3.52, 0xfacc15, 0, 0.76, 0));
    }
    // 4 Cylindrical Wheels with rims!
    for (const wx of [-0.95, 0.95])
      for (const wz of [-1.12, 1.12])
        g.add(wheel(0.36, 0.28, wx, 0.36, wz));
    return g;
  }

  if (type === 'barco_carga') {
    // Large Ocean Cargo Ship with containers!
    g.add(box(3.4, 0.85, 8.6, 0x991b1b, 0, 0.42, 0)); // red lower hull
    g.add(box(3.6, 0.65, 8.8, 0x1e293b, 0, 1.1, 0));  // dark upper hull
    // Bow taper
    const bow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 1.8, 1.8, 4),
      new THREE.MeshBasicMaterial({ color: 0x1e293b })
    );
    bow.rotation.x = -Math.PI / 2;
    bow.rotation.z = Math.PI / 4;
    bow.position.set(0, 1.0, -5.0);
    g.add(bow);
    // White Rear Bridge Tower
    g.add(box(2.8, 2.2, 1.8, 0xf8fafc, 0, 2.4, 2.9));
    g.add(box(2.85, 0.35, 0.2, 0x38bdf8, 0, 3.1, 1.98)); // bridge windows
    // Colorful Shipping Containers on deck!
    g.add(box(1.35, 1.1, 2.2, 0x2563eb, -0.78, 1.95, -0.4));
    g.add(box(1.35, 1.1, 2.2, 0xea580c, 0.78, 1.95, -0.4));
    g.add(box(1.35, 1.1, 2.2, 0x16a34a, -0.78, 1.95, -2.8));
    g.add(box(1.35, 1.1, 2.2, 0xeab308, 0.78, 1.95, -2.8));
    return g;
  }

  if (type === 'avion_nuclear') {
    // Sleek dark metallic Nuclear Bomber Jet with swept delta wings & twin engines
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

    // Swept aerodynamic wings
    const leftWing = box(3.4, 0.14, 1.8, 0x475569, -1.8, 0.98, 0.3);
    leftWing.rotation.y = 0.28;
    const rightWing = box(3.4, 0.14, 1.8, 0x475569, 1.8, 0.98, 0.3);
    rightWing.rotation.y = -0.28;
    g.add(leftWing, rightWing);

    // Cockpit canopy + yellow radiation emblem stripe
    g.add(box(0.66, 0.42, 1.35, 0x38bdf8, 0, 1.42, -1.2));
    g.add(box(0.2, 1.15, 0.95, 0xeab308, 0, 1.65, 2.3));
    return g;
  }

  // Avión de Pasajeros (Commercial Airliner with cylindrical fuselage & underwing turbines)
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

  // Blue airline cheatline + cockpit glass
  g.add(box(1.54, 0.18, 7.0, 0x0284c7, 0, 1.35, 0));
  g.add(box(0.95, 0.32, 0.65, 0x0f172a, 0, 1.58, -3.7));

  // Swept wings + twin cylindrical jet turbines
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

  // Blue tail fin
  g.add(box(0.18, 1.65, 1.1, 0x0284c7, 0, 2.35, 3.1));
  g.add(box(2.6, 0.12, 0.85, 0xe2e8f0, 0, 1.4, 3.2));
  return g;
}
