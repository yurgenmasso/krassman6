import { AnimalId, BlockId, ChestSlotEntry, FurnitureId, NpcId, StructureId, VaultProtectedBox } from '../types';

export interface StructureMeta {
  id: StructureId;
  name: string;
  icon: string;
  category: 'edificio' | 'refugio';
  hint: string;
}

export interface StructureFootprint {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  /** Local front direction unit vector (default [0, 1] = +Z) */
  frontZ: number;
}

export const STRUCTURE_CATALOG: Record<StructureId, StructureMeta> = {
  edificio_ciudad_azul: {
    id: 'edificio_ciudad_azul',
    name: 'Torre Ciudad Azul',
    icon: '🏙️',
    category: 'edificio',
    hint: 'Rascacielos moderno azul de 4 pisos con puerta y camas',
  },
  edificio_ciudad_terr: {
    id: 'edificio_ciudad_terr',
    name: 'Edificio Terracota',
    icon: '🏢',
    category: 'edificio',
    hint: 'Edificio residencial cálido de 3 pisos',
  },
  edificio_ciudad_blanco: {
    id: 'edificio_ciudad_blanco',
    name: 'Corporativo Blanco',
    icon: '🏛️',
    category: 'edificio',
    hint: 'Edificio moderno blanco ancho con ventanales',
  },
  hospital: {
    id: 'hospital',
    name: 'Hospital Central',
    icon: '🏥',
    category: 'edificio',
    hint: 'Clínica moderna blanca con cruz roja, recepción, camas y cofre médico',
  },
  estacion_policia: {
    id: 'estacion_policia',
    name: 'Estación Policía / Bomberos',
    icon: '🚓',
    category: 'edificio',
    hint: 'Cuartel azul y rojo con garaje, sirena, consola de mando y armería',
  },
  supermercado: {
    id: 'supermercado',
    name: 'Supermercado',
    icon: '🛒',
    category: 'edificio',
    hint: 'Tienda amplia con toldo naranja/amarillo, ventanales y cajas',
  },
  torre_apartamentos: {
    id: 'torre_apartamentos',
    name: 'Torre de Apartamentos',
    icon: '🏬',
    category: 'edificio',
    hint: 'Torre residencial morada y gris de 5 pisos amueblada con consolas',
  },
  base_militar: {
    id: 'base_militar',
    name: 'Base Militar',
    icon: '🎖️',
    category: 'edificio',
    hint: 'Fuerte táctico verde/gris con torre de vigilancia, consolas y guardias',
  },
  gasolinera: {
    id: 'gasolinera',
    name: 'Gasolinera',
    icon: '⛽',
    category: 'edificio',
    hint: 'Marquesina roja/amarilla con surtidores de combustible y tienda',
  },
  bodega_industrial: {
    id: 'bodega_industrial',
    name: 'Bodega Industrial',
    icon: 'bodega_industrial',
    category: 'edificio',
    hint: 'Nave industrial gris y naranja con cofres, mesas y acceso amplio',
  },
  rascacielos_escalonado: {
    id: 'rascacielos_escalonado',
    name: 'Rascacielos Escalonado',
    icon: 'rascacielos_escalonado',
    category: 'edificio',
    hint: 'Torre alta escalonada de 6 pisos con terraza superior y oficinas',
  },
  torre_en_l: {
    id: 'torre_en_l',
    name: 'Torre en L',
    icon: 'torre_en_l',
    category: 'edificio',
    hint: 'Edificio moderno con planta en forma de L y patio frontal',
  },
  edificio_puente: {
    id: 'edificio_puente',
    name: 'Torres con Puente Aéreo',
    icon: 'edificio_puente',
    category: 'edificio',
    hint: 'Dos torres gemelas conectadas por un puente aéreo acristalado',
  },
  centro_comercial: {
    id: 'centro_comercial',
    name: 'Centro Comercial',
    icon: 'centro_comercial',
    category: 'edificio',
    hint: 'Gran centro comercial de 2 niveles con tragaluz, tiendas y cofres',
  },
  torre_vidrio: {
    id: 'torre_vidrio',
    name: 'Torre de Vidrio Moderna',
    icon: 'torre_vidrio',
    category: 'edificio',
    hint: 'Rascacielos moderno acristalado de 6 pisos con mirador',
  },
  fabrica_chimeneas: {
    id: 'fabrica_chimeneas',
    name: 'Fábrica con Chimeneas',
    icon: 'fabrica_chimeneas',
    category: 'edificio',
    hint: 'Planta industrial con dos chimeneas altas, mesas de ingeniería y cofres',
  },
  oficinas_azotea: {
    id: 'oficinas_azotea',
    name: 'Oficinas con Azotea',
    icon: 'oficinas_azotea',
    category: 'edificio',
    hint: 'Edificio corporativo con escritorios y azotea equipada con helipuerto',
  },
  casa_comun: {
    id: 'casa_comun',
    name: 'Casa Común',
    icon: '🏠',
    category: 'edificio',
    hint: 'Casa completa con puerta, cama, mesa y cofre',
  },
  granja_animales: {
    id: 'granja_animales',
    name: 'Granja y Cultivos',
    icon: '🐄',
    category: 'edificio',
    hint: 'Corral cercado con animales clásicos y los 5 cultivos',
  },
  estacion_petrolifera: {
    id: 'estacion_petrolifera',
    name: 'Estación Petrolífera',
    icon: '🛢️',
    category: 'edificio',
    hint: 'Torre de extracción, tuberías y tanque de petróleo',
  },
  silo_nuclear: {
    id: 'silo_nuclear',
    name: 'Silo Misil Subterráneo',
    icon: '🚀',
    category: 'refugio',
    hint: 'Escotilla a ras de suelo, foso con misil y Consola de Lanzamiento',
  },
  arbol_manzana: {
    id: 'arbol_manzana',
    name: 'Árbol de Manzana',
    icon: '🌳',
    category: 'edificio',
    hint: 'Árbol frondoso con manzanas rojas cosechables',
  },
  puerta_refugio: {
    id: 'puerta_refugio',
    name: 'Puerta de Refugio',
    icon: '⚙️',
    category: 'refugio',
    hint: 'Compuerta 3×3 blindada con consola derecha y cierre hermético',
  },
  refugio_subterraneo: {
    id: 'refugio_subterraneo',
    name: 'Refugio Subterráneo Fallout',
    icon: '🛡️',
    category: 'refugio',
    hint: 'Búnker subterráneo numerado con puerta 3×3, escalera despejada y salas de plomo',
  },
  refugio_abandonado: {
    id: 'refugio_abandonado',
    name: 'Refugio Abandonado',
    icon: '🏚️',
    category: 'refugio',
    hint: 'Búnker oxidado y dañado explorable con cofre',
  },
  sala_pasillo: {
    id: 'sala_pasillo',
    name: 'Pasillo de Refugio',
    icon: '🔩',
    category: 'refugio',
    hint: 'Módulo blindado de hierro y plomo',
  },
  sala_control: {
    id: 'sala_control',
    name: 'Sala de Control',
    icon: '🎛️',
    category: 'refugio',
    hint: 'Sala blindada con consolas iluminadas',
  },
  sala_dormitorio: {
    id: 'sala_dormitorio',
    name: 'Dormitorio de Refugio',
    icon: '🛏️',
    category: 'refugio',
    hint: 'Módulo blindado con camas para dormir de noche',
  },
  sala_generador: {
    id: 'sala_generador',
    name: 'Sala de Generador',
    icon: '⚡',
    category: 'refugio',
    hint: 'Reactor blindado de energía',
  },
};

export const STRUCTURE_LIST: StructureMeta[] = Object.values(STRUCTURE_CATALOG);

/**
 * Exact official Vault numbers list (selected deterministically by seed with no neighboring repeats).
 */
export const OFFICIAL_VAULT_NUMBERS: readonly number[] = [
  1, 2, 3, 4, 5, 7, 10, 11, 12, 13, 15, 18, 20, 21, 22, 24, 26, 30, 31, 32,
  33, 34, 40, 41, 42, 43, 45, 50, 54, 55, 57, 61, 64, 65, 68, 69, 73, 76, 79,
  81, 82, 84, 88, 89, 93, 95, 99, 100, 101, 104, 106, 110, 111, 114, 115, 118,
  120,
];

