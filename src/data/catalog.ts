import {
  ArmorTier,
  BlockId,
  BucketId,
  CropSeedId,
  DyeId,
  FoodId,
  HotbarItem,
  ShotgunId,
  StatusEffectId,
  ToolId,
} from '../types';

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
  blocksRadiation?: boolean;
  blocksShockwave?: boolean;
  isLeaf?: boolean;
  isCrop?: boolean;
}

export const BLOCK_CATALOG: Record<BlockId, BlockMeta> = {
  [BlockId.Air]: { id: BlockId.Air, name: 'Aire', color: '#000000' },
  [BlockId.Grass]: { id: BlockId.Grass, name: 'Pasto', color: '#4ade80' },
  [BlockId.IrradiatedGrass]: { id: BlockId.IrradiatedGrass, name: 'Pasto Radiactivo', color: '#ca8a04' },
  [BlockId.Dirt]: { id: BlockId.Dirt, name: 'Tierra', color: '#854d0e' },
  [BlockId.Farmland]: { id: BlockId.Farmland, name: 'Tierra Cultivo', color: '#5c2e0e' },
  [BlockId.Stone]: { id: BlockId.Stone, name: 'Piedra', color: '#94a3b8' },
  [BlockId.Cobble]: { id: BlockId.Cobble, name: 'Adoquín', color: '#64748b' },
  [BlockId.Wood]: { id: BlockId.Wood, name: 'Madera Roble', color: '#78350f' },
  [BlockId.PineWood]: { id: BlockId.PineWood, name: 'Madera Pino', color: '#451a03' },
  [BlockId.PalmWood]: { id: BlockId.PalmWood, name: 'Madera Palmera', color: '#a16207' },
  [BlockId.Planks]: { id: BlockId.Planks, name: 'Tablones', color: '#d97706' },
  [BlockId.Leaves]: { id: BlockId.Leaves, name: 'Hojas Roble', color: '#16a34a', isLeaf: true },
  [BlockId.AppleLeaves]: { id: BlockId.AppleLeaves, name: 'Hojas de Manzano', color: '#22c55e', isLeaf: true },
  [BlockId.PineLeaves]: { id: BlockId.PineLeaves, name: 'Hojas Pino', color: '#115e59', isLeaf: true },
  [BlockId.PalmLeaves]: { id: BlockId.PalmLeaves, name: 'Hojas Palmera', color: '#65a30d', isLeaf: true },
  [BlockId.Sand]: { id: BlockId.Sand, name: 'Arena', color: '#fde047' },
  [BlockId.Snow]: { id: BlockId.Snow, name: 'Nieve', color: '#f8fafc', cold: true },
  [BlockId.Ice]: { id: BlockId.Ice, name: 'Hielo', color: '#93c5fd', transparent: true, cold: true },
  [BlockId.Brick]: { id: BlockId.Brick, name: 'Ladrillo', color: '#b91c1c' },
  [BlockId.Glass]: { id: BlockId.Glass, name: 'Vidrio', color: '#bae6fd', transparent: true },
  [BlockId.DoorClosed]: { id: BlockId.DoorClosed, name: 'Puerta', color: '#92400e' },
  [BlockId.DoorOpen]: { id: BlockId.DoorOpen, name: 'Puerta Abierta', color: '#b45309', transparent: true, walkThrough: true },
  [BlockId.Fence]: { id: BlockId.Fence, name: 'Valla', color: '#b45309', transparent: true },
  [BlockId.Stairs]: { id: BlockId.Stairs, name: 'Escalera', color: '#94a3b8' },
  [BlockId.TorchBlock]: { id: BlockId.TorchBlock, name: 'Lámpara / Luz', color: '#fef08a', emissive: true },
  [BlockId.Asphalt]: { id: BlockId.Asphalt, name: 'Asfalto', color: '#1e293b' },
  [BlockId.CityCyan]: { id: BlockId.CityCyan, name: 'Hormigón Azul', color: '#0284c7' },
  [BlockId.CityTerracotta]: { id: BlockId.CityTerracotta, name: 'Hormigón Terracota', color: '#ea580c' },
  [BlockId.CityWhite]: { id: BlockId.CityWhite, name: 'Hormigón Blanco', color: '#f1f5f9' },
  [BlockId.FlowerRed]: { id: BlockId.FlowerRed, name: 'Flor', color: '#f43f5e', transparent: true, walkThrough: true },

  // Vault Iron & Lead Shielded Blocks
  [BlockId.VaultWall]: {
    id: BlockId.VaultWall,
    name: 'Muro Refugio (Hierro/Plomo)',
    color: '#475569',
    blocksRadiation: true,
    blocksShockwave: true,
  },
  [BlockId.VaultFloor]: {
    id: BlockId.VaultFloor,
    name: 'Piso Refugio (Hierro/Plomo)',
    color: '#334155',
    blocksRadiation: true,
    blocksShockwave: true,
  },
  [BlockId.VaultRusted]: {
    id: BlockId.VaultRusted,
    name: 'Muro Refugio Oxidado',
    color: '#7c2d12',
  },
  [BlockId.SiloHatch]: {
    id: BlockId.SiloHatch,
    name: 'Escotilla de Silo',
    color: '#ca8a04',
    blocksRadiation: true,
    blocksShockwave: true,
  },

  // 7 Minerals (Ores)
  [BlockId.UraniumOre]: { id: BlockId.UraniumOre, name: 'Mena Uranio', color: '#84cc16', emissive: true, radioactive: true },
  [BlockId.SaltpeterOre]: { id: BlockId.SaltpeterOre, name: 'Mena Salitre', color: '#fef9c3' },
  [BlockId.IronOre]: { id: BlockId.IronOre, name: 'Mena Hierro', color: '#cbd5e1' },
  [BlockId.CoalOre]: { id: BlockId.CoalOre, name: 'Mena Carbón', color: '#1e293b' },
  [BlockId.GoldOre]: { id: BlockId.GoldOre, name: 'Mena Oro', color: '#facc15' },
  [BlockId.DiamondOre]: { id: BlockId.DiamondOre, name: 'Mena Diamante', color: '#22d3ee' },
  [BlockId.LeadOre]: { id: BlockId.LeadOre, name: 'Mena Plomo', color: '#334155' },

  // 7 Minerals (Refined Blocks)
  [BlockId.UraniumBlock]: { id: BlockId.UraniumBlock, name: 'Bloque Uranio', color: '#a3e635', emissive: true, radioactive: true },
  [BlockId.SaltpeterBlock]: { id: BlockId.SaltpeterBlock, name: 'Bloque Salitre', color: '#fef08a' },
  [BlockId.IronBlock]: { id: BlockId.IronBlock, name: 'Bloque Hierro', color: '#e2e8f0', blocksShockwave: true },
  [BlockId.CoalBlock]: { id: BlockId.CoalBlock, name: 'Bloque Carbón', color: '#0f172a' },
  [BlockId.GoldBlock]: { id: BlockId.GoldBlock, name: 'Bloque Oro', color: '#facc15' },
  [BlockId.DiamondBlock]: { id: BlockId.DiamondBlock, name: 'Bloque Diamante', color: '#22d3ee' },
  [BlockId.LeadBlock]: {
    id: BlockId.LeadBlock,
    name: 'Bloque Plomo',
    color: '#334155',
    blocksRadiation: true,
    blocksShockwave: true,
  },

  // 8 Liquids
  [BlockId.Water]: { id: BlockId.Water, name: 'Agua', color: '#38bdf8', transparent: true, liquid: true, walkThrough: true },
  [BlockId.PoisonLiquid]: { id: BlockId.PoisonLiquid, name: 'Veneno Líquido', color: '#16a34a', transparent: true, liquid: true, walkThrough: true },
  [BlockId.RadioactiveLiquid]: { id: BlockId.RadioactiveLiquid, name: 'Sustancia Radiactiva', color: '#84cc16', emissive: true, liquid: true, walkThrough: true, radioactive: true },
  [BlockId.Lava]: { id: BlockId.Lava, name: 'Lava', color: '#f97316', emissive: true, liquid: true, walkThrough: true },
  [BlockId.MilkLiquid]: { id: BlockId.MilkLiquid, name: 'Leche', color: '#f8fafc', transparent: true, liquid: true, walkThrough: true },
  [BlockId.Oil]: { id: BlockId.Oil, name: 'Petróleo', color: '#111827', transparent: true, liquid: true, walkThrough: true, flammable: true },
  [BlockId.Gasoline]: { id: BlockId.Gasoline, name: 'Gasolina', color: '#fbbf24', transparent: true, liquid: true, walkThrough: true, flammable: true },
  [BlockId.AppleJuice]: { id: BlockId.AppleJuice, name: 'Jugo de Manzana', color: '#f59e0b', transparent: true, liquid: true, walkThrough: true },

  // 5 Growing Crops
  [BlockId.CropWheat1]: { id: BlockId.CropWheat1, name: 'Trigo (Brote)', color: '#84cc16', transparent: true, walkThrough: true, isCrop: true },
  [BlockId.CropWheat2]: { id: BlockId.CropWheat2, name: 'Trigo (Creciendo)', color: '#a3e635', transparent: true, walkThrough: true, isCrop: true },
  [BlockId.CropWheat3]: { id: BlockId.CropWheat3, name: 'Trigo Maduro', color: '#eab308', transparent: true, walkThrough: true, isCrop: true },
  [BlockId.CropBeet1]: { id: BlockId.CropBeet1, name: 'Remolacha (Brote)', color: '#4ade80', transparent: true, walkThrough: true, isCrop: true },
  [BlockId.CropBeet2]: { id: BlockId.CropBeet2, name: 'Remolacha (Media)', color: '#22c55e', transparent: true, walkThrough: true, isCrop: true },
  [BlockId.CropBeet3]: { id: BlockId.CropBeet3, name: 'Remolacha Madura', color: '#be123c', transparent: true, walkThrough: true, isCrop: true },
  [BlockId.CropCarrot1]: { id: BlockId.CropCarrot1, name: 'Zanahoria (Brote)', color: '#4ade80', transparent: true, walkThrough: true, isCrop: true },
  [BlockId.CropCarrot2]: { id: BlockId.CropCarrot2, name: 'Zanahoria (Media)', color: '#22c55e', transparent: true, walkThrough: true, isCrop: true },
  [BlockId.CropCarrot3]: { id: BlockId.CropCarrot3, name: 'Zanahoria Madura', color: '#f97316', transparent: true, walkThrough: true, isCrop: true },
  [BlockId.CropMelon1]: { id: BlockId.CropMelon1, name: 'Sandía (Brote)', color: '#4ade80', transparent: true, walkThrough: true, isCrop: true },
  [BlockId.CropMelon2]: { id: BlockId.CropMelon2, name: 'Sandía (Media)', color: '#16a34a', transparent: true, walkThrough: true, isCrop: true },
  [BlockId.CropMelon3]: { id: BlockId.CropMelon3, name: 'Sandía Madura', color: '#15803d', isCrop: true },
  [BlockId.CropPumpkin1]: { id: BlockId.CropPumpkin1, name: 'Calabaza (Brote)', color: '#4ade80', transparent: true, walkThrough: true, isCrop: true },
  [BlockId.CropPumpkin2]: { id: BlockId.CropPumpkin2, name: 'Calabaza (Media)', color: '#65a30d', transparent: true, walkThrough: true, isCrop: true },
  [BlockId.CropPumpkin3]: { id: BlockId.CropPumpkin3, name: 'Calabaza Madura', color: '#ea580c', isCrop: true },

  // Explosives
  [BlockId.TNT]: { id: BlockId.TNT, name: 'TNT', color: '#dc2626' },
  [BlockId.NukeBomb]: { id: BlockId.NukeBomb, name: 'Bomba Nuclear (Remota)', color: '#eab308' },

  // 20 Custom Kid-Drawn Blocks
  [BlockId.Custom1]: { id: BlockId.Custom1, name: 'Mi Bloque 1', color: '#38bdf8' },
  [BlockId.Custom2]: { id: BlockId.Custom2, name: 'Mi Bloque 2', color: '#f472b6' },
  [BlockId.Custom3]: { id: BlockId.Custom3, name: 'Mi Bloque 3', color: '#a3e635' },
  [BlockId.Custom4]: { id: BlockId.Custom4, name: 'Mi Bloque 4', color: '#fb923c' },
  [BlockId.Custom5]: { id: BlockId.Custom5, name: 'Mi Bloque 5', color: '#c084fc' },
  [BlockId.Custom6]: { id: BlockId.Custom6, name: 'Mi Bloque 6', color: '#facc15' },
  [BlockId.Custom7]: { id: BlockId.Custom7, name: 'Mi Bloque 7', color: '#2dd4bf' },
  [BlockId.Custom8]: { id: BlockId.Custom8, name: 'Mi Bloque 8', color: '#f87171' },
  [BlockId.Custom9]: { id: BlockId.Custom9, name: 'Mi Bloque 9', color: '#60a5fa' },
  [BlockId.Custom10]: { id: BlockId.Custom10, name: 'Mi Bloque 10', color: '#34d399' },
  [BlockId.Custom11]: { id: BlockId.Custom11, name: 'Mi Bloque 11', color: '#fbbf24' },
  [BlockId.Custom12]: { id: BlockId.Custom12, name: 'Mi Bloque 12', color: '#a78bfa' },
  [BlockId.Custom13]: { id: BlockId.Custom13, name: 'Mi Bloque 13', color: '#fb7185' },
  [BlockId.Custom14]: { id: BlockId.Custom14, name: 'Mi Bloque 14', color: '#22d3ee' },
  [BlockId.Custom15]: { id: BlockId.Custom15, name: 'Mi Bloque 15', color: '#84cc16' },
  [BlockId.Custom16]: { id: BlockId.Custom16, name: 'Mi Bloque 16', color: '#f97316' },
  [BlockId.Custom17]: { id: BlockId.Custom17, name: 'Mi Bloque 17', color: '#e879f9' },
  [BlockId.Custom18]: { id: BlockId.Custom18, name: 'Mi Bloque 18', color: '#94a3b8' },
  [BlockId.Custom19]: { id: BlockId.Custom19, name: 'Mi Bloque 19', color: '#fde047' },
  [BlockId.Custom20]: { id: BlockId.Custom20, name: 'Mi Bloque 20', color: '#4ade80' },
  [BlockId.DoorClosedTop]: { id: BlockId.DoorClosedTop, name: 'Puerta (Superior)', color: '#92400e' },
  [BlockId.DoorOpenTop]: { id: BlockId.DoorOpenTop, name: 'Puerta Abierta (Superior)', color: '#b45309', transparent: true, walkThrough: true },

  // 16 Colored Concrete Blocks (Hormigón de Colores)
  [BlockId.ConcreteYellow]: { id: BlockId.ConcreteYellow, name: 'Hormigón Amarillo', color: '#facc15' },
  [BlockId.ConcretePurple]: { id: BlockId.ConcretePurple, name: 'Hormigón Morado', color: '#7e22ce' },
  [BlockId.ConcreteRed]: { id: BlockId.ConcreteRed, name: 'Hormigón Rojo', color: '#dc2626' },
  [BlockId.ConcreteOrange]: { id: BlockId.ConcreteOrange, name: 'Hormigón Naranja', color: '#f97316' },
  [BlockId.ConcreteWhite]: { id: BlockId.ConcreteWhite, name: 'Hormigón Blanco', color: '#f8fafc' },
  [BlockId.ConcreteBlack]: { id: BlockId.ConcreteBlack, name: 'Hormigón Negro', color: '#18181b' },
  [BlockId.ConcreteGray]: { id: BlockId.ConcreteGray, name: 'Hormigón Gris', color: '#52525b' },
  [BlockId.ConcreteLightGray]: { id: BlockId.ConcreteLightGray, name: 'Hormigón Gris Claro', color: '#a1a1aa' },
  [BlockId.ConcreteBlue]: { id: BlockId.ConcreteBlue, name: 'Hormigón Azul', color: '#2563eb' },
  [BlockId.ConcreteLightBlue]: { id: BlockId.ConcreteLightBlue, name: 'Hormigón Azul Claro', color: '#38bdf8' },
  [BlockId.ConcreteCyan]: { id: BlockId.ConcreteCyan, name: 'Hormigón Cian', color: '#0891b2' },
  [BlockId.ConcreteGreen]: { id: BlockId.ConcreteGreen, name: 'Hormigón Verde', color: '#15803d' },
  [BlockId.ConcreteLime]: { id: BlockId.ConcreteLime, name: 'Hormigón Verde Lima', color: '#84cc16' },
  [BlockId.ConcretePink]: { id: BlockId.ConcretePink, name: 'Hormigón Rosa', color: '#f472b6' },
  [BlockId.ConcreteMagenta]: { id: BlockId.ConcreteMagenta, name: 'Hormigón Magenta', color: '#c026d3' },
  [BlockId.ConcreteBrown]: { id: BlockId.ConcreteBrown, name: 'Hormigón Marrón', color: '#78350f' },
  [BlockId.CraftingTable]: { id: BlockId.CraftingTable, name: 'Mesa de Crafteo', color: '#92400e' },
  [BlockId.RoadConcrete]: { id: BlockId.RoadConcrete, name: 'Carretera Hormigón', color: '#334155' },
  // 3.0.0 Colored Flowers (10 total with FlowerRed)
  [BlockId.FlowerYellow]: { id: BlockId.FlowerYellow, name: 'Flor Amarilla', color: '#facc15', transparent: true, walkThrough: true },
  [BlockId.FlowerBlue]: { id: BlockId.FlowerBlue, name: 'Flor Azul', color: '#3b82f6', transparent: true, walkThrough: true },
  [BlockId.FlowerPurple]: { id: BlockId.FlowerPurple, name: 'Flor Morada', color: '#9333ea', transparent: true, walkThrough: true },
  [BlockId.FlowerOrange]: { id: BlockId.FlowerOrange, name: 'Flor Naranja', color: '#f97316', transparent: true, walkThrough: true },
  [BlockId.FlowerPink]: { id: BlockId.FlowerPink, name: 'Flor Rosa', color: '#f472b6', transparent: true, walkThrough: true },
  [BlockId.FlowerWhite]: { id: BlockId.FlowerWhite, name: 'Flor Blanca', color: '#f8fafc', transparent: true, walkThrough: true },
  [BlockId.FlowerCyan]: { id: BlockId.FlowerCyan, name: 'Flor Cian', color: '#06b6d4', transparent: true, walkThrough: true },
  [BlockId.FlowerMagenta]: { id: BlockId.FlowerMagenta, name: 'Flor Magenta', color: '#d946ef', transparent: true, walkThrough: true },
  [BlockId.FlowerBlack]: { id: BlockId.FlowerBlack, name: 'Flor Negra', color: '#1e293b', transparent: true, walkThrough: true },
  [BlockId.Wool]: { id: BlockId.Wool, name: 'Lana', color: '#f1f5f9' },
  // 3.0.0 Custom Vehicle Building Parts
  [BlockId.VehicleWheel]: { id: BlockId.VehicleWheel, name: 'Rueda de Vehículo', color: '#18181b' },
  [BlockId.VehicleWheelLarge]: { id: BlockId.VehicleWheelLarge, name: 'Rueda Grande', color: '#09090b' },
  [BlockId.VehicleSeat]: { id: BlockId.VehicleSeat, name: 'Asiento de Conductor', color: '#dc2626' },
  [BlockId.VehicleEngine]: { id: BlockId.VehicleEngine, name: 'Motor de Vehículo', color: '#475569' },
};

