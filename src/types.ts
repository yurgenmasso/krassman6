export type GameMode = 'creativo' | 'supervivencia';
export type Difficulty = 'pacifico' | 'facil' | 'normal' | 'dificil';

export enum BlockId {
  Air = 0,
  Grass = 1,
  IrradiatedGrass = 2,
  Dirt = 3,
  Farmland = 4,
  Stone = 5,
  Cobble = 6,
  Wood = 7,
  PineWood = 8,
  PalmWood = 9,
  Planks = 10,
  Leaves = 11,
  AppleLeaves = 12,
  PineLeaves = 13,
  PalmLeaves = 14,
  Sand = 15,
  Snow = 16,
  Ice = 17,
  Brick = 18,
  Glass = 19,
  DoorClosed = 20,
  DoorOpen = 21,
  Fence = 22,
  Stairs = 23,
  TorchBlock = 24,
  Asphalt = 25,
  CityCyan = 26,
  CityTerracotta = 27,
  CityWhite = 28,
  FlowerRed = 29,
  // Fallout Vault Blocks (Iron & Lead: blocksRadiation & blocksShockwave)
  VaultWall = 30,
  VaultFloor = 31,
  VaultRusted = 32,
  SiloHatch = 33,
  // 7 Mandatory Minerals (Ores)
  UraniumOre = 34,
  SaltpeterOre = 35,
  IronOre = 36,
  CoalOre = 37,
  GoldOre = 38,
  DiamondOre = 39,
  LeadOre = 40,
  // 7 Mandatory Minerals (Refined Blocks)
  UraniumBlock = 41,
  SaltpeterBlock = 42,
  IronBlock = 43,
  CoalBlock = 44,
  GoldBlock = 45,
  DiamondBlock = 46,
  LeadBlock = 47,
  // 8 Liquids
  Water = 48,
  PoisonLiquid = 49,
  RadioactiveLiquid = 50,
  Lava = 51,
  MilkLiquid = 52,
  Oil = 53,
  Gasoline = 54,
  AppleJuice = 55,
  // 5 Growing & Harvestable Crops (Sprout, Mid, Ripe)
  CropWheat1 = 56,
  CropWheat2 = 57,
  CropWheat3 = 58,
  CropBeet1 = 59,
  CropBeet2 = 60,
  CropBeet3 = 61,
  CropCarrot1 = 62,
  CropCarrot2 = 63,
  CropCarrot3 = 64,
  CropMelon1 = 65,
  CropMelon2 = 66,
  CropMelon3 = 67,
  CropPumpkin1 = 68,
  CropPumpkin2 = 69,
  CropPumpkin3 = 70,
  // Explosives
  TNT = 71,
  NukeBomb = 72,
  // 20 Custom Kid-Drawn 34x34 Blocks (73..92)
  Custom1 = 73,
  Custom2 = 74,
  Custom3 = 75,
  Custom4 = 76,
  Custom5 = 77,
  Custom6 = 78,
  Custom7 = 79,
  Custom8 = 80,
  Custom9 = 81,
  Custom10 = 82,
  Custom11 = 83,
  Custom12 = 84,
  Custom13 = 85,
  Custom14 = 86,
  Custom15 = 87,
  Custom16 = 88,
  Custom17 = 89,
  Custom18 = 90,
  Custom19 = 91,
  Custom20 = 92,
  // 2-Block-Tall Door Upper Halves (93..94)
  DoorClosedTop = 93,
  DoorOpenTop = 94,
  // 16 Colored Concrete Blocks (95..110)
  ConcreteYellow = 95,
  ConcretePurple = 96,
  ConcreteRed = 97,
  ConcreteOrange = 98,
  ConcreteWhite = 99,
  ConcreteBlack = 100,
  ConcreteGray = 101,
  ConcreteLightGray = 102,
  ConcreteBlue = 103,
  ConcreteLightBlue = 104,
  ConcreteCyan = 105,
  ConcreteGreen = 106,
  ConcreteLime = 107,
  ConcretePink = 108,
  ConcreteMagenta = 109,
  ConcreteBrown = 110,
  // 2.3.0 Dedicated Crafting Table & City Concrete Road
  CraftingTable = 111,
  RoadConcrete = 112,
  // 3.0.0 Colored Flowers (10 total with FlowerRed=29), Wool & Custom Vehicle Parts
  FlowerYellow = 113,
  FlowerBlue = 114,
  FlowerPurple = 115,
  FlowerOrange = 116,
  FlowerPink = 117,
  FlowerWhite = 118,
  FlowerCyan = 119,
  FlowerMagenta = 120,
  FlowerBlack = 121,
  Wool = 122,
  VehicleWheel = 123,
  VehicleWheelLarge = 124,
  VehicleSeat = 125,
  VehicleEngine = 126,
}

