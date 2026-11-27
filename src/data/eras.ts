import { BlockId, BlockMeta, EraConfig } from '../types';

export const BLOCK_CATALOG: Record<BlockId, BlockMeta> = {
  [BlockId.Air]: { id: BlockId.Air, name: 'Aire', iconColor: '#000000', era: 1, hardness: 0 },
  [BlockId.Grass]: { id: BlockId.Grass, name: 'Pasto', iconColor: '#4ade80', era: 1, hardness: 1 },
  [BlockId.Dirt]: { id: BlockId.Dirt, name: 'Tierra', iconColor: '#854d0e', era: 1, hardness: 1 },
  [BlockId.Stone]: { id: BlockId.Stone, name: 'Piedra', iconColor: '#94a3b8', era: 1, hardness: 2 },
  [BlockId.Wood]: { id: BlockId.Wood, name: 'Madera', iconColor: '#92400e', era: 1, hardness: 1 },
  [BlockId.Planks]: { id: BlockId.Planks, name: 'Tablones', iconColor: '#d97706', era: 1, hardness: 1 },
  [BlockId.Sand]: { id: BlockId.Sand, name: 'Arena', iconColor: '#fde047', era: 1, hardness: 1 },
  [BlockId.Water]: { id: BlockId.Water, name: 'Agua', iconColor: '#38bdf8', era: 1, transparent: true, liquid: true, hardness: 99 },
  [BlockId.Leaves]: { id: BlockId.Leaves, name: 'Hojas', iconColor: '#16a34a', era: 1, hardness: 1 },
  [BlockId.Bronze]: { id: BlockId.Bronze, name: 'Muralla Bronce', iconColor: '#cd7f32', era: 2, hardness: 3 },
  [BlockId.CastleStone]: { id: BlockId.CastleStone, name: 'Piedra Castillo', iconColor: '#64748b', era: 3, hardness: 4 },
  [BlockId.Brick]: { id: BlockId.Brick, name: 'Ladrillo', iconColor: '#b91c1c', era: 4, hardness: 4 },
  [BlockId.Steel]: { id: BlockId.Steel, name: 'Acero', iconColor: '#475569', era: 5, hardness: 5 },
  [BlockId.Asphalt]: { id: BlockId.Asphalt, name: 'Asfalto', iconColor: '#1e293b', era: 6, hardness: 4 },
  [BlockId.Glass]: { id: BlockId.Glass, name: 'Vidrio', iconColor: '#bae6fd', era: 6, transparent: true, hardness: 2 },
  [BlockId.Bunker]: { id: BlockId.Bunker, name: 'Hormigón Búnker', iconColor: '#52525b', era: 7, hardness: 8 },
  [BlockId.TNT]: { id: BlockId.TNT, name: 'TNT Pesada', iconColor: '#ef4444', era: 7, hardness: 1 },
  [BlockId.NukeBlock]: { id: BlockId.NukeBlock, name: 'Núcleo Nuclear', iconColor: '#facc15', era: 7, hardness: 2 },
  [BlockId.NeonTitanium]: { id: BlockId.NeonTitanium, name: 'Titanio Neón', iconColor: '#22d3ee', era: 9, hardness: 9 },
  [BlockId.BioGlow]: { id: BlockId.BioGlow, name: 'Bio-Bloque', iconColor: '#a3e635', era: 10, hardness: 10 },
  [BlockId.BlueCore]: { id: BlockId.BlueCore, name: 'Núcleo Azul', iconColor: '#2563eb', era: 1, hardness: 99 },
  [BlockId.RedCore]: { id: BlockId.RedCore, name: 'Núcleo Rojo', iconColor: '#dc2626', era: 1, hardness: 99 },
  [BlockId.GoldOre]: { id: BlockId.GoldOre, name: 'Mena de Metal', iconColor: '#f59e0b', era: 1, hardness: 3 },
};

