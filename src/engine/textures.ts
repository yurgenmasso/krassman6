import * as THREE from 'three';
import { BlockId, CustomBlockDef } from '../types';

/**
 * Modern Craftsman-4-inspired 32x32 procedural voxel texture atlas (10x10 = 100 tiles, 320x320 px).
 * Features micro-relief, subtle bevel borders, 7 minerals, 8 liquids, 5 crops (3 stages),
 * Apple Tree leaves, Fallout Vault iron/lead panels, and 20 Custom Block slots (16x16 scaled 2x2).
 */
export const ATLAS_COLS = 10;
export const ATLAS_ROWS = 10;
const TILE_SIZE = 32;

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
  // 20 Custom Kid-Drawn Slots (80..99)
  Custom1 = 80,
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

function drawModernBlock(
  ctx: CanvasRenderingContext2D,
  idx: number,
  tones: string[],
  bevelLight?: string,
  bevelDark?: string
) {
  drawTile(ctx, idx, (px, rand) => {
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        if (bevelLight && (x === 0 || y === 0)) {
          px(x, y, bevelLight);
        } else if (bevelDark && (x === 31 || y === 31)) {
          px(x, y, bevelDark);
        } else {
          // 2x2 micro-relief clusters for clean Craftsman 4 HD look
          const c = tones[Math.floor(rand() * tones.length)];
          px(x, y, c);
        }
      }
    }
  });
}

function drawOre32(ctx: CanvasRenderingContext2D, idx: number, gemColors: string[]) {
  drawTile(ctx, idx, (px, rand) => {
    const stone = ['#64748b', '#7b8aa0', '#94a3b8', '#526075'];
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const spot1 = Math.hypot(x - 8, y - 8) < 4.2;
        const spot2 = Math.hypot(x - 22, y - 12) < 4.8;
        const spot3 = Math.hypot(x - 13, y - 23) < 4.5;
        const spot4 = Math.hypot(x - 24, y - 25) < 3.6;
        if ((spot1 || spot2 || spot3 || spot4) && rand() > 0.25) {
          px(x, y, gemColors[Math.floor(rand() * gemColors.length)]);
        } else {
          px(x, y, stone[Math.floor(rand() * stone.length)]);
        }
      }
    }
  });
}