export const FLOWER_BLOCKS: BlockId[] = [
  BlockId.FlowerRed,
  BlockId.FlowerYellow,
  BlockId.FlowerBlue,
  BlockId.FlowerPurple,
  BlockId.FlowerOrange,
  BlockId.FlowerPink,
  BlockId.FlowerWhite,
  BlockId.FlowerCyan,
  BlockId.FlowerMagenta,
  BlockId.FlowerBlack,
];

export const VEHICLE_PART_BLOCKS: BlockId[] = [
  BlockId.VehicleWheel,
  BlockId.VehicleWheelLarge,
  BlockId.VehicleSeat,
  BlockId.VehicleEngine,
];

export function isFlowerBlock(b: BlockId): boolean {
  return b === BlockId.FlowerRed || (b >= BlockId.FlowerYellow && b <= BlockId.FlowerBlack);
}

/**
 * Returns realistic Survival break duration in seconds based on block hardness & equipped tool:
 * - Dirt / Sand / Leaves / Snow / Glass / Crops: ~0.4s
 * - Wood / Planks / CraftingTable / Doors / Fence: ~1.2s (faster with Axe)
 * - Stone / Cobble / Brick / Concrete / Asphalt / Road: ~2.2s (faster with Pickaxe)
 * - Minerals / Iron / Lead / Vault armored walls: ~3.5s (faster with Pickaxe)
 */
