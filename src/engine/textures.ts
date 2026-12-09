import * as THREE from 'three';
import { BlockId, CustomBlockDef } from '../types';

/**
 * Ultra-modern next-gen 34x34 procedural voxel texture atlas (10x10 = 100 tiles, 340x340 px).
 * Features rich contrast, soft shading, crisp bricks with clean mortar, translucent light-blue glass
 * with diagonal reflections, grained wood, lush foliage/grass, 2-block-tall doors (4-pane 2x2 blue
 * windows + vertical black handle), and 20 Custom Block slots (native 34x34, legacy 16x16 compatible).
 */
export const ATLAS_COLS = 10;
export const ATLAS_ROWS = 12;
export const TILE_SIZE = 34;

export enum TileIndex {
  GrassTop = 0,
  GrassSide = 1,
  IrradiatedGrassTop = 2,
  IrradiatedGrassSide = 3,
  Dirt = 4,
  Farmland = 5,
  Stone = 6,
  Cobble = 7,
  WoodSide = 8,
  WoodTop = 9,
  PineWood = 10,
  PalmWood = 11,
  Planks = 12,
  Leaves = 13,
  AppleLeaves = 14,
  PineLeaves = 15,
  PalmLeaves = 16,
  Sand = 17,
  Snow = 18,
  Ice = 19,
  Brick = 20,
  Glass = 21,
  DoorClosed = 22,
  DoorOpen = 23,
  Fence = 24,
  Stairs = 25,
  TorchBlock = 26,
  Asphalt = 27,
  CityCyan = 28,
  CityTerracotta = 29,
  CityWhite = 30,
  FlowerRed = 31,
  VaultWall = 32,
  VaultFloor = 33,
  VaultRusted = 34,
  SiloHatch = 35,
  // 7 Minerals (Ores)
  UraniumOre = 36,
  SaltpeterOre = 37,
  IronOre = 38,
  CoalOre = 39,
  GoldOre = 40,
  DiamondOre = 41,
  LeadOre = 42,
  // 7 Minerals (Refined Blocks)
  UraniumBlock = 43,
  SaltpeterBlock = 44,
  IronBlock = 45,
  CoalBlock = 46,
  GoldBlock = 47,
  DiamondBlock = 48,
  LeadBlock = 49,
  // 8 Liquids
  Water = 50,
  PoisonLiquid = 51,
  RadioactiveLiquid = 52,
  Lava = 53,
  MilkLiquid = 54,
  Oil = 55,
  Gasoline = 56,
  AppleJuice = 57,
  // Crops (Stages 1, 2, 3)
  CropSprout = 58,
  CropMid = 59,
  CropWheatRipe = 60,
  CropBeetRipe = 61,
  CropCarrotRipe = 62,
  CropMelonSide = 63,
  CropMelonTop = 64,
  CropPumpkinSide = 65,
  CropPumpkinTop = 66,
  // Explosives
  TNTSide = 67,
  TNTTop = 68,
  NukeBomb = 69,
  // 2-Block-Tall Door Upper Halves
  DoorClosedTop = 70,
  DoorOpenTop = 71,
  // 20 Custom Kid-Drawn Slots (80..99)
  Custom1 = 80,
  // 16 Colored Concrete Blocks (100..115)
  ConcreteYellow = 100,
  ConcretePurple = 101,
  ConcreteRed = 102,
  ConcreteOrange = 103,
  ConcreteWhite = 104,
  ConcreteBlack = 105,
  ConcreteGray = 106,
  ConcreteLightGray = 107,
  ConcreteBlue = 108,
  ConcreteLightBlue = 109,
  ConcreteCyan = 110,
  ConcreteGreen = 111,
  ConcreteLime = 112,
  ConcretePink = 113,
  ConcreteMagenta = 114,
  ConcreteBrown = 115,
}

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  tileIdx: number,
  painter: (px: (x: number, y: number, c: string) => void, rand: () => number) => void
) {
  const ox = (tileIdx % ATLAS_COLS) * TILE_SIZE;
  const oy = Math.floor(tileIdx / ATLAS_COLS) * TILE_SIZE;
  const rand = seededRand((tileIdx + 1) * 7919);
  const px = (x: number, y: number, c: string) => {
    if (x < 0 || x >= TILE_SIZE || y < 0 || y >= TILE_SIZE) return;
    ctx.fillStyle = c;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  };
  painter(px, rand);
}

function hashTile(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

/**
 * Realistic Minecraft-inspired voxel block with clustered mineral micro-grain & clean bevels.
 */
function drawModernBlock(
  ctx: CanvasRenderingContext2D,
  idx: number,
  tones: string[],
  bevelLight?: string,
  bevelDark?: string
) {
  drawTile(ctx, idx, (px, rand) => {
    const N = TILE_SIZE;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        if (bevelLight && (x === 0 || y === 0)) {
          px(x, y, bevelLight);
        } else if (bevelDark && (x === N - 1 || y === N - 1)) {
          px(x, y, bevelDark);
        } else if (bevelLight && (x === 1 || y === 1) && rand() > 0.55) {
          px(x, y, bevelLight);
        } else {
          // Layered 2x2 macro cluster + 1x1 micro-grain for crisp realistic Minecraft texture depth
          const macro = hashTile(x >> 1, y >> 1, idx * 31 + 7);
          const strata = Math.sin(x * 0.25 + y * 0.45) * 0.12 + 0.12;
          const micro = rand() * 0.38;
          const v = Math.max(0, Math.min(0.999, macro * 0.52 + micro + strata * 0.45));
          const pick = Math.floor(v * tones.length);
          px(x, y, tones[Math.max(0, Math.min(tones.length - 1, pick))]);
        }
      }
    }
  });
}

/**
 * Realistic Minecraft-style matte colored concrete with fine mineral aggregate & troweled sheen.
 */
