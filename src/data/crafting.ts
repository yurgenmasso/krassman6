import { BlockId, DyeId, FurnitureId, HotbarItem } from '../types';
import { BLOCK_CATALOG, DYE_ITEMS } from './catalog';

export interface CraftingRecipe {
  id: string;
  tier: 'basico' | 'avanzado';
  name: string;
  icon: string;
  description: string;
  ingredients: Array<{ key: string; label: string; count: number }>;
  result: HotbarItem;
  resultCount: number;
}

const BED_BY_DYE: Array<{ dye: DyeId; dyeLabel: string; bedId: FurnitureId; bedName: string }> = [
  { dye: 'tinte_rojo', dyeLabel: 'Tinte Rojo', bedId: 'cama_roja', bedName: 'Cama Roja' },
  { dye: 'tinte_amarillo', dyeLabel: 'Tinte Amarillo', bedId: 'cama_amarilla', bedName: 'Cama Amarilla' },
  { dye: 'tinte_azul', dyeLabel: 'Tinte Azul', bedId: 'cama_azul', bedName: 'Cama Azul' },
  { dye: 'tinte_morado', dyeLabel: 'Tinte Morado', bedId: 'cama_morada', bedName: 'Cama Morada' },
  { dye: 'tinte_naranja', dyeLabel: 'Tinte Naranja', bedId: 'cama_naranja', bedName: 'Cama Naranja' },
  { dye: 'tinte_rosa', dyeLabel: 'Tinte Rosa', bedId: 'cama_rosa', bedName: 'Cama Rosa' },
  { dye: 'tinte_blanco', dyeLabel: 'Tinte Blanco', bedId: 'cama_blanca', bedName: 'Cama Blanca' },
  { dye: 'tinte_cian', dyeLabel: 'Tinte Cian', bedId: 'cama_cian', bedName: 'Cama Cian' },
  { dye: 'tinte_magenta', dyeLabel: 'Tinte Magenta', bedId: 'cama_magenta', bedName: 'Cama Magenta' },
  { dye: 'tinte_negro', dyeLabel: 'Tinte Negro', bedId: 'cama_negra', bedName: 'Cama Negra' },
  { dye: 'tinte_verde', dyeLabel: 'Tinte Verde', bedId: 'cama_verde', bedName: 'Cama Verde' },
];