export function getBlockBreakTime(b: BlockId, equippedToolId?: string): number {
  const meta = BLOCK_CATALOG[b];
  if (!meta) return 0.5;
  if (meta.isLeaf || meta.isCrop || isFlowerBlock(b) || b === BlockId.Glass || b === BlockId.TorchBlock) {
    return 0.35;
  }
  if (b === BlockId.Wool) {
    return 0.45;
  }
  if (
    b === BlockId.Grass ||
    b === BlockId.IrradiatedGrass ||
    b === BlockId.Dirt ||
    b === BlockId.Farmland ||
    b === BlockId.Sand ||
    b === BlockId.Snow ||
    b === BlockId.Ice
  ) {
    return 0.42;
  }
  if (
    b === BlockId.Wood ||
    b === BlockId.PineWood ||
    b === BlockId.PalmWood ||
    b === BlockId.Planks ||
    b === BlockId.CraftingTable ||
    b === BlockId.Fence ||
    b === BlockId.DoorClosed ||
    b === BlockId.DoorClosedTop ||
    b === BlockId.DoorOpen ||
    b === BlockId.DoorOpenTop
  ) {
    return equippedToolId === 'hacha_hierro' ? 0.55 : 1.2;
  }
  if (
    (b >= BlockId.UraniumOre && b <= BlockId.LeadBlock) ||
    b === BlockId.VaultWall ||
    b === BlockId.VaultFloor ||
    b === BlockId.VaultRusted ||
    b === BlockId.SiloHatch
  ) {
    return equippedToolId === 'pico_hierro' ? 1.35 : 3.5;
  }
  // Stone, Cobble, Brick, Stairs, Asphalt, RoadConcrete, all Colored Concrete, Custom blocks
  return equippedToolId === 'pico_hierro' ? 0.85 : 2.2;
}

