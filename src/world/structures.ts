import { BlockId, FurnitureId, StructureId } from '../types';

export interface StructureMeta {
  id: StructureId;
  name: string;
  icon: string;
  category: 'edificio' | 'refugio';
  hint: string;
}

export const STRUCTURE_CATALOG: Record<StructureId, StructureMeta> = {
  edificio_ciudad: {
    id: 'edificio_ciudad',
    name: 'Edificio de Ciudad',
    icon: '🏢',
    category: 'edificio',
    hint: 'Edificio moderno de 3 pisos con ventanas y puerta',
  },
  estacion_petrolifera: {
    id: 'estacion_petrolifera',
    name: 'Estación Petrolífera',
    icon: '🛢️',
    category: 'edificio',
    hint: 'Torre metálica de bombeo y tanque lleno de petróleo',
  },
  casa_comun: {
    id: 'casa_comun',
    name: 'Casa Común',
    icon: '🏠',
    category: 'edificio',
    hint: 'Casa completa con techo, ventanas, puerta y muebles',
  },
  puerta_refugio: {
    id: 'puerta_refugio',
    name: 'Puerta de Refugio',
    icon: '⚙️',
    category: 'refugio',
    hint: 'Gran compuerta blindada de engranaje animada',
  },
  sala_pasillo: {
    id: 'sala_pasillo',
    name: 'Pasillo de Refugio',
    icon: '🔩',
    category: 'refugio',
    hint: 'Módulo metálico iluminado para conectar salas',
  },
  sala_control: {
    id: 'sala_control',
    name: 'Sala de Control',
    icon: '🖥️',
    category: 'refugio',
    hint: 'Sala blindada con consolas iluminadas',
  },
  sala_dormitorio: {
    id: 'sala_dormitorio',
    name: 'Dormitorio Refugio',
    icon: '🛏️',
    category: 'refugio',
    hint: 'Módulo con camas y escritorio',
  },
  sala_generador: {
    id: 'sala_generador',
    name: 'Sala de Generador',
    icon: '⚡',
    category: 'refugio',
    hint: 'Reactor metálico con núcleo iluminado',
  },
  refugio_terminado: {
    id: 'refugio_terminado',
    name: 'Refugio Terminado',
    icon: '🛡️',
    category: 'refugio',
    hint: 'Búnker completo, iluminado y con puerta de engranaje',
  },
  refugio_abandonado: {
    id: 'refugio_abandonado',
    name: 'Refugio Abandonado',
    icon: '🏚️',
    category: 'refugio',
    hint: 'Búnker oxidado con bloques rotos y restos explorables',
  },
};

export const STRUCTURE_LIST: StructureMeta[] = Object.values(STRUCTURE_CATALOG);

export interface StructurePlacementResult {
  furnitureToAdd: Array<{ type: FurnitureId; x: number; y: number; z: number; rotY: number }>;
  vaultDoorsToAdd: Array<{ x: number; y: number; z: number; rotY: number }>;
}

type SetBlockFn = (x: number, y: number, z: number, id: BlockId) => void;

