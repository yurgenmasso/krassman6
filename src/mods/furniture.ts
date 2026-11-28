import * as THREE from 'three';
import { FurnitureId } from '../types';

export interface FurnitureMeta {
  id: FurnitureId;
  name: string;
  icon: string;
  hint: string;
}

export const FURNITURE_CATALOG: Record<FurnitureId, FurnitureMeta> = {
  cama: { id: 'cama', name: 'Cama', icon: '🛏️', hint: 'Tócala de noche para pasar al amanecer' },
  mesa: { id: 'mesa', name: 'Mesa', icon: '🪵', hint: 'Mesa de madera para tu casa' },
  silla: { id: 'silla', name: 'Silla', icon: '🪑', hint: 'Silla clásica de madera' },
  sofa: { id: 'sofa', name: 'Sofá', icon: '🛋️', hint: 'Sofá cómodo para tu sala' },
  lampara: { id: 'lampara', name: 'Lámpara', icon: '💡', hint: 'Tócala para encender o apagar' },
  cofre: { id: 'cofre', name: 'Cofre', icon: '🧰', hint: 'Cofre de tesoros' },
  horno: { id: 'horno', name: 'Horno', icon: '🔥', hint: 'Horno de piedra para herrería o cocina' },
  yunque: { id: 'yunque', name: 'Yunque', icon: '⚒️', hint: 'Yunque de herrero profesional' },
};

export const FURNITURE_LIST: FurnitureMeta[] = Object.values(FURNITURE_CATALOG);

function box(w: number, h: number, d: number, color: number, x: number, y: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color }));
  m.position.set(x, y, z);
  return m;
}

export function createFurnitureMesh(type: FurnitureId, lit = true): THREE.Group {
  const g = new THREE.Group();

  switch (type) {
    case 'cama': {
      g.add(box(1.1, 0.24, 1.9, 0x92400e, 0, 0.24, 0));
      g.add(box(1.0, 0.22, 1.3, 0xdc2626, 0, 0.46, 0.2));
      g.add(box(0.86, 0.22, 0.42, 0xf8fafc, 0, 0.47, -0.62));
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
    case 'lampara': {
      g.add(box(0.45, 0.14, 0.45, 0x334155, 0, 0.07, 0));
      g.add(box(0.14, 0.95, 0.14, 0x475569, 0, 0.6, 0));
      const bulb = box(0.55, 0.48, 0.55, lit ? 0xfef08a : 0x64748b, 0, 1.25, 0);
      bulb.name = 'lamp-bulb';
      g.add(bulb);
      break;
    }
    case 'cofre': {
      g.add(box(0.95, 0.55, 0.72, 0x92400e, 0, 0.28, 0));
      g.add(box(0.98, 0.24, 0.75, 0xb45309, 0, 0.66, 0));
      g.add(box(0.18, 0.22, 0.1, 0xfacc15, 0, 0.52, 0.38));
      break;
    }
    case 'horno': {
      g.add(box(0.96, 0.96, 0.96, 0x64748b, 0, 0.48, 0));
      g.add(box(0.62, 0.35, 0.1, 0x1e293b, 0, 0.32, 0.46));
      g.add(box(0.45, 0.22, 0.12, 0xf97316, 0, 0.3, 0.47));
      g.add(box(0.58, 0.18, 0.1, 0x334155, 0, 0.72, 0.46));
      break;
    }
    case 'yunque': {
      g.add(box(0.85, 0.22, 0.55, 0x334155, 0, 0.11, 0));
      g.add(box(0.45, 0.32, 0.36, 0x475569, 0, 0.38, 0));
      g.add(box(1.05, 0.3, 0.58, 0x64748b, 0, 0.68, 0));
      g.add(box(0.35, 0.18, 0.28, 0x94a3b8, 0.65, 0.72, 0));
      break;
    }
  }

  return g;
}

export function setLampLit(mesh: THREE.Group, lit: boolean) {
  const bulb = mesh.getObjectByName('lamp-bulb') as THREE.Mesh | undefined;
  if (bulb && bulb.material instanceof THREE.MeshBasicMaterial) {
    bulb.material.color.setHex(lit ? 0xfef08a : 0x64748b);
  }
}
