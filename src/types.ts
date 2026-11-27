export type Difficulty = 'facil' | 'normal' | 'dificil';

export interface Resources {
  wood: number;
  stone: number;
  metal: number;
  energy: number;
}

export enum BlockId {
  Air = 0,
  Grass = 1,
  Dirt = 2,
  Stone = 3,
  Wood = 4,
  Planks = 5,
  Sand = 6,
  Water = 7,
  Leaves = 8,
  Bronze = 9,
  CastleStone = 10,
  Brick = 11,
  Steel = 12,
  Asphalt = 13,
  Glass = 14,
  Bunker = 15,
  TNT = 16,
  NukeBlock = 17,
  NeonTitanium = 18,
  BioGlow = 19,
  BlueCore = 20,
  RedCore = 21,
  GoldOre = 22,
}

export type FurnitureId =
  | 'cama'
  | 'mesa'
  | 'silla'
  | 'sofa'
  | 'cofre'
  | 'escritorio_moderno'
  | 'capsula_bio';

export type BuildingId =
  | 'centro_mando'
  | 'cuartel'
  | 'recolector'
  | 'torre_defensiva'
  | 'laboratorio_genetico';

export type VehicleDomain = 'water' | 'land' | 'air';

export type VehicleId =
  | 'barco_remo'
  | 'galeon'
  | 'barco_vapor'
  | 'auto_clasico'
  | 'carro_urbano'
  | 'tanque'
  | 'avion_clasico'
  | 'caza'
  | 'super_car'
  | 'dron'
  | 'avion_hipersonico';

export type WeaponId = 'tnt_pesada' | 'bomba_nuclear' | 'misil_nuclear';

export type InventoryCategory =
  | 'bloques'
  | 'muebles'
  | 'edificios'
  | 'vehiculos'
  | 'armas';

export interface TroopConfig {
  id: string;
  name: string;
  era: number;
  hp: number;
  damage: number;
  speed: number;
  range: number;
  cost: Partial<Resources>;
  color: number;
  accentColor: number;
  scale: number;
  ranged: boolean;
  bioRegen?: number;
}

export interface EraConfig {
  id: number; // 1..10
  name: string;
  subtitle: string;
  badgeColor: string;
  skyColor: number;
  fogColor: number;
  cost: Resources;
  educationalCard: {
    title: string;
    period: string;
    summary: string;
    funFact: string;
    unlockedHighlights: string[];
  };
  unlocks: {
    blocks: BlockId[];
    furniture: FurnitureId[];
    buildings: BuildingId[];
    vehicles: VehicleId[];
    weapons: WeaponId[];
  };
  troop: TroopConfig;
}

export interface BlockMeta {
  id: BlockId;
  name: string;
  iconColor: string;
  era: number;
  transparent?: boolean;
  liquid?: boolean;
  hardness: number;
  cost?: Partial<Resources>;
}

export interface PlacedFurnitureRecord {
  id: string;
  type: FurnitureId;
  x: number;
  y: number;
  z: number;
  rotY: number;
}

export interface PlacedBuildingRecord {
  id: string;
  type: BuildingId;
  team: 'blue' | 'red';
  x: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
  era: number;
}

export interface SaveData {
  version: number;
  timestamp: number;
  difficulty: Difficulty;
  playerEra: number;
  enemyEra: number;
  freePractice: boolean;
  resources: Resources;
  playerPos: { x: number; y: number; z: number; yaw: number; pitch: number };
  blueBaseHp: number;
  redBaseHp: number;
  modifiedBlocks: Array<[number, number, number, BlockId]>;
  furniture: PlacedFurnitureRecord[];
  buildings: PlacedBuildingRecord[];
}