function getSeededVaultOrder(seed: number): number[] {
  const arr = [...OFFICIAL_VAULT_NUMBERS];
  let s = ((Math.abs(Math.floor(seed)) ^ 0x5bd1e995) >>> 0) || 1337;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Picks a deterministic Vault number from OFFICIAL_VAULT_NUMBERS based on seed & coordinates,
 * guaranteeing neighboring vault sectors never repeat the same number.
 */
export function pickVaultNumber(
  bx: number,
  bz: number,
  seed: number,
  excludeNearby?: Set<number>
): number {
  const order = getSeededVaultOrder(seed);
  const n = order.length; // 57 = 3 * 19; strides 1 and 11 are coprime with 57 -> zero repeats in 5x5 sector neighborhood!
  const sx = Math.floor(bx / 128);
  const sz = Math.floor(bz / 128);
  const localJitter = Math.abs(Math.floor(bx / 16) * 5 + Math.floor(bz / 16) * 13);
  const baseIdx = (((sx * 1 + sz * 11 + (excludeNearby ? localJitter : 0)) % n) + n) % n;

  if (!excludeNearby || excludeNearby.size === 0) {
    return order[baseIdx];
  }
  for (let offset = 0; offset < n; offset++) {
    const candidate = order[(baseIdx + offset) % n];
    if (!excludeNearby.has(candidate)) return candidate;
  }
  return order[baseIdx];
}

export function getStructureFootprint(id: StructureId): StructureFootprint {
  switch (id) {
    case 'arbol_manzana':
      return { minX: -2, maxX: 2, minY: 0, maxY: 5, minZ: -2, maxZ: 2, frontZ: 1 };
    case 'casa_comun':
      return { minX: -3, maxX: 3, minY: 0, maxY: 5, minZ: -3, maxZ: 3, frontZ: 1 };
    case 'edificio_ciudad_azul':
      return { minX: -4, maxX: 4, minY: 0, maxY: 15, minZ: -4, maxZ: 4, frontZ: 1 };
    case 'edificio_ciudad_terr':
      return { minX: -4, maxX: 4, minY: 0, maxY: 11, minZ: -3, maxZ: 3, frontZ: 1 };
    case 'edificio_ciudad_blanco':
      return { minX: -5, maxX: 5, minY: 0, maxY: 7, minZ: -4, maxZ: 4, frontZ: 1 };
    case 'hospital':
      return { minX: -6, maxX: 6, minY: 0, maxY: 9, minZ: -4, maxZ: 4, frontZ: 1 };
    case 'estacion_policia':
      return { minX: -6, maxX: 6, minY: 0, maxY: 7, minZ: -4, maxZ: 4, frontZ: 1 };
    case 'supermercado':
      return { minX: -6, maxX: 6, minY: 0, maxY: 5, minZ: -5, maxZ: 5, frontZ: 1 };
    case 'torre_apartamentos':
      return { minX: -4, maxX: 4, minY: 0, maxY: 19, minZ: -4, maxZ: 4, frontZ: 1 };
    case 'base_militar':
      return { minX: -6, maxX: 6, minY: 0, maxY: 9, minZ: -6, maxZ: 6, frontZ: 1 };
    case 'gasolinera':
      return { minX: -6, maxX: 6, minY: 0, maxY: 5, minZ: -5, maxZ: 5, frontZ: 1 };
    case 'bodega_industrial':
      return { minX: -6, maxX: 6, minY: 0, maxY: 7, minZ: -5, maxZ: 5, frontZ: 1 };
    case 'rascacielos_escalonado':
      return { minX: -5, maxX: 5, minY: 0, maxY: 24, minZ: -5, maxZ: 5, frontZ: 1 };
    case 'torre_en_l':
      return { minX: -5, maxX: 5, minY: 0, maxY: 16, minZ: -5, maxZ: 5, frontZ: 1 };
    case 'edificio_puente':
      return { minX: -5, maxX: 5, minY: 0, maxY: 16, minZ: -4, maxZ: 4, frontZ: 1 };
    case 'centro_comercial':
      return { minX: -5, maxX: 5, minY: 0, maxY: 9, minZ: -5, maxZ: 5, frontZ: 1 };
    case 'torre_vidrio':
      return { minX: -4, maxX: 4, minY: 0, maxY: 23, minZ: -4, maxZ: 4, frontZ: 1 };
    case 'fabrica_chimeneas':
      return { minX: -5, maxX: 5, minY: 0, maxY: 14, minZ: -5, maxZ: 5, frontZ: 1 };
    case 'oficinas_azotea':
      return { minX: -5, maxX: 5, minY: 0, maxY: 14, minZ: -5, maxZ: 5, frontZ: 1 };
    case 'granja_animales':
      return { minX: -5, maxX: 5, minY: 0, maxY: 2, minZ: -5, maxZ: 5, frontZ: 1 };
    case 'estacion_petrolifera':
      return { minX: -4, maxX: 4, minY: 0, maxY: 9, minZ: -4, maxZ: 4, frontZ: 1 };
    case 'silo_nuclear':
      return { minX: -3, maxX: 3, minY: 0, maxY: 2, minZ: -3, maxZ: 4, frontZ: 1 };
    case 'puerta_refugio':
      return { minX: -3, maxX: 4, minY: 0, maxY: 4, minZ: -2, maxZ: 2, frontZ: 1 };
    case 'refugio_subterraneo':
      return { minX: -3, maxX: 4, minY: 0, maxY: 4, minZ: 6, maxZ: 11, frontZ: 1 };
    case 'refugio_abandonado':
      return { minX: -4, maxX: 4, minY: 0, maxY: 3, minZ: -4, maxZ: 5, frontZ: 1 };
    case 'sala_pasillo':
      return { minX: -2, maxX: 2, minY: 0, maxY: 3, minZ: -3, maxZ: 3, frontZ: 1 };
    case 'sala_control':
    case 'sala_dormitorio':
    case 'sala_generador':
      return { minX: -3, maxX: 3, minY: 0, maxY: 3, minZ: -3, maxZ: 3, frontZ: 1 };
  }
}

export interface StructurePlacementResult {
  furnitureToAdd: Array<{ type: FurnitureId; x: number; y: number; z: number; rotY: number }>;
  vaultDoorsToAdd: Array<{ vaultNumber: number; x: number; y: number; z: number; rotY: number }>;
  animalsToAdd: Array<{ type: AnimalId; x: number; y: number; z: number }>;
  npcsToAdd: Array<{ type: NpcId; x: number; y: number; z: number }>;
  siloMissilesToAdd?: Array<{ x: number; y: number; z: number }>;
  chestsLoot?: Array<{ x: number; y: number; z: number; entries: ChestSlotEntry[] }>;
  vaultBox?: VaultProtectedBox;
}

type SetBlockFn = (x: number, y: number, z: number, id: BlockId) => void;

function lootBlock(b: BlockId, name: string, count: number): ChestSlotEntry {
  return { item: { kind: 'block', id: String(b), name, icon: '🧱', blockId: b }, count };
}
function lootTool(id: string, name: string, icon: string, count = 1): ChestSlotEntry {
  return { item: { kind: 'tool', id, name, icon }, count };
}

export function stampStructure(
  id: StructureId,
  ox: number,
  oy: number,
  oz: number,
  setBlock: SetBlockFn,
  seedHint = 111,
  rotSteps: 0 | 1 | 2 | 3 = 0,
  excludeVaultNumbers?: Set<number>,
  overrideVaultNumber?: number
): StructurePlacementResult {
  const res: StructurePlacementResult = {
    furnitureToAdd: [],
    vaultDoorsToAdd: [],
    animalsToAdd: [],
    npcsToAdd: [],
    chestsLoot: [],
  };
  const bx = Math.floor(ox);
  const by = Math.floor(oy);
  const bz = Math.floor(oz);
  const steps = (((rotSteps % 4) + 4) % 4) as 0 | 1 | 2 | 3;
  const rotRad = steps * (Math.PI / 2);

  // Exact 90-degree rotation matching Three.js rotation.y = rotRad around pivot (bx + 0.5, bz + 0.5)
  const rotInt = (rx: number, rz: number): [number, number] => {
    if (steps === 1) return [rz, -rx];
    if (steps === 2) return [-rx, -rz];
    if (steps === 3) return [-rz, rx];
    return [rx, rz];
  };

  const rotFloat = (fx: number, fz: number): [number, number] => {
    if (steps === 1) return [fz, -fx];
    if (steps === 2) return [-fx, -fz];
    if (steps === 3) return [-fz, fx];
    return [fx, fz];
  };

  const put = (rx: number, ry: number, rz: number, b: BlockId) => {
    const [tx, tz] = rotInt(rx, rz);
    setBlock(bx + tx, by + ry, bz + tz, b);
  };

  const fillBox = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, b: BlockId) => {
    const minX = Math.min(x0, x1);
    const maxX = Math.max(x0, x1);
    const minY = Math.min(y0, y1);
    const maxY = Math.max(y0, y1);
    const minZ = Math.min(z0, z1);
    const maxZ = Math.max(z0, z1);
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          put(x, y, z, b);
        }
      }
    }
  };

  // Local float offsets (fx, fz) are relative to block center (bx + 0.5, bz + 0.5)
  const addFurniture = (type: FurnitureId, fx: number, fy: number, fz: number, localRotY = 0) => {
    const [tx, tz] = rotFloat(fx, fz);
    res.furnitureToAdd.push({
      type,
      x: bx + 0.5 + tx,
      y: by + fy,
      z: bz + 0.5 + tz,
      rotY: localRotY + rotRad,
    });
  };

  const addChestWithLoot = (fx: number, fy: number, fz: number, localRotY: number, entries: ChestSlotEntry[]) => {
    const [tx, tz] = rotFloat(fx, fz);
    const wx = bx + 0.5 + tx;
    const wy = by + fy;
    const wz = bz + 0.5 + tz;
    res.furnitureToAdd.push({ type: 'cofre', x: wx, y: wy, z: wz, rotY: localRotY + rotRad });
    res.chestsLoot!.push({ x: wx, y: wy, z: wz, entries });
  };

  const addVaultDoor = (vaultNumber: number, fx: number, fy: number, fz: number, localRotY = 0) => {
    const [tx, tz] = rotFloat(fx, fz);
    res.vaultDoorsToAdd.push({
      vaultNumber,
      x: bx + 0.5 + tx,
      y: by + fy,
      z: bz + 0.5 + tz,
      rotY: localRotY + rotRad,
    });
  };

  const addAnimal = (type: AnimalId, fx: number, fy: number, fz: number) => {
    const [tx, tz] = rotFloat(fx, fz);
    res.animalsToAdd.push({ type, x: bx + 0.5 + tx, y: by + fy, z: bz + 0.5 + tz });
  };

  const addNpc = (type: NpcId, fx: number, fy: number, fz: number) => {
    const [tx, tz] = rotFloat(fx, fz);
    res.npcsToAdd.push({ type, x: bx + 0.5 + tx, y: by + fy, z: bz + 0.5 + tz });
  };

  const vaultNum =
    overrideVaultNumber !== undefined
      ? overrideVaultNumber
      : pickVaultNumber(bx, bz, seedHint, excludeVaultNumbers);

  if (id === 'arbol_manzana') {
    for (let i = 0; i < 4; i++) put(0, i, 0, BlockId.Wood);
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        for (let dy = 3; dy <= 5; dy++) {
          if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
          if (dy === 5 && (Math.abs(dx) > 1 || Math.abs(dz) > 1)) continue;
          if (dx === 0 && dz === 0 && dy === 3) continue;
          put(dx, dy, dz, BlockId.AppleLeaves);
        }
      }
    }
    return res;
  }

  if (id === 'casa_comun') {
    fillBox(-3, -1, -3, 3, -1, 3, BlockId.Cobble);
    fillBox(-3, 0, -3, 3, 3, 3, BlockId.Planks);
    fillBox(-2, 0, -2, 2, 2, 2, BlockId.Air);
    fillBox(-3, 4, -3, 3, 4, 3, BlockId.Brick);
    fillBox(-2, 5, -2, 2, 5, 2, BlockId.Brick);
    put(0, 0, 3, BlockId.DoorClosed);
    put(0, 1, 3, BlockId.DoorClosedTop);
    put(-2, 1, 3, BlockId.Glass);
    put(2, 1, 3, BlockId.Glass);
    put(0, 3, 0, BlockId.TorchBlock);
    put(-2, 0, 2, BlockId.CraftingTable);
    addFurniture('cama', -1.5, 0, -1.2, 0);
    addFurniture('mesa', 1.5, 0, -1.2, 0);
    addFurniture('silla', 1.5, 0, 0, Math.PI);
    addChestWithLoot(1.5, 0, 1.5, Math.PI, [
      lootBlock(BlockId.Planks, 'Tablones', 16),
      lootBlock(BlockId.TorchBlock, 'Lámpara / Luz', 8),
      lootTool('pan', 'Pan de Trigo', '🍞', 4),
      lootTool('manzana', 'Manzana Roja', '🍎', 4),
      lootTool('pico_hierro', 'Pico de Hierro', '⛏️', 1),
    ]);
    return res;
  }

  if (id === 'edificio_ciudad_azul' || id === 'edificio_ciudad_terr' || id === 'edificio_ciudad_blanco') {
    const wallBlock =
      id === 'edificio_ciudad_azul'
        ? BlockId.CityCyan
        : id === 'edificio_ciudad_terr'
        ? BlockId.CityTerracotta
        : BlockId.CityWhite;
    const floors = id === 'edificio_ciudad_azul' ? 4 : id === 'edificio_ciudad_terr' ? 3 : 2;
    const rx = id === 'edificio_ciudad_blanco' ? 5 : 4;
    const rz = id === 'edificio_ciudad_terr' ? 3 : 4;

    fillBox(-rx, -1, -rz, rx, -1, rz, BlockId.Asphalt);
    fillBox(-rx, 0, -rz, rx, floors * 4 - 1, rz, wallBlock);

    for (let f = 0; f < floors; f++) {
      const fy = f * 4;
      fillBox(-(rx - 1), fy, -(rz - 1), rx - 1, fy + 2, rz - 1, BlockId.Air);
      for (let w = -(rx - 2); w <= rx - 2; w += 2) {
        put(w, fy + 1, rz, BlockId.Glass);
        put(w, fy + 1, -rz, BlockId.Glass);
      }
      put(0, fy + 3, 0, BlockId.TorchBlock);
    }
    put(0, 0, rz, BlockId.DoorClosed);
    put(0, 1, rz, BlockId.DoorClosedTop);
    put(-(rx - 1), 0, rz - 1, BlockId.CraftingTable);
    addFurniture('cama', -2, 0, -1.5, 0);
    addFurniture('mesa', 0, 0, -2, 0);
    addFurniture('silla', 0, 0, -1, Math.PI);
    addFurniture('sofa', 1.5, 0, -1.5, 0);
    addFurniture('consola_videojuegos', 1.5, 0, 1.2, Math.PI);
    addChestWithLoot(rx - 1.5, 0, rz - 1.5, Math.PI, [
      lootTool('pan', 'Pan de Trigo', '🍞', 6),
      lootTool('beber_jugo', 'Jugo de Manzana', '🧃', 3),
      lootBlock(BlockId.Planks, 'Tablones', 24),
      lootBlock(BlockId.Glass, 'Vidrio', 12),
    ]);
    return res;
  }

  // === 7 NEW COMPLETE BUILDINGS (2.2.0) ===

  if (id === 'hospital') {
    // 2-story modern white/light-gray concrete hospital with iconic Red Cross on facade
    fillBox(-6, -1, -4, 6, -1, 4, BlockId.ConcreteLightGray);
    fillBox(-6, 0, -4, 6, 8, 4, BlockId.ConcreteWhite);
    // Roof parapet trim
    fillBox(-6, 9, -4, 6, 9, 4, BlockId.ConcreteRed);
    fillBox(-5, 9, -3, 5, 9, 3, BlockId.ConcreteLightGray);
    // Floor 1 & 2 interiors
    fillBox(-5, 0, -3, 5, 3, 3, BlockId.Air);
    fillBox(-5, 4, -3, 5, 4, 3, BlockId.ConcreteLightGray);
    fillBox(-5, 5, -3, 5, 7, 3, BlockId.Air);
    // Double glass entrance + wide lobby windows
    put(0, 0, 4, BlockId.DoorClosed);
    put(0, 1, 4, BlockId.DoorClosedTop);
    put(-1, 0, 4, BlockId.DoorClosed);
    put(-1, 1, 4, BlockId.DoorClosedTop);
    for (const wx of [-4, -3, 2, 3, 4]) {
      put(wx, 1, 4, BlockId.Glass);
      put(wx, 2, 4, BlockId.Glass);
      put(wx, 6, 4, BlockId.Glass);
      put(wx, 1, -4, BlockId.Glass);
      put(wx, 6, -4, BlockId.Glass);
    }
    // Red Medical Cross on upper facade (y = 5..7, x = -1..1)
    put(0, 5, 4, BlockId.ConcreteRed);
    put(0, 6, 4, BlockId.ConcreteRed);
    put(0, 7, 4, BlockId.ConcreteRed);
    put(-1, 6, 4, BlockId.ConcreteRed);
    put(1, 6, 4, BlockId.ConcreteRed);
    // Interior lighting
    put(-3, 3, 0, BlockId.TorchBlock);
    put(3, 3, 0, BlockId.TorchBlock);
    put(0, 7, 0, BlockId.TorchBlock);
    // Medical beds, tables, reception desk, medical supply chests!
    addFurniture('cama', -4, 0, -1.8, 0);
    addFurniture('cama', -2, 0, -1.8, 0);
    addFurniture('cama', 4, 0, -1.8, 0);
    addFurniture('mesa', -3, 0, 1.5, 0);
    addFurniture('silla', -3, 0, 2.3, Math.PI);
    addFurniture('escritorio', 1, 0, -1.5, 0);
    addChestWithLoot(4, 0, 1.5, Math.PI, [
      lootTool('cubo_leche', 'Cubo de Leche', '🥛', 4),
      lootTool('beber_jugo', 'Jugo de Manzana', '🧃', 6),
      lootTool('manzana', 'Manzana Roja', '🍎', 12),
      lootTool('pan', 'Pan de Trigo', '🍞', 8),
    ]);
    return res;
  }

  if (id === 'estacion_policia') {
    // Dual Police (Blue) & Fire (Red) Emergency Station with garage bay & siren beacon
    fillBox(-6, -1, -4, 6, -1, 4, BlockId.Asphalt);
    fillBox(-6, 0, -4, 0, 6, 4, BlockId.ConcreteBlue);
    fillBox(1, 0, -4, 6, 6, 4, BlockId.ConcreteRed);
    // White horizontal trim stripe
    fillBox(-6, 4, -4, 6, 4, 4, BlockId.ConcreteWhite);
    // Hollow interior
    fillBox(-5, 0, -3, 5, 3, 3, BlockId.Air);
    fillBox(-5, 4, -3, 5, 4, 3, BlockId.ConcreteLightGray);
    fillBox(-5, 5, -3, 5, 5, 3, BlockId.Air);
    // Police entrance + Fire garage wide open doorway (3x3)
    put(-3, 0, 4, BlockId.DoorClosed);
    put(-3, 1, 4, BlockId.DoorClosedTop);
    fillBox(2, 0, 4, 4, 2, 4, BlockId.Air);
    // Front & side windows
    for (const wx of [-5, -1]) {
      put(wx, 1, 4, BlockId.Glass);
      put(wx, 2, 4, BlockId.Glass);
    }
    put(-3, 5, 4, BlockId.Glass);
    put(3, 5, 4, BlockId.Glass);
    // Rooftop blue/red beacon lights
    put(-2, 7, 2, BlockId.ConcreteLightBlue);
    put(2, 7, 2, BlockId.ConcreteRed);
    put(0, 7, 2, BlockId.TorchBlock);
    // Interior lights
    put(-3, 3, 0, BlockId.TorchBlock);
    put(3, 3, 0, BlockId.TorchBlock);
    addFurniture('consola_control', -4, 0, -2, 0);
    addFurniture('escritorio', -1, 0, -2, 0);
    addFurniture('mesa', 2, 0, -2, 0);
    addChestWithLoot(4.5, 0, -2, 0, [
      lootTool('escopeta_tactica', 'Escopeta Táctica Militar', '🎯', 1),
      lootTool('escopeta_corredera', 'Escopeta de Corredera', '🔫', 1),
      lootBlock(BlockId.IronBlock, 'Bloque Hierro', 12),
      lootBlock(BlockId.LeadBlock, 'Bloque Plomo', 8),
    ]);
    addFurniture('cama', -4, 0, 1.5, Math.PI);
    return res;
  }

  if (id === 'supermercado') {
    // Wide colorful supermarket with orange/yellow striped awning & glass storefront
    fillBox(-6, -1, -5, 6, -1, 5, BlockId.ConcreteLightGray);
    fillBox(-6, 0, -5, 6, 4, 5, BlockId.ConcreteWhite);
    fillBox(-5, 0, -4, 5, 3, 4, BlockId.Air);
    // Roof accent in bright orange & yellow
    fillBox(-6, 5, -5, 6, 5, 5, BlockId.ConcreteOrange);
    fillBox(-5, 5, -4, 5, 5, 4, BlockId.ConcreteYellow);
    // Striped front awning at z = 5, y = 3
    for (let x = -6; x <= 6; x++) {
      put(x, 3, 5, x % 2 === 0 ? BlockId.ConcreteOrange : BlockId.ConcreteYellow);
    }
    // Wide glass storefront + double door
    for (let x = -5; x <= 5; x++) {
      if (x === 0 || x === -1) {
        put(x, 0, 5, BlockId.DoorClosed);
        put(x, 1, 5, BlockId.DoorClosedTop);
      } else {
        put(x, 1, 5, BlockId.Glass);
        put(x, 2, 5, BlockId.Glass);
      }
    }
    // Interior shelves (colored concrete aisles)
    fillBox(-4, 0, -3, -4, 1, 1, BlockId.ConcreteLime);
    fillBox(4, 0, -3, 4, 1, 1, BlockId.ConcreteCyan);
    put(-2, 3, 0, BlockId.TorchBlock);
    put(2, 3, 0, BlockId.TorchBlock);
    // Checkout desks & supply chests stocked with crops, food, juice & milk!
    addFurniture('mesa', -2, 0, 2.5, 0);
    addFurniture('mesa', 2, 0, 2.5, 0);
    addChestWithLoot(-2, 0, -3, 0, [
      lootTool('manzana', 'Manzana Roja', '🍎', 16),
      lootTool('pan', 'Pan de Trigo', '🍞', 12),
      lootTool('zanahoria_item', 'Zanahoria', '🥕', 12),
      lootTool('sandia_item', 'Rodaja de Sandía', '🍉', 10),
      lootTool('calabaza_item', 'Calabaza Asada', '🎃', 8),
    ]);
    addChestWithLoot(2, 0, -3, 0, [
      lootTool('beber_jugo', 'Jugo de Manzana', '🧃', 8),
      lootTool('cubo_leche', 'Cubo de Leche', '🥛', 4),
      lootTool('semilla_trigo', 'Semillas de Trigo', '🌾', 12),
      lootTool('semilla_zanahoria', 'Zanahoria de Siembra', '🥕', 8),
      lootTool('remolacha_item', 'Remolacha', '🟣', 10),
    ]);
    return res;
  }

  if (id === 'torre_apartamentos') {
    // 5-story purple & light-gray residential tower with balconies
    fillBox(-4, -1, -4, 4, -1, 4, BlockId.Asphalt);
    fillBox(-4, 0, -4, 4, 19, 4, BlockId.ConcreteLightGray);
    for (let f = 0; f < 5; f++) {
      const fy = f * 4;
      // Purple accent band at each floor slab
      for (let x = -4; x <= 4; x++) {
        put(x, fy + 3, 4, BlockId.ConcretePurple);
        put(x, fy + 3, -4, BlockId.ConcretePurple);
      }
      for (let z = -4; z <= 4; z++) {
        put(-4, fy + 3, z, BlockId.ConcretePurple);
        put(4, fy + 3, z, BlockId.ConcretePurple);
      }
      fillBox(-3, fy, -3, 3, fy + 2, 3, BlockId.Air);
      for (const wx of [-2, 0, 2]) {
        if (f > 0 || wx !== 0) {
          put(wx, fy + 1, 4, BlockId.Glass);
          put(wx, fy + 2, 4, BlockId.Glass);
        }
        put(wx, fy + 1, -4, BlockId.Glass);
      }
      put(0, fy + 3, 0, BlockId.TorchBlock);
    }
    put(0, 0, 4, BlockId.DoorClosed);
    put(0, 1, 4, BlockId.DoorClosedTop);
    put(-3, 0, 3, BlockId.CraftingTable);
    addFurniture('cama', -2.2, 0, -2, 0);
    addFurniture('mesa', 0, 0, -2.2, 0);
    addFurniture('silla', 0, 0, -1.2, Math.PI);
    addFurniture('sofa', 2, 0, -2, 0);
    addFurniture('televisor', 2, 0, 1.5, Math.PI);
    addChestWithLoot(-2.2, 0, 1.5, Math.PI, [
      lootTool('pan', 'Pan de Trigo', '🍞', 6),
      lootTool('manzana', 'Manzana Roja', '🍎', 8),
      lootBlock(BlockId.Planks, 'Tablones', 20),
      lootBlock(BlockId.TorchBlock, 'Lámpara / Luz', 10),
    ]);
    return res;
  }

  if (id === 'base_militar') {
    // Fortified green & dark-gray military base with battlements, watchtower & guards
    fillBox(-6, -1, -6, 6, -1, 6, BlockId.Asphalt);
    // Reinforced perimeter walls
    fillBox(-6, 0, -6, 6, 3, 6, BlockId.ConcreteGreen);
    fillBox(-5, 0, -5, 5, 3, 5, BlockId.Air);
    // Battlements on top of walls
    for (let x = -6; x <= 6; x += 2) {
      put(x, 4, -6, BlockId.ConcreteGray);
      put(x, 4, 6, BlockId.ConcreteGray);
    }
    for (let z = -6; z <= 6; z += 2) {
      put(-6, 4, z, BlockId.ConcreteGray);
      put(6, 4, z, BlockId.ConcreteGray);
    }
    // Wide main gate opening
    fillBox(-1, 0, 6, 1, 2, 6, BlockId.Air);
    // Command bunker inside (back-left)
    fillBox(-5, 0, -5, 0, 4, 0, BlockId.ConcreteGray);
    fillBox(-4, 0, -4, -1, 2, -1, BlockId.Air);
    put(-2, 0, 0, BlockId.DoorClosed);
    put(-2, 1, 0, BlockId.DoorClosedTop);
    put(-3, 1, 0, BlockId.Glass);
    put(-2, 3, -2, BlockId.TorchBlock);
    // Watchtower on back-right corner
    fillBox(2, 0, -5, 5, 8, -2, BlockId.ConcreteGray);
    fillBox(3, 0, -4, 4, 7, -3, BlockId.Air);
    put(3, 7, -2, BlockId.Glass);
    put(4, 7, -2, BlockId.Glass);
    put(3, 9, -3, BlockId.TorchBlock);
    // Tactical furniture, armory chest with shotguns & 2 allied soldiers
    addFurniture('consola_control', -3, 0, -3.5, 0);
    addFurniture('mesa', -2, 0, -2, 0);
    addChestWithLoot(-1.5, 0, -3.5, 0, [
      lootTool('escopeta_pesada', 'Escopeta Pesada Tambor', '🔥', 1),
      lootTool('escopeta_tactica', 'Escopeta Táctica Militar', '🎯', 2),
      lootTool('escopeta_doble', 'Escopeta Doble Cañón', '💥', 1),
      lootBlock(BlockId.VaultWall, 'Muro Refugio (Hierro/Plomo)', 16),
      lootBlock(BlockId.LeadBlock, 'Bloque Plomo', 8),
    ]);
    addFurniture('cama', -3.8, 0, -1.5, Math.PI / 2);
    addFurniture('mesa_ingenieria', 3, 0, 2, 0);
    addNpc('militar_moderno', -2.5, 0, 4);
    addNpc('militar_moderno', 2.5, 0, 4);
    return res;
  }

  if (id === 'gasolinera') {
    // Classic Red & Yellow Canopy Gas Station with 2 pump islands & convenience shop
    fillBox(-6, -1, -5, 6, -1, 5, BlockId.Asphalt);
    // Forecourt canopy supported by 4 white concrete pillars (z = 1..5)
    fillBox(-6, 4, 0, 6, 4, 5, BlockId.ConcreteRed);
    fillBox(-6, 5, 0, 6, 5, 5, BlockId.ConcreteYellow);
    for (const px of [-5, 5]) {
      for (const pz of [1, 4]) {
        for (let y = 0; y <= 3; y++) put(px, y, pz, BlockId.ConcreteWhite);
      }
    }
    // 2 Fuel Pump Islands
    for (const ix of [-2, 2]) {
      put(ix, 0, 2, BlockId.ConcreteGray);
      put(ix, 0, 3, BlockId.ConcreteGray);
      put(ix, 1, 2, BlockId.ConcreteRed);
      put(ix, 1, 3, BlockId.ConcreteYellow);
    }
    put(0, 3, 2, BlockId.TorchBlock);
    // Back Convenience Shop (z = -5..-1)
    fillBox(-5, 0, -5, 5, 3, -1, BlockId.ConcreteWhite);
    fillBox(-4, 0, -4, 4, 2, -2, BlockId.Air);
    fillBox(-5, 4, -5, 5, 4, -1, BlockId.ConcreteRed);
    put(0, 0, -1, BlockId.DoorClosed);
    put(0, 1, -1, BlockId.DoorClosedTop);
    for (const wx of [-3, -2, 2, 3]) put(wx, 1, -1, BlockId.Glass);
    put(0, 3, -3, BlockId.TorchBlock);
    addFurniture('escritorio', -2.5, 0, -3.2, 0);
    addFurniture('consola_control', 0, 0, -3.2, 0);
    addChestWithLoot(2.5, 0, -3.2, 0, [
      lootTool('cubo_gasolina', 'Cubo de Gasolina', '⛽', 6),
      lootTool('cubo_petroleo', 'Cubo de Petróleo', '🛢️', 4),
      lootTool('beber_jugo', 'Jugo de Manzana', '🧃', 4),
    ]);
    return res;
  }

  if (id === 'bodega_industrial') {
    // Large dark-gray & orange industrial warehouse with stepped roof, crates/chests & workbench
    fillBox(-6, -1, -5, 6, -1, 5, BlockId.ConcreteGray);
    fillBox(-6, 0, -5, 6, 5, 5, BlockId.ConcreteGray);
    fillBox(-5, 0, -4, 5, 4, 4, BlockId.Air);
    // Orange industrial safety stripe around exterior
    for (let x = -6; x <= 6; x++) {
      put(x, 3, 5, BlockId.ConcreteOrange);
      put(x, 3, -5, BlockId.ConcreteOrange);
    }
    for (let z = -5; z <= 5; z++) {
      put(-6, 3, z, BlockId.ConcreteOrange);
      put(6, 3, z, BlockId.ConcreteOrange);
    }
    // Stepped arched metal roof
    fillBox(-5, 6, -4, 5, 6, 4, BlockId.ConcreteBlack);
    fillBox(-3, 7, -3, 3, 7, 3, BlockId.ConcreteLightGray);
    // Wide 3x3 loading bay opening on front (+Z)
    fillBox(-1, 0, 5, 1, 2, 5, BlockId.Air);
    // Clerestory industrial windows
    for (const wx of [-4, -2, 2, 4]) {
      put(wx, 4, 5, BlockId.Glass);
      put(wx, 4, -5, BlockId.Glass);
    }
    put(-3, 5, 0, BlockId.TorchBlock);
    put(3, 5, 0, BlockId.TorchBlock);
    // Storage chests stocked with minerals, colored concrete & tools + Crafting Table!
    put(4, 0, -3, BlockId.CraftingTable);
    addChestWithLoot(-4, 0, -3, 0, [
      lootBlock(BlockId.IronOre, 'Mena Hierro', 24),
      lootBlock(BlockId.CoalOre, 'Mena Carbón', 24),
      lootBlock(BlockId.GoldOre, 'Mena Oro', 12),
      lootBlock(BlockId.DiamondOre, 'Mena Diamante', 6),
      lootBlock(BlockId.LeadOre, 'Mena Plomo', 16),
    ]);
    addChestWithLoot(-2, 0, -3, 0, [
      lootBlock(BlockId.ConcreteYellow, 'Hormigón Amarillo', 32),
      lootBlock(BlockId.ConcreteRed, 'Hormigón Rojo', 32),
      lootBlock(BlockId.ConcreteBlue, 'Hormigón Azul', 32),
      lootBlock(BlockId.ConcreteOrange, 'Hormigón Naranja', 32),
      lootBlock(BlockId.ConcreteGray, 'Hormigón Gris', 32),
    ]);
    addChestWithLoot(2, 0, -3, 0, [
      lootTool('pico_hierro', 'Pico de Hierro', '⛏️', 2),
      lootTool('hacha_hierro', 'Hacha de Hierro', '🪓', 2),
      lootTool('cubo_vacio', 'Cubo Vacío', '🪣', 4),
    ]);
    addFurniture('mesa_trabajo', 4, 0, -1, -Math.PI / 2);
    addFurniture('mesa_ingenieria', 4, 0, 1, -Math.PI / 2);
    return res;
  }

  // === 7 NEW MEGACITY ARCHITECTURAL TYPOLOGIES (Krassman 3.0.0 — 14+ Total Building Shapes!) ===

  if (id === 'rascacielos_escalonado') {
    // 6-story stepped skyscraper with setback upper tiers & rooftop antenna
    fillBox(-5, -1, -5, 5, -1, 5, BlockId.ConcreteGray);
    // Lower tier (floors 0..2, y=0..11)
    fillBox(-5, 0, -5, 5, 11, 5, BlockId.ConcreteBlue);
    for (let f = 0; f < 3; f++) {
      const fy = f * 4;
      fillBox(-4, fy, -4, 4, fy + 2, 4, BlockId.Air);
      for (const wx of [-3, -1, 1, 3]) {
        put(wx, fy + 1, 5, BlockId.Glass); put(wx, fy + 2, 5, BlockId.Glass);
        put(wx, fy + 1, -5, BlockId.Glass); put(wx, fy + 2, -5, BlockId.Glass);
        put(5, fy + 1, wx, BlockId.Glass); put(-5, fy + 1, wx, BlockId.Glass);
      }
      put(0, fy + 3, 0, BlockId.TorchBlock);
    }
    // Mid setback tier (floors 3..4, y=12..19)
    fillBox(-3, 12, -3, 3, 19, 3, BlockId.ConcreteLightBlue);
    for (let f = 3; f < 5; f++) {
      const fy = f * 4;
      fillBox(-2, fy, -2, 2, fy + 2, 2, BlockId.Air);
      for (const wx of [-2, 0, 2]) {
        put(wx, fy + 1, 3, BlockId.Glass); put(wx, fy + 1, -3, BlockId.Glass);
      }
      put(0, fy + 3, 0, BlockId.TorchBlock);
    }
    // Penthouse spire (y=20..23)
    fillBox(-2, 20, -2, 2, 23, 2, BlockId.ConcreteWhite);
    fillBox(-1, 20, -1, 1, 22, 1, BlockId.Air);
    put(0, 24, 0, BlockId.IronBlock);
    put(0, 25, 0, BlockId.TorchBlock);
    put(0, 0, 5, BlockId.DoorClosed);
    put(0, 1, 5, BlockId.DoorClosedTop);
    addFurniture('escritorio', -2.5, 0, -2.5, 0);
    addFurniture('sofa', 2.2, 0, -2.2, 0);
    addFurniture('cama_azul', -2.5, 0, 2, Math.PI);
    return res;
  }

  if (id === 'torre_en_l') {
    // L-shaped modern concrete & terracotta residential/office tower with corner plaza
    fillBox(-5, -1, -5, 5, -1, 5, BlockId.ConcreteLightGray);
    // Back wing (-5..5, z=-5..-1) + Left wing (x=-5..-1, z=-1..5)
    fillBox(-5, 0, -5, 5, 15, -1, BlockId.ConcreteWhite);
    fillBox(-5, 0, -1, -1, 15, 5, BlockId.ConcreteOrange);
    for (let f = 0; f < 4; f++) {
      const fy = f * 4;
      fillBox(-4, fy, -4, 4, fy + 2, -2, BlockId.Air);
      fillBox(-4, fy, -2, -2, fy + 2, 4, BlockId.Air);
      for (const wx of [-3, 0, 3]) {
        put(wx, fy + 1, -5, BlockId.Glass);
        put(wx, fy + 1, -1, BlockId.Glass);
      }
      for (const wz of [0, 2, 4]) {
        put(-5, fy + 1, wz, BlockId.Glass);
        put(-1, fy + 1, wz, BlockId.Glass);
      }
      put(-3, fy + 3, -3, BlockId.TorchBlock);
      put(2, fy + 3, -3, BlockId.TorchBlock);
    }
    put(-3, 0, 5, BlockId.DoorClosed);
    put(-3, 1, 5, BlockId.DoorClosedTop);
    addFurniture('cama_naranja', 2.5, 0, -3, 0);
    addFurniture('mesa', -3, 0, 1.5, 0);
    addFurniture('silla', -3, 0, 2.5, Math.PI);
    return res;
  }

  if (id === 'edificio_puente') {
    // Twin towers linked by an elevated glass skybridge at floors 2-3!
    fillBox(-5, -1, -4, 5, -1, 4, BlockId.ConcreteGray);
    // Left tower (-5..-2) & Right tower (2..5)
    fillBox(-5, 0, -4, -2, 15, 4, BlockId.ConcreteCyan);
    fillBox(2, 0, -4, 5, 15, 4, BlockId.ConcreteCyan);
    for (let f = 0; f < 4; f++) {
      const fy = f * 4;
      fillBox(-4, fy, -3, -3, fy + 2, 3, BlockId.Air);
      fillBox(3, fy, -3, 4, fy + 2, 3, BlockId.Air);
      put(-3, fy + 1, 4, BlockId.Glass); put(3, fy + 1, 4, BlockId.Glass);
      put(-3, fy + 3, 0, BlockId.TorchBlock); put(3, fy + 3, 0, BlockId.TorchBlock);
    }
    // Elevated Glass Skybridge (x=-1..1, y=8..11, z=-2..2)
    fillBox(-1, 8, -2, 1, 8, 2, BlockId.ConcreteWhite);
    fillBox(-1, 11, -2, 1, 11, 2, BlockId.ConcreteWhite);
    fillBox(-2, 9, -1, 2, 10, 1, BlockId.Air);
    fillBox(-1, 9, 2, 1, 10, 2, BlockId.Glass);
    fillBox(-1, 9, -2, 1, 10, -2, BlockId.Glass);
    put(-3, 0, 4, BlockId.DoorClosed); put(-3, 1, 4, BlockId.DoorClosedTop);
    put(3, 0, 4, BlockId.DoorClosed); put(3, 1, 4, BlockId.DoorClosedTop);
    addFurniture('escritorio', -3.5, 0, -1.5, 0);
    addFurniture('cama_cian', 3.5, 0, -1.5, 0);
    return res;
  }

  if (id === 'centro_comercial') {
    // Wide 2-story Shopping Mall with skylight glass roof & colorful storefront
    fillBox(-5, -1, -5, 5, -1, 5, BlockId.ConcreteWhite);
    fillBox(-5, 0, -5, 5, 8, 5, BlockId.ConcreteLightGray);
    fillBox(-4, 0, -4, 4, 3, 4, BlockId.Air);
    fillBox(-4, 4, -4, 4, 4, 4, BlockId.ConcreteWhite);
    fillBox(-2, 4, -2, 2, 4, 2, BlockId.Air); // central atrium opening
    fillBox(-4, 5, -4, 4, 7, 4, BlockId.Air);
    fillBox(-3, 8, -3, 3, 8, 3, BlockId.Glass); // skylight roof
    // Colorful mall sign stripe
    for (let x = -5; x <= 5; x++) put(x, 4, 5, x % 2 === 0 ? BlockId.ConcretePink : BlockId.ConcreteYellow);
    for (let x = -3; x <= 3; x++) {
      if (x === 0 || x === -1) {
        put(x, 0, 5, BlockId.DoorClosed); put(x, 1, 5, BlockId.DoorClosedTop);
      } else {
        put(x, 1, 5, BlockId.Glass); put(x, 2, 5, BlockId.Glass);
      }
    }
    put(-3, 3, 0, BlockId.TorchBlock); put(3, 3, 0, BlockId.TorchBlock);
    addFurniture('mesa', -2.5, 0, -2.5, 0);
    addFurniture('sofa', 2.5, 0, -2.5, 0);
    addChestWithLoot(0, 0, -3.5, 0, [
      lootTool('pan', 'Pan de Trigo', 'pan', 8),
      lootTool('beber_jugo', 'Jugo de Manzana', 'beber_jugo', 6),
      lootBlock(BlockId.Wool, 'Lana', 12),
    ]);
    return res;
  }

  if (id === 'torre_vidrio') {
    // Sleek 6-story modern glass curtain-wall skyscraper with steel corner columns
    fillBox(-4, -1, -4, 4, -1, 4, BlockId.ConcreteGray);
    for (let f = 0; f < 6; f++) {
      const fy = f * 4;
      fillBox(-4, fy, -4, 4, fy + 3, 4, BlockId.Glass);
      fillBox(-3, fy, -3, 3, fy + 2, 3, BlockId.Air);
      fillBox(-4, fy + 3, -4, 4, fy + 3, 4, BlockId.ConcreteGray);
      // Dark corner structural columns
      for (const cx of [-4, 4]) {
        for (const cz of [-4, 4]) {
          for (let dy = 0; dy <= 3; dy++) put(cx, fy + dy, cz, BlockId.ConcreteBlack);
        }
      }
      put(0, fy + 3, 0, BlockId.TorchBlock);
    }
    put(0, 0, 4, BlockId.DoorClosed); put(0, 1, 4, BlockId.DoorClosedTop);
    addFurniture('escritorio', -2, 0, -2, 0);
    addFurniture('televisor', 2, 0, -2, 0);
    addFurniture('cama_blanca', 0, 0, -2.5, 0);
    return res;
  }

  if (id === 'fabrica_chimeneas') {
    // Brick & dark concrete industrial factory with 2 tall smokestacks
    fillBox(-5, -1, -5, 5, -1, 5, BlockId.ConcreteGray);
    fillBox(-5, 0, -5, 5, 5, 5, BlockId.Brick);
    fillBox(-4, 0, -4, 4, 4, 4, BlockId.Air);
    fillBox(-5, 5, -5, 5, 5, 5, BlockId.ConcreteBlack);
    // Two tall industrial chimneys on back corners
    for (const cx of [-4, 3]) {
      fillBox(cx, 5, -4, cx + 1, 13, -3, BlockId.ConcreteGray);
      fillBox(cx, 12, -4, cx + 1, 12, -3, BlockId.ConcreteOrange);
    }
    fillBox(-1, 0, 5, 1, 2, 5, BlockId.Air);
    put(-3, 2, 5, BlockId.Glass); put(3, 2, 5, BlockId.Glass);
    put(0, 4, 0, BlockId.TorchBlock);
    put(-3, 0, -2, BlockId.CraftingTable);
    addFurniture('mesa_ingenieria', 2.5, 0, -2.5, 0);
    addChestWithLoot(-2.5, 0, 2, Math.PI, [
      lootBlock(BlockId.IronOre, 'Mena Hierro', 16),
      lootBlock(BlockId.CoalOre, 'Mena Carbón', 16),
      lootBlock(BlockId.VehicleWheel, 'Rueda de Vehículo', 4),
    ]);
    return res;
  }

  if (id === 'oficinas_azotea') {
    // 3-story corporate office building with rooftop helipad & lounge
    fillBox(-5, -1, -5, 5, -1, 5, BlockId.ConcreteLightGray);
    fillBox(-5, 0, -5, 5, 11, 5, BlockId.ConcreteLightGray);
    for (let f = 0; f < 3; f++) {
      const fy = f * 4;
      fillBox(-4, fy, -4, 4, fy + 2, 4, BlockId.Air);
      for (const wx of [-3, -1, 1, 3]) {
        put(wx, fy + 1, 5, BlockId.Glass); put(wx, fy + 1, -5, BlockId.Glass);
      }
      put(0, fy + 3, 0, BlockId.TorchBlock);
    }
    // Rooftop parapet + Helipad 'H' marking in yellow concrete
    for (let x = -5; x <= 5; x++) {
      put(x, 12, 5, BlockId.ConcreteGray); put(x, 12, -5, BlockId.ConcreteGray);
    }
    for (let z = -5; z <= 5; z++) {
      put(-5, 12, z, BlockId.ConcreteGray); put(5, 12, z, BlockId.ConcreteGray);
    }
    for (let z = -2; z <= 2; z++) {
      put(-2, 11, z, BlockId.ConcreteYellow);
      put(2, 11, z, BlockId.ConcreteYellow);
    }
    for (let x = -1; x <= 1; x++) put(x, 11, 0, BlockId.ConcreteYellow);
    put(0, 0, 5, BlockId.DoorClosed); put(0, 1, 5, BlockId.DoorClosedTop);
    addFurniture('escritorio', -2.5, 0, -2, 0);
    addFurniture('escritorio', 2.5, 0, -2, 0);
    addFurniture('silla', -2.5, 0, -1, Math.PI);
    return res;
  }

  if (id === 'granja_animales') {
    fillBox(-5, -1, -5, 5, -1, 5, BlockId.Grass);
    for (let x = -5; x <= 5; x++) {
      put(x, 0, -5, BlockId.Fence);
      put(x, 0, 5, BlockId.Fence);
    }
    for (let z = -5; z <= 5; z++) {
      put(-5, 0, z, BlockId.Fence);
      put(5, 0, z, BlockId.Fence);
    }
    put(0, 0, 5, BlockId.DoorOpen);
    put(0, 1, 5, BlockId.DoorOpenTop);

    for (let z = -3; z <= 3; z++) {
      put(2, -1, z, BlockId.Water);
      put(1, -1, z, BlockId.Farmland);
      put(3, -1, z, BlockId.Farmland);
      put(4, -1, z, BlockId.Farmland);
    }
    put(1, 0, -2, BlockId.CropWheat3);
    put(1, 0, -1, BlockId.CropWheat2);
    put(1, 0, 0, BlockId.CropBeet3);
    put(1, 0, 1, BlockId.CropCarrot3);
    put(3, 0, -1, BlockId.CropMelon3);
    put(3, 0, 1, BlockId.CropPumpkin3);

    addAnimal('vaca', -2.5, 0, -2);
    addAnimal('oveja', -2.5, 0, 1.5);
    addAnimal('cerdo', -1, 0, -0.5);
    addAnimal('gallina', -3.5, 0, 0.5);
    return res;
  }

  if (id === 'estacion_petrolifera') {
    fillBox(-4, -1, -4, 4, -1, 4, BlockId.Asphalt);
    fillBox(-3, 0, -3, 0, 3, 0, BlockId.IronBlock);
    fillBox(-2, 0, -2, -1, 2, -1, BlockId.Oil);
    for (let y = 0; y <= 8; y++) {
      put(2, y, -2, BlockId.LeadBlock);
      put(4, y, -2, BlockId.LeadBlock);
      put(2, y, 0, BlockId.LeadBlock);
      put(4, y, 0, BlockId.LeadBlock);
    }
    fillBox(2, 8, -2, 4, 8, 0, BlockId.GoldBlock);
    fillBox(0, 2, -1, 2, 2, -1, BlockId.VaultWall);
    put(3, 9, -1, BlockId.TorchBlock);
    addFurniture('consola_control', -2, 0, 2.5, 0);
    addChestWithLoot(1, 0, 2.5, 0, [
      lootTool('cubo_petroleo', 'Cubo de Petróleo', '🛢️', 6),
      lootTool('cubo_gasolina', 'Cubo de Gasolina', '⛽', 4),
      lootBlock(BlockId.IronBlock, 'Bloque Hierro', 12),
    ]);
    return res;
  }

  if (id === 'silo_nuclear') {
    const depth = Math.min(8, Math.max(4, by - 2));
    fillBox(-3, -depth, -3, 3, 0, 3, BlockId.VaultWall);
    fillBox(-2, -depth + 1, -2, 2, -1, 2, BlockId.Air);
    fillBox(-1, 0, -1, 1, 0, 1, BlockId.SiloHatch);
    put(-2, -2, -2, BlockId.TorchBlock);
    put(2, -2, 2, BlockId.TorchBlock);
    addFurniture('consola_silo', 0, 1, 3.2, 0);
    // Exact 3D Silo Missile (white body, red nose tip, 2-row checkered band, 2 dark-gray nozzles)
    res.siloMissilesToAdd = [{ x: bx + 0.5, y: by - depth + 3.2, z: bz + 0.5 }];
    return res;
  }

  if (id === 'puerta_refugio') {
    // Gray entrance wall with exact 3x3 opening [-1..1] x [0..2], right-side ground console!
    fillBox(-3, -1, -2, 4, -1, 2, BlockId.VaultFloor);
    fillBox(-3, 0, 0, 4, 4, 0, BlockId.VaultWall);
    fillBox(-1, 0, 0, 1, 2, 0, BlockId.Air);
    // Clear front & back space
    fillBox(-3, 0, 1, 4, 3, 2, BlockId.Air);
    fillBox(-2, 0, -2, 4, 3, -1, BlockId.Air);
    addVaultDoor(vaultNum, 0, 0, 0, 0);
    // Yellow/gray control console RIGHT beside the door (+X = right side facing door) at ground level!
    addFurniture('consola_control', 2.4, 0, 1.05, 0);
    // Inside console on left (-X) behind wall
    addFurniture('consola_control', -2.2, 0, -1.1, Math.PI);
    return res;
  }

  if (id === 'refugio_subterraneo') {
    // Fallout-Style Underground Shelter (2.2.0):
    // 1. Exact 3x3 flush armored gear Vault Door in gray portal wall (z = 9)
    // 2. Yellow/gray Control Console located RIGHT beside the door (+X) at ground level
    // 3. 3-PASS construction: Solid Shell -> Floors/Steps -> EXPLICIT FINAL AIR CARVING PASS
    //    guaranteeing >= 4 blocks of clear AIR headroom over EVERY stair step & landing!
    const ugY = Math.max(3, by - 6);
    const dy = ugY - by; // e.g. -6
    const stepsCount = Math.max(1, -dy - 1); // e.g. 5 steps (z = 6..2), descending from y=0 to y=-6
    const stairEndZ = 6 - stepsCount; // e.g. 1 (bottom landing at z = 1, Reception Hall at z <= 0)
    const zMax = stairEndZ; // e.g. 1
    const zMin = stairEndZ - 11; // e.g. -10

    // --- PASS 1: SOLID ARMORED SHELL ---
    // Flush surface portal wall at z = 9 (x = -3..4, y = -1..4)
    fillBox(-3, -1, 9, 4, 4, 9, BlockId.VaultWall);
    // Shielded vestibule shell right behind portal wall (z = 7..8, x = -3..5, ceiling at y = 4)
    fillBox(-3, -1, 7, 5, 4, 8, BlockId.VaultWall);
    // Descending stairwell armored shaft casing (ceiling at standY + 4 so 4 air blocks fit cleanly!)
    for (let s = 1; s <= stepsCount; s++) {
      const standY = -s;
      const sz = 7 - s; // 6, 5, 4, 3, 2
      fillBox(-2, standY - 2, sz, 2, standY + 4, sz, BlockId.VaultWall);
    }
    // Main underground Vault complex outer shell (ceiling at dy + 4)
    fillBox(-8, dy - 1, zMin, 8, dy + 4, zMax, BlockId.VaultWall);

    // --- PASS 2: FLOORS & STAIR STEPS ---
    // Ground apron outside entrance (z = 10..11, x = -3..4)
    fillBox(-3, -1, 10, 4, -1, 11, BlockId.VaultFloor);
    // Vestibule floor
    fillBox(-2, -1, 7, 4, -1, 8, BlockId.VaultFloor);
    // Underground complex floor
    fillBox(-7, dy - 1, zMin + 1, 7, dy - 1, zMax, BlockId.VaultFloor);
    // Walkable stair steps descending 1 block per step (s = 1..stepsCount, z = 6..2)
    for (let s = 1; s <= stepsCount; s++) {
      const standY = -s;
      const sz = 7 - s;
      fillBox(-1, standY - 1, sz, 1, standY - 1, sz, BlockId.Stairs);
    }
    // Solid floor under bottom landing
    fillBox(-1, dy - 1, stairEndZ - 1, 1, dy - 1, stairEndZ, BlockId.VaultFloor);

    // --- PASS 3: EXPLICIT FINAL AIR CARVING (AFTER ALL WALLS & TERRAIN!) ---
    // Clear outside entrance apron (no hills, grass, dirt or trees blocking entrance or console!)
    fillBox(-3, 0, 10, 4, 4, 12, BlockId.Air);
    // Exact 3x3 doorway opening flush in gray portal wall (x = -1..1, y = 0..2, z = 9)
    fillBox(-1, 0, 9, 1, 2, 9, BlockId.Air);
    // Clear vestibule & door-roll pocket (4 blocks tall: y = 0..3)
    fillBox(-2, 0, 7, 4, 3, 8, BlockId.Air);
    // Clear top stairwell landing (z = 7, y = 0..3 -> 4 blocks high)
    fillBox(-1, 0, 7, 1, 3, 7, BlockId.Air);
    // Clear EVERY stair step with >= 4 FULL BLOCKS OF FREE AIR (y = standY .. standY + 3)!
    for (let s = 1; s <= stepsCount; s++) {
      const standY = -s;
      const sz = 7 - s;
      fillBox(-1, standY, sz, 1, standY + 3, sz, BlockId.Air);
    }
    // Clear bottom stairwell landing connecting into Reception Hall (4 full blocks: dy .. dy + 3)
    fillBox(-1, dy, stairEndZ - 1, 1, dy + 3, stairEndZ, BlockId.Air);

    // Main Underground Rooms (all 4 blocks tall: dy .. dy + 3)
    // Central Reception Hall
    fillBox(-3, dy, zMax - 6, 3, dy + 3, zMax - 1, BlockId.Air);
    // West Wing: Dormitory with Beds
    fillBox(-7, dy, zMax - 6, -4, dy + 3, zMax - 1, BlockId.Air);
    fillBox(-4, dy, zMax - 4, -4, dy + 2, zMax - 3, BlockId.Air);
    // East Wing: Control Room
    fillBox(4, dy, zMax - 6, 7, dy + 3, zMax - 1, BlockId.Air);
    fillBox(4, dy, zMax - 4, 4, dy + 2, zMax - 3, BlockId.Air);
    // North Wing: Generator Reactor Room
    fillBox(-3, dy, zMin + 1, 3, dy + 3, zMax - 7, BlockId.Air);
    fillBox(-1, dy, zMax - 7, 1, dy + 2, zMax - 7, BlockId.Air);

    // Reactor core & ceiling lamps (placed cleanly in ceiling layer so headroom stays clear)
    put(0, dy, zMin + 3, BlockId.LeadBlock);
    put(0, dy + 1, zMin + 3, BlockId.TorchBlock);
    put(0, dy + 2, zMin + 3, BlockId.IronBlock);
    put(0, 4, 7, BlockId.TorchBlock);
    put(0, dy + 4, zMax - 3, BlockId.TorchBlock);
    put(-6, dy + 4, zMax - 3, BlockId.TorchBlock);
    put(6, dy + 4, zMax - 3, BlockId.TorchBlock);

    // Exact 3x3 Surface Vault Door embedded flush in portal wall at z = 9
    addVaultDoor(vaultNum, 0, 0, 9, 0);

    // Register protected interior volume so when Vault Door is sealed, ZERO interior blocks can be damaged!
    const corners: Array<[number, number]> = [
      rotInt(-8, zMin),
      rotInt(8, zMin),
      rotInt(-8, 9),
      rotInt(8, 9),
    ];
    const xs = corners.map((c) => bx + c[0]);
    const zs = corners.map((c) => bz + c[1]);
    res.vaultBox = {
      vaultId: `vb_${bx}_${by}_${bz}_${vaultNum}`,
      minX: Math.min(...xs),
      maxX: Math.max(...xs),
      minY: by + dy - 1,
      maxY: by + 4,
      minZ: Math.min(...zs),
      maxZ: Math.max(...zs),
    };

    // OUTSIDE Vault Control Console located RIGHT beside the door (+X) at ground level!
    addFurniture('consola_control', 2.4, 0, 10.1, 0);
    // INSIDE Vault Control Console right behind the door on left side (-X)
    addFurniture('consola_control', -1.8, 0, 7.6, Math.PI);
    // Underground rooms furniture + Crafting Table + Survival supply chest!
    put(2, dy, zMax - 2, BlockId.CraftingTable);
    addFurniture('cama', -6.2, dy, zMax - 5, 0);
    addFurniture('cama', -6.2, dy, zMax - 2, Math.PI);
    addFurniture('consola_control', 6, dy, zMax - 5, 0);
    addFurniture('consola_videojuegos', 6, dy, zMax - 2, Math.PI);
    addChestWithLoot(-2.2, dy, zMin + 2, 0, [
      lootTool('beber_jugo', 'Jugo de Manzana', '🧃', 6),
      lootTool('cubo_leche', 'Cubo de Leche', '🥛', 3),
      lootTool('pan', 'Pan de Trigo', '🍞', 10),
      lootTool('escopeta_tactica', 'Escopeta Táctica Militar', '🎯', 1),
    ]);

    addNpc('militar_moderno', -2.2, 0, 11.2);
    addNpc('aldeano_ciudadano', 0, dy, zMax - 3);
    return res;
  }

  if (id === 'sala_pasillo') {
    fillBox(-2, -1, -3, 2, 3, 3, BlockId.VaultWall);
    fillBox(-1, 0, -3, 1, 2, 3, BlockId.Air);
    put(0, 3, 0, BlockId.TorchBlock);
    return res;
  }

  if (id === 'sala_control') {
    fillBox(-3, -1, -3, 3, 3, 3, BlockId.VaultWall);
    fillBox(-2, 0, -2, 2, 2, 2, BlockId.Air);
    put(0, 0, 3, BlockId.Air);
    put(0, 1, 3, BlockId.Air);
    put(0, 3, 0, BlockId.TorchBlock);
    addFurniture('consola_control', 0, 0, -1.5, 0);
    return res;
  }

  if (id === 'sala_dormitorio') {
    fillBox(-3, -1, -3, 3, 3, 3, BlockId.VaultWall);
    fillBox(-2, 0, -2, 2, 2, 2, BlockId.Air);
    put(0, 0, 3, BlockId.Air);
    put(0, 1, 3, BlockId.Air);
    put(0, 3, 0, BlockId.TorchBlock);
    addFurniture('cama', -1.4, 0, -1.2, 0);
    addFurniture('cama', 1.4, 0, -1.2, 0);
    return res;
  }

  if (id === 'sala_generador') {
    fillBox(-3, -1, -3, 3, 3, 3, BlockId.VaultWall);
    fillBox(-2, 0, -2, 2, 2, 2, BlockId.Air);
    put(0, 0, 3, BlockId.Air);
    put(0, 1, 3, BlockId.Air);
    put(0, 0, 0, BlockId.LeadBlock);
    put(0, 1, 0, BlockId.TorchBlock);
    return res;
  }

  // refugio_abandonado
  fillBox(-4, -1, -4, 4, -1, 5, BlockId.VaultFloor);
  fillBox(-4, 0, -4, 4, 3, 4, BlockId.VaultRusted);
  fillBox(-3, 0, -3, 3, 2, 3, BlockId.Air);
  fillBox(-1, 0, 4, 1, 2, 4, BlockId.Air);
  fillBox(-4, 0, 5, 4, 3, 6, BlockId.Air);
  put(-1, 3, -1, BlockId.Air);
  put(4, 1, 1, BlockId.Air);
  addVaultDoor(vaultNum, 0, 0, 4, 0);
  addFurniture('consola_control', 2.4, 0, 5.1, 0);
  addChestWithLoot(2, 0, -2, 0, [
    lootBlock(BlockId.LeadOre, 'Mena Plomo', 8),
    lootTool('pico_hierro', 'Pico de Hierro', '⛏️', 1),
  ]);
  return res;
}

