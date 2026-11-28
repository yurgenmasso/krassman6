import { ArmorTier, BlockId, HotbarItem, StatusEffectId, ToolId } from '../types';

export interface BlockMeta {
  id: BlockId;
  name: string;
  color: string;
  transparent?: boolean;
  liquid?: boolean;
  emissive?: boolean;
  walkThrough?: boolean;
  radioactive?: boolean;
  flammable?: boolean;
  cold?: boolean;
}

export const BLOCK_CATALOG: Record<BlockId, BlockMeta> = {
  [BlockId.Air]: { id: BlockId.Air, name: 'Aire', color: '#000000' },
  [BlockId.Grass]: { id: BlockId.Grass, name: 'Pasto', color: '#4ade80' },
  [BlockId.Dirt]: { id: BlockId.Dirt, name: 'Tierra', color: '#854d0e' },
  [BlockId.Stone]: { id: BlockId.Stone, name: 'Piedra', color: '#94a3b8' },
  [BlockId.Cobble]: { id: BlockId.Cobble, name: 'Adoquín', color: '#64748b' },
  [BlockId.Wood]: { id: BlockId.Wood, name: 'Madera', color: '#78350f' },
  [BlockId.Planks]: { id: BlockId.Planks, name: 'Tablones', color: '#d97706' },
  [BlockId.Leaves]: { id: BlockId.Leaves, name: 'Hojas', color: '#16a34a' },
  [BlockId.Sand]: { id: BlockId.Sand, name: 'Arena', color: '#fde047' },
  [BlockId.Snow]: { id: BlockId.Snow, name: 'Nieve', color: '#f8fafc', cold: true },
  [BlockId.Ice]: { id: BlockId.Ice, name: 'Hielo', color: '#93c5fd', transparent: true, cold: true },
  [BlockId.Brick]: { id: BlockId.Brick, name: 'Ladrillo', color: '#b91c1c' },
  [BlockId.Glass]: { id: BlockId.Glass, name: 'Vidrio', color: '#bae6fd', transparent: true },
  [BlockId.DoorClosed]: { id: BlockId.DoorClosed, name: 'Puerta', color: '#92400e' },
  [BlockId.DoorOpen]: { id: BlockId.DoorOpen, name: 'Puerta Abierta', color: '#b45309', transparent: true, walkThrough: true },
  [BlockId.Fence]: { id: BlockId.Fence, name: 'Valla', color: '#b45309', transparent: true },
  [BlockId.Stairs]: { id: BlockId.Stairs, name: 'Escalera', color: '#94a3b8' },
  [BlockId.TorchBlock]: { id: BlockId.TorchBlock, name: 'Antorcha / Luz', color: '#fef08a', emissive: true },
  [BlockId.Asphalt]: { id: BlockId.Asphalt, name: 'Asfalto', color: '#1e293b' },
  [BlockId.VaultWall]: { id: BlockId.VaultWall, name: 'Acero Refugio', color: '#475569' },
  [BlockId.VaultRusted]: { id: BlockId.VaultRusted, name: 'Acero Oxidado', color: '#7c2d12' },
  [BlockId.FlowerRed]: { id: BlockId.FlowerRed, name: 'Flor', color: '#f43f5e', transparent: true, walkThrough: true },
  // 7 Mandatory Minerals (Ores)
  [BlockId.UraniumOre]: { id: BlockId.UraniumOre, name: 'Mena Uranio', color: '#84cc16', emissive: true, radioactive: true },
  [BlockId.SaltpeterOre]: { id: BlockId.SaltpeterOre, name: 'Mena Salitre', color: '#fef9c3' },
  [BlockId.IronOre]: { id: BlockId.IronOre, name: 'Mena Hierro', color: '#cbd5e1' },
  [BlockId.CoalOre]: { id: BlockId.CoalOre, name: 'Mena Carbón', color: '#1e293b' },
  [BlockId.GoldOre]: { id: BlockId.GoldOre, name: 'Mena Oro', color: '#facc15' },
  [BlockId.DiamondOre]: { id: BlockId.DiamondOre, name: 'Mena Diamante', color: '#22d3ee' },
  [BlockId.LeadOre]: { id: BlockId.LeadOre, name: 'Mena Plomo', color: '#334155' },
  // 7 Mandatory Minerals (Blocks)
  [BlockId.UraniumBlock]: { id: BlockId.UraniumBlock, name: 'Bloque Uranio', color: '#a3e635', emissive: true, radioactive: true },
  [BlockId.SaltpeterBlock]: { id: BlockId.SaltpeterBlock, name: 'Bloque Salitre', color: '#fef08a' },
  [BlockId.IronBlock]: { id: BlockId.IronBlock, name: 'Bloque Hierro', color: '#e2e8f0' },
  [BlockId.CoalBlock]: { id: BlockId.CoalBlock, name: 'Bloque Carbón', color: '#0f172a' },
  [BlockId.GoldBlock]: { id: BlockId.GoldBlock, name: 'Bloque Oro', color: '#facc15' },
  [BlockId.DiamondBlock]: { id: BlockId.DiamondBlock, name: 'Bloque Diamante', color: '#22d3ee' },
  [BlockId.LeadBlock]: { id: BlockId.LeadBlock, name: 'Bloque Plomo', color: '#334155' },
  // 5 Mandatory Liquids
  [BlockId.Water]: { id: BlockId.Water, name: 'Agua', color: '#38bdf8', transparent: true, liquid: true, walkThrough: true },
  [BlockId.Lava]: { id: BlockId.Lava, name: 'Lava', color: '#f97316', emissive: true, liquid: true, walkThrough: true },
  [BlockId.Oil]: { id: BlockId.Oil, name: 'Petróleo', color: '#111827', transparent: true, liquid: true, walkThrough: true, flammable: true },
  [BlockId.Gasoline]: { id: BlockId.Gasoline, name: 'Gasolina', color: '#fbbf24', transparent: true, liquid: true, walkThrough: true, flammable: true },
  [BlockId.AppleJuice]: { id: BlockId.AppleJuice, name: 'Jugo Manzana', color: '#f59e0b', transparent: true, liquid: true, walkThrough: true },
  // Explosives
  [BlockId.TNT]: { id: BlockId.TNT, name: 'TNT', color: '#dc2626' },
  [BlockId.NukeBomb]: { id: BlockId.NukeBomb, name: 'Bomba Nuclear', color: '#eab308' },
  // Custom Kid-Drawn Blocks
  [BlockId.Custom1]: { id: BlockId.Custom1, name: 'Mi Bloque 1', color: '#38bdf8' },
  [BlockId.Custom2]: { id: BlockId.Custom2, name: 'Mi Bloque 2', color: '#f472b6' },
  [BlockId.Custom3]: { id: BlockId.Custom3, name: 'Mi Bloque 3', color: '#a3e635' },
  [BlockId.Custom4]: { id: BlockId.Custom4, name: 'Mi Bloque 4', color: '#fb923c' },
  [BlockId.Custom5]: { id: BlockId.Custom5, name: 'Mi Bloque 5', color: '#c084fc' },
  [BlockId.Custom6]: { id: BlockId.Custom6, name: 'Mi Bloque 6', color: '#facc15' },
  [BlockId.Custom7]: { id: BlockId.Custom7, name: 'Mi Bloque 7', color: '#2dd4bf' },
  [BlockId.Custom8]: { id: BlockId.Custom8, name: 'Mi Bloque 8', color: '#f87171' },
};