export const ERAS: EraConfig[] = [
  {
    id: 1,
    name: 'Edad de Piedra',
    subtitle: 'Chozas, madera, piedra y lanzas',
    badgeColor: '#a16207',
    skyColor: 0x7dd3fc,
    fogColor: 0xbae6fd,
    cost: { wood: 0, stone: 0, metal: 0, energy: 0 },
    educationalCard: {
      title: '¡Bienvenido a la Edad de Piedra!',
      period: 'Hace miles de años',
      summary:
        'Los primeros humanos aprendieron a tallar piedras, cortar madera y construir refugios seguros para proteger a su tribu.',
      funFact:
        'Las lanzas con punta de piedra fueron las primeras herramientas usadas tanto para cazar como para defender las aldeas.',
      unlockedHighlights: [
        'Bloques de Madera, Tablones, Piedra y Tierra',
        'Edificios: Centro de Mando, Cuartel y Recolector',
        'Tropa aliada: Lancero Tribal',
      ],
    },
    unlocks: {
      blocks: [BlockId.Wood, BlockId.Planks, BlockId.Stone, BlockId.Dirt, BlockId.Grass, BlockId.Sand],
      furniture: [],
      buildings: ['centro_mando', 'cuartel', 'recolector'],
      vehicles: [],
      weapons: [],
    },
    troop: {
      id: 'lancero',
      name: 'Lancero Tribal',
      era: 1,
      hp: 45,
      damage: 8,
      speed: 3.4,
      range: 2.2,
      cost: { wood: 15, stone: 5 },
      color: 0x2563eb,
      accentColor: 0xd97706,
      scale: 1,
      ranged: false,
    },
  },
  {
    id: 2,
    name: 'Edad de Bronce',
    subtitle: 'Murallas, muebles, barcos de remo y espadas',
    badgeColor: '#b45309',
    skyColor: 0x60a5fa,
    fogColor: 0xbfdbfe,
    cost: { wood: 60, stone: 40, metal: 10, energy: 0 },
    educationalCard: {
      title: '¡Evolucionaste a la Edad de Bronce!',
      period: '3300 a.C. - 1200 a.C.',
      summary:
        'Al mezclar cobre y estaño nació el bronce, un metal resistente que permitió forjar espadas, levantar murallas y navegar ríos y mares.',
      funFact:
        'En esta época nacieron las primeras ciudades amuralladas y los barcos con velas y remos para explorar nuevas tierras.',
      unlockedHighlights: [
        'Muralla de Bronce y Torre Defensiva',
        'Muebles 3D: Cama, Mesa y Silla de madera',
        'Vehículo acuático: Barco de Remo/Vela',
        'Tropa aliada: Espadachín de Bronce',
      ],
    },
    unlocks: {
      blocks: [BlockId.Bronze],
      furniture: ['cama', 'mesa', 'silla'],
      buildings: ['torre_defensiva'],
      vehicles: ['barco_remo'],
      weapons: [],
    },
    troop: {
      id: 'espadachin',
      name: 'Espadachín de Bronce',
      era: 2,
      hp: 65,
      damage: 12,
      speed: 3.6,
      range: 2.3,
      cost: { wood: 15, stone: 10, metal: 10 },
      color: 0x1d4ed8,
      accentColor: 0xcd7f32,
      scale: 1.05,
      ranged: false,
    },
  },
  {
    id: 3,
    name: 'Edad Media',
    subtitle: 'Castillos, cofres, caballeros y catapultas',
    badgeColor: '#475569',
    skyColor: 0x64748b,
    fogColor: 0x94a3b8,
    cost: { wood: 90, stone: 90, metal: 35, energy: 0 },
    educationalCard: {
      title: '¡Bienvenido a la Edad Media!',
      period: 'Siglos V - XV',
      summary:
        'Los reinos construyeron enormes castillos de piedra, armaduras metálicas para caballeros y poderosas máquinas de asedio como catapultas.',
      funFact:
        'Los cofres medievales reforzados con hierro servían para guardar tesoros, mapas y provisiones dentro de las fortalezas.',
      unlockedHighlights: [
        'Bloque de Piedra de Castillo',
        'Muebles 3D: Cofre Medieval y Sofá Real',
        'Tropa aliada: Caballero con Catapulta',
      ],
    },
    unlocks: {
      blocks: [BlockId.CastleStone],
      furniture: ['cofre', 'sofa'],
      buildings: [],
      vehicles: [],
      weapons: [],
    },
    troop: {
      id: 'caballero',
      name: 'Caballero Medieval',
      era: 3,
      hp: 95,
      damage: 18,
      speed: 4.1,
      range: 2.6,
      cost: { wood: 20, stone: 20, metal: 20 },
      color: 0x1e40af,
      accentColor: 0xe2e8f0,
      scale: 1.12,
      ranged: false,
    },
  },
  {
    id: 4,
    name: 'Era de la Pólvora',
    subtitle: 'Ladrillo, galeones, mosquetes y cañones',
    badgeColor: '#991b1b',
    skyColor: 0x7c8db5,
    fogColor: 0xcbd5e1,
    cost: { wood: 120, stone: 120, metal: 70, energy: 10 },
    educationalCard: {
      title: '¡Llegaste a la Era de la Pólvora!',
      period: 'Siglos XVI - XVIII',
      summary:
        'La pólvora transformó la historia: surgieron los cañones, los mosquetes de largo alcance y gigantescos galeones que cruzaron océanos.',
      funFact:
        'Los ladrillos cocidos permitieron construir ciudades mucho más ordenadas, fuertes y resistentes al fuego.',
      unlockedHighlights: [
        'Bloque de Ladrillo clásico',
        'Vehículo acuático: Galeón de Guerra',
        'Tropa aliada: Mosquetero con Cañón',
      ],
    },
    unlocks: {
      blocks: [BlockId.Brick],
      furniture: [],
      buildings: [],
      vehicles: ['galeon'],
      weapons: [],
    },
    troop: {
      id: 'mosquetero',
      name: 'Mosquetero',
      era: 4,
      hp: 110,
      damage: 24,
      speed: 3.8,
      range: 9.5,
      cost: { wood: 20, metal: 30, energy: 5 },
      color: 0x2563eb,
      accentColor: 0xfacc15,
      scale: 1.1,
      ranged: true,
    },
  },
  {
    id: 5,
    name: 'Revolución Industrial',
    subtitle: 'Acero, fábricas, barcos de vapor y primeros autos',
    badgeColor: '#334155',
    skyColor: 0x94a3b8,
    fogColor: 0xcbd5e1,
    cost: { wood: 150, stone: 160, metal: 130, energy: 40 },
    educationalCard: {
      title: '¡Arranca la Revolución Industrial!',
      period: 'Siglos XVIII - XIX',
      summary:
        'Las máquinas de vapor, las fábricas y el acero cambiaron el mundo para siempre. ¡Nacieron los barcos de vapor y los primeros automóviles!',
      funFact:
        'El acero es mucho más fuerte que el hierro común y permitió levantar puentes gigantes, trenes y las primeras estructuras altas.',
      unlockedHighlights: [
        'Bloque de Acero industrial',
        'Vehículos: Barco de Vapor y Auto Clásico',
        'Tropa aliada: Artillero Industrial',
      ],
    },
    unlocks: {
      blocks: [BlockId.Steel],
      furniture: [],
      buildings: [],
      vehicles: ['barco_vapor', 'auto_clasico'],
      weapons: [],
    },
    troop: {
      id: 'artillero',
      name: 'Artillero Industrial',
      era: 5,
      hp: 145,
      damage: 32,
      speed: 4.0,
      range: 11.5,
      cost: { stone: 20, metal: 40, energy: 15 },
      color: 0x1d4ed8,
      accentColor: 0x94a3b8,
      scale: 1.15,
      ranged: true,
    },
  },
  {
    id: 6,
    name: 'Era Moderna',
    subtitle: 'Asfalto, vidrio, carros urbanos, aviones y tanques',
    badgeColor: '#0284c7',
    skyColor: 0x38bdf8,
    fogColor: 0xbae6fd,
    cost: { wood: 180, stone: 200, metal: 200, energy: 90 },
    educationalCard: {
      title: '¡Despegaste hacia la Era Moderna!',
      period: 'Siglo XX',
      summary:
        'Las ciudades se llenaron de carreteras de asfalto, edificios con grandes ventanales de vidrio, automóviles rápidos y ¡los primeros aviones surcando el cielo!',
      funFact:
        'Los hermanos Wright lograron el primer vuelo controlado con motor en 1903, abriendo el camino a toda la aviación moderna.',
      unlockedHighlights: [
        'Bloques de Asfalto y Vidrio transparente',
        'Vehículos: Carro Urbano, Tanque Blindado y Avión Pilotable',
        'Tropa aliada: Soldado Moderno',
      ],
    },
    unlocks: {
      blocks: [BlockId.Asphalt, BlockId.Glass],
      furniture: [],
      buildings: [],
      vehicles: ['carro_urbano', 'tanque', 'avion_clasico'],
      weapons: [],
    },
    troop: {
      id: 'soldado_moderno',
      name: 'Soldado Moderno',
      era: 6,
      hp: 185,
      damage: 42,
      speed: 4.5,
      range: 13,
      cost: { metal: 45, energy: 25 },
      color: 0x0284c7,
      accentColor: 0x38bdf8,
      scale: 1.15,
      ranged: true,
    },
  },
  {
    id: 7,
    name: 'Era Atómica',
    subtitle: 'Búnkeres, cazas, TNT pesada y bombas/misiles nucleares',
    badgeColor: '#ca8a04',
    skyColor: 0x60a5fa,
    fogColor: 0xfef08a,
    cost: { wood: 200, stone: 260, metal: 280, energy: 170 },
    educationalCard: {
      title: '¡Entraste en la Era Atómica!',
      period: 'Mediados del Siglo XX',
      summary:
        'La ciencia descubrió la enorme energía guardada dentro de los átomos. Se construyeron búnkeres ultra resistentes, aviones caza supersónicos y armas atómicas.',
      funFact:
        'La energía nuclear también se usa de forma pacífica para generar electricidad limpia en centrales atómicas.',
      unlockedHighlights: [
        'Hormigón Búnker, TNT Pesada y Núcleo Nuclear',
        'Armas tácticas: Bomba Nuclear y Misil Nuclear lanzable',
        'Vehículo aéreo: Caza a Reacción',
        'Tropa aliada: Comando Atómico',
      ],
    },
    unlocks: {
      blocks: [BlockId.Bunker, BlockId.TNT, BlockId.NukeBlock],
      furniture: [],
      buildings: [],
      vehicles: ['caza'],
      weapons: ['tnt_pesada', 'bomba_nuclear', 'misil_nuclear'],
    },
    troop: {
      id: 'comando_atomico',
      name: 'Comando Atómico',
      era: 7,
      hp: 240,
      damage: 56,
      speed: 4.8,
      range: 14.5,
      cost: { metal: 55, energy: 45 },
      color: 0x0369a1,
      accentColor: 0xfacc15,
      scale: 1.2,
      ranged: true,
    },
  },
  {
    id: 8,
    name: 'Era Digital',
    subtitle: 'Rascacielos, muebles modernos, Super Cars con turbo y drones',
    badgeColor: '#7c3aed',
    skyColor: 0x3b82f6,
    fogColor: 0xddd6fe,
    cost: { wood: 220, stone: 300, metal: 360, energy: 270 },
    educationalCard: {
      title: '¡Bienvenido a la Era Digital!',
      period: 'Finales del Siglo XX - Siglo XXI',
      summary:
        'Las computadoras, Internet y los microchips conectaron al planeta. Hoy existen drones inteligentes, rascacielos de cristal y Super Cars deportivos con turbo.',
      funFact:
        'Un teléfono inteligente actual tiene millones de veces más potencia de cálculo que las computadoras que llevaron a los astronautas a la Luna.',
      unlockedHighlights: [
        'Mueble 3D: Escritorio Moderno Gamer/Digital',
        'Vehículos: Super Car con Nitro y Dron Aéreo',
        'Tropa aliada: Operador de Drones',
      ],
    },
    unlocks: {
      blocks: [],
      furniture: ['escritorio_moderno'],
      buildings: [],
      vehicles: ['super_car', 'dron'],
      weapons: [],
    },
    troop: {
      id: 'operador_dron',
      name: 'Soldado Digital',
      era: 8,
      hp: 300,
      damage: 72,
      speed: 5.2,
      range: 16,
      cost: { metal: 65, energy: 65 },
      color: 0x4f46e5,
      accentColor: 0xa78bfa,
      scale: 1.22,
      ranged: true,
    },
  },
  {
    id: 9,
    name: 'Era Robótica',
    subtitle: 'Titanio neón, robots de combate, aviones hipersónicos y torres láser',
    badgeColor: '#0891b2',
    skyColor: 0x0f172a,
    fogColor: 0x1e293b,
    cost: { wood: 240, stone: 360, metal: 480, energy: 400 },
    educationalCard: {
      title: '¡Evolucionaste a la Era Robótica!',
      period: 'Futuro Cercano',
      summary:
        'La inteligencia artificial y la robótica trabajan junto a los humanos. Ciudades brillantes de titanio neón son protegidas por robots autónomos y aviones hipersónicos.',
      funFact:
        'Los materiales como el titanio son tan fuertes como el acero pero casi la mitad de pesados, ideales para robots y naves espaciales.',
      unlockedHighlights: [
        'Bloque de Titanio Neón luminoso',
        'Vehículo aéreo: Avión Hipersónico',
        'Torres defensivas mejoradas a Láser',
        'Tropa aliada: Robot de Combate',
      ],
    },
    unlocks: {
      blocks: [BlockId.NeonTitanium],
      furniture: [],
      buildings: [],
      vehicles: ['avion_hipersonico'],
      weapons: [],
    },
    troop: {
      id: 'robot_combate',
      name: 'Robot de Combate',
      era: 9,
      hp: 400,
      damage: 95,
      speed: 5.6,
      range: 18,
      cost: { metal: 85, energy: 90 },
      color: 0x06b6d4,
      accentColor: 0x67e8f9,
      scale: 1.32,
      ranged: true,
    },
  },
  {
    id: 10,
    name: 'Edad Genética',
    subtitle: 'Bio-arquitectura luminosa, laboratorios genéticos y unidades bio-mejoradas',
    badgeColor: '#65a30d',
    skyColor: 0x064e3b,
    fogColor: 0x10b981,
    cost: { wood: 300, stone: 420, metal: 580, energy: 550 },
    educationalCard: {
      title: '¡Cumbre Histórica: La Edad Genética!',
      period: 'Futuro Avanzado',
      summary:
        'La humanidad armoniza la ciencia con la naturaleza: edificios vivos que brillan solos, laboratorios genéticos y defensas bio-regenerativas que se reparan automáticamente.',
      funFact:
        'Algunos organismos en la naturaleza, como las medusas y luciérnagas, producen luz propia llamada bioluminiscencia — ¡inspiración para la bio-arquitectura!',
      unlockedHighlights: [
        'Bio-Bloque Luminoso de alta resistencia',
        'Edificio: Laboratorio Genético (regenera tu base)',
        'Mueble 3D: Cápsula Bio-Regenerativa',
        'Tropa definitiva: Guardián Bio-Mejorado (auto-curación)',
      ],
    },
    unlocks: {
      blocks: [BlockId.BioGlow],
      furniture: ['capsula_bio'],
      buildings: ['laboratorio_genetico'],
      vehicles: [],
      weapons: [],
    },
    troop: {
      id: 'guardian_bio',
      name: 'Guardián Bio-Mejorado',
      era: 10,
      hp: 550,
      damage: 125,
      speed: 6.1,
      range: 20,
      cost: { wood: 40, metal: 95, energy: 120 },
      color: 0x10b981,
      accentColor: 0xa3e635,
      scale: 1.38,
      ranged: true,
      bioRegen: 14,
    },
  },
];

