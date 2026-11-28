import * as THREE from 'three';
import { FurnitureId } from '../types';

export interface FurnitureMeta {
  id: FurnitureId;
  name: string;
  icon: string;
  hint: string;
}

export const FURNITURE_CATALOG: Record<FurnitureId, FurnitureMeta> = {
  cama: { id: 'cama', name: 'Cama', icon: '🛏️', hint: 'El jugador y todas las personas duermen aquí de noche' },
  mesa: { id: 'mesa', name: 'Mesa', icon: '🪵', hint: 'Mesa de madera pulida' },
  silla: { id: 'silla', name: 'Silla', icon: '🪑', hint: 'Silla con respaldo estilizado' },
  sofa: { id: 'sofa', name: 'Sofá', icon: '🛋️', hint: 'Sofá moderno acolchado' },
  escritorio: { id: 'escritorio', name: 'Escritorio', icon: '🖥️', hint: 'Escritorio con monitor panorámico' },
  cofre: { id: 'cofre', name: 'Cofre', icon: '🧰', hint: 'Cofre reforzado de almacenamiento' },
  televisor: { id: 'televisor', name: 'Televisor HD', icon: '📺', hint: 'Pantalla moderna sobre mueble' },
  consola_videojuegos: { id: 'consola_videojuegos', name: 'Consola Juegos', icon: '🎮', hint: 'Consola con 2 mandos inalámbricos' },
  consola_control: { id: 'consola_control', name: 'Consola Refugio', icon: '🎛️', hint: 'Terminal iluminada de mando para refugios' },
  consola_silo: {
    id: 'consola_silo',
    name: 'Consola Silo Nuclear',
    icon: '📡',
    hint: 'Tócala para elegir coordenadas en el mapa y lanzar misil nuclear',
  },
  mesa_trabajo: { id: 'mesa_trabajo', name: 'Mesa Crafteo Básico', icon: '🔨', hint: 'Abre el menú de Crafteo Básico' },
  mesa_ingenieria: { id: 'mesa_ingenieria', name: 'Mesa Ingeniería', icon: '🛠️', hint: 'Abre el Crafteo Avanzado (refugios, escopetas, nukes)' },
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
      g.add(box(1.02, 0.22, 1.32, 0xdc2626, 0, 0.46, 0.2));
      g.add(box(0.86, 0.22, 0.42, 0xf8fafc, 0, 0.47, -0.62));
      for (const lx of [-0.45, 0.45])
        for (const lz of [-0.82, 0.82])
          g.add(box(0.14, 0.2, 0.14, 0x5c2e0e, lx, 0.1, lz));
      break;
    }
    case 'mesa': {
      g.add(box(1.3, 0.12, 1.0, 0xb45309, 0, 0.78, 0));
      for (const lx of [-0.52, 0.52])
        for (const lz of [-0.38, 0.38])
          g.add(box(0.12, 0.75, 0.12, 0x78350f, lx, 0.375, lz));
      break;
    }
    case 'silla': {
      g.add(box(0.65, 0.1, 0.65, 0xb45309, 0, 0.48, 0));
      g.add(box(0.65, 0.62, 0.1, 0x92400e, 0, 0.82, -0.26));
      for (const lx of [-0.24, 0.24])
        for (const lz of [-0.24, 0.24])
          g.add(box(0.1, 0.46, 0.1, 0x78350f, lx, 0.23, lz));
      break;
    }
    case 'sofa': {
      g.add(box(1.8, 0.35, 0.85, 0x0284c7, 0, 0.25, 0));
      g.add(box(1.8, 0.55, 0.22, 0x0369a1, 0, 0.62, -0.32));
      g.add(box(0.22, 0.45, 0.85, 0x075985, -0.8, 0.5, 0));
      g.add(box(0.22, 0.45, 0.85, 0x075985, 0.8, 0.5, 0));
      break;
    }
    case 'escritorio': {
      g.add(box(1.5, 0.1, 0.8, 0x334155, 0, 0.76, 0));
      g.add(box(0.12, 0.74, 0.74, 0x1e293b, -0.66, 0.37, 0));
      g.add(box(0.12, 0.74, 0.74, 0x1e293b, 0.66, 0.37, 0));
      g.add(box(0.84, 0.48, 0.07, 0x0f172a, 0, 1.1, -0.2));
      g.add(box(0.76, 0.4, 0.08, 0x38bdf8, 0, 1.1, -0.19));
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
      g.add(box(1.52, 0.9, 0.09, 0x0f172a, 0, 1.02, 0));
      g.add(box(1.4, 0.76, 0.1, 0x38bdf8, 0, 1.02, 0.01));
      break;
    }
    case 'consola_videojuegos': {
      g.add(box(1.5, 0.36, 0.75, 0x1e293b, 0, 0.18, 0));
      g.add(box(0.65, 0.18, 0.42, 0xf8fafc, -0.25, 0.46, -0.05));
      g.add(box(0.66, 0.04, 0.43, 0x22d3ee, -0.25, 0.51, -0.05));
      g.add(box(0.26, 0.08, 0.18, 0x0f172a, 0.35, 0.41, 0.12));
      g.add(box(0.26, 0.08, 0.18, 0x2563eb, 0.35, 0.41, -0.15));
      break;
    }
    case 'consola_control': {
      g.add(box(1.5, 0.85, 0.8, 0x334155, 0, 0.425, 0));
      g.add(box(1.5, 0.75, 0.38, 0x475569, 0, 1.22, -0.2));
      g.add(box(0.55, 0.45, 0.08, 0x22c55e, -0.36, 1.26, 0.02));
      g.add(box(0.55, 0.45, 0.08, 0x38bdf8, 0.36, 1.26, 0.02));
      break;
    }
    case 'consola_silo': {
      // Tactical Nuclear Silo Launch Terminal (Red Radar Screen + Big Launch Key)
      g.add(box(1.4, 0.9, 0.85, 0x1e293b, 0, 0.45, 0));
      g.add(box(1.4, 0.8, 0.4, 0x334155, 0, 1.28, -0.2));
      g.add(box(1.1, 0.55, 0.08, 0xef4444, 0, 1.32, 0.02));
      g.add(box(0.26, 0.12, 0.26, 0xfacc15, 0, 0.95, 0.2));
      break;
    }
    case 'mesa_trabajo': {
      g.add(box(1.0, 0.85, 1.0, 0xb45309, 0, 0.425, 0));
      g.add(box(1.04, 0.16, 1.04, 0x78350f, 0, 0.88, 0));
      break;
    }
    case 'mesa_ingenieria': {
      g.add(box(1.3, 0.85, 0.95, 0x334155, 0, 0.425, 0));
      g.add(box(1.34, 0.14, 0.98, 0xeab308, 0, 0.88, 0));
      g.add(box(0.45, 0.32, 0.35, 0x64748b, -0.35, 1.1, -0.15)); // vise
      break;
    }
  }

  return g;
}