export function stampStructure(
  id: StructureId,
  ox: number,
  oy: number,
  oz: number,
  setBlock: SetBlockFn
): StructurePlacementResult {
  const res: StructurePlacementResult = { furnitureToAdd: [], vaultDoorsToAdd: [] };
  const bx = Math.floor(ox);
  const by = Math.floor(oy);
  const bz = Math.floor(oz);

  const fillBox = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, b: BlockId) => {
    for (let x = x0; x <= x1; x++)
      for (let y = y0; y <= y1; y++)
        for (let z = z0; z <= z1; z++)
          setBlock(bx + x, by + y, bz + z, b);
  };

  if (id === 'casa_comun') {
    fillBox(-3, -1, -3, 3, -1, 3, BlockId.Cobble);
    fillBox(-3, 0, -3, 3, 3, 3, BlockId.Planks);
    fillBox(-2, 0, -2, 2, 2, 2, BlockId.Air);
    // Roof
    fillBox(-3, 4, -3, 3, 4, 3, BlockId.Brick);
    fillBox(-2, 5, -2, 2, 5, 2, BlockId.Brick);
    // Door + Windows
    setBlock(bx, by, bz + 3, BlockId.DoorClosed);
    setBlock(bx, by + 1, bz + 3, BlockId.Air);
    setBlock(bx - 2, by + 1, bz + 3, BlockId.Glass);
    setBlock(bx + 2, by + 1, bz + 3, BlockId.Glass);
    setBlock(bx - 3, by + 1, bz, BlockId.Glass);
    setBlock(bx + 3, by + 1, bz, BlockId.Glass);
    setBlock(bx, by + 3, bz, BlockId.TorchBlock);
    res.furnitureToAdd.push(
      { type: 'cama', x: bx - 1.5, y: by, z: bz - 1.2, rotY: 0 },
      { type: 'mesa', x: bx + 1.5, y: by, z: bz - 1.2, rotY: 0 }
    );
    return res;
  }

  if (id === 'edificio_ciudad') {
    // 3-story modern city building
    fillBox(-4, -1, -4, 4, -1, 4, BlockId.Asphalt);
    fillBox(-4, 0, -4, 4, 11, 4, BlockId.Stone);
    for (let floor = 0; floor < 3; floor++) {
      const fy = floor * 4;
      fillBox(-3, fy, -3, 3, fy + 2, 3, BlockId.Air);
      // Glass windows on all 4 facades
      for (const w of [-2, 0, 2]) {
        setBlock(bx + w, by + fy + 1, bz + 4, BlockId.Glass);
        setBlock(bx + w, by + fy + 1, bz - 4, BlockId.Glass);
        setBlock(bx + 4, by + fy + 1, bz + w, BlockId.Glass);
        setBlock(bx - 4, by + fy + 1, bz + w, BlockId.Glass);
      }
      setBlock(bx, by + fy + 3, bz, BlockId.TorchBlock);
    }
    // Entrance door
    setBlock(bx, by, bz + 4, BlockId.DoorClosed);
    setBlock(bx, by + 1, bz + 4, BlockId.Air);
    res.furnitureToAdd.push(
      { type: 'sofa', x: bx - 1.5, y: by, z: bz - 1.5, rotY: 0 },
      { type: 'televisor', x: bx + 1.5, y: by, z: bz - 2.5, rotY: 0 }
    );
    return res;
  }

  if (id === 'estacion_petrolifera') {
    fillBox(-4, -1, -4, 4, -1, 4, BlockId.Asphalt);
    // Oil tank (filled with real Oil liquid!)
    fillBox(-3, 0, -3, 0, 3, 0, BlockId.IronBlock);
    fillBox(-2, 0, -2, -1, 2, -1, BlockId.Oil);
    // Derrick tower
    for (let y = 0; y <= 8; y++) {
      setBlock(bx + 2, by + y, bz - 2, BlockId.LeadBlock);
      setBlock(bx + 4, by + y, bz - 2, BlockId.LeadBlock);
      setBlock(bx + 2, by + y, bz, BlockId.LeadBlock);
      setBlock(bx + 4, by + y, bz, BlockId.LeadBlock);
    }
    fillBox(2, 8, -2, 4, 8, 0, BlockId.GoldBlock);
    // Pipe connecting derrick to tank
    fillBox(0, 2, -1, 2, 2, -1, BlockId.VaultWall);
    setBlock(bx + 3, by + 9, bz - 1, BlockId.TorchBlock);
    res.furnitureToAdd.push({ type: 'consola_control', x: bx - 2, y: by, z: bz + 2.5, rotY: 0 });
    return res;
  }

  if (id === 'puerta_refugio') {
    // Reinforced frame + interactive circular gear Vault Door
    fillBox(-2, -1, 0, 2, 4, 0, BlockId.VaultWall);
    fillBox(-1, 0, 0, 1, 2, 0, BlockId.Air);
    res.vaultDoorsToAdd.push({ x: bx + 0.5, y: by, z: bz + 0.5, rotY: 0 });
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
    res.furnitureToAdd.push(
      { type: 'consola_control', x: bx - 1.2, y: by, z: bz - 1.5, rotY: 0 },
      { type: 'consola_control', x: bx + 1.2, y: by, z: bz - 1.5, rotY: 0 }
    );
    return res;
  }

  if (id === 'sala_dormitorio') {
    fillBox(-3, -1, -3, 3, 3, 3, BlockId.VaultWall);
    fillBox(-2, 0, -2, 2, 2, 2, BlockId.Air);
    setBlock(bx, by, bz + 3, BlockId.Air);
    setBlock(bx, by + 1, bz + 3, BlockId.Air);
    setBlock(bx, by + 3, bz, BlockId.TorchBlock);
    res.furnitureToAdd.push(
      { type: 'cama', x: bx - 1.5, y: by, z: bz - 1.2, rotY: 0 },
      { type: 'escritorio', x: bx + 1.4, y: by, z: bz - 1.5, rotY: 0 }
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
    setBlock(bx, by + 2, bz, BlockId.IronBlock);
    return res;
  }

  if (id === 'refugio_terminado') {
    // Complete clean lit post-apocalyptic Vault bunker with working Gear Door!
    fillBox(-5, -1, -5, 5, 4, 5, BlockId.VaultWall);
    fillBox(-4, 0, -4, 4, 3, 4, BlockId.Air);
    // Entrance tunnel + circular gear door
    fillBox(-1, 0, 5, 1, 2, 5, BlockId.Air);
    setBlock(bx - 2, by + 3, bz - 2, BlockId.TorchBlock);
    setBlock(bx + 2, by + 3, bz - 2, BlockId.TorchBlock);
    setBlock(bx, by + 3, bz + 2, BlockId.TorchBlock);
    res.vaultDoorsToAdd.push({ x: bx + 0.5, y: by, z: bz + 5.5, rotY: 0 });
    res.furnitureToAdd.push(
      { type: 'consola_control', x: bx, y: by, z: bz - 3, rotY: 0 },
      { type: 'cama', x: bx - 3, y: by, z: bz, rotY: Math.PI / 2 },
      { type: 'cofre', x: bx + 3, y: by, z: bz - 2, rotY: 0 }
    );
    return res;
  }

  // refugio_abandonado (rusted, broken walls, dim light, explorable ruins)
  fillBox(-5, -1, -5, 5, 4, 5, BlockId.VaultRusted);
  fillBox(-4, 0, -4, 4, 3, 4, BlockId.Air);
  fillBox(-1, 0, 5, 1, 2, 5, BlockId.Air);
  // Broken roof/wall holes for ruined look
  setBlock(bx - 2, by + 4, bz - 1, BlockId.Air);
  setBlock(bx - 1, by + 4, bz - 1, BlockId.Air);
  setBlock(bx + 5, by + 2, bz + 1, BlockId.Air);
  setBlock(bx + 5, by + 1, bz + 1, BlockId.Air);
  setBlock(bx - 3, by + 2, bz - 3, BlockId.TorchBlock);
  res.vaultDoorsToAdd.push({ x: bx + 0.5, y: by, z: bz + 5.5, rotY: 0 });
  res.furnitureToAdd.push(
    { type: 'cofre', x: bx + 2.5, y: by, z: bz - 2.5, rotY: 0 },
    { type: 'consola_control', x: bx - 2, y: by, z: bz - 3, rotY: 0.4 }
  );
  return res;
}