export function getEra(eraId: number): EraConfig {
  const clamped = Math.max(1, Math.min(ERAS.length, Math.floor(eraId)));
  return ERAS[clamped - 1];
}

export function getUnlockedBlocks(eraId: number, freePractice: boolean): BlockId[] {
  const maxEra = freePractice ? ERAS.length : eraId;
  const set = new Set<BlockId>();
  for (let i = 0; i < maxEra; i++) {
    ERAS[i].unlocks.blocks.forEach((b) => set.add(b));
  }
  return Array.from(set);
}

export function getUnlockedFurniture(eraId: number, freePractice: boolean) {
  const maxEra = freePractice ? ERAS.length : eraId;
  const list: string[] = [];
  for (let i = 0; i < maxEra; i++) {
    list.push(...ERAS[i].unlocks.furniture);
  }
  return list;
}

export function getUnlockedBuildings(eraId: number, freePractice: boolean) {
  const maxEra = freePractice ? ERAS.length : eraId;
  const list: string[] = [];
  for (let i = 0; i < maxEra; i++) {
    list.push(...ERAS[i].unlocks.buildings);
  }
  return list;
}

export function getUnlockedVehicles(eraId: number, freePractice: boolean) {
  const maxEra = freePractice ? ERAS.length : eraId;
  const list: string[] = [];
  for (let i = 0; i < maxEra; i++) {
    list.push(...ERAS[i].unlocks.vehicles);
  }
  return list;
}

export function getUnlockedWeapons(eraId: number, freePractice: boolean) {
  const maxEra = freePractice ? ERAS.length : eraId;
  const list: string[] = [];
  for (let i = 0; i < maxEra; i++) {
    list.push(...ERAS[i].unlocks.weapons);
  }
  return list;
}