export const BASIC_BLOCKS: BlockId[] = [
  BlockId.Grass,
  BlockId.Dirt,
  BlockId.Stone,
  BlockId.Cobble,
  BlockId.Wood,
  BlockId.Planks,
  BlockId.Brick,
  BlockId.Sand,
  BlockId.Snow,
  BlockId.Ice,
  BlockId.Glass,
  BlockId.DoorClosed,
  BlockId.Fence,
  BlockId.Stairs,
  BlockId.TorchBlock,
  BlockId.Asphalt,
  BlockId.VaultWall,
  BlockId.VaultRusted,
];

export const MINERAL_BLOCKS: BlockId[] = [
  BlockId.UraniumOre,
  BlockId.UraniumBlock,
  BlockId.SaltpeterOre,
  BlockId.SaltpeterBlock,
  BlockId.IronOre,
  BlockId.IronBlock,
  BlockId.CoalOre,
  BlockId.CoalBlock,
  BlockId.GoldOre,
  BlockId.GoldBlock,
  BlockId.DiamondOre,
  BlockId.DiamondBlock,
  BlockId.LeadOre,
  BlockId.LeadBlock,
];

export const LIQUID_BLOCKS: BlockId[] = [
  BlockId.Water,
  BlockId.Lava,
  BlockId.Oil,
  BlockId.Gasoline,
  BlockId.AppleJuice,
];