export type ShotgunId =
  | 'escopeta_corredera'
  | 'escopeta_doble'
  | 'escopeta_tactica'
  | 'escopeta_pesada';

export type BucketId =
  | 'cubo_vacio'
  | 'cubo_agua'
  | 'cubo_veneno'
  | 'cubo_radiactivo'
  | 'cubo_lava'
  | 'cubo_leche'
  | 'cubo_petroleo'
  | 'cubo_gasolina'
  | 'beber_jugo';

export type CropSeedId =
  | 'semilla_trigo'
  | 'semilla_remolacha'
  | 'semilla_zanahoria'
  | 'semilla_sandia'
  | 'semilla_calabaza'
  | 'brote_manzana';

export type FoodId =
  | 'manzana'
  | 'pan'
  | 'trigo_item'
  | 'remolacha_item'
  | 'zanahoria_item'
  | 'sandia_item'
  | 'calabaza_item';

export type DyeId =
  | 'tinte_rojo'
  | 'tinte_amarillo'
  | 'tinte_azul'
  | 'tinte_morado'
  | 'tinte_naranja'
  | 'tinte_rosa'
  | 'tinte_blanco'
  | 'tinte_cian'
  | 'tinte_magenta'
  | 'tinte_negro'
  | 'tinte_verde';

export type ToolId =
  | 'pico_hierro'
  | 'hacha_hierro'
  | 'palo'
  | 'detonador_nuclear'
  | ShotgunId
  | BucketId
  | CropSeedId
  | FoodId
  | DyeId;

export type BedFurnitureId =
  | 'cama'
  | 'cama_roja'
  | 'cama_amarilla'
  | 'cama_azul'
  | 'cama_morada'
  | 'cama_naranja'
  | 'cama_rosa'
  | 'cama_blanca'
  | 'cama_cian'
  | 'cama_magenta'
  | 'cama_negra'
  | 'cama_verde';

export type FurnitureId =
  | BedFurnitureId
  | 'mesa'
  | 'silla'
  | 'sofa'
  | 'escritorio'
  | 'cofre'
  | 'televisor'
  | 'consola_videojuegos'
  | 'consola_control'
  | 'consola_silo'
  | 'mesa_trabajo'
  | 'mesa_ingenieria';

export type VehicleId =
  | 'camion_carga'
  | 'avion_nuclear'
  | 'avion_pasajeros'
  | 'carro_urbano'
  | 'bus'
  | 'carro_deportivo'
  | 'barco_carga';

export type NukeId = 'tnt' | 'bomba_nuclear' | 'misil_nuclear';

export type StructureId =
  | 'edificio_ciudad_azul'
  | 'edificio_ciudad_terr'
  | 'edificio_ciudad_blanco'
  | 'estacion_petrolifera'
  | 'casa_comun'
  | 'granja_animales'
  | 'silo_nuclear'
  | 'arbol_manzana'
  | 'puerta_refugio'
  | 'sala_pasillo'
  | 'sala_control'
  | 'sala_dormitorio'
  | 'sala_generador'
  | 'refugio_subterraneo'
  | 'refugio_abandonado'
  | 'hospital'
  | 'estacion_policia'
  | 'supermercado'
  | 'torre_apartamentos'
  | 'base_militar'
  | 'gasolinera'
  | 'bodega_industrial'
  | 'rascacielos_escalonado'
  | 'torre_en_l'
  | 'edificio_puente'
  | 'centro_comercial'
  | 'torre_vidrio'
  | 'fabrica_chimeneas'
  | 'oficinas_azotea';

export type AnimalId =
  | 'vaca'
  | 'cerdo'
  | 'oveja'
  | 'gallina'
  | 'caballo'
  | 'lobo'
  | 'conejo';

