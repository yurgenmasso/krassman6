export type GameMode = 'creativo' | 'supervivencia';
export type Difficulty = 'pacifico' | 'facil' | 'normal' | 'dificil';

export enum BlockId {
  Air = 0,
  Grass = 1,
  Dirt = 2,
  Stone = 3,
  Cobble = 4,
  Wood = 5,
  Planks = 6,
  Leaves = 7,
  Sand = 8,
  Snow = 9,
  Ice = 10,
  Brick = 11,
  Glass = 12,
  DoorClosed = 13,
  DoorOpen = 14,
  Fence = 15,
  Stairs = 16,
  TorchBlock = 17,
  Asphalt = 18,
  VaultWall = 19,
  VaultRusted = 20,
  FlowerRed = 21,
  // 7 Mandatory Minerals (Ores)
  UraniumOre = 22,
  SaltpeterOre = 23,
  IronOre = 24,
  CoalOre = 25,
  GoldOre = 26,
  DiamondOre = 27,
  LeadOre = 28,
  // 7 Mandatory Minerals (Refined Blocks)
  UraniumBlock = 29,
  SaltpeterBlock = 30,
  IronBlock = 31,
  CoalBlock = 32,
  GoldBlock = 33,
  DiamondBlock = 34,
  LeadBlock = 35,
  // 5 Mandatory Liquids
  Water = 36,
  Lava = 37,
  Oil = 38,
  Gasoline = 39,
  AppleJuice = 40,
  // Explosives
  TNT = 41,
  NukeBomb = 42,
  // Custom Kid-Drawn 16x16 Blocks (8 slots)
  Custom1 = 43,
  Custom2 = 44,
  Custom3 = 45,
  Custom4 = 46,
  Custom5 = 47,
  Custom6 = 48,
  Custom7 = 49,
  Custom8 = 50,
}

export type ToolId = 'pico_hierro' | 'espada_acero' | 'beber_jugo';

export type FurnitureId =
  | 'cama'
  | 'mesa'
  | 'silla'
  | 'sofa'
  | 'escritorio'
  | 'cofre'
  | 'televisor'
  | 'consola_videojuegos'
  | 'consola_control';

export type VehicleId = 'carro_urbano' | 'super_car' | 'avion';

export type NukeId = 'tnt' | 'bomba_nuclear' | 'misil_nuclear';

export type StructureId =
  | 'edificio_ciudad'
  | 'estacion_petrolifera'
  | 'casa_comun'
  | 'puerta_refugio'
  | 'sala_pasillo'
  | 'sala_control'
  | 'sala_dormitorio'
  | 'sala_generador'
  | 'refugio_terminado'
  | 'refugio_abandonado';

export type NpcId =
  | 'aldeano_herrero'
  | 'aldeano_granjero'
  | 'aldeano_bibliotecario'
  | 'aldeano_ciudadano'
  | 'militar_moderno'
  | 'hostil_mutante';

export type StatusEffectId = 'radiacion' | 'veneno' | 'hambre' | 'hielo' | 'quemaduras';

export interface ActiveStatusEffect {
  id: StatusEffectId;
  remaining: number; // seconds
  duration: number;
}

export type InventoryTab =
  | 'basicos'
  | 'minerales'
  | 'liquidos'
  | 'muebles'
  | 'vehiculos'
  | 'nucleares'
  | 'edificios'
  | 'personajes'
  | 'creador';

export type ItemKind =
  | 'block'
  | 'tool'
  | 'furniture'
  | 'vehicle'
  | 'nuke'
  | 'structure'
  | 'npc';

export interface HotbarItem {
  kind: ItemKind;
  id: string;
  name: string;
  icon: string;
  blockId?: BlockId;
}

export type ArmorSlot = 'casco' | 'pechera' | 'pantalon' | 'botas';
export type ArmorTier = 'none' | 'cuero' | 'hierro' | 'oro' | 'diamante' | 'plomo';

export interface ArmorSet {
  casco: ArmorTier;
  pechera: ArmorTier;
  pantalon: ArmorTier;
  botas: ArmorTier;
}

export interface CustomBlockDef {
  slot: number;
  blockId: BlockId;
  name: string;
  pixels: string[]; // 256 hex colors (16x16)
}

export interface PlacedFurnitureRecord {
  id: string;
  type: FurnitureId;
  x: number;
  y: number;
  z: number;
  rotY: number;
}

export interface PlacedVaultDoorRecord {
  id: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  open: boolean;
}

export interface PlacedNpcRecord {
  id: string;
  type: NpcId;
  x: number;
  y: number;
  z: number;
}

export interface GameSettings {
  mode: GameMode;
  difficulty: Difficulty;
  renderDistance: number; // 3..5 chunks
  volume: number; // 0..1
}

export interface SaveData101 {
  version: '1.0.1';
  timestamp: number;
  seed: number;
  settings: GameSettings;
  daysPlayed: number;
  timeOfDay: number;
  health: number;
  hunger: number;
  playerPos: { x: number; y: number; z: number; yaw: number; pitch: number; flying: boolean };
  hotbar: HotbarItem[];
  activeSlot: number;
  armor: ArmorSet;
  customBlocks: CustomBlockDef[];
  modifiedBlocks: Array<[number, number, number, BlockId]>;
  furniture: PlacedFurnitureRecord[];
  vaultDoors: PlacedVaultDoorRecord[];
  npcs: PlacedNpcRecord[];
}
