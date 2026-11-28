import * as THREE from 'three';
import { AnimalId } from '../types';

export interface AnimalMeta {
  id: AnimalId;
  name: string;
  icon: string;
  hp: number;
  speed: number;
  hint: string;
}

export const ANIMAL_CATALOG: Record<AnimalId, AnimalMeta> = {
  vaca: { id: 'vaca', name: 'Vaca', icon: '🐄', hp: 35, speed: 1.5, hint: 'Tócala con un Cubo Vacío para obtener Leche' },
  cerdo: { id: 'cerdo', name: 'Cerdo', icon: '🐖', hp: 28, speed: 1.6, hint: 'Animal clásico de granja' },
  oveja: { id: 'oveja', name: 'Oveja', icon: '🐑', hp: 28, speed: 1.55, hint: 'Oveja lanuda pacífica' },
  gallina: { id: 'gallina', name: 'Gallina', icon: '🐔', hp: 14, speed: 1.9, hint: 'Ave pequeña y ágil de corral' },
  caballo: { id: 'caballo', name: 'Caballo', icon: '🐎', hp: 45, speed: 2.6, hint: 'Caballo veloz de pradera' },
  lobo: { id: 'lobo', name: 'Lobo / Perro', icon: '🐺', hp: 32, speed: 2.3, hint: 'Compañero leal de bosques y tundras' },
  conejo: { id: 'conejo', name: 'Conejo', icon: '🐇', hp: 12, speed: 2.5, hint: 'Pequeño conejo saltarín' },
};

export const ANIMAL_LIST: AnimalMeta[] = Object.values(ANIMAL_CATALOG);

export interface LiveAnimal {
  id: string;
  type: AnimalId;
  meta: AnimalMeta;
  mesh: THREE.Group;
  legs: THREE.Mesh[];
  position: THREE.Vector3;
  targetPos: THREE.Vector3;
  yaw: number;
  walkPhase: number;
  waitTimer: number;
  hp: number;
}

function abox(w: number, h: number, d: number, color: number, x: number, y: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color }));
  m.position.set(x, y, z);
  return m;
}

export function createAnimalMesh(type: AnimalId): { group: THREE.Group; legs: THREE.Mesh[] } {
  const g = new THREE.Group();
  const legs: THREE.Mesh[] = [];

  const addFourLegs = (lx: number, lz: number, w: number, h: number, col: number) => {
    for (const sx of [-lx, lx]) {
      for (const sz of [-lz, lz]) {
        const leg = abox(w, h, w, col, sx, h / 2, sz);
        g.add(leg);
        legs.push(leg);
      }
    }
  };

  if (type === 'vaca') {
    addFourLegs(0.26, 0.45, 0.18, 0.48, 0x3f2e21);
    g.add(abox(0.75, 0.58, 1.25, 0x5c4033, 0, 0.74, 0));
    g.add(abox(0.77, 0.32, 0.45, 0xf8fafc, 0, 0.78, -0.1)); // white patch
    g.add(abox(0.48, 0.45, 0.46, 0x5c4033, 0, 0.98, 0.74)); // head (+Z forward)
    g.add(abox(0.36, 0.2, 0.14, 0xfca5a5, 0, 0.88, 0.98));  // snout
    g.add(abox(0.08, 0.18, 0.08, 0xe2e8f0, -0.24, 1.24, 0.75)); // horns
    g.add(abox(0.08, 0.18, 0.08, 0xe2e8f0, 0.24, 1.24, 0.75));
  } else if (type === 'cerdo') {
    addFourLegs(0.22, 0.36, 0.16, 0.34, 0xf472b6);
    g.add(abox(0.68, 0.5, 1.05, 0xf9a8d4, 0, 0.56, 0));
    g.add(abox(0.46, 0.42, 0.44, 0xf9a8d4, 0, 0.68, 0.62));
    g.add(abox(0.26, 0.18, 0.12, 0xec4899, 0, 0.62, 0.86));
  } else if (type === 'oveja') {
    addFourLegs(0.22, 0.38, 0.15, 0.42, 0xd6d3d1);
    g.add(abox(0.82, 0.62, 1.15, 0xf8fafc, 0, 0.68, 0)); // fluffy wool coat
    g.add(abox(0.42, 0.38, 0.42, 0xd6d3d1, 0, 0.88, 0.66));
  } else if (type === 'gallina') {
    const l1 = abox(0.07, 0.24, 0.07, 0xeab308, -0.1, 0.12, 0);
    const l2 = abox(0.07, 0.24, 0.07, 0xeab308, 0.1, 0.12, 0);
    g.add(l1, l2);
    legs.push(l1, l2);
    g.add(abox(0.38, 0.34, 0.48, 0xffffff, 0, 0.4, 0));
    g.add(abox(0.24, 0.28, 0.24, 0xffffff, 0, 0.64, 0.22));
    g.add(abox(0.12, 0.08, 0.14, 0xf59e0b, 0, 0.62, 0.38)); // beak
    g.add(abox(0.08, 0.1, 0.14, 0xef4444, 0, 0.8, 0.22));   // crest
  } else if (type === 'caballo') {
    addFourLegs(0.26, 0.52, 0.16, 0.68, 0x78350f);
    g.add(abox(0.72, 0.58, 1.42, 0x92400e, 0, 0.92, 0));
    const neck = abox(0.32, 0.62, 0.36, 0x92400e, 0, 1.32, 0.62);
    neck.rotation.x = 0.32;
    g.add(neck);
    g.add(abox(0.34, 0.32, 0.54, 0x78350f, 0, 1.58, 0.84));
    g.add(abox(0.12, 0.5, 0.16, 0x291002, 0, 1.0, -0.75)); // tail
  } else if (type === 'lobo') {
    addFourLegs(0.18, 0.36, 0.13, 0.38, 0x94a3b8);
    g.add(abox(0.48, 0.42, 0.98, 0xcbd5e1, 0, 0.56, 0));
    g.add(abox(0.38, 0.36, 0.38, 0xcbd5e1, 0, 0.72, 0.56));
    g.add(abox(0.2, 0.16, 0.22, 0x64748b, 0, 0.66, 0.8));
    g.add(abox(0.1, 0.14, 0.08, 0x64748b, -0.12, 0.94, 0.52)); // ears
    g.add(abox(0.1, 0.14, 0.08, 0x64748b, 0.12, 0.94, 0.52));
  } else {
    // Conejo
    addFourLegs(0.14, 0.18, 0.1, 0.2, 0xe7e5e4);
    g.add(abox(0.36, 0.3, 0.48, 0xd6d3d1, 0, 0.32, 0));
    g.add(abox(0.28, 0.26, 0.28, 0xd6d3d1, 0, 0.48, 0.24));
    g.add(abox(0.07, 0.26, 0.06, 0xfca5a5, -0.07, 0.7, 0.22)); // long bunny ears!
    g.add(abox(0.07, 0.26, 0.06, 0xfca5a5, 0.07, 0.7, 0.22));
  }

  return { group: g, legs };
}
