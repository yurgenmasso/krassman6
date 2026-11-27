import * as THREE from 'three';
import { BuildingId, PlacedBuildingRecord, Resources } from '../types';

export interface BuildingMeta {
  id: BuildingId;
  name: string;
  description: string;
  era: number;
  maxHp: number;
  cost: Partial<Resources>;
  icon: string;
  color: number;
}

export const BUILDING_CATALOG: Record<BuildingId, BuildingMeta> = {
  centro_mando: {
    id: 'centro_mando',
    name: 'Centro de Mando',
    description: 'Genera recursos básicos y refuerza tu base.',
    era: 1,
    maxHp: 500,
    cost: { wood: 45, stone: 35 },
    icon: '🏛️',
    color: 0x2563eb,
  },
  cuartel: {
    id: 'cuartel',
    name: 'Cuartel',
    description: 'Recluta automáticamente tropas aliadas cada 14s.',
    era: 1,
    maxHp: 320,
    cost: { wood: 35, stone: 25 },
    icon: '⚔️',
    color: 0x1d4ed8,
  },
  recolector: {
    id: 'recolector',
    name: 'Recolector',
    description: 'Produce Madera, Piedra, Metal y Energía.',
    era: 1,
    maxHp: 240,
    cost: { wood: 25, stone: 15 },
    icon: '⛏️',
    color: 0xd97706,
  },
  torre_defensiva: {
    id: 'torre_defensiva',
    name: 'Torre Defensiva',
    description: 'Dispara a enemigos cercanos (Láser en Era 9+).',
    era: 2,
    maxHp: 350,
    cost: { wood: 25, stone: 40, metal: 15 },
    icon: '🗼',
    color: 0x64748b,
  },
  laboratorio_genetico: {
    id: 'laboratorio_genetico',
    name: 'Lab. Genético',
    description: 'Bio-regenera tu Base Azul y genera Energía.',
    era: 10,
    maxHp: 600,
    cost: { wood: 60, metal: 90, energy: 90 },
    icon: '🧬',
    color: 0x10b981,
  },
};

export interface LiveBuilding {
  record: PlacedBuildingRecord;
  mesh: THREE.Group;
  cooldown: number;
}

export function createBuildingMesh(type: BuildingId, team: 'blue' | 'red', era: number): THREE.Group {
  const group = new THREE.Group();
  const teamColor = team === 'blue' ? 0x2563eb : 0xdc2626;
  const accent = era >= 9 ? 0x22d3ee : era >= 10 ? 0xa3e635 : teamColor;

  const baseMat = new THREE.MeshLambertMaterial({ color: era >= 5 ? 0x475569 : 0x78716c });
  const teamMat = new THREE.MeshLambertMaterial({ color: teamColor });
  const accentMat = new THREE.MeshLambertMaterial({ color: accent });
  const woodMat = new THREE.MeshLambertMaterial({ color: 0xb45309 });

  if (type === 'centro_mando') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 3.4), baseMat);
    base.position.y = 1.1;
    group.add(base);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.5, 3.8), teamMat);
    roof.position.y = 2.45;
    group.add(roof);

    const spire = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 1.1), accentMat);
    spire.position.y = 3.7;
    group.add(spire);
  } else if (type === 'cuartel') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.0, 2.6), woodMat);
    body.position.y = 1.0;
    group.add(body);

    const banner = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.8, 0.4), teamMat);
    banner.position.set(1.2, 2.1, 1.0);
    group.add(banner);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.5, 2.9), teamMat);
    roof.position.y = 2.25;
    group.add(roof);
  } else if (type === 'recolector') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.6, 2.4), woodMat);
    body.position.y = 0.8;
    group.add(body);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.0, 0.7), baseMat);
    chimney.position.set(0.6, 2.0, -0.5);
    group.add(chimney);

    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), new THREE.MeshLambertMaterial({ color: 0xf59e0b }));
    crate.position.set(-0.6, 1.9, 0.5);
    group.add(crate);
  } else if (type === 'torre_defensiva') {
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.6, 4.2, 1.6), baseMat);
    shaft.position.y = 2.1;
    group.add(shaft);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 2.2), teamMat);
    crown.position.y = 4.4;
    group.add(crown);

    const crystal = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), accentMat);
    crystal.position.y = 5.1;
    group.add(crystal);
  } else {
    // laboratorio_genetico
    const domeMat = new THREE.MeshLambertMaterial({ color: 0x10b981, emissive: 0x064e3b });
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.6, 3.2), new THREE.MeshLambertMaterial({ color: 0x065f46 }));
    base.position.y = 0.8;
    group.add(base);

    const core = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.4, 1.8), domeMat);
    core.position.y = 2.4;
    group.add(core);

    const glow = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 1.0), new THREE.MeshBasicMaterial({ color: 0xa3e635 }));
    glow.position.y = 4.0;
    group.add(glow);
  }

  return group;
}