function drawLiquid32(ctx: CanvasRenderingContext2D, idx: number, tones: string[], ripple: string) {
  drawTile(ctx, idx, (px, rand) => {
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const wave = ((y === 5 || y === 6 || y === 18 || y === 19) && (x + y) % 8 < 4) || (y === 27 && x % 7 < 3);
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

  // Grass & Irradiated Yellowish Grass
  drawModernBlock(ctx, TileIndex.GrassTop, ['#4ade80', '#22c55e', '#16a34a', '#34d399'], '#86efac', '#15803d');
  drawModernBlock(ctx, TileIndex.IrradiatedGrassTop, ['#eab308', '#ca8a04', '#a16207', '#d97706'], '#fde047', '#854d0e');
  drawModernBlock(ctx, TileIndex.Dirt, ['#78350f', '#92400e', '#713f12', '#6b3410']);

  // Farmland furrows
  drawTile(ctx, TileIndex.Farmland, (px, rand) => {
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++)
        px(x, y, y % 6 < 2 ? '#3f1d06' : rand() > 0.5 ? '#5c2e0e' : '#78350f');
  });

  drawTile(ctx, TileIndex.GrassSide, (px, rand) => {
    const dirt = ['#78350f', '#92400e', '#713f12'];
    const grass = ['#22c55e', '#16a34a', '#4ade80'];
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        const overhang = 6 + Math.floor(Math.sin(x * 0.6) * 2);
        px(x, y, y < overhang ? grass[Math.floor(rand() * grass.length)] : dirt[Math.floor(rand() * dirt.length)]);
      }
  });

  drawTile(ctx, TileIndex.IrradiatedGrassSide, (px, rand) => {
    const dirt = ['#78350f', '#713f12'];
    const radGrass = ['#eab308', '#ca8a04', '#d97706'];
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        const overhang = 6 + Math.floor(Math.sin(x * 0.6) * 2);
        px(x, y, y < overhang ? radGrass[Math.floor(rand() * radGrass.length)] : dirt[Math.floor(rand() * dirt.length)]);
      }
  });

  // Stone & Cobble
  drawModernBlock(ctx, TileIndex.Stone, ['#94a3b8', '#7b8aa0', '#64748b', '#a3b3c6'], '#cbd5e1', '#475569');
  drawTile(ctx, TileIndex.Cobble, (px, rand) => {
    const tones = ['#64748b', '#475569', '#94a3b8'];
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        const m = y % 8 === 0 || (Math.floor(y / 8) % 2 === 0 ? x % 10 === 0 : (x + 5) % 10 === 0);
        px(x, y, m ? '#1e293b' : tones[Math.floor(rand() * tones.length)]);
      }
  });

  // Woods & Planks
  drawTile(ctx, TileIndex.WoodSide, (px, rand) => {
    const tones = ['#5c2e0e', '#78350f', '#451a03', '#6b3410'];
    for (let x = 0; x < 32; x++)
      for (let y = 0; y < 32; y++)
        px(x, y, rand() > 0.8 ? tones[Math.floor(rand() * tones.length)] : tones[Math.floor(x / 2) % tones.length]);
  });
  drawTile(ctx, TileIndex.WoodTop, (px) => {
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        const d = Math.max(Math.abs(x - 15.5), Math.abs(y - 15.5));
        px(x, y, d > 13 ? '#451a03' : Math.floor(d / 2) % 2 === 0 ? '#d97706' : '#b45309');
      }
  });
  drawModernBlock(ctx, TileIndex.PineWood, ['#3f1d0b', '#451a03', '#291002'], '#5c2e0e', '#1c0a00');
  drawModernBlock(ctx, TileIndex.PalmWood, ['#a16207', '#854d0e', '#ca8a04'], '#eab308', '#713f12');

  drawTile(ctx, TileIndex.Planks, (px, rand) => {
    const tones = ['#d97706', '#b45309', '#c26a08', '#e59326'];
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        const groove = y % 8 === 0 || (Math.floor(y / 8) % 2 === 0 && x === 15) || (Math.floor(y / 8) % 2 === 1 && x === 31);
        px(x, y, groove ? '#78350f' : tones[Math.floor(rand() * tones.length)]);
      }
  });

  // Biome Leaves + APPLE LEAVES (with bright red apples!)
  drawModernBlock(ctx, TileIndex.Leaves, ['#15803d', '#166534', '#22c55e', '#14532d']);
  drawTile(ctx, TileIndex.AppleLeaves, (px, rand) => {
    const greens = ['#15803d', '#16a34a', '#22c55e', '#166534'];
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const a1 = Math.hypot(x - 9, y - 10) < 3.6;
        const a2 = Math.hypot(x - 23, y - 19) < 3.6;
        const a3 = Math.hypot(x - 11, y - 24) < 3.2;
        if (a1 || a2 || a3) {
          px(x, y, (x + y) % 5 === 0 ? '#fca5a5' : '#dc2626');
        } else {
          px(x, y, greens[Math.floor(rand() * greens.length)]);
        }
      }
    }
  });
  drawModernBlock(ctx, TileIndex.PineLeaves, ['#0f766e', '#115e59', '#134e4a', '#e2e8f0']);
  drawModernBlock(ctx, TileIndex.PalmLeaves, ['#65a30d', '#4d7c0f', '#84cc16']);

  drawModernBlock(ctx, TileIndex.Sand, ['#fde047', '#facc15', '#fef08a', '#eab308'], '#fef9c3', '#ca8a04');
  drawModernBlock(ctx, TileIndex.Snow, ['#ffffff', '#f8fafc', '#e2e8f0', '#f1f5f9'], '#ffffff', '#cbd5e1');

  drawTile(ctx, TileIndex.Ice, (px) => {
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++)
        px(x, y, x === y || x + 8 === y || x - 9 === y ? 'rgba(255,255,255,0.9)' : 'rgba(147,197,253,0.74)');
  });

  // Crisp Modern Brick
  drawTile(ctx, TileIndex.Brick, (px, rand) => {
    const tones = ['#b91c1c', '#991b1b', '#dc2626', '#c82828'];
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        const m = y % 8 === 0 || (Math.floor(y / 8) % 2 === 0 ? x % 16 === 0 : (x + 8) % 16 === 0);
        px(x, y, m ? '#e2e8f0' : tones[Math.floor(rand() * tones.length)]);
      }
  });

  // Framed HD Glass
  drawTile(ctx, TileIndex.Glass, (px) => {
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        if (x < 2 || y < 2 || x > 29 || y > 29) px(x, y, 'rgba(224,242,254,0.96)');
        else if ((x + y >= 7 && x + y <= 10 && x < 10) || (x + y >= 42 && x + y <= 44 && x > 18))
          px(x, y, 'rgba(255,255,255,0.88)');
        else px(x, y, 'rgba(186,230,253,0.2)');
      }
  });

  // Doors, Fence, Stairs, Lamp, Asphalt & City Facades
  drawTile(ctx, TileIndex.DoorClosed, (px) => {
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        if (x < 2 || x > 29 || y < 2 || y > 29) px(x, y, '#451a03');
        else if (x >= 7 && x <= 24 && y >= 4 && y <= 13) px(x, y, '#bae6fd');
        else if (x >= 24 && x <= 26 && y >= 17 && y <= 19) px(x, y, '#facc15');
        else px(x, y, x % 6 === 0 ? '#78350f' : '#92400e');
      }
  });

  drawTile(ctx, TileIndex.DoorOpen, (px) => {
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++)
        if (x < 5 || y < 2 || y > 29) px(x, y, '#78350f');
  });

  drawTile(ctx, TileIndex.Fence, (px) => {
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++)
        if ((x >= 12 && x <= 19) || (y >= 7 && y <= 11) || (y >= 20 && y <= 24)) px(x, y, '#92400e');
  });

  drawTile(ctx, TileIndex.Stairs, (px) => {
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++)
        px(x, y, y % 8 === 0 ? '#334155' : Math.floor(y / 8) % 2 === 0 ? '#94a3b8' : '#cbd5e1');
  });

  drawTile(ctx, TileIndex.TorchBlock, (px) => {
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        if (x < 3 || y < 3 || x > 28 || y > 28) px(x, y, '#451a03');
        else if (x >= 9 && x <= 22 && y >= 9 && y <= 22) px(x, y, '#ffffff');
        else px(x, y, '#fef08a');
      }
  });

  drawTile(ctx, TileIndex.Asphalt, (px, rand) => {
    const tones = ['#1e293b', '#0f172a', '#334155'];
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++)
        px(x, y, (y >= 14 && y <= 17 && x >= 7 && x <= 24) ? '#facc15' : tones[Math.floor(rand() * tones.length)]);
  });

  drawModernBlock(ctx, TileIndex.CityCyan, ['#0284c7', '#0369a1', '#0ea5e9'], '#38bdf8', '#075985');
  drawModernBlock(ctx, TileIndex.CityTerracotta, ['#ea580c', '#c2410c', '#f97316'], '#fb923c', '#9a3412');
  drawModernBlock(ctx, TileIndex.CityWhite, ['#f8fafc', '#f1f5f9', '#e2e8f0'], '#ffffff', '#94a3b8');

  drawTile(ctx, TileIndex.FlowerRed, (px) => {
    for (let y = 14; y < 32; y++) { px(15, y, '#16a34a'); px(16, y, '#15803d'); }
    for (let y = 6; y <= 15; y++)
      for (let x = 10; x <= 21; x++)
        if (Math.hypot(x - 15.5, y - 10.5) <= 4.5)
          px(x, y, Math.hypot(x - 15.5, y - 10.5) < 1.8 ? '#facc15' : '#f43f5e');
  });

  // Fallout Vault Iron & Lead Panels + Silo Hatch
  drawTile(ctx, TileIndex.VaultWall, (px, rand) => {
    const tones = ['#475569', '#64748b', '#334155'];
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        if (x < 2 || y < 2 || x > 29 || y > 29) px(x, y, '#1e293b');
        else if (y >= 24 && y <= 26) px(x, y, (x + y) % 8 < 4 ? '#eab308' : '#0f172a');
        else if ((x === 5 || x === 26) && (y === 5 || y === 21)) px(x, y, '#cbd5e1'); // rivets
        else px(x, y, tones[Math.floor(rand() * tones.length)]);
      }
  });

  drawTile(ctx, TileIndex.VaultFloor, (px) => {
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++)
        px(x, y, x === 0 || y === 0 || x === 31 || y === 31 ? '#0f172a' : (x + y) % 6 === 0 ? '#475569' : '#334155');
  });

  drawModernBlock(ctx, TileIndex.VaultRusted, ['#57534e', '#7c2d12', '#44403c', '#9a3412'], '#78716c', '#292524');

  drawTile(ctx, TileIndex.SiloHatch, (px) => {
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        const border = x < 4 || y < 4 || x > 27 || y > 27;
        if (border) px(x, y, (x + y) % 6 < 3 ? '#eab308' : '#0f172a');
        else px(x, y, x === 15 || x === 16 ? '#0f172a' : '#475569');
      }
  });

  // 7 Minerals (Ores & Blocks)
  drawOre32(ctx, TileIndex.UraniumOre, ['#84cc16', '#a3e635', '#bef264']);
  drawOre32(ctx, TileIndex.SaltpeterOre, ['#fef9c3', '#fde68a', '#ffffff']);
  drawOre32(ctx, TileIndex.IronOre, ['#e2e8f0', '#cbd5e1', '#f8fafc']);
  drawOre32(ctx, TileIndex.CoalOre, ['#0f172a', '#1e293b', '#020617']);
  drawOre32(ctx, TileIndex.GoldOre, ['#facc15', '#eab308', '#fef08a']);
  drawOre32(ctx, TileIndex.DiamondOre, ['#22d3ee', '#06b6d4', '#67e8f9']);
  drawOre32(ctx, TileIndex.LeadOre, ['#334155', '#1e293b', '#475569']);

  drawModernBlock(ctx, TileIndex.UraniumBlock, ['#84cc16', '#a3e635', '#bef264'], '#d9f99d', '#4d7c0f');
  drawModernBlock(ctx, TileIndex.SaltpeterBlock, ['#fef9c3', '#fef08a', '#ffffff'], '#ffffff', '#ca8a04');
  drawModernBlock(ctx, TileIndex.IronBlock, ['#e2e8f0', '#cbd5e1', '#f8fafc'], '#ffffff', '#64748b');
  drawModernBlock(ctx, TileIndex.CoalBlock, ['#0f172a', '#1e293b', '#334155'], '#475569', '#020617');
  drawModernBlock(ctx, TileIndex.GoldBlock, ['#facc15', '#eab308', '#fde047'], '#fef9c3', '#a16207');
  drawModernBlock(ctx, TileIndex.DiamondBlock, ['#22d3ee', '#06b6d4', '#67e8f9'], '#cffafe', '#0e7490');
  drawModernBlock(ctx, TileIndex.LeadBlock, ['#334155', '#475569', '#1e293b'], '#64748b', '#0f172a');

  // 8 Liquids
  drawLiquid32(ctx, TileIndex.Water, ['rgba(14,165,233,0.74)', 'rgba(56,189,248,0.74)'], 'rgba(224,242,254,0.9)');
  drawLiquid32(ctx, TileIndex.PoisonLiquid, ['rgba(22,163,74,0.82)', 'rgba(21,128,61,0.82)'], 'rgba(134,239,172,0.92)');
  drawLiquid32(ctx, TileIndex.RadioactiveLiquid, ['#84cc16', '#a3e635'], '#ecfccb');
  drawLiquid32(ctx, TileIndex.Lava, ['#f97316', '#ea580c', '#dc2626'], '#fef08a');
  drawLiquid32(ctx, TileIndex.MilkLiquid, ['rgba(248,250,252,0.94)', 'rgba(241,245,249,0.94)'], '#ffffff');
  drawLiquid32(ctx, TileIndex.Oil, ['rgba(15,23,42,0.94)', 'rgba(2,6,23,0.96)'], 'rgba(71,85,105,0.75)');
  drawLiquid32(ctx, TileIndex.Gasoline, ['rgba(251,191,36,0.78)', 'rgba(245,158,11,0.78)'], 'rgba(254,243,199,0.92)');
  drawLiquid32(ctx, TileIndex.AppleJuice, ['rgba(245,158,11,0.74)', 'rgba(217,119,6,0.74)'], 'rgba(254,240,138,0.92)');

  // 5 Crops (Sprout, Mid, and Ripe Wheat / Beet / Carrot / Melon / Pumpkin)
  drawTile(ctx, TileIndex.CropSprout, (px) => {
    for (let y = 20; y < 32; y++) {
      px(8, y, '#4ade80'); px(16, y, '#22c55e'); px(24, y, '#4ade80');
    }
  });
  drawTile(ctx, TileIndex.CropMid, (px) => {
    for (let y = 10; y < 32; y++) {
      px(7, y, '#22c55e'); px(8, y, '#16a34a');
      px(15, y, '#4ade80'); px(16, y, '#22c55e');
      px(23, y, '#22c55e'); px(24, y, '#16a34a');
    }
  });
  drawTile(ctx, TileIndex.CropWheatRipe, (px) => {
    for (let y = 4; y < 32; y++) {
      for (const sx of [6, 12, 18, 24]) {
        px(sx, y, y < 12 ? '#facc15' : '#eab308');
        px(sx + 1, y, '#ca8a04');
      }
    }
  });
  drawTile(ctx, TileIndex.CropBeetRipe, (px) => {
    for (let y = 8; y < 24; y++) { px(10, y, '#16a34a'); px(21, y, '#16a34a'); }
    for (let y = 22; y < 32; y++)
      for (let x = 7; x <= 24; x++)
        if (Math.abs(x - 10) < 3 || Math.abs(x - 21) < 3) px(x, y, '#be123c');
  });
  drawTile(ctx, TileIndex.CropCarrotRipe, (px) => {
    for (let y = 8; y < 22; y++) { px(10, y, '#22c55e'); px(21, y, '#22c55e'); }
    for (let y = 21; y < 32; y++) {
      px(9, y, '#f97316'); px(10, y, '#ea580c'); px(11, y, '#fb923c');
      px(20, y, '#f97316'); px(21, y, '#ea580c'); px(22, y, '#fb923c');
    }
  });
  drawTile(ctx, TileIndex.CropMelonSide, (px) => {
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++)
        px(x, y, x % 6 < 3 ? '#15803d' : '#4ade80');
  });
  drawModernBlock(ctx, TileIndex.CropMelonTop, ['#16a34a', '#15803d', '#22c55e'], '#4ade80', '#14532d');
  drawTile(ctx, TileIndex.CropPumpkinSide, (px) => {
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++)
        px(x, y, x % 8 === 0 ? '#c2410c' : '#f97316');
  });
  drawModernBlock(ctx, TileIndex.CropPumpkinTop, ['#ea580c', '#f97316'], '#fb923c', '#9a3412');

  // Explosives
  drawTile(ctx, TileIndex.TNTSide, (px) => {
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++)
        px(x, y, y >= 10 && y <= 21 ? '#f8fafc' : x % 6 < 3 ? '#b91c1c' : '#ef4444');
  });
  drawModernBlock(ctx, TileIndex.TNTTop, ['#ef4444', '#dc2626'], '#fca5a5', '#991b1b');

  drawTile(ctx, TileIndex.NukeBomb, (px) => {
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        const b = x < 3 || y < 3 || x > 28 || y > 28;
        if (b) px(x, y, (x + y) % 8 < 4 ? '#facc15' : '#0f172a');
        else px(x, y, Math.hypot(x - 15.5, y - 15.5) < 7 ? '#ef4444' : '#334155');
      }
  });

  // 20 Custom Block Slots (80..99)
  for (let i = 0; i < 20; i++) {
    drawModernBlock(ctx, TileIndex.Custom1 + i, ['#38bdf8', '#ffffff'], '#bae6fd', '#0284c7');
  }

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
  pCanvas.width = 32;
  pCanvas.height = 32;
  const pCtx = pCanvas.getContext('2d')!;

  const refreshPreview = (bId: BlockId, tIdx: number) => {
    const col = tIdx % ATLAS_COLS;
    const row = Math.floor(tIdx / ATLAS_COLS);
    pCtx.clearRect(0, 0, 32, 32);
    pCtx.drawImage(canvas, col * 32, row * 32, 32, 32, 0, 0, 32, 32);
    tilePreviews.set(bId, pCanvas.toDataURL());
  };

  for (let b = 1; b <= BlockId.Custom20; b++) {
    refreshPreview(b as BlockId, getTileForFace(b as BlockId, 'side'));
  }

  // Scales untouched 16x16 Block Creator pixels cleanly 2x2 onto 32x32 tile!
  const updateCustomBlockTile = (def: CustomBlockDef) => {
    const tIdx = TileIndex.Custom1 + def.slot;
    const ox = (tIdx % ATLAS_COLS) * 32;
    const oy = Math.floor(tIdx / ATLAS_COLS) * 32;
    for (let i = 0; i < 256; i++) {
      ctx.fillStyle = def.pixels[i] || '#ffffff';
      ctx.fillRect(ox + (i % 16) * 2, oy + Math.floor(i / 16) * 2, 2, 2);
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
    default:
      if (block >= BlockId.Custom1 && block <= BlockId.Custom20) {
        return TileIndex.Custom1 + (block - BlockId.Custom1);
      }
      return TileIndex.Stone;
  }
}
