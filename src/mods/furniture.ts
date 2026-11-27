import * as THREE from 'three';
import { FurnitureId, Resources } from '../types';

export interface FurnitureMeta {
  id: FurnitureId;
  name: string;
  era: number;
  icon: string;
  cost: Partial<Resources>;
}

export const FURNITURE_CATALOG: Record<FurnitureId, FurnitureMeta> = {
  cama: { id: 'cama', name: 'Cama', era: 2, icon: '🛏️', cost: { wood: 10 } },
  mesa: { id: 'mesa', name: 'Mesa', era: 2, icon: '🪑', cost: { wood: 8 } },
  silla: { id: 'silla', name: 'Silla', era: 2, icon: '💺', cost: { wood: 6 } },
  cofre: { id: 'cofre', name: 'Cofre', era: 3, icon: '🧰', cost: { wood: 12, metal: 4 } },
  sofa: { id: 'sofa', name: 'Sofá', era: 3, icon: '🛋️', cost: { wood: 14 } },
  escritorio_moderno: {
    id: 'escritorio_moderno',
    name: 'Escritorio PC',
    era: 8,
    icon: '🖥️',
    cost: { metal: 12, energy: 10 },
  },
  capsula_bio: {
    id: 'capsula_bio',
    name: 'Cápsula Bio',
    era: 10,
    icon: '🧪',
    cost: { metal: 15, energy: 20 },
  },
};

function box(w: number, h: number, d: number, color: number, x: number, y: number, z: number): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshLambertMaterial({ color })
  );
  mesh.position.set(x, y, z);
  return mesh;
}

export function createFurnitureMesh(type: FurnitureId): THREE.Group {
  const g = new THREE.Group();

  switch (type) {
    case 'cama': {
      // Frame
      g.add(box(1.1, 0.25, 1.9, 0x92400e, 0, 0.25, 0));
      // Mattress
      g.add(box(1.0, 0.22, 1.3, 0xdc2626, 0, 0.48, 0.2));
      // Pillow
      g.add(box(0.85, 0.22, 0.42, 0xf8fafc, 0, 0.49, -0.62));
      // Legs
      for (const lx of [-0.45, 0.45]) {
        for (const lz of [-0.82, 0.82]) {
          g.add(box(0.14, 0.2, 0.14, 0x5c2e0e, lx, 0.1, lz));
        }
      }
      break;
    }
    case 'mesa': {
      g.add(box(1.3, 0.14, 1.0, 0xb45309, 0, 0.78, 0));
      for (const lx of [-0.52, 0.52]) {
        for (const lz of [-0.38, 0.38]) {
          g.add(box(0.14, 0.75, 0.14, 0x78350f, lx, 0.375, lz));
        }
      }
      break;
    }
    case 'silla': {
      g.add(box(0.65, 0.12, 0.65, 0xb45309, 0, 0.48, 0));
      g.add(box(0.65, 0.62, 0.12, 0x92400e, 0, 0.82, -0.26));
      for (const lx of [-0.24, 0.24]) {
        for (const lz of [-0.24, 0.24]) {
          g.add(box(0.11, 0.46, 0.11, 0x78350f, lx, 0.23, lz));
        }
      }
      break;
    }
    case 'sofa': {
      g.add(box(1.8, 0.35, 0.85, 0x7c3aed, 0, 0.25, 0));
      g.add(box(1.8, 0.55, 0.22, 0x6d28d9, 0, 0.62, -0.32));
      g.add(box(0.22, 0.45, 0.85, 0x5b21b6, -0.8, 0.5, 0));
      g.add(box(0.22, 0.45, 0.85, 0x5b21b6, 0.8, 0.5, 0));
      break;
    }
    case 'cofre': {
      g.add(box(0.95, 0.55, 0.72, 0x92400e, 0, 0.28, 0));
      g.add(box(0.98, 0.24, 0.75, 0xb45309, 0, 0.66, 0));
      g.add(box(0.18, 0.22, 0.1, 0xfacc15, 0, 0.52, 0.38));
      break;
    }
    case 'escritorio_moderno': {
      g.add(box(1.5, 0.1, 0.8, 0x1e293b, 0, 0.76, 0));
      g.add(box(0.12, 0.74, 0.74, 0x334155, -0.66, 0.37, 0));
      g.add(box(0.12, 0.74, 0.74, 0x334155, 0.66, 0.37, 0));
      // Monitor
      g.add(box(0.82, 0.48, 0.08, 0x0f172a, 0, 1.12, -0.2));
      g.add(box(0.74, 0.4, 0.09, 0x38bdf8, 0, 1.12, -0.19));
      // Keyboard
      g.add(box(0.55, 0.05, 0.2, 0x22d3ee, 0, 0.84, 0.16));
      break;
    }
    case 'capsula_bio': {
      g.add(box(0.9, 0.25, 0.9, 0x065f46, 0, 0.125, 0));
      g.add(box(0.72, 1.3, 0.72, 0x10b981, 0, 0.9, 0));
      g.add(box(0.9, 0.22, 0.9, 0xa3e635, 0, 1.65, 0));
      break;
    }
  }

  return g;
}