export const CONCRETE_BLOCKS: BlockId[] = [
  BlockId.ConcreteYellow,
  BlockId.ConcretePurple,
  BlockId.ConcreteRed,
  BlockId.ConcreteOrange,
  BlockId.ConcreteWhite,
  BlockId.ConcreteBlack,
  BlockId.ConcreteGray,
  BlockId.ConcreteLightGray,
  BlockId.ConcreteBlue,
  BlockId.ConcreteLightBlue,
  BlockId.ConcreteCyan,
  BlockId.ConcreteGreen,
  BlockId.ConcreteLime,
  BlockId.ConcretePink,
  BlockId.ConcreteMagenta,
  BlockId.ConcreteBrown,
];

export const BASIC_BLOCKS: BlockId[] = [
  BlockId.Grass,
  BlockId.Dirt,
  BlockId.Farmland,
  BlockId.Stone,
  BlockId.Cobble,
  BlockId.Wood,
  BlockId.PineWood,
  BlockId.PalmWood,
  BlockId.Planks,
  BlockId.Wool,
  BlockId.AppleLeaves,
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
  BlockId.RoadConcrete,
  BlockId.CraftingTable,
  BlockId.CityCyan,
  BlockId.CityTerracotta,
  BlockId.CityWhite,
  BlockId.VaultWall,
  BlockId.VaultFloor,
  BlockId.VaultRusted,
  BlockId.SiloHatch,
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

// 8 Liquids in Buckets!
export const BUCKET_ITEMS: Array<{
  id: BucketId;
  name: string;
  icon: string;
  liquidBlock?: BlockId;
  hint: string;
}> = [
  { id: 'cubo_vacio', name: 'Cubo Vacío', icon: '🪣', hint: 'Recoge líquidos u ordeña vacas para obtener leche' },
  { id: 'cubo_agua', name: 'Cubo de Agua', icon: '💧', liquidBlock: BlockId.Water, hint: 'Agua limpia para nadar, regar o apagar fuego' },
  { id: 'cubo_veneno', name: 'Cubo de Veneno', icon: '☠️', liquidBlock: BlockId.PoisonLiquid, hint: 'Líquido tóxico que aplica efecto Veneno' },
  { id: 'cubo_radiactivo', name: 'Cubo Radiactivo', icon: '☢️', liquidBlock: BlockId.RadioactiveLiquid, hint: 'Sustancia verde luminosa: irradia, seca hojas y amarillea el pasto' },
  { id: 'cubo_lava', name: 'Cubo de Lava', icon: '🌋', liquidBlock: BlockId.Lava, hint: 'Lava ardiente luminosa (provoca Quemaduras)' },
  { id: 'cubo_leche', name: 'Cubo de Leche', icon: '🥛', liquidBlock: BlockId.MilkLiquid, hint: 'Se obtiene de vacas; bébelo para limpiar efectos negativos' },
  { id: 'cubo_petroleo', name: 'Cubo de Petróleo', icon: '🛢️', liquidBlock: BlockId.Oil, hint: 'Viscoso e inflamable' },
  { id: 'cubo_gasolina', name: 'Cubo de Gasolina', icon: '⛽', liquidBlock: BlockId.Gasoline, hint: 'Combustible de vehículos y altamente explosivo' },
  { id: 'beber_jugo', name: 'Jugo de Manzana', icon: '🧃', liquidBlock: BlockId.AppleJuice, hint: 'Bébelo para recuperar Hambre y Vida o viértelo como líquido' },
];

export const SHOTGUN_CATALOG: Record<
  ShotgunId,
  { id: ShotgunId; name: string; icon: string; damage: number; pellets: number; cooldown: number; color: number; barrelLen: number; hint: string }
> = {
  escopeta_corredera: {
    id: 'escopeta_corredera',
    name: 'Escopeta de Corredera',
    icon: '🔫',
    damage: 34,
    pellets: 5,
    cooldown: 0.75,
    color: 0x475569,
    barrelLen: 0.78,
    hint: 'Clásica escopeta de bombeo con guardamanos de madera',
  },
  escopeta_doble: {
    id: 'escopeta_doble',
    name: 'Escopeta Doble Cañón',
    icon: '💥',
    damage: 48,
    pellets: 7,
    cooldown: 0.95,
    color: 0x78350f,
    barrelLen: 0.72,
    hint: 'Doble cañón paralelo de alto impacto cercano',
  },
  escopeta_tactica: {
    id: 'escopeta_tactica',
    name: 'Escopeta Táctica Militar',
    icon: '🎯',
    damage: 40,
    pellets: 6,
    cooldown: 0.52,
    color: 0x1e293b,
    barrelLen: 0.84,
    hint: 'Semiautomática militar con mira y riel táctico',
  },
  escopeta_pesada: {
    id: 'escopeta_pesada',
    name: 'Escopeta Pesada Tambor',
    icon: '🔥',
    damage: 55,
    pellets: 8,
    cooldown: 0.65,
    color: 0x334155,
    barrelLen: 0.9,
    hint: 'Escopeta pesada de combate con cargador de tambor',
  },
};

export const CROP_SEEDS: Array<{
  id: CropSeedId;
  name: string;
  icon: string;
  stage1Block?: BlockId;
  hint: string;
}> = [
  { id: 'brote_manzana', name: 'Árbol de Manzana (Brote)', icon: '🌳', hint: 'Planta un Árbol de Manzana completo que da manzanas' },
  { id: 'semilla_trigo', name: 'Semillas de Trigo', icon: '🌾', stage1Block: BlockId.CropWheat1, hint: 'Crece en 3 etapas hasta Trigo maduro' },
  { id: 'semilla_remolacha', name: 'Semillas de Remolacha', icon: '🫐', stage1Block: BlockId.CropBeet1, hint: 'Crece en 3 etapas hasta Remolacha' },
  { id: 'semilla_zanahoria', name: 'Zanahoria de Siembra', icon: '🥕', stage1Block: BlockId.CropCarrot1, hint: 'Crece en 3 etapas hasta Zanahorias' },
  { id: 'semilla_sandia', name: 'Semillas de Sandía', icon: '🍉', stage1Block: BlockId.CropMelon1, hint: 'Produce bloques enteros de Sandía' },
  { id: 'semilla_calabaza', name: 'Semillas de Calabaza', icon: '🎃', stage1Block: BlockId.CropPumpkin1, hint: 'Produce bloques enteros de Calabaza' },
];

export const FOOD_ITEMS: Array<{ id: FoodId; name: string; icon: string; hunger: number; hp: number }> = [
  { id: 'manzana', name: 'Manzana Roja', icon: '🍎', hunger: 22, hp: 12 },
  { id: 'pan', name: 'Pan de Trigo', icon: '🍞', hunger: 32, hp: 18 },
  { id: 'trigo_item', name: 'Trigo Cosechado', icon: '🌾', hunger: 10, hp: 5 },
  { id: 'remolacha_item', name: 'Remolacha', icon: ' beetroot' === ' beetroot' ? '🟣' : '🟣', hunger: 18, hp: 10 },
  { id: 'zanahoria_item', name: 'Zanahoria', icon: '🥕', hunger: 20, hp: 12 },
  { id: 'sandia_item', name: 'Rodaja de Sandía', icon: '🍉', hunger: 24, hp: 14 },
  { id: 'calabaza_item', name: 'Calabaza Asada', icon: '🎃', hunger: 26, hp: 15 },
];

export const TOOLS_CATALOG: Array<{ id: ToolId; name: string; icon: string; hint: string }> = [
  { id: 'pico_hierro', name: 'Pico de Hierro', icon: '⛏️', hint: 'Extrae piedra y los 7 minerales' },
  { id: 'hacha_hierro', name: 'Hacha de Hierro', icon: '🪓', hint: 'Corta madera y árboles rápido' },
  { id: 'palo', name: 'Palo de Madera', icon: '🥢', hint: 'Material básico para herramientas y armas' },
  {
    id: 'detonador_nuclear',
    name: 'Detonador Nuclear',
    icon: '📟',
    hint: 'Caja metálica con antena roja y botón rojo: detona remotamente bombas nucleares',
  },
];

export const DYE_ITEMS: Array<{ id: DyeId; name: string; color: string; flowerBlock?: BlockId }> = [
  { id: 'tinte_rojo', name: 'Tinte Rojo', color: '#dc2626', flowerBlock: BlockId.FlowerRed },
  { id: 'tinte_amarillo', name: 'Tinte Amarillo', color: '#eab308', flowerBlock: BlockId.FlowerYellow },
  { id: 'tinte_azul', name: 'Tinte Azul', color: '#2563eb', flowerBlock: BlockId.FlowerBlue },
  { id: 'tinte_morado', name: 'Tinte Morado', color: '#7e22ce', flowerBlock: BlockId.FlowerPurple },
  { id: 'tinte_naranja', name: 'Tinte Naranja', color: '#ea580c', flowerBlock: BlockId.FlowerOrange },
  { id: 'tinte_rosa', name: 'Tinte Rosa', color: '#ec4899', flowerBlock: BlockId.FlowerPink },
  { id: 'tinte_blanco', name: 'Tinte Blanco', color: '#f8fafc', flowerBlock: BlockId.FlowerWhite },
  { id: 'tinte_cian', name: 'Tinte Cian', color: '#0891b2', flowerBlock: BlockId.FlowerCyan },
  { id: 'tinte_magenta', name: 'Tinte Magenta', color: '#c026d3', flowerBlock: BlockId.FlowerMagenta },
  { id: 'tinte_negro', name: 'Tinte Negro', color: '#18181b', flowerBlock: BlockId.FlowerBlack },
  { id: 'tinte_verde', name: 'Tinte Verde', color: '#15803d' },
];

export function getToolMeta(id: ToolId): { name: string; icon: string; hint: string } {
  const t = TOOLS_CATALOG.find((x) => x.id === id);
  if (t) return t;
  const b = BUCKET_ITEMS.find((x) => x.id === id);
  if (b) return b;
  const s = SHOTGUN_CATALOG[id as ShotgunId];
  if (s) return s;
  const c = CROP_SEEDS.find((x) => x.id === id);
  if (c) return c;
  const f = FOOD_ITEMS.find((x) => x.id === id);
  if (f) return { name: f.name, icon: f.icon, hint: `+${f.hunger} Hambre, +${f.hp} Vida` };
  const d = DYE_ITEMS.find((x) => x.id === id);
  if (d) return { name: d.name, icon: d.id, hint: 'Tinte natural para camas y hormigón de colores' };
  return { name: id, icon: id, hint: '' };
}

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
  radiacion: { name: 'Radiación', icon: '☢️', color: '#84cc16', borderGlow: 'rgba(163, 230, 53, 0.48)' },
  veneno: { name: 'Veneno', icon: '☠️', color: '#22c55e', borderGlow: 'rgba(34, 197, 94, 0.45)' },
  hambre: { name: 'Hambre', icon: '🍗', color: '#d97706', borderGlow: 'rgba(217, 119, 6, 0.35)' },
  hielo: { name: 'Congelación', icon: '❄️', color: '#38bdf8', borderGlow: 'rgba(56, 189, 248, 0.48)' },
  quemaduras: { name: 'Quemaduras', icon: '🔥', color: '#f97316', borderGlow: 'rgba(249, 115, 22, 0.5)' },
};