export type NpcId =
  | 'aldeano_herrero'
  | 'aldeano_granjero'
  | 'aldeano_bibliotecario'
  | 'aldeano_ciudadano'
  | 'militar_moderno'
  | 'artillero'
  | 'saqueador'
  | 'mutante_irradiado';

export type StatusEffectId = 'radiacion' | 'veneno' | 'hambre' | 'hielo' | 'quemaduras';

export interface ActiveStatusEffect {
  id: StatusEffectId;
  remaining: number;
  duration: number;
}

export type InventoryTab =
  | 'muebles'
  | 'bloques'
  | 'bombas'
  | 'armas'
  | 'edificios'
  | 'creador'
  | 'inventario'
  | 'crafteo_basico'
  | 'crafteo_avanzado';

export type ItemKind =
  | 'block'
  | 'tool'
  | 'furniture'
  | 'vehicle'
  | 'nuke'
  | 'structure'
  | 'npc'
  | 'animal';

export interface HotbarItem {
  kind: ItemKind;
  id: string;
  name: string;
  icon: string;
  blockId?: BlockId;
  count?: number;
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
  slot: number; // 0..19
  blockId: BlockId;
  name: string;
  pixels: string[]; // 1156 hex colors (34x34), legacy 256 (16x16) auto-supported
  gridSize?: number; // 34 (default) or 16 (legacy)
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
  vaultNumber: number;
  x: number;
  y: number;
  z: number;
  rotY: number;
  open: boolean;
}

export interface LinkedBombRecord {
  x: number;
  y: number;
  z: number;
}

export interface PlacedNpcRecord {
  id: string;
  type: NpcId;
  x: number;
  y: number;
  z: number;
  shotgun?: ShotgunId;
}

export interface PlacedAnimalRecord {
  id: string;
  type: AnimalId;
  x: number;
  y: number;
  z: number;
}

export interface GameSettings {
  mode: GameMode;
  difficulty: Difficulty;
  seedText: string;
  renderDistance: number;
  volume: number;
  rainMode: 'auto' | 'on' | 'off';
}

export interface ChestSlotEntry {
  item: HotbarItem;
  count: number;
}

export interface VaultProtectedBox {
  vaultId: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface PlacedVehicleRecord {
  id: string;
  type: VehicleId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  fuel: number;
  nukeAmmo: number;
  cargo?: ChestSlotEntry[];
}

export interface WorldMeta {
  id: string;
  name: string;
  seedText: string;
  mode: GameMode;
  difficulty: Difficulty;
  daysPlayed: number;
  updatedAt: number;
  version: string;
}

export interface CustomVehicleRecord {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  blocks: Array<[number, number, number, BlockId]>;
}

export interface NuclearEpicenterRecord {
  cx: number;
  cy: number;
  cz: number;
  r1: number;
  r2: number;
  r3: number;
}

export interface SaveData200 {
  version: '2.0.0' | '2.1.0' | '2.2.0' | '2.3.0' | '3.0.0';
  worldId?: string;
  worldName?: string;
  timestamp: number;
  seed: number;
  settings: GameSettings;
  daysPlayed: number;
  timeOfDay: number;
  raining: boolean;
  health: number;
  hunger: number;
  playerPos: { x: number; y: number; z: number; yaw: number; pitch: number; flying: boolean };
  hotbar: Array<HotbarItem | null>;
  bag: Record<string, number>;
  activeSlot: number;
  armor: ArmorSet;
  customBlocks: CustomBlockDef[];
  modifiedBlocks: Array<[number, number, number, BlockId]>;
  linkedBombs: LinkedBombRecord[];
  nuclearHistory?: NuclearEpicenterRecord[];
  toolDurability?: Record<string, number>;
  furniture: PlacedFurnitureRecord[];
  vaultDoors: PlacedVaultDoorRecord[];
  vaultBoxes?: VaultProtectedBox[];
  vehicles?: PlacedVehicleRecord[];
  customVehicles?: CustomVehicleRecord[];
  chests?: Record<string, ChestSlotEntry[]>;
  npcs: PlacedNpcRecord[];
  animals: PlacedAnimalRecord[];
}
