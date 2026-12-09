import { BlockId, HotbarItem } from '../types';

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

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  // === CRAFTEO BÁSICO ===
  {
    id: 'rec_tablones',
    tier: 'basico',
    name: 'Tablones (x4)',
    icon: '🪵',
    description: 'Convierte troncos de madera en tablones de construcción',
    ingredients: [{ key: `block:${BlockId.Wood}`, label: 'Madera', count: 1 }],
    result: { kind: 'block', id: String(BlockId.Planks), name: 'Tablones', icon: '🪵', blockId: BlockId.Planks },
    resultCount: 4,
  },
  {
    id: 'rec_palos',
    tier: 'basico',
    name: 'Palos de Madera (x4)',
    icon: '🥢',
    description: 'Palos resistentes para herramientas y antorchas',
    ingredients: [{ key: `block:${BlockId.Planks}`, label: 'Tablones', count: 2 }],
    result: { kind: 'tool', id: 'palo', name: 'Palo de Madera', icon: '🥢' },
    resultCount: 4,
  },
  {
    id: 'rec_pico',
    tier: 'basico',
    name: 'Pico de Hierro',
    icon: '⛏️',
    description: 'Permite extraer piedra y minerales subterráneos rápido',
    ingredients: [
      { key: `block:${BlockId.Stone}`, label: 'Piedra', count: 3 },
      { key: 'tool:palo', label: 'Palos', count: 2 },
    ],
    result: { kind: 'tool', id: 'pico_hierro', name: 'Pico de Hierro', icon: '⛏️' },
    resultCount: 1,
  },
  {
    id: 'rec_antorcha',
    tier: 'basico',
    name: 'Lámparas / Antorchas (x4)',
    icon: '🏮',
    description: 'Ilumina cuevas, casas y refugios de noche',
    ingredients: [
      { key: `block:${BlockId.CoalOre}`, label: 'Carbón', count: 1 },
      { key: 'tool:palo', label: 'Palo', count: 1 },
    ],
    result: { kind: 'block', id: String(BlockId.TorchBlock), name: 'Lámpara / Luz', icon: '🏮', blockId: BlockId.TorchBlock },
    resultCount: 4,
  },
  {
    id: 'rec_cubo',
    tier: 'basico',
    name: 'Cubo Vacío',
    icon: '🪣',
    description: 'Recoge cualquiera de los 8 líquidos u ordeña vacas',
    ingredients: [{ key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 3 }],
    result: { kind: 'tool', id: 'cubo_vacio', name: 'Cubo Vacío', icon: '🪣' },
    resultCount: 1,
  },
  {
    id: 'rec_cama',
    tier: 'basico',
    name: 'Cama',
    icon: '🛏️',
    description: 'Permite dormir durante los 3 minutos de noche',
    ingredients: [{ key: `block:${BlockId.Planks}`, label: 'Tablones', count: 3 }],
    result: { kind: 'furniture', id: 'cama', name: 'Cama', icon: '🛏️' },
    resultCount: 1,
  },
  {
    id: 'rec_jugo',
    tier: 'basico',
    name: 'Jugo de Manzana',
    icon: '🧃',
    description: 'Exprime manzanas frescas para recuperar Hambre y Vida',
    ingredients: [{ key: 'tool:manzana', label: 'Manzana Roja', count: 2 }],
    result: { kind: 'tool', id: 'beber_jugo', name: 'Jugo de Manzana', icon: '🧃' },
    resultCount: 1,
  },
  {
    id: 'rec_pan',
    tier: 'basico',
    name: 'Pan de Trigo (x2)',
    icon: '🍞',
    description: 'Hornea trigo cosechado para recuperar energía',
    ingredients: [{ key: 'tool:trigo_item', label: 'Trigo', count: 3 }],
    result: { kind: 'tool', id: 'pan', name: 'Pan de Trigo', icon: '🍞' },
    resultCount: 2,
  },
  {
    id: 'rec_mesa_ing',
    tier: 'basico',
    name: 'Mesa de Ingeniería / Armería',
    icon: '🛠️',
    description: 'Estación para fabricar refugios, armas y vehículos',
    ingredients: [
      { key: `block:${BlockId.Planks}`, label: 'Tablones', count: 4 },
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 2 },
    ],
    result: { kind: 'furniture', id: 'mesa_ingenieria', name: 'Mesa Ingeniería', icon: '🛠️' },
    resultCount: 1,
  },
  // === HORMIGÓN DE COLORES (16) ===
  ...(
    [
      [BlockId.ConcreteYellow, 'Hormigón Amarillo', '🟨'],
      [BlockId.ConcretePurple, 'Hormigón Morado', '🟪'],
      [BlockId.ConcreteRed, 'Hormigón Rojo', '🟥'],
      [BlockId.ConcreteOrange, 'Hormigón Naranja', '🟧'],
      [BlockId.ConcreteWhite, 'Hormigón Blanco', '⬜'],
      [BlockId.ConcreteBlack, 'Hormigón Negro', '⬛'],
      [BlockId.ConcreteGray, 'Hormigón Gris', '🪨'],
      [BlockId.ConcreteLightGray, 'Hormigón Gris Claro', '🌫️'],
      [BlockId.ConcreteBlue, 'Hormigón Azul', '🟦'],
      [BlockId.ConcreteLightBlue, 'Hormigón Azul Claro', '🩵'],
      [BlockId.ConcreteCyan, 'Hormigón Cian', '🧊'],
      [BlockId.ConcreteGreen, 'Hormigón Verde', '🟩'],
      [BlockId.ConcreteLime, 'Hormigón Verde Lima', '🟢'],
      [BlockId.ConcretePink, 'Hormigón Rosa', '🩷'],
      [BlockId.ConcreteMagenta, 'Hormigón Magenta', '🟣'],
      [BlockId.ConcreteBrown, 'Hormigón Marrón', '🟫'],
    ] as Array<[BlockId, string, string]>
  ).map(([bId, name, icon]): CraftingRecipe => ({
    id: `rec_concrete_${bId}`,
    tier: 'basico',
    name: `${name} (x8)`,
    icon,
    description: `Bloque de ${name.toLowerCase()} de alta resistencia para construcción`,
    ingredients: [
      { key: `block:${BlockId.Sand}`, label: 'Arena', count: 1 },
      { key: `block:${BlockId.Stone}`, label: 'Piedra', count: 1 },
    ],
    result: { kind: 'block', id: String(bId), name, icon, blockId: bId },
    resultCount: 8,
  })),

  // === CRAFTEO AVANZADO (Ingeniería / Armería) ===
  {
    id: 'rec_vault_wall',
    tier: 'avanzado',
    name: 'Muro de Refugio (x8)',
    icon: '🛡️',
    description: 'Aleación de Hierro y Plomo: bloquea radiación y onda expansiva',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 2 },
      { key: `block:${BlockId.LeadOre}`, label: 'Plomo', count: 2 },
    ],
    result: { kind: 'block', id: String(BlockId.VaultWall), name: 'Muro Refugio', icon: '🛡️', blockId: BlockId.VaultWall },
    resultCount: 8,
  },
  {
    id: 'rec_vault_door',
    tier: 'avanzado',
    name: 'Puerta de Refugio Blindada',
    icon: '⚙️',
    description: 'Compuerta circular de hierro y plomo con apertura retráctil y giro lateral',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 4 },
      { key: `block:${BlockId.LeadOre}`, label: 'Plomo', count: 4 },
    ],
    result: { kind: 'structure', id: 'puerta_refugio', name: 'Puerta de Refugio', icon: '⚙️' },
    resultCount: 1,
  },
  {
    id: 'rec_detonador',
    tier: 'avanzado',
    name: 'Detonador Nuclear Remoto',
    icon: '📟',
    description: 'Control remoto con antena roja e indicador LED para activar bombas nucleares',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 2 },
      { key: `block:${BlockId.GoldOre}`, label: 'Oro', count: 1 },
    ],
    result: { kind: 'tool', id: 'detonador_nuclear', name: 'Detonador Nuclear', icon: '📟' },
    resultCount: 1,
  },
  {
    id: 'rec_nuke',
    tier: 'avanzado',
    name: 'Bomba Nuclear',
    icon: '☢️',
    description: 'Ojiva nuclear remota con física de 3 anillos (cráter, radiación y onda)',
    ingredients: [
      { key: `block:${BlockId.UraniumOre}`, label: 'Uranio', count: 3 },
      { key: `block:${BlockId.SaltpeterOre}`, label: 'Salitre', count: 2 },
      { key: `block:${BlockId.LeadOre}`, label: 'Plomo', count: 2 },
    ],
    result: { kind: 'nuke', id: 'bomba_nuclear', name: 'Bomba Nuclear', icon: '☢️' },
    resultCount: 1,
  },
  {
    id: 'rec_shotgun_pump',
    tier: 'avanzado',
    name: 'Escopeta de Corredera',
    icon: '🔫',
    description: 'Escopeta clásica de bombeo de alta fiabilidad',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 3 },
      { key: `block:${BlockId.Planks}`, label: 'Tablones', count: 2 },
    ],
    result: { kind: 'tool', id: 'escopeta_corredera', name: 'Escopeta Corredera', icon: '🔫' },
    resultCount: 1,
  },
  {
    id: 'rec_shotgun_double',
    tier: 'avanzado',
    name: 'Escopeta Doble Cañón',
    icon: '💥',
    description: 'Doble cañón paralelo devastador a corta distancia',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 4 },
      { key: `block:${BlockId.SaltpeterOre}`, label: 'Salitre', count: 1 },
    ],
    result: { kind: 'tool', id: 'escopeta_doble', name: 'Escopeta Doble', icon: '💥' },
    resultCount: 1,
  },
  {
    id: 'rec_shotgun_tac',
    tier: 'avanzado',
    name: 'Escopeta Táctica Militar',
    icon: '🎯',
    description: 'Escopeta semiautomática de dotación militar',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 4 },
      { key: `block:${BlockId.GoldOre}`, label: 'Oro', count: 1 },
    ],
    result: { kind: 'tool', id: 'escopeta_tactica', name: 'Escopeta Táctica', icon: '🎯' },
    resultCount: 1,
  },
  {
    id: 'rec_shotgun_heavy',
    tier: 'avanzado',
    name: 'Escopeta Pesada de Tambor',
    icon: '🔥',
    description: 'Máxima potencia de fuego contra Artilleros y Saqueadores',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 5 },
      { key: `block:${BlockId.DiamondOre}`, label: 'Diamante', count: 1 },
    ],
    result: { kind: 'tool', id: 'escopeta_pesada', name: 'Escopeta Pesada', icon: '🔥' },
    resultCount: 1,
  },
  {
    id: 'rec_car',
    tier: 'avanzado',
    name: 'Carro Deportivo',
    icon: '🏎️',
    description: 'Vehículo terrestre ágil con cabina aerodinámica y Turbo',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 6 },
      { key: `block:${BlockId.Glass}`, label: 'Vidrio', count: 2 },
    ],
    result: { kind: 'vehicle', id: 'carro_deportivo', name: 'Carro Deportivo', icon: '🏎️' },
    resultCount: 1,
  },
  {
    id: 'rec_plane_nuke',
    tier: 'avanzado',
    name: 'Avión Nuclear',
    icon: '✈️',
    description: 'Aeronave táctica con bahía para soltar bombas nucleares remotas',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 8 },
      { key: `block:${BlockId.UraniumOre}`, label: 'Uranio', count: 2 },
    ],
    result: { kind: 'vehicle', id: 'avion_nuclear', name: 'Avión Nuclear', icon: '✈️' },
    resultCount: 1,
  },
  {
    id: 'rec_cargo_ship',
    tier: 'avanzado',
    name: 'Barco de Carga',
    icon: '🚢',
    description: 'Buque mercante oceánico con cubierta de contenedores',
    ingredients: [
      { key: `block:${BlockId.IronOre}`, label: 'Hierro', count: 8 },
      { key: `block:${BlockId.Planks}`, label: 'Tablones', count: 4 },
    ],
    result: { kind: 'vehicle', id: 'barco_carga', name: 'Barco de Carga', icon: '🚢' },
    resultCount: 1,
  },
];
