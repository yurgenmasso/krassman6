export enum BlockId {
  Air = 0,
  Grass = 1,
  Dirt = 2,
  Wood = 3,
  Planks = 4,
  Stone = 5,
  Cobble = 6,
  Brick = 7,
  Sand = 8,
  Water = 9,
  Leaves = 10,
  Glass = 11,
  DoorClosed = 12,
  DoorOpen = 13,
  Fence = 14,
  Stairs = 15,
  GoldBlock = 16,
  IronBlock = 17,
  DiamondBlock = 18,
  EmeraldBlock = 19,
  RedBlock = 20,
  BlueBlock = 21,
  YellowBlock = 22,
  GreenBlock = 23,
  PurpleBlock = 24,
  WhiteBlock = 25,
  Lantern = 26,
  Asphalt = 27,
  TNT = 28,
  SmallNuke = 29,
  MegaNuke = 30,
  Custom1 = 31,
  Custom2 = 32,
  Custom3 = 33,
  Custom4 = 34,
  Custom5 = 35,
  Custom6 = 36,
  Custom7 = 37,
  Custom8 = 38,
}

export type FurnitureId =
  | 'cama'
  | 'mesa'
  | 'silla'
  | 'sofa'
  | 'lampara'
  | 'cofre'
  | 'horno'
  | 'yunque';

export type VehicleId = 'carro_urbano' | 'super_car' | 'avion' | 'barco';

export type NukeId = 'tnt' | 'nuke_small' | 'nuke_mega' | 'nuke_missile';

export type NpcId =
  | 'aldeano_herrero'
  | 'aldeano_granjero'
  | 'aldeano_bibliotecario'
  | 'aldeano_constructor'
  | 'guerrero_caballero'
  | 'guerrero_enemigo';

export type InventoryTab =
  | 'construccion'
  | 'muebles'
  | 'vehiculos'
  | 'nucleares'
  | 'aldeanos'
  | 'creaciones';

export type ItemKind = 'block' | 'furniture' | 'vehicle' | 'nuke' | 'npc';

export interface HotbarItem {
  kind: ItemKind;
  id: string;
  name: string;
  icon: string;
  blockId?: BlockId;
  color?: string;
}

export type ArmorSlot = 'casco' | 'pechera' | 'pantalon' | 'botas';
export type ArmorTier = 'none' | 'cuero' | 'hierro' | 'oro' | 'diamante';

export interface ArmorSet {
  casco: ArmorTier;
  pechera: ArmorTier;
  pantalon: ArmorTier;
  botas: ArmorTier;
}

export interface CustomBlockDef {
  slot: number; // 0..7 -> BlockId.Custom1..Custom8
  blockId: BlockId;
  name: string;
  pixels: string[]; // length 256 (16x16 hex colors)
}

export interface PlacedFurnitureRecord {
  id: string;
  type: FurnitureId;
  x: number;
  y: number;
  z: number;
  rotY: number;
  lit?: boolean;
}

export interface PlacedNpcRecord {
  id: string;
  type: NpcId;
  x: number;
  y: number;
  z: number;
}

export interface CreativeChallenge {
  id: string;
  icon: string;
  title: string;
  description: string;
}

export interface SaveDataV2 {
  version: 2;
  timestamp: number;
  daysPlayed: number;
  timeOfDay: number; // 0..1 (0.25 = noon, 0.75 = midnight)
  rainEnabled: boolean;
  playerPos: { x: number; y: number; z: number; yaw: number; pitch: number; flying: boolean };
  hotbar: HotbarItem[];
  activeSlot: number;
  armor: ArmorSet;
  customBlocks: CustomBlockDef[];
  completedChallenges: string[];
  modifiedBlocks: Array<[number, number, number, BlockId]>;
  furniture: PlacedFurnitureRecord[];
  npcs: PlacedNpcRecord[];
}