/**
 * Generates a Large Completed City with a concrete road grid (BlockId.RoadConcrete),
 * sidewalks, street lamps, 4 varied fully-equipped complete buildings & city NPCs!
 * Called on a 12-chunk grid so cities always maintain >= 12 chunks separation.
 */
export function stampCityBlock(
  ox: number,
  oy: number,
  oz: number,
  setBlock: SetBlockFn,
  seed: number
): StructurePlacementResult {
  const combined: StructurePlacementResult = {
    furnitureToAdd: [],
    vaultDoorsToAdd: [],
    animalsToAdd: [],
    npcsToAdd: [],
    chestsLoot: [],
  };
  const bx = Math.floor(ox);
  const by = Math.floor(oy);
  const bz = Math.floor(oz);

  // 1. Level concrete plaza base & intersecting Concrete Roads (3 blocks wide N-S & E-W) + sidewalks!
  const cityR = 17;
  for (let dx = -cityR; dx <= cityR; dx++) {
    for (let dz = -cityR; dz <= cityR; dz++) {
      // Clear trees/grass above ground
      for (let h = 0; h <= 8; h++) setBlock(bx + dx, by + h, bz + dz, BlockId.Air);
      // Solid foundation under roads/buildings
      setBlock(bx + dx, by - 2, bz + dz, BlockId.Stone);

      const onRoadNS = Math.abs(dx) <= 1;
      const onRoadEW = Math.abs(dz) <= 1;
      const onSidewalk = Math.abs(dx) === 2 || Math.abs(dz) === 2;

      if (onRoadNS || onRoadEW) {
        setBlock(bx + dx, by - 1, bz + dz, BlockId.RoadConcrete);
      } else if (onSidewalk) {
        setBlock(bx + dx, by - 1, bz + dz, BlockId.ConcreteLightGray);
      } else {
        setBlock(bx + dx, by - 1, bz + dz, BlockId.ConcreteGray);
      }
    }
  }

  // 2. Street Lamps along the concrete avenue corners
  for (const lx of [-2, 2]) {
    for (const lz of [-10, -3, 3, 10]) {
      setBlock(bx + lx, by, bz + lz, BlockId.Fence);
      setBlock(bx + lx, by + 1, bz + lz, BlockId.Fence);
      setBlock(bx + lx, by + 2, bz + lz, BlockId.TorchBlock);
    }
  }

  // 3. Place 4 complete, varied, fully-equipped buildings in the 4 quadrants facing the concrete avenues!
  const buildingPool: StructureId[] = [
    'hospital',
    'supermercado',
    'estacion_policia',
    'torre_apartamentos',
    'gasolinera',
    'edificio_ciudad_azul',
    'bodega_industrial',
  ];
  const pickIdx = Math.abs(Math.floor(seed)) % buildingPool.length;
  const quadrants: Array<{ dx: number; dz: number; rot: 0 | 1 | 2 | 3; id: StructureId }> = [
    { dx: -10, dz: -10, rot: 0, id: buildingPool[pickIdx % buildingPool.length] },
    { dx: 10, dz: -10, rot: 0, id: buildingPool[(pickIdx + 1) % buildingPool.length] },
    { dx: -10, dz: 10, rot: 2, id: buildingPool[(pickIdx + 2) % buildingPool.length] },
    { dx: 10, dz: 10, rot: 2, id: buildingPool[(pickIdx + 3) % buildingPool.length] },
  ];

  for (const q of quadrants) {
    const r = stampStructure(q.id, bx + q.dx, by, bz + q.dz, setBlock, seed + q.dx, q.rot);
    combined.furnitureToAdd.push(...r.furnitureToAdd);
    combined.vaultDoorsToAdd.push(...r.vaultDoorsToAdd);
    combined.animalsToAdd.push(...r.animalsToAdd);
    combined.npcsToAdd.push(...r.npcsToAdd);
    if (r.chestsLoot) combined.chestsLoot!.push(...r.chestsLoot);
  }

  // 4. City Citizens & Guards on the avenues
  combined.npcsToAdd.push(
    { type: 'aldeano_ciudadano', x: bx + 0.5, y: by, z: bz + 5.5 },
    { type: 'aldeano_bibliotecario', x: bx - 5.5, y: by, z: bz + 0.5 },
    { type: 'militar_moderno', x: bx + 5.5, y: by, z: bz + 0.5 }
  );

  return combined;
}