const CONCRETE_BY_DYE: Array<{ blockId: BlockId; name: string; dye: DyeId; dyeLabel: string }> = [
  { blockId: BlockId.ConcreteRed, name: 'Hormigón Rojo', dye: 'tinte_rojo', dyeLabel: 'Tinte Rojo' },
  { blockId: BlockId.ConcreteYellow, name: 'Hormigón Amarillo', dye: 'tinte_amarillo', dyeLabel: 'Tinte Amarillo' },
  { blockId: BlockId.ConcreteBlue, name: 'Hormigón Azul', dye: 'tinte_azul', dyeLabel: 'Tinte Azul' },
  { blockId: BlockId.ConcretePurple, name: 'Hormigón Morado', dye: 'tinte_morado', dyeLabel: 'Tinte Morado' },
  { blockId: BlockId.ConcreteOrange, name: 'Hormigón Naranja', dye: 'tinte_naranja', dyeLabel: 'Tinte Naranja' },
  { blockId: BlockId.ConcretePink, name: 'Hormigón Rosa', dye: 'tinte_rosa', dyeLabel: 'Tinte Rosa' },
  { blockId: BlockId.ConcreteWhite, name: 'Hormigón Blanco', dye: 'tinte_blanco', dyeLabel: 'Tinte Blanco' },
  { blockId: BlockId.ConcreteCyan, name: 'Hormigón Cian', dye: 'tinte_cian', dyeLabel: 'Tinte Cian' },
  { blockId: BlockId.ConcreteMagenta, name: 'Hormigón Magenta', dye: 'tinte_magenta', dyeLabel: 'Tinte Magenta' },
  { blockId: BlockId.ConcreteBlack, name: 'Hormigón Negro', dye: 'tinte_negro', dyeLabel: 'Tinte Negro' },
  { blockId: BlockId.ConcreteGreen, name: 'Hormigón Verde', dye: 'tinte_verde', dyeLabel: 'Tinte Verde' },
  { blockId: BlockId.ConcreteLime, name: 'Hormigón Verde Lima', dye: 'tinte_verde', dyeLabel: 'Tinte Verde' },
  { blockId: BlockId.ConcreteLightBlue, name: 'Hormigón Azul Claro', dye: 'tinte_cian', dyeLabel: 'Tinte Cian' },
  { blockId: BlockId.ConcreteGray, name: 'Hormigón Gris', dye: 'tinte_negro', dyeLabel: 'Tinte Negro' },
  { blockId: BlockId.ConcreteLightGray, name: 'Hormigón Gris Claro', dye: 'tinte_blanco', dyeLabel: 'Tinte Blanco' },
  { blockId: BlockId.ConcreteBrown, name: 'Hormigón Marrón', dye: 'tinte_naranja', dyeLabel: 'Tinte Naranja' },
];

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  // === CRAFTEO BÁSICO ===
  {
    id: 'rec_tablones',
    tier: 'basico',
    name: 'Tablones (x4)',
    icon: 'planks',
    description: 'Convierte troncos de madera en tablones de construcción',
    ingredients: [{ key: `block:${BlockId.Wood}`, label: 'Madera', count: 1 }],
    result: { kind: 'block', id: String(BlockId.Planks), name: 'Tablones', icon: 'planks', blockId: BlockId.Planks },
    resultCount: 4,
  },
  {
    id: 'rec_palos',
    tier: 'basico',
    name: 'Palos de Madera (x4)',
    icon: 'palo',
    description: 'Palos resistentes para herramientas y antorchas',
    ingredients: [{ key: `block:${BlockId.Planks}`, label: 'Tablones', count: 2 }],
    result: { kind: 'tool', id: 'palo', name: 'Palo de Madera', icon: 'palo' },
    resultCount: 4,
  },
  {
    id: 'rec_pico',
    tier: 'basico',
    name: 'Pico de Hierro',
    icon: 'pico_hierro',
    description: 'Permite extraer piedra y minerales subterráneos rápido',
    ingredients: [
      { key: `block:${BlockId.Stone}`, label: 'Piedra', count: 3 },
      { key: 'tool:palo', label: 'Palos', count: 2 },
    ],
    result: { kind: 'tool', id: 'pico_hierro', name: 'Pico de Hierro', icon: 'pico_hierro' },
    resultCount: 1,
  },
  {
    id: 'rec_hacha',
    tier: 'basico',
    name: 'Hacha de Hierro',
    icon: 'hacha_hierro',
    description: 'Corta árboles y madera rápidamente',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 3 },
      { key: 'tool:palo', label: 'Palos', count: 2 },
    ],
    result: { kind: 'tool', id: 'hacha_hierro', name: 'Hacha de Hierro', icon: 'hacha_hierro' },
    resultCount: 1,
  },
  {
    id: 'rec_antorcha',
    tier: 'basico',
    name: 'Lámparas / Antorchas (x4)',
    icon: 'torch',
    description: 'Ilumina cuevas, casas y refugios de noche',
    ingredients: [
      { key: `block:${BlockId.CoalOre}`, label: 'Carbón', count: 1 },
      { key: 'tool:palo', label: 'Palo', count: 1 },
    ],
    result: { kind: 'block', id: String(BlockId.TorchBlock), name: 'Lámpara / Luz', icon: 'torch', blockId: BlockId.TorchBlock },
    resultCount: 4,
  },
  {
    id: 'rec_cubo',
    tier: 'basico',
    name: 'Cubo Vacío',
    icon: 'cubo_vacio',
    description: 'Recoge cualquiera de los 8 líquidos u ordeña vacas',
    ingredients: [{ key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 3 }],
    result: { kind: 'tool', id: 'cubo_vacio', name: 'Cubo Vacío', icon: 'cubo_vacio' },
    resultCount: 1,
  },
  {
    id: 'rec_jugo',
    tier: 'basico',
    name: 'Jugo de Manzana',
    icon: 'beber_jugo',
    description: 'Exprime manzanas frescas para recuperar Hambre y Vida',
    ingredients: [{ key: 'tool:manzana', label: 'Manzana Roja', count: 2 }],
    result: { kind: 'tool', id: 'beber_jugo', name: 'Jugo de Manzana', icon: 'beber_jugo' },
    resultCount: 1,
  },
  {
    id: 'rec_pan',
    tier: 'basico',
    name: 'Pan de Trigo (x2)',
    icon: 'pan',
    description: 'Hornea trigo cosechado para recuperar energía',
    ingredients: [{ key: 'tool:trigo_item', label: 'Trigo', count: 3 }],
    result: { kind: 'tool', id: 'pan', name: 'Pan de Trigo', icon: 'pan' },
    resultCount: 2,
  },
  {
    id: 'rec_mesa_crafteo',
    tier: 'basico',
    name: 'Mesa de Crafteo',
    icon: 'crafting_table',
    description: 'Bloque de madera con herramientas para fabricar objetos y armas',
    ingredients: [{ key: `block:${BlockId.Planks}`, label: 'Tablones', count: 4 }],
    result: { kind: 'block', id: String(BlockId.CraftingTable), name: 'Mesa de Crafteo', icon: 'crafting_table', blockId: BlockId.CraftingTable },
    resultCount: 1,
  },
  {
    id: 'rec_mesa_ing',
    tier: 'basico',
    name: 'Mesa de Ingeniería / Armería',
    icon: 'mesa_ingenieria',
    description: 'Estación para fabricar refugios, armas y vehículos',
    ingredients: [
      { key: `block:${BlockId.Planks}`, label: 'Tablones', count: 4 },
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 2 },
    ],
    result: { kind: 'furniture', id: 'mesa_ingenieria', name: 'Mesa Ingeniería', icon: 'mesa_ingenieria' },
    resultCount: 1,
  },

  // === TINTES DESDE FLORES (11 TINTES) ===
  ...DYE_ITEMS.map((d): CraftingRecipe => ({
    id: `rec_dye_${d.id}`,
    tier: 'basico',
    name: `${d.name} (x2)`,
    icon: d.id,
    description: d.flowerBlock
      ? `Extrae ${d.name.toLowerCase()} de ${BLOCK_CATALOG[d.flowerBlock].name}`
      : 'Extrae tinte verde natural de hojas',
    ingredients: d.flowerBlock
      ? [{ key: `block:${d.flowerBlock}`, label: BLOCK_CATALOG[d.flowerBlock].name, count: 1 }]
      : [{ key: `block:${BlockId.Leaves}`, label: 'Hojas Roble', count: 2 }],
    result: { kind: 'tool', id: d.id, name: d.name, icon: d.id },
    resultCount: 2,
  })),

  // === CAMAS DE COLORES (EXACTO: 3 Lana + 3 Tablones + 1 Tinte) ===
  ...BED_BY_DYE.map((b): CraftingRecipe => ({
    id: `rec_${b.bedId}`,
    tier: 'basico',
    name: b.bedName,
    icon: b.bedId,
    description: `Cama de color exacto (${b.bedName.toLowerCase()}) para dormir de noche`,
    ingredients: [
      { key: `block:${BlockId.Wool}`, label: 'Lana', count: 3 },
      { key: `block:${BlockId.Planks}`, label: 'Tablones', count: 3 },
      { key: `tool:${b.dye}`, label: b.dyeLabel, count: 1 },
    ],
    result: { kind: 'furniture', id: b.bedId, name: b.bedName, icon: b.bedId },
    resultCount: 1,
  })),

  // === HORMIGÓN DE COLORES (EXACTO: 4 Piedra + 4 Arena + 1 Tinte -> x8) ===
  ...CONCRETE_BY_DYE.map((c): CraftingRecipe => ({
    id: `rec_concrete_${c.blockId}`,
    tier: 'basico',
    name: `${c.name} (x8)`,
    icon: String(c.blockId),
    description: `Bloque de ${c.name.toLowerCase()} de alta resistencia para construcción`,
    ingredients: [
      { key: `block:${BlockId.Stone}`, label: 'Piedra', count: 4 },
      { key: `block:${BlockId.Sand}`, label: 'Arena', count: 4 },
      { key: `tool:${c.dye}`, label: c.dyeLabel, count: 1 },
    ],
    result: { kind: 'block', id: String(c.blockId), name: c.name, icon: String(c.blockId), blockId: c.blockId },
    resultCount: 8,
  })),

  // === PIEZAS PARA VEHÍCULOS ARMABLES CON BLOQUES ===
  {
    id: 'rec_veh_wheel',
    tier: 'basico',
    name: 'Rueda de Vehículo (x2)',
    icon: String(BlockId.VehicleWheel),
    description: 'Rueda negra con rin metálico para armar carros y camiones con bloques',
    ingredients: [
      { key: `block:${BlockId.CoalOre}`, label: 'Carbón', count: 2 },
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 2 },
    ],
    result: { kind: 'block', id: String(BlockId.VehicleWheel), name: 'Rueda de Vehículo', icon: String(BlockId.VehicleWheel), blockId: BlockId.VehicleWheel },
    resultCount: 2,
  },
  {
    id: 'rec_veh_wheel_large',
    tier: 'basico',
    name: 'Rueda Grande (x2)',
    icon: String(BlockId.VehicleWheelLarge),
    description: 'Rueda grande todoterreno para camiones y tanques armables',
    ingredients: [
      { key: `block:${BlockId.CoalOre}`, label: 'Carbón', count: 4 },
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 3 },
    ],
    result: { kind: 'block', id: String(BlockId.VehicleWheelLarge), name: 'Rueda Grande', icon: String(BlockId.VehicleWheelLarge), blockId: BlockId.VehicleWheelLarge },
    resultCount: 2,
  },
  {
    id: 'rec_veh_seat',
    tier: 'basico',
    name: 'Asiento de Conductor',
    icon: String(BlockId.VehicleSeat),
    description: 'Colócalo sobre tus bloques y ruedas e interactúa para activar y conducir tu vehículo',
    ingredients: [
      { key: `block:${BlockId.Wool}`, label: 'Lana', count: 2 },
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 2 },
    ],
    result: { kind: 'block', id: String(BlockId.VehicleSeat), name: 'Asiento de Conductor', icon: String(BlockId.VehicleSeat), blockId: BlockId.VehicleSeat },
    resultCount: 1,
  },
  {
    id: 'rec_veh_engine',
    tier: 'basico',
    name: 'Motor de Vehículo',
    icon: String(BlockId.VehicleEngine),
    description: 'Aumenta la potencia y velocidad de los vehículos construidos con bloques',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 4 },
      { key: `block:${BlockId.GoldOre}`, label: 'Oro', count: 1 },
    ],
    result: { kind: 'block', id: String(BlockId.VehicleEngine), name: 'Motor de Vehículo', icon: String(BlockId.VehicleEngine), blockId: BlockId.VehicleEngine },
    resultCount: 1,
  },

  // === CRAFTEO AVANZADO (Ingeniería / Armería) ===
  {
    id: 'rec_vault_wall',
    tier: 'avanzado',
    name: 'Muro de Refugio (x8)',
    icon: String(BlockId.VaultWall),
    description: 'Aleación de Hierro y Plomo: bloquea radiación y onda expansiva',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 2 },
      { key: `block:${BlockId.LeadOre}`, label: 'Plomo', count: 2 },
    ],
    result: { kind: 'block', id: String(BlockId.VaultWall), name: 'Muro Refugio', icon: String(BlockId.VaultWall), blockId: BlockId.VaultWall },
    resultCount: 8,
  },
  {
    id: 'rec_vault_door',
    tier: 'avanzado',
    name: 'Puerta de Refugio Blindada',
    icon: 'puerta_refugio',
    description: 'Compuerta circular de hierro y plomo con apertura retráctil y giro lateral',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 4 },
      { key: `block:${BlockId.LeadOre}`, label: 'Plomo', count: 4 },
    ],
    result: { kind: 'structure', id: 'puerta_refugio', name: 'Puerta de Refugio', icon: 'puerta_refugio' },
    resultCount: 1,
  },
  {
    id: 'rec_detonador',
    tier: 'avanzado',
    name: 'Detonador Nuclear Remoto',
    icon: 'detonador_nuclear',
    description: 'Control remoto con antena roja e indicador LED para activar bombas nucleares',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 2 },
      { key: `block:${BlockId.GoldOre}`, label: 'Oro', count: 1 },
    ],
    result: { kind: 'tool', id: 'detonador_nuclear', name: 'Detonador Nuclear', icon: 'detonador_nuclear' },
    resultCount: 1,
  },
  {
    id: 'rec_nuke',
    tier: 'avanzado',
    name: 'Bomba Nuclear',
    icon: 'bomba_nuclear',
    description: 'Ojiva nuclear remota con radio 180m radiación y 200m onda expansiva',
    ingredients: [
      { key: `block:${BlockId.UraniumOre}`, label: 'Uranio', count: 3 },
      { key: `block:${BlockId.SaltpeterOre}`, label: 'Salitre', count: 2 },
      { key: `block:${BlockId.LeadOre}`, label: 'Plomo', count: 2 },
    ],
    result: { kind: 'nuke', id: 'bomba_nuclear', name: 'Bomba Nuclear', icon: 'bomba_nuclear' },
    resultCount: 1,
  },
  {
    id: 'rec_shotgun_pump',
    tier: 'avanzado',
    name: 'Escopeta de Corredera',
    icon: 'escopeta_corredera',
    description: 'Escopeta clásica de bombeo de alta fiabilidad',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 3 },
      { key: `block:${BlockId.Planks}`, label: 'Tablones', count: 2 },
    ],
    result: { kind: 'tool', id: 'escopeta_corredera', name: 'Escopeta Corredera', icon: 'escopeta_corredera' },
    resultCount: 1,
  },
  {
    id: 'rec_shotgun_double',
    tier: 'avanzado',
    name: 'Escopeta Doble Cañón',
    icon: 'escopeta_doble',
    description: 'Doble cañón paralelo devastador a corta distancia',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 4 },
      { key: `block:${BlockId.SaltpeterOre}`, label: 'Salitre', count: 1 },
    ],
    result: { kind: 'tool', id: 'escopeta_doble', name: 'Escopeta Doble', icon: 'escopeta_doble' },
    resultCount: 1,
  },
  {
    id: 'rec_shotgun_tac',
    tier: 'avanzado',
    name: 'Escopeta Táctica Militar',
    icon: 'escopeta_tactica',
    description: 'Escopeta semiautomática de dotación militar',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 4 },
      { key: `block:${BlockId.GoldOre}`, label: 'Oro', count: 1 },
    ],
    result: { kind: 'tool', id: 'escopeta_tactica', name: 'Escopeta Táctica', icon: 'escopeta_tactica' },
    resultCount: 1,
  },
  {
    id: 'rec_shotgun_heavy',
    tier: 'avanzado',
    name: 'Escopeta Pesada de Tambor',
    icon: 'escopeta_pesada',
    description: 'Máxima potencia de fuego contra Artilleros y Saqueadores',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 5 },
      { key: `block:${BlockId.DiamondOre}`, label: 'Diamante', count: 1 },
    ],
    result: { kind: 'tool', id: 'escopeta_pesada', name: 'Escopeta Pesada', icon: 'escopeta_pesada' },
    resultCount: 1,
  },
  {
    id: 'rec_car',
    tier: 'avanzado',
    name: 'Carro',
    icon: 'carro_urbano',
    description: 'Automóvil ágil con asientos para pasajeros y Turbo',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 6 },
      { key: `block:${BlockId.Glass}`, label: 'Vidrio', count: 2 },
    ],
    result: { kind: 'vehicle', id: 'carro_urbano', name: 'Carro', icon: 'carro_urbano' },
    resultCount: 1,
  },
  {
    id: 'rec_bus',
    tier: 'avanzado',
    name: 'Bus Urbano',
    icon: 'bus',
    description: 'Autobús grande con múltiples asientos para transportar personas',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 8 },
      { key: `block:${BlockId.Glass}`, label: 'Vidrio', count: 4 },
    ],
    result: { kind: 'vehicle', id: 'bus', name: 'Bus', icon: 'bus' },
    resultCount: 1,
  },
  {
    id: 'rec_camion_carga',
    tier: 'avanzado',
    name: 'Camión de Carga (50 Stacks)',
    icon: 'camion_carga',
    description: 'Camión grande con baúl interactivo de 50 ranuras de 64 ítems',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 10 },
      { key: `block:${BlockId.Planks}`, label: 'Tablones', count: 4 },
    ],
    result: { kind: 'vehicle', id: 'camion_carga', name: 'Camión de Carga', icon: 'camion_carga' },
    resultCount: 1,
  },
  {
    id: 'rec_plane_nuke',
    tier: 'avanzado',
    name: 'Avión Nuclear',
    icon: 'avion_nuclear',
    description: 'Aeronave táctica con 1 bomba nuclear recargable al aterrizar',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 8 },
      { key: `block:${BlockId.UraniumOre}`, label: 'Uranio', count: 2 },
    ],
    result: { kind: 'vehicle', id: 'avion_nuclear', name: 'Avión Nuclear', icon: 'avion_nuclear' },
    resultCount: 1,
  },
  {
    id: 'rec_plane_pass',
    tier: 'avanzado',
    name: 'Avión de Pasajeros',
    icon: 'avion_pasajeros',
    description: 'Aeronave comercial grande con asientos para pasajeros',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 10 },
      { key: `block:${BlockId.Glass}`, label: 'Vidrio', count: 4 },
    ],
    result: { kind: 'vehicle', id: 'avion_pasajeros', name: 'Avión de Pasajeros', icon: 'avion_pasajeros' },
    resultCount: 1,
  },
];
