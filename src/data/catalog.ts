import {
  ArmorTier,
  BlockId,
  CreativeChallenge,
  HotbarItem,
} from '../types';

export interface BlockMeta {
  id: BlockId;
  name: string;
  color: string;
  transparent?: boolean;
  liquid?: boolean;
  emissive?: boolean;
  walkThrough?: boolean;
  interactiveDoor?: boolean;
}

export const BLOCK_CATALOG: Record<BlockId, BlockMeta> = {
  [BlockId.Air]: { id: BlockId.Air, name: 'Aire', color: '#000000' },
  [BlockId.Grass]: { id: BlockId.Grass, name: 'Pasto', color: '#4ade80' },
  [BlockId.Dirt]: { id: BlockId.Dirt, name: 'Tierra', color: '#854d0e' },
  [BlockId.Wood]: { id: BlockId.Wood, name: 'Madera', color: '#78350f' },
  [BlockId.Planks]: { id: BlockId.Planks, name: 'Tablones', color: '#d97706' },
  [BlockId.Stone]: { id: BlockId.Stone, name: 'Piedra', color: '#94a3b8' },
  [BlockId.Cobble]: { id: BlockId.Cobble, name: 'Adoquín', color: '#64748b' },
  [BlockId.Brick]: { id: BlockId.Brick, name: 'Ladrillo', color: '#b91c1c' },
  [BlockId.Sand]: { id: BlockId.Sand, name: 'Arena', color: '#fde047' },
  [BlockId.Water]: { id: BlockId.Water, name: 'Agua', color: '#38bdf8', transparent: true, liquid: true, walkThrough: true },
  [BlockId.Leaves]: { id: BlockId.Leaves, name: 'Hojas', color: '#16a34a' },
  [BlockId.Glass]: { id: BlockId.Glass, name: 'Vidrio', color: '#bae6fd', transparent: true },
  [BlockId.DoorClosed]: { id: BlockId.DoorClosed, name: 'Puerta', color: '#92400e', interactiveDoor: true },
  [BlockId.DoorOpen]: { id: BlockId.DoorOpen, name: 'Puerta Abierta', color: '#b45309', transparent: true, walkThrough: true, interactiveDoor: true },
  [BlockId.Fence]: { id: BlockId.Fence, name: 'Valla', color: '#b45309', transparent: true },
  [BlockId.Stairs]: { id: BlockId.Stairs, name: 'Escalera', color: '#94a3b8' },
  [BlockId.GoldBlock]: { id: BlockId.GoldBlock, name: 'Oro', color: '#facc15' },
  [BlockId.IronBlock]: { id: BlockId.IronBlock, name: 'Hierro', color: '#e2e8f0' },
  [BlockId.DiamondBlock]: { id: BlockId.DiamondBlock, name: 'Diamante', color: '#22d3ee' },
  [BlockId.EmeraldBlock]: { id: BlockId.EmeraldBlock, name: 'Esmeralda', color: '#10b981' },
  [BlockId.RedBlock]: { id: BlockId.RedBlock, name: 'Bloque Rojo', color: '#ef4444' },
  [BlockId.BlueBlock]: { id: BlockId.BlueBlock, name: 'Bloque Azul', color: '#3b82f6' },
  [BlockId.YellowBlock]: { id: BlockId.YellowBlock, name: 'Bloque Amarillo', color: '#eab308' },
  [BlockId.GreenBlock]: { id: BlockId.GreenBlock, name: 'Bloque Verde', color: '#22c55e' },
  [BlockId.PurpleBlock]: { id: BlockId.PurpleBlock, name: 'Bloque Morado', color: '#a855f7' },
  [BlockId.WhiteBlock]: { id: BlockId.WhiteBlock, name: 'Bloque Blanco', color: '#f8fafc' },
  [BlockId.Lantern]: { id: BlockId.Lantern, name: 'Linterna', color: '#fef08a', emissive: true },
  [BlockId.Asphalt]: { id: BlockId.Asphalt, name: 'Asfalto', color: '#1e293b' },
  [BlockId.TNT]: { id: BlockId.TNT, name: 'TNT Clásica', color: '#dc2626' },
  [BlockId.SmallNuke]: { id: BlockId.SmallNuke, name: 'Nuke Pequeña', color: '#eab308' },
  [BlockId.MegaNuke]: { id: BlockId.MegaNuke, name: 'Megabomba', color: '#f97316' },
  [BlockId.Custom1]: { id: BlockId.Custom1, name: 'Mi Bloque 1', color: '#38bdf8' },
  [BlockId.Custom2]: { id: BlockId.Custom2, name: 'Mi Bloque 2', color: '#f472b6' },
  [BlockId.Custom3]: { id: BlockId.Custom3, name: 'Mi Bloque 3', color: '#a3e635' },
  [BlockId.Custom4]: { id: BlockId.Custom4, name: 'Mi Bloque 4', color: '#fb923c' },
  [BlockId.Custom5]: { id: BlockId.Custom5, name: 'Mi Bloque 5', color: '#c084fc' },
  [BlockId.Custom6]: { id: BlockId.Custom6, name: 'Mi Bloque 6', color: '#facc15' },
  [BlockId.Custom7]: { id: BlockId.Custom7, name: 'Mi Bloque 7', color: '#2dd4bf' },
  [BlockId.Custom8]: { id: BlockId.Custom8, name: 'Mi Bloque 8', color: '#f87171' },
};

