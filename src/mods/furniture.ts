import * as THREE from 'three';
import { FurnitureId } from '../types';

export interface FurnitureMeta {
  id: FurnitureId;
  name: string;
  icon: string;
  hint: string;
}

export const FURNITURE_CATALOG: Record<FurnitureId, FurnitureMeta> = {
  cama: { id: 'cama', name: 'Cama', icon: '🛏️', hint: 'Tócala de noche para dormir hasta el amanecer' },
  mesa: { id: 'mesa', name: 'Mesa', icon: '🪵', hint: 'Mesa clásica de madera' },
  silla: { id: 'silla', name: 'Silla', icon: '🪑', hint: 'Silla cómoda de madera' },
  sofa: { id: 'sofa', name: 'Sofá', icon: '🛋️', hint: 'Sofá moderno para tu sala' },
  escritorio: { id: 'escritorio', name: 'Escritorio', icon: '🖥️', hint: 'Escritorio moderno con monitor' },
  cofre: { id: 'cofre', name: 'Cofre', icon: '🧰', hint: 'Cofre reforzado de almacenamiento' },
  televisor: { id: 'televisor', name: 'Televisor', icon: '📺', hint: 'Pantalla plana moderna en mueble' },
  consola_videojuegos: {
    id: 'consola_videojuegos',
    name: 'Consola Juegos',
    icon: '🎮',
    hint: 'Consola voxel con 2 mandos y pantalla',
  },
  consola_control: {
    id: 'consola_control',
    name: 'Consola Control',
    icon: '🎛️',
    hint: 'Pantallas iluminadas y botones para refugios',
  },
};

export const FURNITURE_LIST: FurnitureMeta[] = Object.values(FURNITURE_CATALOG);

function box(w: number, h: number, d: number, color: number, x: number, y: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color }));
  m.position.set(x, y, z);
  return m;
}

export function createFurnitureMesh(type: FurnitureId): THREE.Group {
  const g = new THREE.Group();

  switch (type) {
    case 'cama': {
      g.add(box(1.1, 0.24, 1.9, 0x92400e, 0, 0.24, 0));
      g.add(box(1.0, 0.22, 1.3, 0xdc2626, 0, 0.46, 0.2));
      g.add(box(0.86, 0.22, 0.42, 0xf8fafc, 0, 0.47, -0.62));
      for (const lx of [-0.45, 0.45])
        for (const lz of [-0.82, 0.82])
          g.add(box(0.14, 0.2, 0.14, 0x5c2e0e, lx, 0.1, lz));
      break;
    }
    case 'mesa': {
      g.add(box(1.3, 0.14, 1.0, 0xb45309, 0, 0.78, 0));
      for (const lx of [-0.52, 0.52])
        for (const lz of [-0.38, 0.38])
          g.add(box(0.14, 0.75, 0.14, 0x78350f, lx, 0.375, lz));
      break;
    }
    case 'silla': {
      g.add(box(0.65, 0.12, 0.65, 0xb45309, 0, 0.48, 0));
      g.add(box(0.65, 0.62, 0.12, 0x92400e, 0, 0.82, -0.26));
      for (const lx of [-0.24, 0.24])
        for (const lz of [-0.24, 0.24])
          g.add(box(0.11, 0.46, 0.11, 0x78350f, lx, 0.23, lz));
      break;
    }
    case 'sofa': {
      g.add(box(1.8, 0.35, 0.85, 0x2563eb, 0, 0.25, 0));
      g.add(box(1.8, 0.55, 0.22, 0x1d4ed8, 0, 0.62, -0.32));
      g.add(box(0.22, 0.45, 0.85, 0x1e40af, -0.8, 0.5, 0));
      g.add(box(0.22, 0.45, 0.85, 0x1e40af, 0.8, 0.5, 0));
      break;
    }
    case 'escritorio': {
      g.add(box(1.5, 0.1, 0.8, 0x334155, 0, 0.76, 0));
      g.add(box(0.12, 0.74, 0.74, 0x1e293b, -0.66, 0.37, 0));
      g.add(box(0.12, 0.74, 0.74, 0x1e293b, 0.66, 0.37, 0));
      g.add(box(0.8, 0.46, 0.08, 0x0f172a, 0, 1.1, -0.2));
      g.add(box(0.72, 0.38, 0.09, 0x38bdf8, 0, 1.1, -0.19));
      break;
    }
    case 'cofre': {
      g.add(box(0.95, 0.55, 0.72, 0x92400e, 0, 0.28, 0));
      g.add(box(0.98, 0.24, 0.75, 0xb45309, 0, 0.66, 0));
      g.add(box(0.18, 0.22, 0.1, 0xfacc15, 0, 0.52, 0.38));
      break;
    }
    case 'televisor': {
      g.add(box(1.6, 0.42, 0.55, 0x334155, 0, 0.21, 0));
      g.add(box(0.2, 0.25, 0.14, 0x1e293b, 0, 0.52, 0));
      g.add(box(1.5, 0.88, 0.1, 0x0f172a, 0, 1.05, 0));
      g.add(box(1.36, 0.74, 0.12, 0x38bdf8, 0, 1.05, 0.01));
      break;
    }
    case 'consola_videojuegos': {
      // Low media stand
      g.add(box(1.5, 0.36, 0.75, 0x1e293b, 0, 0.18, 0));
      // Console body with glowing cyan LED strip
      g.add(box(0.65, 0.18, 0.42, 0xf8fafc, -0.25, 0.46, -0.05));
      g.add(box(0.66, 0.04, 0.43, 0x22d3ee, -0.25, 0.51, -0.05));
      // 2 Voxel Gamepads!
      g.add(box(0.26, 0.08, 0.18, 0x0f172a, 0.35, 0.41, 0.12));
      g.add(box(0.06, 0.04, 0.06, 0xef4444, 0.42, 0.46, 0.12));
      g.add(box(0.26, 0.08, 0.18, 0x2563eb, 0.35, 0.41, -0.15));
      g.add(box(0.06, 0.04, 0.06, 0xfacc15, 0.42, 0.46, -0.15));
      break;
    }
    case 'consola_control': {
      // Bunker / Industrial Control Terminal with glowing green/amber screens & buttons
      g.add(box(1.5, 0.85, 0.8, 0x334155, 0, 0.425, 0));
      g.add(box(1.5, 0.75, 0.38, 0x475569, 0, 1.22, -0.2));
      // Illuminated CRT monitor screens
      g.add(box(0.55, 0.45, 0.08, 0x22c55e, -0.36, 1.26, 0.02));
      g.add(box(0.55, 0.45, 0.08, 0x38bdf8, 0.36, 1.26, 0.02));
      // Colorful control buttons on desk
      g.add(box(0.18, 0.08, 0.16, 0xef4444, -0.45, 0.89, 0.2));
      g.add(box(0.18, 0.08, 0.16, 0xfacc15, -0.15, 0.89, 0.2));
      g.add(box(0.18, 0.08, 0.16, 0x22c55e, 0.15, 0.89, 0.2));
      g.add(box(0.18, 0.08, 0.16, 0x38bdf8, 0.45, 0.89, 0.2));
      break;
    }
  }

  return g;
}
