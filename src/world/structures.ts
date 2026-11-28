import { AnimalId, BlockId, FurnitureId, NpcId, StructureId } from '../types';

export interface StructureMeta {
  id: StructureId;
  name: string;
  icon: string;
  category: 'edificio' | 'refugio';
  hint: string;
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
    hint: 'Edificio residencial cálido de 3 pisos en L',
  },
  edificio_ciudad_blanco: {
    id: 'edificio_ciudad_blanco',
    name: 'Corporativo Blanco',
    icon: '🏛️',
    category: 'edificio',
    hint: 'Edificio moderno blanco ancho con ventanales',
  },
  casa_comun: {
    id: 'casa_comun',
    name: 'Casa Común',
    icon: '🏠',
    category: 'edificio',
    hint: 'Casa completa con puerta, cama y mesa',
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
    hint: 'Compuerta numerada (retrocede hacia atrás y rueda a la derecha)',
  },
  refugio_subterraneo: {
    id: 'refugio_subterraneo',
    name: 'Refugio Subterráneo Fallout',
    icon: '🛡️',
    category: 'refugio',
    hint: 'Gran búnker subterráneo numerado con salas de hierro/plomo anti-radiación',
  },
  refugio_abandonado: {
    id: 'refugio_abandonado',
    name: 'Refugio Abandonado',
    icon: '🏚️',
    category: 'refugio',
    hint: 'Búnker oxidado y dañado explorable',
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

const VAULT_NUMBERS = [111, 101, 81, 76, 13, 21, 33, 88, 95, 108];

export interface StructurePlacementResult {
  furnitureToAdd: Array<{ type: FurnitureId; x: number; y: number; z: number; rotY: number }>;
  vaultDoorsToAdd: Array<{ vaultNumber: number; x: number; y: number; z: number; rotY: number }>;
  animalsToAdd: Array<{ type: AnimalId; x: number; y: number; z: number }>;
  npcsToAdd: Array<{ type: NpcId; x: number; y: number; z: number }>;
}

type SetBlockFn = (x: number, y: number, z: number, id: BlockId) => void;

export function stampStructure(
  id: StructureId,
  ox: number,
  oy: number,
  oz: number,
  setBlock: SetBlockFn,
  seedHint = 111
): StructurePlacementResult {
  const res: StructurePlacementResult = {
    furnitureToAdd: [],
    vaultDoorsToAdd: [],
    animalsToAdd: [],
    npcsToAdd: [],
  };
  const bx = Math.floor(ox);
  const by = Math.floor(oy);
  const bz = Math.floor(oz);
  const vaultNum = VAULT_NUMBERS[Math.abs(bx + bz + seedHint) % VAULT_NUMBERS.length];

  const fillBox = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, b: BlockId) => {
    for (let x = x0; x <= x1; x++)
      for (let y = y0; y <= y1; y++)
        for (let z = z0; z <= z1; z++)
          setBlock(bx + x, by + y, bz + z, b);
  };

  if (id === 'arbol_manzana') {
    for (let i = 0; i < 4; i++) setBlock(bx, by + i, bz, BlockId.Wood);
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        for (let dy = 3; dy <= 5; dy++) {
          if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
          if (dy === 5 && (Math.abs(dx) > 1 || Math.abs(dz) > 1)) continue;
          if (dx === 0 && dz === 0 && dy === 3) continue;
          setBlock(bx + dx, by + dy, bz + dz, BlockId.AppleLeaves);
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
    setBlock(bx, by, bz + 3, BlockId.DoorClosed);
    setBlock(bx, by + 1, bz + 3, BlockId.Air);
    setBlock(bx - 2, by + 1, bz + 3, BlockId.Glass);
    setBlock(bx + 2, by + 1, bz + 3, BlockId.Glass);
    setBlock(bx, by + 3, bz, BlockId.TorchBlock);
    res.furnitureToAdd.push(
      { type: 'cama', x: bx - 1.5, y: by, z: bz - 1.2, rotY: 0 },
      { type: 'mesa', x: bx + 1.5, y: by, z: bz - 1.2, rotY: 0 }
    );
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
        setBlock(bx + w, by + fy + 1, bz + rz, BlockId.Glass);
        setBlock(bx + w, by + fy + 1, bz - rz, BlockId.Glass);
      }
      setBlock(bx, by + fy + 3, bz, BlockId.TorchBlock);
    }
    setBlock(bx, by, bz + rz, BlockId.DoorClosed);
    setBlock(bx, by + 1, bz + rz, BlockId.Air);
    res.furnitureToAdd.push(
      { type: 'cama', x: bx - 2, y: by, z: bz - 1.5, rotY: 0 },
      { type: 'sofa', x: bx + 1.5, y: by, z: bz - 1.5, rotY: 0 },
      { type: 'consola_videojuegos', x: bx + 1.5, y: by, z: bz + 1.2, rotY: Math.PI }
    );
    return res;
  }

  if (id === 'granja_animales') {
    // Fenced paddock + irrigated crop rows with all 5 crops!
    fillBox(-5, -1, -5, 5, -1, 5, BlockId.Grass);
    for (let x = -5; x <= 5; x++) {
      setBlock(bx + x, by, bz - 5, BlockId.Fence);
      setBlock(bx + x, by, bz + 5, BlockId.Fence);
    }
    for (let z = -5; z <= 5; z++) {
      setBlock(bx - 5, by, bz + z, BlockId.Fence);
      setBlock(bx + 5, by, bz + z, BlockId.Fence);
    }
    setBlock(bx, by, bz + 5, BlockId.DoorOpen); // gate

    // Crop garden side (x = 1..4)
    for (let z = -3; z <= 3; z++) {
      setBlock(bx + 2, by - 1, bz + z, BlockId.Water);
      setBlock(bx + 1, by - 1, bz + z, BlockId.Farmland);
      setBlock(bx + 3, by - 1, bz + z, BlockId.Farmland);
      setBlock(bx + 4, by - 1, bz + z, BlockId.Farmland);
    }
    setBlock(bx + 1, by, bz - 2, BlockId.CropWheat3);
    setBlock(bx + 1, by, bz - 1, BlockId.CropWheat2);
    setBlock(bx + 1, by, bz + 0, BlockId.CropBeet3);
    setBlock(bx + 1, by, bz + 1, BlockId.CropCarrot3);
    setBlock(bx + 3, by, bz - 1, BlockId.CropMelon3);
    setBlock(bx + 3, by, bz + 1, BlockId.CropPumpkin3);

    res.animalsToAdd.push(
      { type: 'vaca', x: bx - 2.5, y: by, z: bz - 2 },
      { type: 'oveja', x: bx - 2.5, y: by, z: bz + 1.5 },
      { type: 'cerdo', x: bx - 1, y: by, z: bz - 0.5 },
      { type: 'gallina', x: bx - 3.5, y: by, z: bz + 0.5 }
    );
    return res;
  }

  if (id === 'estacion_petrolifera') {
    fillBox(-4, -1, -4, 4, -1, 4, BlockId.Asphalt);
    fillBox(-3, 0, -3, 0, 3, 0, BlockId.IronBlock);
    fillBox(-2, 0, -2, -1, 2, -1, BlockId.Oil);
    for (let y = 0; y <= 8; y++) {
      setBlock(bx + 2, by + y, bz - 2, BlockId.LeadBlock);
      setBlock(bx + 4, by + y, bz - 2, BlockId.LeadBlock);
      setBlock(bx + 2, by + y, bz, BlockId.LeadBlock);
      setBlock(bx + 4, by + y, bz, BlockId.LeadBlock);
    }
    fillBox(2, 8, -2, 4, 8, 0, BlockId.GoldBlock);
    fillBox(0, 2, -1, 2, 2, -1, BlockId.VaultWall);
    setBlock(bx + 3, by + 9, bz - 1, BlockId.TorchBlock);
    res.furnitureToAdd.push({ type: 'consola_control', x: bx - 2, y: by, z: bz + 2.5, rotY: 0 });
    return res;
  }

  if (id === 'silo_nuclear') {
    // Underground Nuclear Missile Silo: armored hatch at ground level, deep shaft, ICBM core & Launch Console!
    const depth = Math.min(8, Math.max(4, by - 2));
    fillBox(-3, -depth, -3, 3, 0, 3, BlockId.VaultWall);
    fillBox(-2, -depth + 1, -2, 2, -1, 2, BlockId.Air);
    // Ground-level Armored Silo Hatch
    fillBox(-1, 0, -1, 1, 0, 1, BlockId.SiloHatch);
    // Underground Missile body inside shaft
    for (let y = -depth + 1; y <= -2; y++) {
      setBlock(bx, by + y, bz, y === -2 ? BlockId.NukeBomb : BlockId.IronBlock);
    }
    setBlock(bx - 2, by - 2, bz - 2, BlockId.TorchBlock);
    // Launch Control Console right beside the hatch!
    res.furnitureToAdd.push({ type: 'consola_silo', x: bx, y: by + 1, z: bz + 3.2, rotY: 0 });
    return res;
  }

  if (id === 'puerta_refugio') {
    fillBox(-2, -1, 0, 2, 4, 0, BlockId.VaultWall);
    fillBox(-1, 0, 0, 1, 2, 0, BlockId.Air);
    res.vaultDoorsToAdd.push({ vaultNumber: vaultNum, x: bx + 0.5, y: by, z: bz + 0.5, rotY: 0 });
    return res;
  }

  if (id === 'refugio_subterraneo') {
    // Large Underground Fallout-Style Numbered Shelter!
    // Surface Entry Vestibule + Descending Stairwell + Underground Connected Rooms (Iron & Lead!)
    const ugY = Math.max(3, by - 6);
    const dy = ugY - by; // negative offset (e.g. -6)

    // Surface Entry Headhouse + Stairs going down from z+8 to z+3
    fillBox(-3, -1, 3, 3, 3, 9, BlockId.VaultWall);
    fillBox(-2, 0, 4, 2, 2, 8, BlockId.Air);
    // Open surface doorway at z+9
    fillBox(-1, 0, 9, 1, 2, 9, BlockId.Air);
    setBlock(bx, by + 2, bz + 6, BlockId.TorchBlock);

    // Carve stairway shaft down to underground floor
    for (let s = 0; s < -dy; s++) {
      const sy = -s;
      const sz = 8 - s;
      fillBox(-2, sy - 1, sz - 1, 2, sy + 3, sz + 1, BlockId.VaultWall);
      fillBox(-1, sy, sz, 1, sy + 2, sz, BlockId.Air);
      fillBox(-1, sy - 1, sz, 1, sy - 1, sz, BlockId.Stairs);
    }

    // Main Underground Vault Complex (z: -10 .. +3, x: -8 .. +8)
    fillBox(-8, dy - 1, -10, 8, dy + 4, 3, BlockId.VaultWall);
    fillBox(-8, dy - 1, -10, 8, dy - 1, 3, BlockId.VaultFloor);

    // Central Reception Hall (x: -3..3, z: -4..2)
    fillBox(-3, dy, -4, 3, dy + 3, 2, BlockId.Air);
    // Vault Door Portal at z = 3
    fillBox(-1, dy, 3, 1, dy + 2, 3, BlockId.Air);
    res.vaultDoorsToAdd.push({ vaultNumber: vaultNum, x: bx + 0.5, y: by + dy, z: bz + 3.2, rotY: 0 });

    // West Wing: Dormitory with Beds (x: -7..-4, z: -4..1)
    fillBox(-7, dy, -4, -4, dy + 3, 1, BlockId.Air);
    fillBox(-4, dy, -2, -4, dy + 2, -1, BlockId.Air); // doorway

    // East Wing: Control Room with Illuminated Consoles (x: 4..7, z: -4..1)
    fillBox(4, dy, -4, 7, dy + 3, 1, BlockId.Air);
    fillBox(4, dy, -2, 4, dy + 2, -1, BlockId.Air); // doorway

    // North Wing: Generator Reactor Room (x: -3..3, z: -9..-5)
    fillBox(-3, dy, -9, 3, dy + 3, -5, BlockId.Air);
    fillBox(-1, dy, -5, 1, dy + 2, -5, BlockId.Air); // corridor doorway
    setBlock(bx, by + dy, bz - 7, BlockId.LeadBlock);
    setBlock(bx, by + dy + 1, bz - 7, BlockId.TorchBlock);
    setBlock(bx, by + dy + 2, bz - 7, BlockId.IronBlock);

    // Vault Ceiling Lights
    setBlock(bx, by + dy + 3, bz - 1, BlockId.TorchBlock);
    setBlock(bx - 6, by + dy + 3, bz - 1, BlockId.TorchBlock);
    setBlock(bx + 6, by + dy + 3, bz - 1, BlockId.TorchBlock);

    res.furnitureToAdd.push(
      { type: 'cama', x: bx - 6.2, y: by + dy, z: bz - 3, rotY: 0 },
      { type: 'cama', x: bx - 6.2, y: by + dy, z: bz + 0, rotY: Math.PI },
      { type: 'consola_control', x: bx + 6, y: by + dy, z: bz - 3, rotY: 0 },
      { type: 'consola_videojuegos', x: bx + 6, y: by + dy, z: bz + 0.2, rotY: Math.PI },
      { type: 'cofre', x: bx - 2.2, y: by + dy, z: bz - 8.2, rotY: 0 }
    );
    res.npcsToAdd.push(
      { type: 'militar_moderno', x: bx + 2, y: by, z: bz + 10.5 },
      { type: 'aldeano_ciudadano', x: bx, y: by + dy, z: bz - 1 }
    );
    return res;
  }

  if (id === 'sala_pasillo') {
    fillBox(-2, -1, -3, 2, 3, 3, BlockId.VaultWall);
    fillBox(-1, 0, -3, 1, 2, 3, BlockId.Air);
    setBlock(bx, by + 3, bz, BlockId.TorchBlock);
    return res;
  }

  if (id === 'sala_control') {
    fillBox(-3, -1, -3, 3, 3, 3, BlockId.VaultWall);
    fillBox(-2, 0, -2, 2, 2, 2, BlockId.Air);
    setBlock(bx, by, bz + 3, BlockId.Air);
    setBlock(bx, by + 1, bz + 3, BlockId.Air);
    setBlock(bx, by + 3, bz, BlockId.TorchBlock);
    res.furnitureToAdd.push({ type: 'consola_control', x: bx, y: by, z: bz - 1.5, rotY: 0 });
    return res;
  }

  if (id === 'sala_dormitorio') {
    fillBox(-3, -1, -3, 3, 3, 3, BlockId.VaultWall);
    fillBox(-2, 0, -2, 2, 2, 2, BlockId.Air);
    setBlock(bx, by, bz + 3, BlockId.Air);
    setBlock(bx, by + 1, bz + 3, BlockId.Air);
    setBlock(bx, by + 3, bz, BlockId.TorchBlock);
    res.furnitureToAdd.push(
      { type: 'cama', x: bx - 1.4, y: by, z: bz - 1.2, rotY: 0 },
      { type: 'cama', x: bx + 1.4, y: by, z: bz - 1.2, rotY: 0 }
    );
    return res;
  }

  if (id === 'sala_generador') {
    fillBox(-3, -1, -3, 3, 3, 3, BlockId.VaultWall);
    fillBox(-2, 0, -2, 2, 2, 2, BlockId.Air);
    setBlock(bx, by, bz + 3, BlockId.Air);
    setBlock(bx, by + 1, bz + 3, BlockId.Air);
    setBlock(bx, by, bz, BlockId.LeadBlock);
    setBlock(bx, by + 1, bz, BlockId.TorchBlock);
    return res;
  }

  // refugio_abandonado
  fillBox(-4, -1, -4, 4, 3, 4, BlockId.VaultRusted);
  fillBox(-3, 0, -3, 3, 2, 3, BlockId.Air);
  fillBox(-1, 0, 4, 1, 2, 4, BlockId.Air);
  setBlock(bx - 1, by + 3, bz - 1, BlockId.Air);
  setBlock(bx + 4, by + 1, bz + 1, BlockId.Air);
  res.vaultDoorsToAdd.push({ vaultNumber: vaultNum, x: bx + 0.5, y: by, z: bz + 4.2, rotY: 0 });
  res.furnitureToAdd.push({ type: 'cofre', x: bx + 2, y: by, z: bz - 2, rotY: 0 });
  return res;
}