function drawConcrete34(
  ctx: CanvasRenderingContext2D,
  idx: number,
  base: string,
  light: string,
  mid: string,
  dark: string,
  speck: string
) {
  const palette = [dark, base, base, mid, light];
  drawTile(ctx, idx, (px, rand) => {
    const N = TILE_SIZE;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        if (x === 0 || y === 0) {
          px(x, y, rand() > 0.3 ? light : base);
          continue;
        }
        if (x === N - 1 || y === N - 1) {
          px(x, y, rand() > 0.3 ? dark : mid);
          continue;
        }
        const r = rand();
        if (r > 0.965) {
          px(x, y, speck);
        } else {
          const cluster = hashTile(x >> 1, y >> 1, idx * 97 + 13);
          const trowel = (Math.sin(x * 0.28 + cluster * 3.1) + 1) * 0.12;
          const t = Math.max(0, Math.min(0.999, cluster * 0.58 + r * 0.28 + trowel));
          px(x, y, palette[Math.floor(t * palette.length)]);
        }
      }
    }
  });
}

function drawOre34(ctx: CanvasRenderingContext2D, idx: number, gemColors: string[]) {
  drawTile(ctx, idx, (px, rand) => {
    const stone = ['#64748b', '#7b8aa0', '#94a3b8', '#4e5d73', '#8596ad'];
    const spots = [
      [8, 9, 4.4],
      [24, 11, 5.0],
      [14, 24, 4.6],
      [26, 26, 3.8],
    ];
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        let inGem = false;
        let rim = false;
        for (const [sx, sy, sr] of spots) {
          const d = Math.hypot(x - sx, y - sy);
          if (d < sr) { inGem = true; break; }
          if (d < sr + 1.15) rim = true;
        }
        if (inGem && rand() > 0.18) {
          px(x, y, gemColors[Math.floor(rand() * gemColors.length)]);
        } else if (rim && rand() > 0.4) {
          px(x, y, '#334155');
        } else {
          px(x, y, stone[Math.floor(rand() * stone.length)]);
        }
      }
    }
  });
}

function drawLiquid34(ctx: CanvasRenderingContext2D, idx: number, tones: string[], ripple: string) {
  drawTile(ctx, idx, (px, rand) => {
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const wave =
          ((y === 5 || y === 6 || y === 17 || y === 18) && (x + y) % 9 < 5) ||
          ((y === 28 || y === 29) && (x + 3) % 8 < 4);
        px(x, y, wave ? ripple : tones[Math.floor(rand() * tones.length)]);
      }
    }
  });
}

export interface VoxelAtlasBundle {
  opaqueMaterial: THREE.MeshBasicMaterial;
  transparentMaterial: THREE.MeshBasicMaterial;
  emissiveMaterial: THREE.MeshBasicMaterial;
  tilePreviews: Map<BlockId, string>;
  updateCustomBlockTile: (def: CustomBlockDef) => void;
}