export const CREATIVE_DEFAULT_HOTBAR: Array<HotbarItem | null> = [
  { kind: 'tool', id: 'escopeta_tactica', name: 'Escopeta Táctica', icon: '🎯' },
  { kind: 'nuke', id: 'bomba_nuclear', name: 'Bomba Nuclear', icon: '☢️' },
  { kind: 'tool', id: 'detonador_nuclear', name: 'Detonador Nuclear', icon: '📟' },
  { kind: 'structure', id: 'refugio_subterraneo', name: 'Refugio Fallout', icon: '🛡️' },
  { kind: 'structure', id: 'silo_nuclear', name: 'Silo Nuclear', icon: '🚀' },
  { kind: 'vehicle', id: 'avion_nuclear', name: 'Avión Nuclear', icon: '✈️' },
  { kind: 'tool', id: 'cubo_radiactivo', name: 'Cubo Radiactivo', icon: '☢️' },
  { kind: 'tool', id: 'beber_jugo', name: 'Jugo de Manzana', icon: '🧃' },
  { kind: 'npc', id: 'militar_moderno', name: 'Militar', icon: '🪖' },
];

export const SURVIVAL_EMPTY_HOTBAR: Array<HotbarItem | null> = [
  null, null, null, null, null, null, null, null, null,
];