export const CONSTRUCTION_BLOCKS: BlockId[] = [
  BlockId.Grass,
  BlockId.Dirt,
  BlockId.Wood,
  BlockId.Planks,
  BlockId.Stone,
  BlockId.Cobble,
  BlockId.Brick,
  BlockId.Sand,
  BlockId.Glass,
  BlockId.DoorClosed,
  BlockId.Fence,
  BlockId.Stairs,
  BlockId.GoldBlock,
  BlockId.IronBlock,
  BlockId.DiamondBlock,
  BlockId.EmeraldBlock,
  BlockId.RedBlock,
  BlockId.BlueBlock,
  BlockId.YellowBlock,
  BlockId.GreenBlock,
  BlockId.PurpleBlock,
  BlockId.WhiteBlock,
  BlockId.Lantern,
  BlockId.Asphalt,
];

export const DEFAULT_HOTBAR: HotbarItem[] = [
  { kind: 'block', id: String(BlockId.Planks), name: 'Tablones', icon: '🪵', blockId: BlockId.Planks },
  { kind: 'block', id: String(BlockId.Brick), name: 'Ladrillo', icon: '🧱', blockId: BlockId.Brick },
  { kind: 'block', id: String(BlockId.Glass), name: 'Vidrio', icon: '🪟', blockId: BlockId.Glass },
  { kind: 'block', id: String(BlockId.DoorClosed), name: 'Puerta', icon: '🚪', blockId: BlockId.DoorClosed },
  { kind: 'block', id: String(BlockId.Lantern), name: 'Linterna', icon: '🏮', blockId: BlockId.Lantern },
  { kind: 'furniture', id: 'cama', name: 'Cama', icon: '🛏️' },
  { kind: 'vehicle', id: 'super_car', name: 'Super Car', icon: '🏎️' },
  { kind: 'npc', id: 'aldeano_herrero', name: 'Herrero', icon: '🥚' },
  { kind: 'nuke', id: 'tnt', name: 'TNT', icon: '🧨' },
];

export const ARMOR_TIERS: Record<ArmorTier, { name: string; color: string; hex: number }> = {
  none: { name: 'Sin Armadura', color: '#94a3b8', hex: 0x38bdf8 },
  cuero: { name: 'Cuero', color: '#92400e', hex: 0x92400e },
  hierro: { name: 'Hierro', color: '#cbd5e1', hex: 0xcbd5e1 },
  oro: { name: 'Oro', color: '#facc15', hex: 0xfacc15 },
  diamante: { name: 'Diamante', color: '#22d3ee', hex: 0x22d3ee },
};

export const CREATIVE_CHALLENGES: CreativeChallenge[] = [
  {
    id: 'herreria',
    icon: '⚒️',
    title: 'La Herrería del Pueblo',
    description: 'Construye una herrería con yunque, horno y saca a tus aldeanos herreros.',
  },
  {
    id: 'pista_avion',
    icon: '✈️',
    title: 'Aeropuerto Frente al Mar',
    description: 'Crea una pista de asfalto y despega un avión sobre el océano.',
  },
  {
    id: 'galeria_arte',
    icon: '🎨',
    title: 'Galería de Bloques Propios',
    description: 'Diseña tu propio bloque 16×16 en "Mis Creaciones" y arma un mural o casa.',
  },
  {
    id: 'casa_moderna',
    icon: '🏡',
    title: 'Casa Moderna con Piscina',
    description: 'Usa vidrio, linternas, sofá y cama; ¡prueba nadar y salir de tu piscina!',
  },
  {
    id: 'puerto_barcos',
    icon: '⛵',
    title: 'Muelle del Océano',
    description: 'Construye un muelle de madera en la playa y navega un barco por el océano.',
  },
  {
    id: 'circuito_supercar',
    icon: '🏎️',
    title: 'Autopista Turbo',
    description: 'Haz una carretera de asfalto y prueba el Nitro de tu Super Car.',
  },
];