export function createVoxelAtlas(): VoxelAtlasBundle {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_COLS * TILE_SIZE;
  canvas.height = ATLAS_ROWS * TILE_SIZE;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Rich Modern Grass & Irradiated Yellow Grass
  drawTile(ctx, TileIndex.GrassTop, (px, rand) => {
    const tones = ['#22c55e', '#16a34a', '#4ade80', '#15803d', '#34d399'];
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        if (x === 0 || y === 0) px(x, y, '#86efac');
        else if (x === TILE_SIZE - 1 || y === TILE_SIZE - 1) px(x, y, '#14532d');
        else {
          const blade = (x * 3 + y * 5) % 11 === 0;
          px(x, y, blade ? '#86efac' : tones[Math.floor(rand() * tones.length)]);
        }
      }
    }
  });

  drawTile(ctx, TileIndex.IrradiatedGrassTop, (px, rand) => {
    const tones = ['#facc15', '#eab308', '#ca8a04', '#d97706', '#fde047'];
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        if (x === 0 || y === 0) px(x, y, '#fef08a');
        else if (x === TILE_SIZE - 1 || y === TILE_SIZE - 1) px(x, y, '#854d0e');
        else px(x, y, tones[Math.floor(rand() * tones.length)]);
      }
    }
  });

  // Realistic Minecraft-style Dirt with embedded pebbles & earthy grain
  drawTile(ctx, TileIndex.Dirt, (px, rand) => {
    const tones = ['#6b3410', '#78350f', '#854d0e', '#5c2b0c', '#92400e'];
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const pebble = hashTile(x >> 1, y >> 1, 404);
        if (pebble > 0.93) px(x, y, '#94a3b8');
        else if (pebble > 0.88) px(x, y, '#451a03');
        else {
          const v = Math.min(0.999, hashTile(x >> 1, y >> 1, 77) * 0.55 + rand() * 0.45);
          px(x, y, tones[Math.floor(v * tones.length)]);
        }
      }
    }
  });

  // Farmland furrows
  drawTile(ctx, TileIndex.Farmland, (px, rand) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++)
        px(x, y, y % 6 < 2 ? '#3b1a06' : y % 6 === 2 ? '#854d0e' : rand() > 0.5 ? '#5c2e0e' : '#78350f');
  });

  drawTile(ctx, TileIndex.GrassSide, (px, rand) => {
    const dirt = ['#78350f', '#92400e', '#6b3410', '#5c2b0c'];
    const grass = ['#22c55e', '#16a34a', '#4ade80', '#34d399'];
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) {
        const overhang = 7 + Math.floor(Math.sin(x * 0.55) * 2.4 + Math.cos(x * 1.1) * 0.9);
        if (y === 0) px(x, y, '#86efac');
        else if (y < overhang) px(x, y, grass[Math.floor(rand() * grass.length)]);
        else if (y === overhang) px(x, y, '#14532d'); // soft overhang shadow
        else px(x, y, dirt[Math.floor(rand() * dirt.length)]);
      }
  });

  drawTile(ctx, TileIndex.IrradiatedGrassSide, (px, rand) => {
    const dirt = ['#78350f', '#6b3410', '#5c2b0c'];
    const radGrass = ['#facc15', '#eab308', '#ca8a04', '#d97706'];
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) {
        const overhang = 7 + Math.floor(Math.sin(x * 0.55) * 2.4);
        if (y === 0) px(x, y, '#fef08a');
        else if (y < overhang) px(x, y, radGrass[Math.floor(rand() * radGrass.length)]);
        else if (y === overhang) px(x, y, '#854d0e');
        else px(x, y, dirt[Math.floor(rand() * dirt.length)]);
      }
  });

  // Realistic Minecraft-style Stone (layered horizontal strata & fractures) & Cobble
  drawTile(ctx, TileIndex.Stone, (px, rand) => {
    const tones = ['#64748b', '#7b8aa0', '#94a3b8', '#8393a8', '#566478', '#a8b7ca'];
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const strata = hashTile(x >> 2, y >> 1, 606);
        const micro = rand();
        const crack = (y % 9 === 4 && (x + y * 2) % 13 < 4 && strata < 0.32);
        if (x === 0 || y === 0) px(x, y, '#cbd5e1');
        else if (x === TILE_SIZE - 1 || y === TILE_SIZE - 1) px(x, y, '#475569');
        else if (crack) px(x, y, '#475569');
        else {
          const pick = Math.floor(Math.min(0.999, strata * 0.65 + micro * 0.35) * tones.length);
          px(x, y, tones[pick]);
        }
      }
    }
  });
  drawTile(ctx, TileIndex.Cobble, (px, rand) => {
    const tones = ['#64748b', '#526075', '#94a3b8', '#7b8aa0'];
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) {
        const row = Math.floor(y / 8);
        const m = y % 8 === 0 || (row % 2 === 0 ? x % 11 === 0 : (x + 5) % 11 === 0);
        const hi = y % 8 === 1 || (row % 2 === 0 ? x % 11 === 1 : (x + 5) % 11 === 1);
        px(x, y, m ? '#1e293b' : hi ? '#cbd5e1' : tones[Math.floor(rand() * tones.length)]);
      }
  });

  // Crisp Grained Woods & Planks
  drawTile(ctx, TileIndex.WoodSide, (px, rand) => {
    const tones = ['#5c2e0e', '#78350f', '#451a03', '#6b3410', '#854d0e'];
    for (let x = 0; x < TILE_SIZE; x++) {
      const baseIdx = Math.floor((x + Math.sin(x * 0.7)) / 2) % tones.length;
      for (let y = 0; y < TILE_SIZE; y++) {
        const ridge = (x % 5 === 0) && (y % 7 !== 0);
        const hi = (x % 5 === 1) && (y % 9 < 5);
        px(x, y, ridge ? '#3b1603' : hi ? '#92400e' : rand() > 0.85 ? tones[Math.floor(rand() * tones.length)] : tones[Math.abs(baseIdx)]);
      }
    }
  });
  drawTile(ctx, TileIndex.WoodTop, (px) => {
    const c = (TILE_SIZE - 1) / 2;
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) {
        const d = Math.hypot(x - c, y - c);
        if (d > 14.5) px(x, y, '#451a03');
        else if (d > 13) px(x, y, '#78350f');
        else px(x, y, Math.floor(d / 2.2) % 2 === 0 ? '#e59326' : '#b45309');
      }
  });
  drawModernBlock(ctx, TileIndex.PineWood, ['#3f1d0b', '#451a03', '#291002', '#52250e'], '#6b3410', '#1c0a00');
  drawModernBlock(ctx, TileIndex.PalmWood, ['#a16207', '#854d0e', '#ca8a04', '#b45309'], '#facc15', '#713f12');

  drawTile(ctx, TileIndex.Planks, (px, rand) => {
    const tones = ['#d97706', '#c26a08', '#e59326', '#b45309'];
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) {
        const row = Math.floor(y / 8);
        const groove = y % 8 === 0 || (row % 2 === 0 && x === 16) || (row % 2 === 1 && (x === 0 || x === 33));
        const hi = y % 8 === 1;
        const grain = (x + row * 7) % 13 === 0 && y % 8 > 2;
        px(x, y, groove ? '#5c2e0e' : hi ? '#f5b041' : grain ? '#9a4a06' : tones[Math.floor(rand() * tones.length)]);
      }
  });

  // Lush Rich Foliage + Apple Leaves
  drawTile(ctx, TileIndex.Leaves, (px, rand) => {
    const greens = ['#15803d', '#16a34a', '#22c55e', '#166534', '#14532d'];
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) {
        const cluster = ((x >> 1) + (y >> 1)) % 3 === 0;
        px(x, y, cluster && rand() > 0.45 ? '#4ade80' : greens[Math.floor(rand() * greens.length)]);
      }
  });
  drawTile(ctx, TileIndex.AppleLeaves, (px, rand) => {
    const greens = ['#15803d', '#16a34a', '#22c55e', '#166534', '#4ade80'];
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const a1 = Math.hypot(x - 9, y - 10) < 3.8;
        const a2 = Math.hypot(x - 24, y - 20) < 3.8;
        const a3 = Math.hypot(x - 11, y - 25) < 3.4;
        if (a1 || a2 || a3) {
          px(x, y, (x + y) % 5 === 0 ? '#fecaca' : '#dc2626');
        } else {
          px(x, y, greens[Math.floor(rand() * greens.length)]);
        }
      }
    }
  });
  drawModernBlock(ctx, TileIndex.PineLeaves, ['#0f766e', '#115e59', '#134e4a', '#e2e8f0'], '#5eead4', '#042f2e');
  drawModernBlock(ctx, TileIndex.PalmLeaves, ['#65a30d', '#4d7c0f', '#84cc16', '#3f6212'], '#a3e635', '#365314');

  // Realistic Sand with wind-rippled desert micro-grain
  drawTile(ctx, TileIndex.Sand, (px, rand) => {
    const tones = ['#eab308', '#facc15', '#fde047', '#fef08a', '#e5c158'];
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const ripple = Math.sin(y * 0.55 + Math.sin(x * 0.25) * 1.4);
        const grain = rand();
        if (grain > 0.95) px(x, y, '#ca8a04');
        else if (ripple > 0.65) px(x, y, '#fef9c3');
        else {
          const idx = Math.floor(Math.min(0.999, (ripple + 1) * 0.28 + grain * 0.44) * tones.length);
          px(x, y, tones[idx]);
        }
      }
    }
  });
  drawModernBlock(ctx, TileIndex.Snow, ['#ffffff', '#f8fafc', '#e2e8f0', '#f1f5f9'], '#ffffff', '#cbd5e1');

  drawTile(ctx, TileIndex.Ice, (px) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++)
        px(x, y, Math.abs(x - y) <= 1 || x + 9 === y || x - 10 === y ? 'rgba(255,255,255,0.92)' : 'rgba(125,211,252,0.72)');
  });

  // Crisp Modern Brick with clean mortar & soft brick shading
  drawTile(ctx, TileIndex.Brick, (px, rand) => {
    const tones = ['#b91c1c', '#a31b1b', '#dc2626', '#c82828'];
    for (let y = 0; y < TILE_SIZE; y++) {
      const row = Math.floor(y / 8);
      const localY = y % 8;
      for (let x = 0; x < TILE_SIZE; x++) {
        const localX = row % 2 === 0 ? x % 17 : (x + 8) % 17;
        const mortar = localY === 0 || localX === 0;
        if (mortar) {
          px(x, y, '#e2e8f0');
        } else if (localY === 1 || localX === 1) {
          px(x, y, '#ef4444'); // crisp top/left highlight
        } else if (localY === 7) {
          px(x, y, '#7f1d1d'); // crisp bottom shadow
        } else {
          px(x, y, tones[Math.floor(rand() * tones.length)]);
        }
      }
    }
  });

  // Translucent Light-Blue Glass with clean frame & diagonal reflection lines
  drawTile(ctx, TileIndex.Glass, (px) => {
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        if (x < 2 || y < 2 || x >= TILE_SIZE - 2 || y >= TILE_SIZE - 2) {
          px(x, y, 'rgba(186,230,253,0.95)');
        } else if (x === 2 || y === 2 || x === TILE_SIZE - 3 || y === TILE_SIZE - 3) {
          px(x, y, 'rgba(56,189,248,0.65)');
        } else if (
          (x + y >= 9 && x + y <= 11 && x >= 4 && x <= 14) ||
          (x + y >= 15 && x + y <= 16 && x >= 5 && x <= 18) ||
          (x + y >= 45 && x + y <= 47 && x >= 18 && x <= 29)
        ) {
          px(x, y, 'rgba(255,255,255,0.92)');
        } else {
          px(x, y, 'rgba(125,211,252,0.26)');
        }
      }
    }
  });

  // 2-BLOCK-TALL DOOR — BOTTOM HALF (brown wood + vertical black handle on right edge)
  drawTile(ctx, TileIndex.DoorClosed, (px, rand) => {
    const wood = ['#92400e', '#78350f', '#a14d12', '#85400e'];
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const outerFrame = x < 3 || x >= TILE_SIZE - 3 || y >= TILE_SIZE - 3;
        const recessedPanel = x >= 6 && x <= TILE_SIZE - 7 && y >= 5 && y <= TILE_SIZE - 6;
        const panelBorder =
          recessedPanel && (x === 6 || x === TILE_SIZE - 7 || y === 5 || y === TILE_SIZE - 6);
        // Vertical black handle on the right edge (near top of bottom half)
        const handle = x >= TILE_SIZE - 8 && x <= TILE_SIZE - 5 && y >= 2 && y <= 13;
        const handleHi = x === TILE_SIZE - 8 && y >= 3 && y <= 12;

        if (handle) {
          px(x, y, handleHi ? '#334155' : '#09090b');
        } else if (outerFrame) {
          px(x, y, '#3f1d0b');
        } else if (panelBorder) {
          px(x, y, '#451a03');
        } else if (recessedPanel) {
          px(x, y, x % 5 === 0 ? '#6b2f0b' : '#78350f');
        } else {
          px(x, y, x % 6 === 0 ? '#6b2f0b' : wood[Math.floor(rand() * wood.length)]);
        }
      }
    }
  });

  // 2-BLOCK-TALL DOOR — TOP HALF (brown wood + 4 square light-blue windows in 2x2 grid with dark frame)
  drawTile(ctx, TileIndex.DoorClosedTop, (px, rand) => {
    const wood = ['#92400e', '#78350f', '#a14d12', '#85400e'];
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const outerFrame = x < 3 || x >= TILE_SIZE - 3 || y < 3;
        // 2x2 grid of 4 square light-blue windows with dark frame
        const inWindowBox = x >= 6 && x <= 27 && y >= 6 && y <= 27;
        const inDarkWindowFrame =
          inWindowBox &&
          (x <= 7 || x >= 26 || y <= 7 || y >= 26 || (x >= 16 && x <= 17) || (y >= 16 && y <= 17));
        const inGlassPane = inWindowBox && !inDarkWindowFrame;

        if (outerFrame) {
          px(x, y, '#3f1d0b');
        } else if (inDarkWindowFrame) {
          px(x, y, '#271206');
        } else if (inGlassPane) {
          const glint = (x + y) % 9 === 0 || (x === 9 && y === 9) || (x === 19 && y === 9);
          px(x, y, glint ? '#e0f2fe' : (x + y) % 4 === 0 ? '#bae6fd' : '#7dd3fc');
        } else {
          px(x, y, x % 6 === 0 ? '#6b2f0b' : wood[Math.floor(rand() * wood.length)]);
        }
      }
    }
  });

  // Open Door Bottom & Top (thin open wood jamb so doorway is clearly open!)
  drawTile(ctx, TileIndex.DoorOpen, (px) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++)
        if (x < 4 || y >= TILE_SIZE - 2) px(x, y, x === 3 ? '#3f1d0b' : '#78350f');
  });
  drawTile(ctx, TileIndex.DoorOpenTop, (px) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++)
        if (x < 4 || y < 2) px(x, y, x === 3 ? '#3f1d0b' : '#78350f');
  });

  drawTile(ctx, TileIndex.Fence, (px) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++)
        if ((x >= 13 && x <= 20) || (y >= 7 && y <= 11) || (y >= 21 && y <= 25))
          px(x, y, x === 13 || y === 7 || y === 21 ? '#b45309' : '#78350f');
  });

  drawTile(ctx, TileIndex.Stairs, (px) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++)
        px(x, y, y % 8 === 0 ? '#1e293b' : y % 8 === 1 ? '#e2e8f0' : Math.floor(y / 8) % 2 === 0 ? '#94a3b8' : '#cbd5e1');
  });

  drawTile(ctx, TileIndex.TorchBlock, (px) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) {
        if (x < 3 || y < 3 || x >= TILE_SIZE - 3 || y >= TILE_SIZE - 3) px(x, y, '#451a03');
        else if (x >= 10 && x <= 23 && y >= 10 && y <= 23) px(x, y, '#ffffff');
        else px(x, y, '#fef08a');
      }
  });

  drawTile(ctx, TileIndex.Asphalt, (px, rand) => {
    const tones = ['#1e293b', '#0f172a', '#334155', '#172033'];
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++)
        px(x, y, (y >= 15 && y <= 18 && x >= 7 && x <= 26) ? '#facc15' : tones[Math.floor(rand() * tones.length)]);
  });

  drawModernBlock(ctx, TileIndex.CityCyan, ['#0284c7', '#0369a1', '#0ea5e9'], '#38bdf8', '#075985');
  drawModernBlock(ctx, TileIndex.CityTerracotta, ['#ea580c', '#c2410c', '#f97316'], '#fb923c', '#9a3412');
  drawModernBlock(ctx, TileIndex.CityWhite, ['#f8fafc', '#f1f5f9', '#e2e8f0'], '#ffffff', '#94a3b8');

  drawTile(ctx, TileIndex.FlowerRed, (px) => {
    for (let y = 15; y < TILE_SIZE; y++) { px(16, y, '#16a34a'); px(17, y, '#15803d'); }
    for (let y = 6; y <= 16; y++)
      for (let x = 11; x <= 22; x++)
        if (Math.hypot(x - 16.5, y - 11) <= 4.8)
          px(x, y, Math.hypot(x - 16.5, y - 11) < 1.9 ? '#facc15' : '#f43f5e');
  });

  // Fallout Vault Iron & Lead Panels + Silo Hatch
  drawTile(ctx, TileIndex.VaultWall, (px, rand) => {
    const tones = ['#475569', '#64748b', '#334155', '#55657d'];
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) {
        if (x < 2 || y < 2 || x >= TILE_SIZE - 2 || y >= TILE_SIZE - 2) px(x, y, '#1e293b');
        else if (y >= 26 && y <= 28) px(x, y, (x + y) % 8 < 4 ? '#eab308' : '#0f172a');
        else if ((x === 5 || x === 28) && (y === 5 || y === 22)) px(x, y, '#e2e8f0'); // rivets
        else px(x, y, tones[Math.floor(rand() * tones.length)]);
      }
  });

  drawTile(ctx, TileIndex.VaultFloor, (px) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++)
        px(x, y, x === 0 || y === 0 || x === TILE_SIZE - 1 || y === TILE_SIZE - 1 ? '#0f172a' : (x + y) % 6 === 0 ? '#475569' : '#334155');
  });

  drawModernBlock(ctx, TileIndex.VaultRusted, ['#57534e', '#7c2d12', '#44403c', '#9a3412'], '#78716c', '#292524');

  drawTile(ctx, TileIndex.SiloHatch, (px) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) {
        const border = x < 4 || y < 4 || x >= TILE_SIZE - 4 || y >= TILE_SIZE - 4;
        if (border) px(x, y, (x + y) % 6 < 3 ? '#eab308' : '#0f172a');
        else px(x, y, x === 16 || x === 17 ? '#0f172a' : '#475569');
      }
  });

  // 7 Minerals (Ores & Blocks)
  drawOre34(ctx, TileIndex.UraniumOre, ['#84cc16', '#a3e635', '#bef264']);
  drawOre34(ctx, TileIndex.SaltpeterOre, ['#fef9c3', '#fde68a', '#ffffff']);
  drawOre34(ctx, TileIndex.IronOre, ['#e2e8f0', '#cbd5e1', '#f8fafc']);
  drawOre34(ctx, TileIndex.CoalOre, ['#0f172a', '#1e293b', '#020617']);
  drawOre34(ctx, TileIndex.GoldOre, ['#facc15', '#eab308', '#fef08a']);
  drawOre34(ctx, TileIndex.DiamondOre, ['#22d3ee', '#06b6d4', '#67e8f9']);
  drawOre34(ctx, TileIndex.LeadOre, ['#334155', '#1e293b', '#475569']);

  drawModernBlock(ctx, TileIndex.UraniumBlock, ['#84cc16', '#a3e635', '#bef264'], '#d9f99d', '#4d7c0f');
  drawModernBlock(ctx, TileIndex.SaltpeterBlock, ['#fef9c3', '#fef08a', '#ffffff'], '#ffffff', '#ca8a04');
  drawModernBlock(ctx, TileIndex.IronBlock, ['#e2e8f0', '#cbd5e1', '#f8fafc'], '#ffffff', '#64748b');
  drawModernBlock(ctx, TileIndex.CoalBlock, ['#0f172a', '#1e293b', '#334155'], '#475569', '#020617');
  drawModernBlock(ctx, TileIndex.GoldBlock, ['#facc15', '#eab308', '#fde047'], '#fef9c3', '#a16207');
  drawModernBlock(ctx, TileIndex.DiamondBlock, ['#22d3ee', '#06b6d4', '#67e8f9'], '#cffafe', '#0e7490');
  drawModernBlock(ctx, TileIndex.LeadBlock, ['#334155', '#475569', '#1e293b'], '#64748b', '#0f172a');

  // 8 Liquids
  drawLiquid34(ctx, TileIndex.Water, ['rgba(14,165,233,0.74)', 'rgba(56,189,248,0.74)'], 'rgba(224,242,254,0.92)');
  drawLiquid34(ctx, TileIndex.PoisonLiquid, ['rgba(22,163,74,0.82)', 'rgba(21,128,61,0.82)'], 'rgba(134,239,172,0.92)');
  drawLiquid34(ctx, TileIndex.RadioactiveLiquid, ['#84cc16', '#a3e635'], '#ecfccb');
  drawLiquid34(ctx, TileIndex.Lava, ['#f97316', '#ea580c', '#dc2626'], '#fef08a');
  drawLiquid34(ctx, TileIndex.MilkLiquid, ['rgba(248,250,252,0.94)', 'rgba(241,245,249,0.94)'], '#ffffff');
  drawLiquid34(ctx, TileIndex.Oil, ['rgba(15,23,42,0.94)', 'rgba(2,6,23,0.96)'], 'rgba(71,85,105,0.75)');
  drawLiquid34(ctx, TileIndex.Gasoline, ['rgba(251,191,36,0.78)', 'rgba(245,158,11,0.78)'], 'rgba(254,243,199,0.92)');
  drawLiquid34(ctx, TileIndex.AppleJuice, ['rgba(245,158,11,0.74)', 'rgba(217,119,6,0.74)'], 'rgba(254,240,138,0.92)');

  // 5 Crops (Sprout, Mid, and Ripe Wheat / Beet / Carrot / Melon / Pumpkin)
  drawTile(ctx, TileIndex.CropSprout, (px) => {
    for (let y = 21; y < TILE_SIZE; y++) {
      px(8, y, '#4ade80'); px(17, y, '#22c55e'); px(26, y, '#4ade80');
    }
  });
  drawTile(ctx, TileIndex.CropMid, (px) => {
    for (let y = 11; y < TILE_SIZE; y++) {
      px(7, y, '#22c55e'); px(8, y, '#16a34a');
      px(16, y, '#4ade80'); px(17, y, '#22c55e');
      px(25, y, '#22c55e'); px(26, y, '#16a34a');
    }
  });
  drawTile(ctx, TileIndex.CropWheatRipe, (px) => {
    for (let y = 4; y < TILE_SIZE; y++) {
      for (const sx of [6, 13, 20, 27]) {
        px(sx, y, y < 13 ? '#facc15' : '#eab308');
        px(sx + 1, y, '#ca8a04');
      }
    }
  });
  drawTile(ctx, TileIndex.CropBeetRipe, (px) => {
    for (let y = 8; y < 25; y++) { px(11, y, '#16a34a'); px(22, y, '#16a34a'); }
    for (let y = 23; y < TILE_SIZE; y++)
      for (let x = 8; x <= 25; x++)
        if (Math.abs(x - 11) < 3 || Math.abs(x - 22) < 3) px(x, y, '#be123c');
  });
  drawTile(ctx, TileIndex.CropCarrotRipe, (px) => {
    for (let y = 8; y < 23; y++) { px(11, y, '#22c55e'); px(22, y, '#22c55e'); }
    for (let y = 22; y < TILE_SIZE; y++) {
      px(10, y, '#f97316'); px(11, y, '#ea580c'); px(12, y, '#fb923c');
      px(21, y, '#f97316'); px(22, y, '#ea580c'); px(23, y, '#fb923c');
    }
  });
  drawTile(ctx, TileIndex.CropMelonSide, (px) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++)
        px(x, y, x % 6 < 3 ? '#15803d' : '#4ade80');
  });
  drawModernBlock(ctx, TileIndex.CropMelonTop, ['#16a34a', '#15803d', '#22c55e'], '#4ade80', '#14532d');
  drawTile(ctx, TileIndex.CropPumpkinSide, (px) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++)
        px(x, y, x % 8 === 0 ? '#c2410c' : '#f97316');
  });
  drawModernBlock(ctx, TileIndex.CropPumpkinTop, ['#ea580c', '#f97316'], '#fb923c', '#9a3412');

  // Explosives
  drawTile(ctx, TileIndex.TNTSide, (px) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++)
        px(x, y, y >= 11 && y <= 22 ? '#f8fafc' : x % 6 < 3 ? '#b91c1c' : '#ef4444');
  });
  drawModernBlock(ctx, TileIndex.TNTTop, ['#ef4444', '#dc2626'], '#fca5a5', '#991b1b');

  drawTile(ctx, TileIndex.NukeBomb, (px) => {
    const c = (TILE_SIZE - 1) / 2;
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) {
        const b = x < 3 || y < 3 || x >= TILE_SIZE - 3 || y >= TILE_SIZE - 3;
        if (b) px(x, y, (x + y) % 8 < 4 ? '#facc15' : '#0f172a');
        else px(x, y, Math.hypot(x - c, y - c) < 7.5 ? '#ef4444' : '#334155');
      }
  });

  // 20 Custom Block Slots (80..99)
  for (let i = 0; i < 20; i++) {
    drawModernBlock(ctx, TileIndex.Custom1 + i, ['#38bdf8', '#ffffff'], '#bae6fd', '#0284c7');
  }

  // 16 Realistic Minecraft-Style Colored Concrete Blocks (100..115)
  drawConcrete34(ctx, TileIndex.ConcreteYellow, '#eab308', '#fde047', '#facc15', '#ca8a04', '#fef9c3');
  drawConcrete34(ctx, TileIndex.ConcretePurple, '#7e22ce', '#a855f7', '#9333ea', '#581c87', '#d8b4fe');
  drawConcrete34(ctx, TileIndex.ConcreteRed, '#dc2626', '#f87171', '#ef4444', '#991b1b', '#fecaca');
  drawConcrete34(ctx, TileIndex.ConcreteOrange, '#ea580c', '#fb923c', '#f97316', '#9a3412', '#fed7aa');
  drawConcrete34(ctx, TileIndex.ConcreteWhite, '#f1f5f9', '#ffffff', '#e2e8f0', '#cbd5e1', '#ffffff');
  drawConcrete34(ctx, TileIndex.ConcreteBlack, '#18181b', '#3f3f46', '#27272a', '#09090b', '#52525b');
  drawConcrete34(ctx, TileIndex.ConcreteGray, '#52525b', '#71717a', '#63636e', '#3f3f46', '#a1a1aa');
  drawConcrete34(ctx, TileIndex.ConcreteLightGray, '#a1a1aa', '#d4d4d8', '#b8b8c0', '#71717a', '#f4f4f5');
  drawConcrete34(ctx, TileIndex.ConcreteBlue, '#2563eb', '#60a5fa', '#3b82f6', '#1e40af', '#bfdbfe');
  drawConcrete34(ctx, TileIndex.ConcreteLightBlue, '#38bdf8', '#7dd3fc', '#0ea5e9', '#0284c7', '#e0f2fe');
  drawConcrete34(ctx, TileIndex.ConcreteCyan, '#0891b2', '#22d3ee', '#06b6d4', '#155e75', '#a5f3fc');
  drawConcrete34(ctx, TileIndex.ConcreteGreen, '#15803d', '#22c55e', '#16a34a', '#14532d', '#86efac');
  drawConcrete34(ctx, TileIndex.ConcreteLime, '#65a30d', '#a3e635', '#84cc16', '#3f6212', '#d9f99d');
  drawConcrete34(ctx, TileIndex.ConcretePink, '#ec4899', '#f9a8d4', '#f472b6', '#be185d', '#fce7f3');
  drawConcrete34(ctx, TileIndex.ConcreteMagenta, '#c026d3', '#e879f9', '#d946ef', '#86198f', '#f5d0fe');
  drawConcrete34(ctx, TileIndex.ConcreteBrown, '#78350f', '#b45309', '#92400e', '#451a03', '#d97706');

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const opaqueMaterial = new THREE.MeshBasicMaterial({ map: texture, vertexColors: true });
  const transparentMaterial = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    vertexColors: true,
    side: THREE.DoubleSide,
  });
  const emissiveMaterial = new THREE.MeshBasicMaterial({ map: texture, vertexColors: true });

  const tilePreviews = new Map<BlockId, string>();
  const pCanvas = document.createElement('canvas');
  pCanvas.width = TILE_SIZE;
  pCanvas.height = TILE_SIZE;
  const pCtx = pCanvas.getContext('2d')!;

  const refreshPreview = (bId: BlockId, tIdx: number) => {
    const col = tIdx % ATLAS_COLS;
    const row = Math.floor(tIdx / ATLAS_COLS);
    pCtx.clearRect(0, 0, TILE_SIZE, TILE_SIZE);
    pCtx.drawImage(canvas, col * TILE_SIZE, row * TILE_SIZE, TILE_SIZE, TILE_SIZE, 0, 0, TILE_SIZE, TILE_SIZE);
    tilePreviews.set(bId, pCanvas.toDataURL());
  };

  for (let b = 1; b <= BlockId.ConcreteBrown; b++) {
    refreshPreview(b as BlockId, getTileForFace(b as BlockId, 'side'));
  }

  // Native 34x34 Block Creator rendering with full backward compatibility for legacy 16x16 saved blocks!
  const updateCustomBlockTile = (def: CustomBlockDef) => {
    if (!def || !Array.isArray(def.pixels) || def.pixels.length === 0) return;
    const tIdx = TileIndex.Custom1 + def.slot;
    const ox = (tIdx % ATLAS_COLS) * TILE_SIZE;
    const oy = Math.floor(tIdx / ATLAS_COLS) * TILE_SIZE;
    const srcGrid = def.gridSize || (def.pixels.length >= TILE_SIZE * TILE_SIZE ? TILE_SIZE : Math.max(1, Math.round(Math.sqrt(def.pixels.length))));

    if (srcGrid === TILE_SIZE) {
      for (let y = 0; y < TILE_SIZE; y++) {
        for (let x = 0; x < TILE_SIZE; x++) {
          ctx.fillStyle = def.pixels[y * TILE_SIZE + x] || '#ffffff';
          ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      }
    } else {
      // Nearest-neighbor upscale for legacy 16x16 blocks so they load cleanly without errors
      for (let y = 0; y < TILE_SIZE; y++) {
        const sy = Math.min(srcGrid - 1, Math.floor((y * srcGrid) / TILE_SIZE));
        for (let x = 0; x < TILE_SIZE; x++) {
          const sx = Math.min(srcGrid - 1, Math.floor((x * srcGrid) / TILE_SIZE));
          ctx.fillStyle = def.pixels[sy * srcGrid + sx] || '#ffffff';
          ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      }
    }
    texture.needsUpdate = true;
    refreshPreview(def.blockId, tIdx);
  };

  return { opaqueMaterial, transparentMaterial, emissiveMaterial, tilePreviews, updateCustomBlockTile };
}

export function getTileForFace(block: BlockId, faceDir: 'top' | 'bottom' | 'side'): number {
  switch (block) {
    case BlockId.Grass:
      return faceDir === 'top' ? TileIndex.GrassTop : faceDir === 'bottom' ? TileIndex.Dirt : TileIndex.GrassSide;
    case BlockId.IrradiatedGrass:
      return faceDir === 'top' ? TileIndex.IrradiatedGrassTop : faceDir === 'bottom' ? TileIndex.Dirt : TileIndex.IrradiatedGrassSide;
    case BlockId.Dirt: return TileIndex.Dirt;
    case BlockId.Farmland: return faceDir === 'top' ? TileIndex.Farmland : TileIndex.Dirt;
    case BlockId.Stone: return TileIndex.Stone;
    case BlockId.Cobble: return TileIndex.Cobble;
    case BlockId.Wood: return faceDir === 'side' ? TileIndex.WoodSide : TileIndex.WoodTop;
    case BlockId.PineWood: return TileIndex.PineWood;
    case BlockId.PalmWood: return TileIndex.PalmWood;
    case BlockId.Planks: return TileIndex.Planks;
    case BlockId.Leaves: return TileIndex.Leaves;
    case BlockId.AppleLeaves: return TileIndex.AppleLeaves;
    case BlockId.PineLeaves: return TileIndex.PineLeaves;
    case BlockId.PalmLeaves: return TileIndex.PalmLeaves;
    case BlockId.Sand: return TileIndex.Sand;
    case BlockId.Snow: return TileIndex.Snow;
    case BlockId.Ice: return TileIndex.Ice;
    case BlockId.Brick: return TileIndex.Brick;
    case BlockId.Glass: return TileIndex.Glass;
    case BlockId.DoorClosed: return TileIndex.DoorClosed;
    case BlockId.DoorOpen: return TileIndex.DoorOpen;
    case BlockId.DoorClosedTop: return TileIndex.DoorClosedTop;
    case BlockId.DoorOpenTop: return TileIndex.DoorOpenTop;
    case BlockId.Fence: return TileIndex.Fence;
    case BlockId.Stairs: return TileIndex.Stairs;
    case BlockId.TorchBlock: return TileIndex.TorchBlock;
    case BlockId.Asphalt: return TileIndex.Asphalt;
    case BlockId.CityCyan: return TileIndex.CityCyan;
    case BlockId.CityTerracotta: return TileIndex.CityTerracotta;
    case BlockId.CityWhite: return TileIndex.CityWhite;
    case BlockId.FlowerRed: return TileIndex.FlowerRed;
    case BlockId.VaultWall: return TileIndex.VaultWall;
    case BlockId.VaultFloor: return TileIndex.VaultFloor;
    case BlockId.VaultRusted: return TileIndex.VaultRusted;
    case BlockId.SiloHatch: return TileIndex.SiloHatch;
    case BlockId.UraniumOre: return TileIndex.UraniumOre;
    case BlockId.SaltpeterOre: return TileIndex.SaltpeterOre;
    case BlockId.IronOre: return TileIndex.IronOre;
    case BlockId.CoalOre: return TileIndex.CoalOre;
    case BlockId.GoldOre: return TileIndex.GoldOre;
    case BlockId.DiamondOre: return TileIndex.DiamondOre;
    case BlockId.LeadOre: return TileIndex.LeadOre;
    case BlockId.UraniumBlock: return TileIndex.UraniumBlock;
    case BlockId.SaltpeterBlock: return TileIndex.SaltpeterBlock;
    case BlockId.IronBlock: return TileIndex.IronBlock;
    case BlockId.CoalBlock: return TileIndex.CoalBlock;
    case BlockId.GoldBlock: return TileIndex.GoldBlock;
    case BlockId.DiamondBlock: return TileIndex.DiamondBlock;
    case BlockId.LeadBlock: return TileIndex.LeadBlock;
    case BlockId.Water: return TileIndex.Water;
    case BlockId.PoisonLiquid: return TileIndex.PoisonLiquid;
    case BlockId.RadioactiveLiquid: return TileIndex.RadioactiveLiquid;
    case BlockId.Lava: return TileIndex.Lava;
    case BlockId.MilkLiquid: return TileIndex.MilkLiquid;
    case BlockId.Oil: return TileIndex.Oil;
    case BlockId.Gasoline: return TileIndex.Gasoline;
    case BlockId.AppleJuice: return TileIndex.AppleJuice;
    case BlockId.CropWheat1:
    case BlockId.CropBeet1:
    case BlockId.CropCarrot1:
    case BlockId.CropMelon1:
    case BlockId.CropPumpkin1:
      return TileIndex.CropSprout;
    case BlockId.CropWheat2:
    case BlockId.CropBeet2:
    case BlockId.CropCarrot2:
    case BlockId.CropMelon2:
    case BlockId.CropPumpkin2:
      return TileIndex.CropMid;
    case BlockId.CropWheat3: return TileIndex.CropWheatRipe;
    case BlockId.CropBeet3: return TileIndex.CropBeetRipe;
    case BlockId.CropCarrot3: return TileIndex.CropCarrotRipe;
    case BlockId.CropMelon3: return faceDir === 'side' ? TileIndex.CropMelonSide : TileIndex.CropMelonTop;
    case BlockId.CropPumpkin3: return faceDir === 'side' ? TileIndex.CropPumpkinSide : TileIndex.CropPumpkinTop;
    case BlockId.TNT: return faceDir === 'side' ? TileIndex.TNTSide : TileIndex.TNTTop;
    case BlockId.NukeBomb: return TileIndex.NukeBomb;
    case BlockId.ConcreteYellow: return TileIndex.ConcreteYellow;
    case BlockId.ConcretePurple: return TileIndex.ConcretePurple;
    case BlockId.ConcreteRed: return TileIndex.ConcreteRed;
    case BlockId.ConcreteOrange: return TileIndex.ConcreteOrange;
    case BlockId.ConcreteWhite: return TileIndex.ConcreteWhite;
    case BlockId.ConcreteBlack: return TileIndex.ConcreteBlack;
    case BlockId.ConcreteGray: return TileIndex.ConcreteGray;
    case BlockId.ConcreteLightGray: return TileIndex.ConcreteLightGray;
    case BlockId.ConcreteBlue: return TileIndex.ConcreteBlue;
    case BlockId.ConcreteLightBlue: return TileIndex.ConcreteLightBlue;
    case BlockId.ConcreteCyan: return TileIndex.ConcreteCyan;
    case BlockId.ConcreteGreen: return TileIndex.ConcreteGreen;
    case BlockId.ConcreteLime: return TileIndex.ConcreteLime;
    case BlockId.ConcretePink: return TileIndex.ConcretePink;
    case BlockId.ConcreteMagenta: return TileIndex.ConcreteMagenta;
    case BlockId.ConcreteBrown: return TileIndex.ConcreteBrown;
    default:
      if (block >= BlockId.Custom1 && block <= BlockId.Custom20) {
        return TileIndex.Custom1 + (block - BlockId.Custom1);
      }
      return TileIndex.Stone;
  }
}
