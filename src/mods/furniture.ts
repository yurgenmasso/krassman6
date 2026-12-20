import * as THREE from 'three';
import { FurnitureId } from '../types';

export interface FurnitureMeta {
  id: FurnitureId;
  name: string;
  icon: string;
  hint: string;
}

export const BED_COLORS: Record<string, number> = {
  cama: 0xdc2626,
  cama_roja: 0xdc2626,
  cama_amarilla: 0xeab308,
  cama_azul: 0x2563eb,
  cama_morada: 0x7e22ce,
  cama_naranja: 0xea580c,
  cama_rosa: 0xec4899,
  cama_blanca: 0xf1f5f9,
  cama_cian: 0x0891b2,
  cama_magenta: 0xc026d3,
  cama_negra: 0x18181b,
  cama_verde: 0x15803d,
};

export function isBedFurniture(type: FurnitureId): boolean {
  return type === 'cama' || type.startsWith('cama_');
}

export const FURNITURE_CATALOG: Record<FurnitureId, FurnitureMeta> = {
  cama: { id: 'cama', name: 'Cama Roja', icon: 'cama_roja', hint: 'El jugador y todas las personas duermen aquí de noche' },
  cama_roja: { id: 'cama_roja', name: 'Cama Roja', icon: 'cama_roja', hint: 'Cama teñida de rojo para dormir de noche' },
  cama_amarilla: { id: 'cama_amarilla', name: 'Cama Amarilla', icon: 'cama_amarilla', hint: 'Cama teñida de amarillo para dormir de noche' },
  cama_azul: { id: 'cama_azul', name: 'Cama Azul', icon: 'cama_azul', hint: 'Cama teñida de azul para dormir de noche' },
  cama_morada: { id: 'cama_morada', name: 'Cama Morada', icon: 'cama_morada', hint: 'Cama teñida de morado para dormir de noche' },
  cama_naranja: { id: 'cama_naranja', name: 'Cama Naranja', icon: 'cama_naranja', hint: 'Cama teñida de naranja para dormir de noche' },
  cama_rosa: { id: 'cama_rosa', name: 'Cama Rosa', icon: 'cama_rosa', hint: 'Cama teñida de rosa para dormir de noche' },
  cama_blanca: { id: 'cama_blanca', name: 'Cama Blanca', icon: 'cama_blanca', hint: 'Cama teñida de blanco para dormir de noche' },
  cama_cian: { id: 'cama_cian', name: 'Cama Cian', icon: 'cama_cian', hint: 'Cama teñida de cian para dormir de noche' },
  cama_magenta: { id: 'cama_magenta', name: 'Cama Magenta', icon: 'cama_magenta', hint: 'Cama teñida de magenta para dormir de noche' },
  cama_negra: { id: 'cama_negra', name: 'Cama Negra', icon: 'cama_negra', hint: 'Cama teñida de negro para dormir de noche' },
  cama_verde: { id: 'cama_verde', name: 'Cama Verde', icon: 'cama_verde', hint: 'Cama teñida de verde para dormir de noche' },
  mesa: { id: 'mesa', name: 'Mesa', icon: 'mesa', hint: 'Mesa de madera pulida' },
  silla: { id: 'silla', name: 'Silla', icon: 'silla', hint: 'Silla con respaldo estilizado' },
  sofa: { id: 'sofa', name: 'Sofá', icon: 'sofa', hint: 'Sofá moderno acolchado' },
  escritorio: { id: 'escritorio', name: 'Escritorio', icon: 'escritorio', hint: 'Escritorio con monitor panorámico' },
  cofre: { id: 'cofre', name: 'Cofre', icon: 'cofre', hint: 'Cofre reforzado de almacenamiento' },
  televisor: { id: 'televisor', name: 'Televisor HD', icon: 'televisor', hint: 'Pantalla moderna sobre mueble' },
  consola_videojuegos: { id: 'consola_videojuegos', name: 'Consola Juegos', icon: 'consola_videojuegos', hint: 'Consola con 2 mandos inalámbricos' },
  consola_control: { id: 'consola_control', name: 'Consola Refugio', icon: 'consola_control', hint: 'Terminal iluminada de mando para refugios' },
  consola_silo: {
    id: 'consola_silo',
    name: 'Consola Silo Nuclear',
    icon: 'consola_silo',
    hint: 'Tócala para elegir coordenadas en el mapa y lanzar misil nuclear',
  },
  mesa_trabajo: { id: 'mesa_trabajo', name: 'Mesa Crafteo Básico', icon: 'mesa_trabajo', hint: 'Abre el menú de Crafteo Básico' },
  mesa_ingenieria: { id: 'mesa_ingenieria', name: 'Mesa Ingeniería', icon: 'mesa_ingenieria', hint: 'Abre el Crafteo Avanzado (refugios, escopetas, nukes)' },
};