export const TOOLS_CATALOG: Array<{ id: ToolId; name: string; icon: string; hint: string }> = [
  { id: 'pico_hierro', name: 'Pico de Hierro', icon: '⛏️', hint: 'Rompe bloques y minerales rápido' },
  { id: 'espada_acero', name: 'Espada de Acero', icon: '🗡️', hint: 'Defensa cuerpo a cuerpo' },
  { id: 'beber_jugo', name: 'Beber Jugo Manzana', icon: '🧃', hint: 'Recupera Hambre y Vida al instante' },
];

export const ARMOR_TIERS: Record<ArmorTier, { name: string; color: string; antiRad?: boolean }> = {
  none: { name: 'Sin', color: '#64748b' },
  cuero: { name: 'Cuero', color: '#92400e' },
  hierro: { name: 'Hierro', color: '#cbd5e1' },
  oro: { name: 'Oro', color: '#facc15' },
  diamante: { name: 'Diamante', color: '#22d3ee' },
  plomo: { name: 'Plomo ☢️', color: '#334155', antiRad: true },
};

export const STATUS_EFFECT_META: Record<
  StatusEffectId,
  { name: string; icon: string; color: string; borderGlow: string }
> = {
  radiacion: {
    name: 'Radiación',
    icon: '☢️',
    color: '#84cc16',
    borderGlow: 'rgba(132, 204, 22, 0.45)',
  },
  veneno: {
    name: 'Veneno',
    icon: '☠️',
    color: '#22c55e',
    borderGlow: 'rgba(34, 197, 94, 0.42)',
  },
  hambre: {
    name: 'Hambre',
    icon: '🍗',
    color: '#d97706',
    borderGlow: 'rgba(217, 119, 6, 0.35)',
  },
  hielo: {
    name: 'Congelación',
    icon: '❄️',
    color: '#38bdf8',
    borderGlow: 'rgba(56, 189, 248, 0.48)',
  },
  quemaduras: {
    name: 'Quemaduras',
    icon: '🔥',
    color: '#f97316',
    borderGlow: 'rgba(249, 115, 22, 0.5)',
  },
};

export const DEFAULT_HOTBAR: HotbarItem[] = [
  { kind: 'tool', id: 'pico_hierro', name: 'Pico', icon: '⛏️' },
  { kind: 'block', id: String(BlockId.Planks), name: 'Tablones', icon: '🪵', blockId: BlockId.Planks },
  { kind: 'block', id: String(BlockId.Brick), name: 'Ladrillo', icon: '🧱', blockId: BlockId.Brick },
  { kind: 'block', id: String(BlockId.Glass), name: 'Vidrio', icon: '🪟', blockId: BlockId.Glass },
  { kind: 'block', id: String(BlockId.UraniumBlock), name: 'Uranio', icon: '☢️', blockId: BlockId.UraniumBlock },
  { kind: 'block', id: String(BlockId.Oil), name: 'Petróleo', icon: '🛢️', blockId: BlockId.Oil },
  { kind: 'tool', id: 'beber_jugo', name: 'Jugo Manzana', icon: '🧃' },
  { kind: 'structure', id: 'puerta_refugio', name: 'Puerta Refugio', icon: '⚙️' },
  { kind: 'npc', id: 'militar_moderno', name: 'Militar', icon: '🪖' },
];