export const FURNITURE_LIST: FurnitureMeta[] = Object.values(FURNITURE_CATALOG).filter((f) => f.id !== 'cama');

function box(w: number, h: number, d: number, color: number, x: number, y: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color }));
  m.position.set(x, y, z);
  return m;
}

export function createFurnitureMesh(type: FurnitureId): THREE.Group {
  const g = new THREE.Group();

  if (isBedFurniture(type)) {
    const blanketColor = BED_COLORS[type] ?? 0xdc2626;
    g.add(box(1.1, 0.24, 1.9, 0x92400e, 0, 0.24, 0));
    g.add(box(1.02, 0.22, 1.32, blanketColor, 0, 0.46, 0.2));
    g.add(box(0.86, 0.22, 0.42, 0xf8fafc, 0, 0.47, -0.62));
    for (const lx of [-0.45, 0.45])
      for (const lz of [-0.82, 0.82])
        g.add(box(0.14, 0.2, 0.14, 0x5c2e0e, lx, 0.1, lz));
    return g;
  }

  switch (type) {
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
      // Faithful Vault Control Console:
      // - Gray metallic H-shaped legs
      // - Yellow upper housing
      // - Large square red button on the left
      // - Small colorful indicator lights/buttons matrix in the center
      // - Rectangular black screen on the right
      // - Colored cables (red, blue, green) hanging underneath to the floor/structure
      const legCol = 0x64748b;
      const footCol = 0x475569;
      // Left & Right H-shaped legs (vertical posts + horizontal crossbar + base feet)
      g.add(box(0.11, 0.82, 0.11, legCol, -0.56, 0.41, -0.18));
      g.add(box(0.11, 0.82, 0.11, legCol, -0.56, 0.41, 0.18));
      g.add(box(0.11, 0.1, 0.46, footCol, -0.56, 0.36, 0));
      g.add(box(0.14, 0.06, 0.54, footCol, -0.56, 0.03, 0));

      g.add(box(0.11, 0.82, 0.11, legCol, 0.56, 0.41, -0.18));
      g.add(box(0.11, 0.82, 0.11, legCol, 0.56, 0.41, 0.18));
      g.add(box(0.11, 0.1, 0.46, footCol, 0.56, 0.36, 0));
      g.add(box(0.14, 0.06, 0.54, footCol, 0.56, 0.03, 0));

      // Central H-frame horizontal tie bar
      g.add(box(1.12, 0.1, 0.1, footCol, 0, 0.36, 0));

      // Yellow upper console housing
      g.add(box(1.42, 0.56, 0.62, 0xeab308, 0, 1.06, 0));
      g.add(box(1.46, 0.08, 0.66, 0xfacc15, 0, 1.36, 0)); // crisp yellow top rim
      g.add(box(1.3, 0.42, 0.06, 0x334155, 0, 1.06, 0.3)); // recessed dark control faceplate

      // Large square RED button on the LEFT
      g.add(box(0.32, 0.32, 0.08, 0x7f1d1d, -0.44, 1.06, 0.33));
      g.add(box(0.26, 0.26, 0.1, 0xef4444, -0.44, 1.06, 0.36));

      // Small colorful buttons/lights matrix in the CENTER (3x2 grid)
      const matColors = [0x22c55e, 0xfacc15, 0x38bdf8, 0xef4444, 0xf97316, 0xa855f7];
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 3; c++) {
          g.add(box(0.08, 0.08, 0.07, matColors[r * 3 + c], -0.1 + c * 0.11, 1.13 - r * 0.13, 0.34));
        }
      }

      // Rectangular BLACK screen on the RIGHT
      g.add(box(0.42, 0.32, 0.06, 0x1e293b, 0.41, 1.06, 0.32));
      g.add(box(0.36, 0.26, 0.07, 0x09090b, 0.41, 1.06, 0.33));
      g.add(box(0.24, 0.025, 0.075, 0x22c55e, 0.41, 1.08, 0.335));

      // Colored cables (RED, BLUE, GREEN) exiting underneath down to the floor/structure
      g.add(box(0.055, 0.78, 0.055, 0xef4444, -0.18, 0.39, -0.06));
      g.add(box(0.055, 0.055, 0.26, 0xef4444, -0.18, 0.03, -0.17));

      g.add(box(0.055, 0.78, 0.055, 0x3b82f6, 0.0, 0.39, -0.02));
      g.add(box(0.055, 0.055, 0.28, 0x3b82f6, 0.0, 0.03, -0.14));

      g.add(box(0.055, 0.78, 0.055, 0x22c55e, 0.18, 0.39, -0.06));
      g.add(box(0.055, 0.055, 0.26, 0x22c55e, 0.18, 0.03, -0.17));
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
